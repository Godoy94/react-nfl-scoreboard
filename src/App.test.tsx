import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

function res(body: unknown, status = 200): Response {
  return { ok: status < 300, status, json: async () => body } as unknown as Response;
}

function competitor(id: string, abbr: string, name: string, homeAway: "home" | "away", score: string, winner = false) {
  return {
    id,
    homeAway,
    winner,
    score,
    records: [{ name: "overall", summary: "9-6" }],
    linescores: [{ displayValue: "3" }, { displayValue: "7" }],
    team: { id, abbreviation: abbr, displayName: name, shortDisplayName: name.split(" ").slice(-1)[0], logo: "", color: "123456" },
  };
}

function event(id: string, away: [string, string], home: [string, string], state: string, venue: string) {
  return {
    id,
    name: `${away[1]} at ${home[1]}`,
    shortName: `${away[0]} @ ${home[0]}`,
    date: "2026-12-27T18:00Z",
    week: { number: 16 },
    competitions: [
      {
        venue: { fullName: venue, address: { city: "Cidade", state: "ST" } },
        broadcast: "FOX",
        status: { type: { state, shortDetail: state === "post" ? "Final" : state === "in" ? "Q3" : "Agendado" } },
        competitors: [competitor(home[0], home[0], home[1], "home", "17"), competitor(away[0], away[0], away[1], "away", "21", true)],
        leaders: [
          {
            name: "rushingYards",
            leaders: [{ displayValue: "98 YDS", athlete: { displayName: "Bijan Robinson", position: { abbreviation: "RB" } } }],
          },
        ],
      },
    ],
  };
}

const payload = {
  season: { year: 2026 },
  week: { number: 16 },
  events: [
    event("1", ["TB", "Tampa Bay Buccaneers"], ["ATL", "Atlanta Falcons"], "post", "Mercedes-Benz Stadium"),
    event("2", ["CHI", "Chicago Bears"], ["GB", "Green Bay Packers"], "pre", "Lambeau Field"),
    event("3", ["BUF", "Buffalo Bills"], ["KC", "Kansas City Chiefs"], "in", "Arrowhead Stadium"),
  ],
  leagues: [
    {
      calendar: [
        {
          label: "Regular Season",
          value: "2",
          entries: [
            { label: "Week 1", value: "1" },
            { label: "Week 16", value: "16" },
          ],
        },
      ],
    },
  ],
};

describe("NFL Scoreboard", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(res(payload)));
  });

  it("carrega os jogos da semana", async () => {
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: "NFL Scoreboard" })).toBeInTheDocument();
    expect(screen.getByText(/3 de 3 jogos/)).toBeInTheDocument();
    expect(screen.getByText("Falcons")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Semana 1" })).toBeInTheDocument();
  });

  it("mostra carregamento", async () => {
    let resolve!: (value: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((r) => (resolve = r))));
    render(<App />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando placares da NFL…");
    resolve(res(payload));
    expect(await screen.findByText("Falcons")).toBeInTheDocument();
  });

  it("mostra erro e tenta novamente", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(res({}, 500)).mockResolvedValue(res(payload)));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 500");
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Falcons")).toBeInTheDocument();
  });

  it("filtra por busca de time", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    await user.type(screen.getByLabelText("Buscar time ou estádio"), "Packers");
    expect(screen.getByText(/1 de 3 jogos/)).toBeInTheDocument();
    expect(screen.queryByText("Falcons")).not.toBeInTheDocument();
  });

  it("filtra por status encerrado", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    await user.selectOptions(screen.getByLabelText("Status"), "post");
    expect(screen.getByText(/1 de 3 jogos/)).toBeInTheDocument();
    expect(screen.getByText("Buccaneers")).toBeInTheDocument();
  });

  it("mostra estado vazio quando a busca não encontra jogos", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    await user.type(screen.getByLabelText("Buscar time ou estádio"), "zzzz");
    expect(screen.getByText("Nenhum jogo corresponde aos filtros")).toBeInTheDocument();
  });

  it("mostra estado vazio quando a API não retorna jogos", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(res({ ...payload, events: [] })));
    render(<App />);
    expect(await screen.findByText("Nenhum jogo nesta semana ou data")).toBeInTheDocument();
  });

  it("favorita uma franquia e persiste no localStorage", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    await user.click(screen.getByRole("button", { name: "Favoritar Atlanta Falcons" }));
    expect(screen.getByRole("button", { name: "Remover Atlanta Falcons dos favoritos" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("nfl-scoreboard:favorites") ?? "[]")).toContain("ATL");
    const panel = screen.getByRole("heading", { name: "Franquias favoritas" }).closest("section")!;
    expect(within(panel).getByText(/Atlanta Falcons/)).toBeInTheDocument();
  });

  it("filtra apenas jogos das franquias favoritas", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    await user.click(screen.getByRole("checkbox", { name: "Só favoritos" }));
    expect(screen.getByText("Você ainda não favoritou nenhuma franquia")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Só favoritos" }));
    await user.click(screen.getByRole("button", { name: "Favoritar Green Bay Packers" }));
    await user.click(screen.getByRole("checkbox", { name: "Só favoritos" }));
    expect(screen.getByText(/1 de 3 jogos/)).toBeInTheDocument();
    expect(screen.getByText("Packers")).toBeInTheDocument();
  });

  it("abre líderes da partida selecionada", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    const card = screen.getByText("Packers").closest("article")!;
    await user.click(within(card).getByRole("button", { name: "Ver líderes" }));
    expect(screen.getByRole("heading", { name: "CHI @ GB" })).toBeInTheDocument();
    expect(screen.getAllByText("Bijan Robinson").length).toBeGreaterThan(0);
    expect(screen.getByText("Lambeau Field")).toBeInTheDocument();
  });

  it("consulta a semana escolhida", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(res(payload));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await screen.findByText("Falcons");
    await user.selectOptions(screen.getByLabelText("Semana"), "2:1");
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("seasontype=2&week=1"))).toBe(true);
  });

  it("consulta por data", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(res(payload));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    await screen.findByText("Falcons");
    await user.type(screen.getByLabelText("Data"), "2026-09-10");
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("dates=20260910"))).toBe(true);
  });

  it("remove favorito pelo painel", async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText("Falcons");
    await user.click(screen.getByRole("button", { name: "Favoritar Atlanta Falcons" }));
    await user.click(screen.getByRole("button", { name: "Remover ATL dos favoritos" }));
    expect(screen.getByText(/Toque na estrela/)).toBeInTheDocument();
  });
});
