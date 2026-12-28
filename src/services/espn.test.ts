import { describe, expect, it, vi } from "vitest";
import { buildScoreboardUrl, fetchScoreboard, mapGame, mapScoreboard, mapWeeks } from "./espn";

function team(id: string, abbr: string, name: string, homeAway: "home" | "away", score: string, winner = false) {
  return {
    id,
    homeAway,
    winner,
    score,
    records: [{ name: "overall", summary: "8-7" }],
    linescores: [{ displayValue: "7" }, { displayValue: "10" }],
    team: { id, abbreviation: abbr, displayName: name, shortDisplayName: name.split(" ").at(-1), logo: `https://a.espncdn.com/${abbr}.png`, color: "112233" },
  };
}

export const sampleEvent = {
  id: "1",
  name: "Tampa Bay Buccaneers at Atlanta Falcons",
  shortName: "TB @ ATL",
  date: "2026-12-27T18:00Z",
  week: { number: 16 },
  competitions: [
    {
      venue: { fullName: "Mercedes-Benz Stadium", address: { city: "Atlanta", state: "GA" } },
      broadcast: "CBS",
      status: { type: { state: "post", shortDetail: "Final" } },
      competitors: [team("1", "ATL", "Atlanta Falcons", "home", "20"), team("27", "TB", "Tampa Bay Buccaneers", "away", "24", true)],
      leaders: [
        {
          name: "passingYards",
          displayName: "Passing Leader",
          leaders: [{ displayValue: "212 YDS", athlete: { displayName: "Baker Mayfield", headshot: "https://a.espncdn.com/baker.png", position: { abbreviation: "QB" }, team: { id: "27" } } }],
        },
      ],
    },
  ],
};

const payload = {
  season: { year: 2026 },
  week: { number: 16 },
  events: [sampleEvent],
  leagues: [
    {
      calendar: [
        { label: "Regular Season", value: "2", entries: [{ label: "Week 1", value: "1" }, { label: "Week 16", value: "16" }] },
        { label: "Postseason", value: "3", entries: [{ label: "Super Bowl", value: "4" }] },
        { label: "Off Season", value: "4", entries: [{ label: "Off", value: "1" }] },
      ],
    },
  ],
};

describe("espn nfl client", () => {
  it("monta a URL padrão sem parâmetros", () => {
    expect(buildScoreboardUrl()).toBe("https://site.web.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard");
  });

  it("monta a URL por semana e tipo de temporada", () => {
    expect(buildScoreboardUrl({ seasonType: 2, week: 1 })).toContain("seasontype=2&week=1");
  });

  it("monta a URL por data removendo hífens", () => {
    expect(buildScoreboardUrl({ date: "2026-09-10" })).toContain("dates=20260910");
  });

  it("mapeia um jogo com mandante, visitante e líderes", () => {
    const game = mapGame(sampleEvent);
    expect(game?.home.abbreviation).toBe("ATL");
    expect(game?.away.abbreviation).toBe("TB");
    expect(game?.away.winner).toBe(true);
    expect(game?.state).toBe("post");
    expect(game?.leaders[0]?.athlete).toBe("Baker Mayfield");
    expect(game?.leaders[0]?.category).toBe("Jardas aéreas");
    expect(game?.venue).toBe("Mercedes-Benz Stadium");
  });

  it("ignora evento sem competidores", () => {
    expect(mapGame({ id: "x", competitions: [{ competitors: [] }] })).toBeNull();
    expect(mapGame(null)).toBeNull();
  });

  it("traduz semanas do calendário e ignora a offseason", () => {
    const weeks = mapWeeks(payload);
    expect(weeks.map((w) => w.label)).toEqual(["Semana 1", "Semana 16", "Super Bowl"]);
    expect(weeks[0]?.group).toBe("Temporada regular");
  });

  it("mapeia o placar completo", () => {
    const board = mapScoreboard(payload);
    expect(board.seasonYear).toBe(2026);
    expect(board.week).toBe(16);
    expect(board.games).toHaveLength(1);
  });

  it("rejeita payload inválido", () => {
    expect(() => mapScoreboard(null)).toThrow("Resposta inválida");
  });

  it("busca o placar e lança erro HTTP", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => payload }));
    const board = await fetchScoreboard();
    expect(board.games[0]?.shortName).toBe("TB @ ATL");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({}) }));
    await expect(fetchScoreboard()).rejects.toThrow("HTTP 503");
  });
});
