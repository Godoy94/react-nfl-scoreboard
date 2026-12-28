import { useMemo, useState } from "react";
import { FavoritesPanel } from "./components/FavoritesPanel";
import { GameCard } from "./components/GameCard";
import { GameDetail } from "./components/GameDetail";
import { EmptyState, ErrorState, LoadingState } from "./components/StatusViews";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useScoreboard } from "./hooks/useScoreboard";
import type { ScoreboardQuery, StatusFilter, WeekOption } from "./types/nfl";
import { countByState, filterGames, isStringArray, toggleFavorite } from "./utils/nfl";

export function App() {
  const [seasonType, setSeasonType] = useState<number | "atual">("atual");
  const [week, setWeek] = useState<number | "">("");
  const [date, setDate] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("todos");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [favorites, setFavorites] = useLocalStorage<string[]>("nfl-scoreboard:favorites", [], isStringArray);
  const [knownWeeks, setKnownWeeks] = useState<WeekOption[]>([]);

  const request = useMemo<ScoreboardQuery>(() => {
    if (date) return { date };
    if (seasonType !== "atual" && week !== "") return { seasonType, week };
    return {};
  }, [date, seasonType, week]);

  const { state, retry } = useScoreboard(request);
  const data = state.status === "ready" ? state.data : null;

  if (data && data.weeks.length > 0 && knownWeeks.length === 0) {
    setKnownWeeks(data.weeks);
  }

  const games = useMemo(() => data?.games ?? [], [data]);
  const visible = useMemo(
    () => filterGames(games, { query, status, favoritesOnly, favorites }),
    [games, query, status, favoritesOnly, favorites],
  );
  const counts = countByState(games);
  const selected = games.find((game) => game.id === selectedId) ?? visible[0] ?? null;
  const weeks = knownWeeks.length > 0 ? knownWeeks : (data?.weeks ?? []);
  const groups = [...new Set(weeks.map((item) => item.group))];

  const onWeekChange = (value: string) => {
    setDate("");
    if (!value) {
      setSeasonType("atual");
      setWeek("");
      return;
    }
    const [type, weekNumber] = value.split(":").map(Number);
    setSeasonType(type);
    setWeek(weekNumber);
  };

  const weekValue = seasonType !== "atual" && week !== "" && !date ? `${seasonType}:${week}` : "";

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfólio · React + ESPN</p>
          <h1>NFL Scoreboard</h1>
          <p className="lead">Placares da NFL por semana ou data, com filtro de status, líderes da partida e franquias favoritas.</p>
        </div>
        <a className="hero-link" href="https://www.espn.com/nfl/scoreboard" target="_blank" rel="noreferrer">
          Dados: ESPN ↗
        </a>
      </header>

      <section className="panel filters" aria-label="Filtros do placar">
        <div className="field">
          <label htmlFor="week">Semana</label>
          <select id="week" value={weekValue} onChange={(event) => onWeekChange(event.target.value)}>
            <option value="">Semana atual</option>
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {weeks
                  .filter((item) => item.group === group)
                  .map((item) => (
                    <option key={`${item.seasonType}-${item.week}`} value={`${item.seasonType}:${item.week}`}>
                      {item.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="date">Data</label>
          <input
            id="date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setSeasonType("atual");
              setWeek("");
            }}
          />
        </div>
        <div className="field field-grow">
          <label htmlFor="search">Buscar time ou estádio</label>
          <input id="search" type="search" value={query} placeholder="Ex.: Falcons, ATL, Lambeau" onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="status">Status</label>
          <select id="status" value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="todos">Todos</option>
            <option value="pre">Agendados</option>
            <option value="in">Ao vivo</option>
            <option value="post">Encerrados</option>
          </select>
        </div>
        <label className="checkbox">
          <input type="checkbox" checked={favoritesOnly} onChange={(event) => setFavoritesOnly(event.target.checked)} />
          Só favoritos
        </label>
      </section>

      {data && (
        <p className="summary" aria-live="polite">
          {data.seasonYear ? `Temporada ${data.seasonYear}` : "Temporada"}
          {data.week ? ` · semana ${data.week}` : ""} · {visible.length} de {games.length} jogos · {counts.post} encerrados · {counts.in} ao vivo · {counts.pre} agendados
        </p>
      )}

      <main className="layout">
        <section aria-labelledby="games-title">
          <div className="panel-head">
            <h2 id="games-title">Jogos</h2>
          </div>
          {state.status === "loading" ? (
            <LoadingState label="Carregando placares da NFL…" />
          ) : state.status === "error" ? (
            <ErrorState message={state.message} onRetry={retry} />
          ) : games.length === 0 ? (
            <EmptyState title="Nenhum jogo nesta semana ou data" description="Escolha outra semana ou outra data no calendário." />
          ) : visible.length === 0 ? (
            <EmptyState
              title={favoritesOnly && favorites.length === 0 ? "Você ainda não favoritou nenhuma franquia" : "Nenhum jogo corresponde aos filtros"}
              description="Ajuste a busca, o status ou a lista de favoritos."
            />
          ) : (
            <div className="game-grid">
              {visible.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  favorites={favorites}
                  selected={selected?.id === game.id}
                  onSelect={setSelectedId}
                  onToggleFavorite={(abbr) => setFavorites((list) => toggleFavorite(list, abbr))}
                />
              ))}
            </div>
          )}
        </section>
        <aside className="side">
          <GameDetail game={state.status === "ready" ? selected : null} />
          <FavoritesPanel
            favorites={favorites}
            games={games}
            onRemove={(abbr) => setFavorites((list) => list.filter((item) => item !== abbr))}
            onClear={() => setFavorites([])}
          />
        </aside>
      </main>

      <footer className="footer muted">
        Dados públicos da <a href="https://site.web.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard">ESPN NFL Scoreboard</a>, sem chave de API. NFL é marca da National Football League.
      </footer>
    </div>
  );
}
