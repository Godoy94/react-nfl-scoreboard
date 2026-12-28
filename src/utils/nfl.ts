import type { Game, GameState, StatusFilter, TeamSide } from "../types/nfl";

export const STATUS_LABEL: Record<GameState, string> = {
  pre: "Agendado",
  in: "Ao vivo",
  post: "Encerrado",
};

export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function gameInvolvesFavorite(game: Game, favorites: string[]): boolean {
  return favorites.includes(game.home.abbreviation) || favorites.includes(game.away.abbreviation);
}

export function filterGames(
  games: Game[],
  options: { query: string; status: StatusFilter; favoritesOnly: boolean; favorites: string[] },
): Game[] {
  const query = normalize(options.query);
  return games.filter((game) => {
    if (options.status !== "todos" && game.state !== options.status) return false;
    if (options.favoritesOnly && !gameInvolvesFavorite(game, options.favorites)) return false;
    if (!query) return true;
    const haystack = normalize(
      [game.name, game.shortName, game.home.name, game.away.name, game.home.abbreviation, game.away.abbreviation, game.venue, game.city].join(" "),
    );
    return haystack.includes(query);
  });
}

export function formatGameDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Data a definir";
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

export function uniqueTeams(games: Game[]): TeamSide[] {
  const map = new Map<string, TeamSide>();
  for (const game of games) {
    map.set(game.home.abbreviation, game.home);
    map.set(game.away.abbreviation, game.away);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function countByState(games: Game[]): Record<GameState, number> {
  return games.reduce(
    (acc, game) => {
      acc[game.state] += 1;
      return acc;
    },
    { pre: 0, in: 0, post: 0 },
  );
}

export function toggleFavorite(list: string[], abbreviation: string): string[] {
  return list.includes(abbreviation) ? list.filter((item) => item !== abbreviation) : [...list, abbreviation];
}
