export type GameState = "pre" | "in" | "post";

export interface TeamSide {
  id: string;
  abbreviation: string;
  name: string;
  shortName: string;
  logo: string;
  color: string;
  score: string;
  winner: boolean;
  homeAway: "home" | "away";
  record: string;
  linescores: string[];
}

export interface GameLeader {
  category: string;
  athlete: string;
  teamId: string;
  displayValue: string;
  headshot: string;
  position: string;
}

export interface Game {
  id: string;
  name: string;
  shortName: string;
  date: string;
  week: number | null;
  state: GameState;
  statusDetail: string;
  venue: string;
  city: string;
  broadcast: string;
  home: TeamSide;
  away: TeamSide;
  leaders: GameLeader[];
}

export interface WeekOption {
  seasonType: number;
  week: number;
  label: string;
  group: string;
}

export interface Scoreboard {
  seasonYear: number | null;
  week: number | null;
  games: Game[];
  weeks: WeekOption[];
}

export type StatusFilter = "todos" | GameState;

export interface ScoreboardQuery {
  seasonType?: number;
  week?: number;
  date?: string;
}
