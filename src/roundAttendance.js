export function presentPlayers(players) {
  return players.filter((player) => !player.absent);
}

export function protectedMatch(match) {
  return !match.isBye && (match.status === "done" || match.tableLocked);
}

export function getRoundAttendance(state) {
  const matches = state.matches.filter((match) => match.round === state.currentRound);
  const saved = state.attendanceRound?.round === state.currentRound ? state.attendanceRound : null;
  const first = matches[0];
  const stage = saved?.stage ?? first?.stage ?? "points";
  const isTieBreak = saved?.isTieBreak ?? Boolean(first?.isTieBreak);
  const drawnIds = new Set(matches.flatMap((match) => [match.playerA, match.playerB]));
  const lockedIds = new Set(matches.filter(protectedMatch).flatMap((match) => [match.playerA, match.playerB]));
  const players = state.players.filter((player) =>
    (isTieBreak || stage === "knockout" || (state.tournamentMode === "mixed" && state.phase === "points"))
      ? drawnIds.has(player.id) || saved?.playerIds.includes(player.id)
      : !player.eliminated || drawnIds.has(player.id)
  );

  return { matches, saved, stage, isTieBreak, lockedIds, players };
}

function slotFields({ table, turnName, time, block, globalBlock, blockDurationMinutes }) {
  return { table, turnName, time, block, globalBlock, blockDurationMinutes };
}

// Adjust only the active round. Existing complete tables retain the exact same object and slot.
export function applyRoundAttendance(state, absentIds, { makeId, makeSlots, recalculate }) {
  const { matches, saved, stage, isTieBreak, lockedIds, players } = getRoundAttendance(state);
  if (!state.currentRound || (!matches.length && !saved)) return state;
  const allowedIds = new Set(players.map((player) => player.id));
  const nextPlayers = state.players.map((player) =>
    allowedIds.has(player.id) && !lockedIds.has(player.id)
      ? { ...player, absent: absentIds.has(player.id) }
      : player
  );
  const eligibleIds = new Set(presentPlayers(nextPlayers).filter((player) => allowedIds.has(player.id)).map((player) => player.id));
  const keep = matches.filter((match) => protectedMatch(match) ||
    (!match.isBye && eligibleIds.has(match.playerA) && eligibleIds.has(match.playerB)));
  const keptIds = new Set(keep.flatMap((match) => [match.playerA, match.playerB]));
  const pool = [...new Set([
    ...matches.flatMap((match) => [match.playerA, match.playerB]),
    ...eligibleIds
  ])].filter((id) => eligibleIds.has(id) && !keptIds.has(id));

  const previousRounds = state.matches.filter((match) => match.round !== state.currentRound);
  const played = new Map();
  for (const match of previousRounds) {
    if (!match.playerB) continue;
    if (!played.has(match.playerA)) played.set(match.playerA, new Set());
    if (!played.has(match.playerB)) played.set(match.playerB, new Set());
    played.get(match.playerA).add(match.playerB);
    played.get(match.playerB).add(match.playerA);
  }
  const previousByes = new Set(previousRounds.filter((match) => match.result === "bye").map((match) => match.playerA));
  const existingBye = matches.find((match) => match.isBye && pool.includes(match.playerA));
  let byeId;
  if (pool.length % 2) {
    byeId = existingBye?.playerA ?? [...pool].reverse().find((id) => !previousByes.has(id)) ?? pool.at(-1);
    pool.splice(pool.indexOf(byeId), 1);
  }

  const newMatch = (playerA, playerB, slot) => ({
    ...slot,
    id: makeId(),
    round: state.currentRound,
    playerA,
    playerB,
    isBye: !playerB,
    isTieBreak,
    stage,
    scoreA: playerB ? null : stage === "knockout" || isTieBreak ? 0 : state.pointsBye,
    scoreB: playerB ? null : 0,
    result: playerB ? null : isTieBreak ? "waiting" : "bye",
    status: playerB ? "pending" : "done"
  });
  const slots = saved?.slots ?? matches.map(slotFields);
  const slotKey = (slot) => JSON.stringify(slot.globalBlock != null
    ? [slot.globalBlock, slot.table]
    : [slot.block, slot.turnName, slot.time, slot.table]);
  const occupied = new Set(keep.map(slotKey));
  if (existingBye && byeId === existingBye.playerA) occupied.add(slotKey(existingBye));
  const available = [];
  const originalKeys = new Set();
  for (const slot of [...slots, ...makeSlots(Math.ceil(players.length / 2), previousRounds)]) {
    const key = slotKey(slot);
    if (originalKeys.has(key)) continue;
    originalKeys.add(key);
    if (!occupied.has(key)) available.push(slot);
  }

  const updated = [...keep];
  while (pool.length) {
    const playerA = pool.shift();
    const freshOpponent = pool.findIndex((id) => !played.get(playerA)?.has(id));
    const [playerB] = pool.splice(Math.max(0, freshOpponent), 1);
    updated.push(newMatch(playerA, playerB, available.shift()));
  }
  if (byeId) {
    updated.push(existingBye?.playerA === byeId
      ? existingBye
      : newMatch(byeId, null, available.shift()));
  }

  updated.sort((a, b) => (a.block || 1) - (b.block || 1) ||
    (a.time || "").localeCompare(b.time || "") || (a.table || 0) - (b.table || 0));
  const nextMatches = [...previousRounds, ...updated];
  return {
    ...state,
    attendanceRound: {
      round: state.currentRound,
      stage,
      isTieBreak,
      playerIds: players.map((player) => player.id),
      slots: [...slots, ...updated.filter((match) => !slots.some((slot) => slotKey(slot) === slotKey(match))).map(slotFields)]
    },
    matches: nextMatches,
    players: recalculate(nextPlayers, nextMatches, state)
  };
}

export function toggleTableLock(state, matchId) {
  return {
    ...state,
    matches: state.matches.map((match) =>
      match.id === matchId && match.round === state.currentRound && !match.isBye && match.status === "pending"
        ? { ...match, tableLocked: !match.tableLocked }
        : match
    )
  };
}
