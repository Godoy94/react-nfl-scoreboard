import { describe, expect, it } from "vitest";
import type { Game } from "../types/nfl";
import { countByState, filterGames, formatGameDate, gameInvolvesFavorite, isStringArray, toggleFavorite, uniqueTeams } from "./nfl";

function game(partial: Partial<Game> & { id: string; homeAbbr: string; awayAbbr: string; state: Game["state"] }): Game {
  const side = (abbr: string, homeAway: "home" | "away") => ({
    id: abbr,
    abbreviation: abbr,
    name: abbr === "ATL" ? "Atlanta Falcons" : abbr === "TB" ? "Tampa Bay Buccaneers" : `${abbr} Team`,
    shortName: abbr,
    logo: "",
    color: "000",
    score: "10",
    winner: false,
    homeAway,
    record: "1-1",
    linescores: [],
  });
  return {
    id: partial.id,
    name: `${partial.awayAbbr} at ${partial.homeAbbr}`,
    shortName: `${partial.awayAbbr} @ ${partial.homeAbbr}`,
    date: "2026-12-27T18:00Z",
    week: 16,
    state: partial.state,
    statusDetail: "",
    venue: partial.venue ?? "Estádio",
    city: "Atlanta, GA",
    broadcast: "CBS",
    home: side(partial.homeAbbr, "home"),
    away: side(partial.awayAbbr, "away"),
    leaders: [],
  };
}

const games = [
  game({ id: "1", homeAbbr: "ATL", awayAbbr: "TB", state: "post" }),
  game({ id: "2", homeAbbr: "GB", awayAbbr: "CHI", state: "pre", venue: "Lambeau Field" }),
  game({ id: "3", homeAbbr: "KC", awayAbbr: "BUF", state: "in" }),
];

describe("nfl utils", () => {
  it("valida lista de strings", () => {
    expect(isStringArray(["ATL"])).toBe(true);
    expect(isStringArray([1])).toBe(false);
  });

  it("filtra por busca sem acento", () => {
    expect(filterGames(games, { query: "falcons", status: "todos", favoritesOnly: false, favorites: [] })).toHaveLength(1);
    expect(filterGames(games, { query: "lambeau", status: "todos", favoritesOnly: false, favorites: [] })[0]?.id).toBe("2");
  });

  it("filtra por status", () => {
    expect(filterGames(games, { query: "", status: "in", favoritesOnly: false, favorites: [] }).map((g) => g.id)).toEqual(["3"]);
  });

  it("filtra somente favoritos", () => {
    expect(filterGames(games, { query: "", status: "todos", favoritesOnly: true, favorites: ["GB"] }).map((g) => g.id)).toEqual(["2"]);
    expect(gameInvolvesFavorite(games[0]!, ["TB"])).toBe(true);
  });

  it("alterna favoritos", () => {
    expect(toggleFavorite([], "ATL")).toEqual(["ATL"]);
    expect(toggleFavorite(["ATL"], "ATL")).toEqual([]);
  });

  it("conta estados e lista times únicos", () => {
    expect(countByState(games)).toEqual({ pre: 1, in: 1, post: 1 });
    expect(uniqueTeams(games)).toHaveLength(6);
  });

  it("formata data inválida", () => {
    expect(formatGameDate("nope")).toBe("Data a definir");
    expect(formatGameDate("2026-12-27T18:00Z")).toMatch(/dez/i);
  });
});
