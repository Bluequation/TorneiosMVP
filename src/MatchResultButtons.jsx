import { Equal, Trophy } from "lucide-react";

export default function MatchResultButtons({ match, players, allowDraw, onResult }) {
  const done = match.status === "done";
  const canDraw = allowDraw && !match.isTieBreak && match.stage !== "knockout";

  function winnerButton(side, playerId) {
    const name = players.find((player) => player.id === playerId)?.name ?? `Jogador ${side}`;
    const won = done && match.result === side;
    const label = won ? `Vencedor: ${name}` : done ? name : `Registrar vitória de ${name}`;

    return (
      <button
        type="button"
        className={`match-result-${side.toLowerCase()} ${won ? "winner-button" : done ? "loser-button" : ""}`}
        aria-label={label}
        title={label}
        data-sound-handled="true"
        disabled={done}
        onClick={() => onResult(match.id, side)}
      >
        <Trophy size={18} aria-hidden="true" />
        <span>{name}</span>
      </button>
    );
  }

  return (
    <div className="result-buttons match-result-buttons" role="group" aria-label="Resultado da partida">
      {winnerButton("A", match.playerA)}
      {canDraw && (
        <button
          type="button"
          className={`match-result-draw ${done ? match.result === "draw" ? "draw-button" : "loser-button" : ""}`}
          title="Empate"
          data-sound-handled="true"
          disabled={done}
          onClick={() => onResult(match.id, "draw")}
        >
          <Equal size={17} aria-hidden="true" />
          <span>Empate</span>
        </button>
      )}
      {winnerButton("B", match.playerB)}
    </div>
  );
}
