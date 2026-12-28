import type { Game, TeamSide } from "../types/nfl";
import { STATUS_LABEL, formatGameDate } from "../utils/nfl";

function TeamRow({ team, favorite, onToggleFavorite }: { team: TeamSide; favorite: boolean; onToggleFavorite: (abbr: string) => void }) {
  return (
    <div className={`team-row${team.winner ? " is-winner" : ""}`}>
      {team.logo ? <img src={team.logo} alt="" width={36} height={36} /> : <span className="logo-fallback">{team.abbreviation}</span>}
      <div className="team-meta">
        <strong>{team.shortName}</strong>
        <span className="muted">
          {team.abbreviation}
          {team.record ? ` · ${team.record}` : ""}
          {team.homeAway === "home" ? " · casa" : " · fora"}
        </span>
      </div>
      <span className="score" aria-label={`Placar de ${team.name}: ${team.score}`}>
        {team.score}
      </span>
      <button
        type="button"
        className={`star${favorite ? " is-on" : ""}`}
        aria-pressed={favorite}
        aria-label={favorite ? `Remover ${team.name} dos favoritos` : `Favoritar ${team.name}`}
        onClick={() => onToggleFavorite(team.abbreviation)}
      >
        {favorite ? "★" : "☆"}
      </button>
    </div>
  );
}

export function GameCard({
  game,
  favorites,
  selected,
  onSelect,
  onToggleFavorite,
}: {
  game: Game;
  favorites: string[];
  selected: boolean;
  onSelect: (id: string) => void;
  onToggleFavorite: (abbr: string) => void;
}) {
  return (
    <article className={`game-card${selected ? " is-selected" : ""}`}>
      <header className="game-head">
        <span className={`pill pill-${game.state}`}>{STATUS_LABEL[game.state]}</span>
        <time dateTime={game.date}>{formatGameDate(game.date)}</time>
      </header>
      <TeamRow team={game.away} favorite={favorites.includes(game.away.abbreviation)} onToggleFavorite={onToggleFavorite} />
      <TeamRow team={game.home} favorite={favorites.includes(game.home.abbreviation)} onToggleFavorite={onToggleFavorite} />
      <footer className="game-foot">
        <span className="muted">{[game.venue, game.broadcast].filter(Boolean).join(" · ") || game.statusDetail}</span>
        <button type="button" className="btn btn-small" onClick={() => onSelect(game.id)} aria-pressed={selected}>
          {selected ? "Detalhes abertos" : "Ver líderes"}
        </button>
      </footer>
    </article>
  );
}
