import type { Game, GameLeader, GameState, Scoreboard, ScoreboardQuery, TeamSide, WeekOption } from "../types/nfl";

export const ESPN_NFL_SCOREBOARD = "https://site.web.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Dict = Record<string, unknown>;

const isDict = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export function buildScoreboardUrl(query: ScoreboardQuery = {}): string {
  const params = new URLSearchParams();
  if (query.date) {
    params.set("dates", query.date.replaceAll("-", ""));
  } else if (query.seasonType && query.week) {
    params.set("seasontype", String(query.seasonType));
    params.set("week", String(query.week));
  }
  const qs = params.toString();
  return qs ? `${ESPN_NFL_SCOREBOARD}?${qs}` : ESPN_NFL_SCOREBOARD;
}

function mapState(value: unknown): GameState {
  const state = str(value);
  if (state === "in" || state === "post") return state;
  return "pre";
}

function mapTeam(raw: unknown): TeamSide | null {
  if (!isDict(raw) || !isDict(raw.team)) return null;
  const team = raw.team;
  const records = arr(raw.records).filter(isDict);
  const overall = records.find((r) => str(r.name) === "overall") ?? records[0];
  const homeAway = str(raw.homeAway) === "away" ? "away" : "home";
  return {
    id: str(team.id) || str(raw.id),
    abbreviation: str(team.abbreviation),
    name: str(team.displayName) || str(team.name),
    shortName: str(team.shortDisplayName) || str(team.name),
    logo: str(team.logo),
    color: str(team.color) || "1d3557",
    score: str(raw.score) || "0",
    winner: raw.winner === true,
    homeAway,
    record: overall ? str(overall.summary) : "",
    linescores: arr(raw.linescores)
      .filter(isDict)
      .map((line) => str(line.displayValue) || str(line.value)),
  };
}

const LEADER_LABELS: Record<string, string> = {
  passingYards: "Jardas aéreas",
  rushingYards: "Jardas terrestres",
  receivingYards: "Jardas recebidas",
  sacks: "Sacks",
  tackles: "Desarmes",
};

function mapLeaders(raw: unknown): GameLeader[] {
  const leaders: GameLeader[] = [];
  for (const group of arr(raw)) {
    if (!isDict(group)) continue;
    const first = arr(group.leaders).find(isDict);
    if (!first || !isDict(first.athlete)) continue;
    const athlete = first.athlete;
    const team = isDict(first.team) ? first.team : isDict(athlete.team) ? athlete.team : {};
    const position = isDict(athlete.position) ? str(athlete.position.abbreviation) : "";
    const key = str(group.name);
    leaders.push({
      category: LEADER_LABELS[key] ?? (str(group.displayName) || key || "Líder"),
      athlete: str(athlete.displayName) || str(athlete.fullName),
      teamId: str(team.id),
      displayValue: str(first.displayValue),
      headshot: str(athlete.headshot),
      position,
    });
  }
  return leaders;
}

export function mapGame(raw: unknown): Game | null {
  if (!isDict(raw)) return null;
  const competition = arr(raw.competitions).find(isDict);
  if (!competition) return null;
  const sides = arr(competition.competitors).map(mapTeam).filter((t): t is TeamSide => t !== null);
  const home = sides.find((s) => s.homeAway === "home") ?? sides[0];
  const away = sides.find((s) => s.homeAway === "away") ?? sides[1];
  if (!home || !away) return null;
  const status = isDict(competition.status) ? competition.status : isDict(raw.status) ? raw.status : {};
  const statusType = isDict(status.type) ? status.type : {};
  const venue = isDict(competition.venue) ? competition.venue : {};
  const address = isDict(venue.address) ? venue.address : {};
  const week = isDict(raw.week) ? num(raw.week.number) : null;
  return {
    id: str(raw.id),
    name: str(raw.name),
    shortName: str(raw.shortName),
    date: str(raw.date) || str(competition.date),
    week,
    state: mapState(statusType.state),
    statusDetail: str(statusType.shortDetail) || str(statusType.detail) || str(statusType.description),
    venue: str(venue.fullName),
    city: [str(address.city), str(address.state)].filter(Boolean).join(", "),
    broadcast: str(competition.broadcast),
    home,
    away,
    leaders: mapLeaders(competition.leaders),
  };
}

const GROUP_PT: Record<string, string> = {
  Preseason: "Pré-temporada",
  "Regular Season": "Temporada regular",
  Postseason: "Playoffs",
};

const ENTRY_PT: Record<string, string> = {
  "Hall of Fame Weekend": "Fim de semana do Hall da Fama",
  "Wild Card": "Wild Card",
  "Divisional Round": "Rodada divisional",
  "Conference Championships": "Finais de conferência",
  "Super Bowl": "Super Bowl",
};

function translateEntry(label: string, group: string): string {
  if (ENTRY_PT[label]) return ENTRY_PT[label];
  const pre = label.match(/^Preseason Week (\d+)$/);
  if (pre) return `Pré-temporada · Semana ${pre[1]}`;
  const reg = label.match(/^Week (\d+)$/);
  if (reg) return `Semana ${reg[1]}`;
  return label || group;
}

export function mapWeeks(payload: unknown): WeekOption[] {
  if (!isDict(payload)) return [];
  const league = arr(payload.leagues).find(isDict);
  if (!league) return [];
  const weeks: WeekOption[] = [];
  for (const block of arr(league.calendar)) {
    if (!isDict(block)) continue;
    const seasonType = Number(str(block.value));
    if (!Number.isFinite(seasonType) || seasonType === 4) continue;
    const group = GROUP_PT[str(block.label)] ?? str(block.label);
    for (const entry of arr(block.entries)) {
      if (!isDict(entry)) continue;
      const week = Number(str(entry.value));
      if (!Number.isFinite(week)) continue;
      weeks.push({
        seasonType,
        week,
        label: translateEntry(str(entry.label), group),
        group,
      });
    }
  }
  return weeks;
}

export function mapScoreboard(payload: unknown): Scoreboard {
  if (!isDict(payload)) throw new ApiError("Resposta inválida da ESPN.", 0);
  const season = isDict(payload.season) ? payload.season : {};
  const week = isDict(payload.week) ? num(payload.week.number) : null;
  return {
    seasonYear: num(season.year),
    week,
    games: arr(payload.events).map(mapGame).filter((g): g is Game => g !== null),
    weeks: mapWeeks(payload),
  };
}

export async function fetchScoreboard(query: ScoreboardQuery = {}, signal?: AbortSignal): Promise<Scoreboard> {
  const response = await fetch(buildScoreboardUrl(query), { signal });
  if (!response.ok) throw new ApiError(`Não foi possível carregar os placares (HTTP ${response.status}).`, response.status);
  const payload: unknown = await response.json();
  return mapScoreboard(payload);
}
