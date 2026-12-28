import type { Game } from "../types/nfl";

export function FavoritesPanel({
  favorites,
  games,
  onRemove,
  onClear,
}: {
  favorites: string[];
  games: Game[];
  onRemove: (abbr: string) => void;
  onClear: () => void;
}) {
  const names = new Map<string, string>();
  for (const game of games) {
    names.set(game.home.abbreviation, game.home.name);
    names.set(game.away.abbreviation, game.away.name);
  }

  return (
    <section className="panel" aria-labelledby="fav-title">
      <div className="panel-head">
        <h2 id="fav-title">Franquias favoritas</h2>
        {favorites.length > 0 && (
          <button type="button" className="btn btn-small btn-ghost" onClick={onClear}>
            Limpar
          </button>
        )}
      </div>
      {favorites.length === 0 ? (
        <p className="muted">Toque na estrela de um time para acompanhar a franquia. A lista fica salva neste navegador.</p>
      ) : (
        <ul className="fav-list">
          {favorites.map((abbr) => (
            <li key={abbr}>
              <span>
                <strong>{abbr}</strong> {names.get(abbr) ?? ""}
              </span>
              <button type="button" className="btn btn-small" onClick={() => onRemove(abbr)} aria-label={`Remover ${abbr} dos favoritos`}>
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
