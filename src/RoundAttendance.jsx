import React, { useState } from "react";
import { getRoundAttendance } from "./roundAttendance.js";

export default function RoundAttendance({ state, onApply }) {
  const [draft, setDraft] = useState(null);
  const { players, lockedIds } = getRoundAttendance(state);
  const absentCount = players.filter((player) =>
    !lockedIds.has(player.id) && (draft === null ? player.absent : draft.has(player.id))
  ).length;

  return (
    <section className="round-attendance">
      <div className="section-head">
        <div>
          <h3>Chamada da rodada</h3>
          <p className="hint attendance-count" aria-live="polite">
            <span className="attendance-present">{players.length - absentCount} presentes</span>
            {" · "}
            <span className={absentCount ? "attendance-absent" : undefined}>{absentCount} faltaram</span>
          </p>
        </div>
        {draft === null && (
          <button type="button" className="ghost" onClick={() => setDraft(new Set(players.filter((player) => player.absent).map((player) => player.id)))}>
            Registrar presença
          </button>
        )}
      </div>
      {draft !== null && (
        <>
          <p className="hint">Desmarque quem faltou. Mesas com os dois jogadores presentes ficam onde estão. Mesas fixadas e resultados lançados não mudam. Quem faltar fica fora dos próximos sorteios. Em eliminatórias e desempates, corrija a chamada antes de avançar a rodada.</p>
          <div className="attendance-roster">
            {[...players].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")).map((player) => {
              const locked = lockedIds.has(player.id);
              const present = locked || !draft.has(player.id);
              return (
                <label key={player.id} className={`attendance-player ${present ? "attendance-present" : "attendance-absent"}`}>
                  <input type="checkbox" checked={present} disabled={locked} onChange={(event) => {
                    const next = new Set(draft);
                    if (event.target.checked) next.delete(player.id);
                    else next.add(player.id);
                    setDraft(next);
                  }} />
                  <span>{player.name}</span>
                  <small title={locked ? "Esta presença não pode ser alterada porque a mesa está protegida" : undefined}>
                    {locked ? "Presente · mesa protegida" : present ? "Presente" : "Faltou"}
                  </small>
                </label>
              );
            })}
          </div>
          <div className="attendance-actions">
            <button type="button" className="primary" onClick={() => {
              onApply(draft);
              setDraft(null);
            }}>Aplicar e reorganizar mesas</button>
            <button type="button" className="ghost" onClick={() => setDraft(null)}>Cancelar</button>
          </div>
        </>
      )}
    </section>
  );
}
