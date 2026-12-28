import type { Game } from "../types/nfl";
import { STATUS_LABEL, formatGameDate } from "../utils/nfl";

export function GameDetail({ game }: { game: Game | null }) {
  if (!game) {
    return (
      <section className="panel detail" aria-labelledby="detail-title">
        <h2 id="detail-title">Líderes da partida</h2>
        <p className="muted">Selecione um jogo para ver líderes, parciais por quarto e local.</p>
      </section>
    );
  }

  const quarters = Math.max(game.home.linescores.length, game.away.linescores.length);

  return (
    <section className="panel detail" aria-labelledby="detail-title">
      <p className="eyebrow">{STATUS_LABEL[game.state]}</p>
      <h2 id="detail-title">{game.shortName}</h2>
      <p className="muted">
        {formatGameDate(game.date)}
        {game.statusDetail ? ` · ${game.statusDetail}` : ""}
      </p>
      <p>
        <strong>
          {game.away.shortName} {game.away.score}
        </strong>{" "}
        ×{" "}
        <strong>
          {game.home.score} {game.home.shortName}
        </strong>
      </p>
      {quarters > 0 && (
        <table className="lines">
          <caption>Parciais por período</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              {Array.from({ length: quarters }, (_, i) => (
                <th scope="col" key={i}>
                  {i + 1}º
                </th>
              ))}
              <th scope="col">Total</th>
            </tr>
          </thead>
          <tbody>
            {[game.away, game.home].map((team) => (
              <tr key={team.id}>
                <th scope="row">{team.abbreviation}</th>
                {Array.from({ length: quarters }, (_, i) => (
                  <td key={i}>{team.linescores[i] ?? "–"}</td>
                ))}
                <td>{team.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <dl className="facts">
        <div>
          <dt>Estádio</dt>
          <dd>{game.venue || "Não informado"}</dd>
        </div>
        <div>
          <dt>Cidade</dt>
          <dd>{game.city || "Não informada"}</dd>
        </div>
        <div>
          <dt>Transmissão</dt>
          <dd>{game.broadcast || "Não informada"}</dd>
        </div>
      </dl>
      <h3>Líderes</h3>
      {game.leaders.length === 0 ? (
        <p className="muted">A ESPN ainda não publicou líderes para esta partida.</p>
      ) : (
        <ul className="leaders">
          {game.leaders.map((leader) => (
            <li key={`${leader.category}-${leader.athlete}`}>
              {leader.headshot ? <img src={leader.headshot} alt="" width={40} height={40} /> : <span className="logo-fallback">NFL</span>}
              <div>
                <strong>{leader.athlete}</strong>
                <span className="muted">
                  {leader.category}
                  {leader.position ? ` · ${leader.position}` : ""}
                </span>
                <span>{leader.displayValue}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
