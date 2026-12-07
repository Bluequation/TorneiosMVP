import assert from "node:assert/strict";
import test from "node:test";
import { applyRoundAttendance, presentPlayers, toggleTableLock } from "../src/roundAttendance.js";

const fixture = (count = 8, stage = "points") => {
  const slots = Array.from({ length: Math.ceil(count / 2) }, (_, i) => ({
    table: i % 2 + 1, block: Math.floor(i / 2) + 1, time: i < 2 ? "09:00" : "09:20"
  }));
  const players = Array.from({ length: count }, (_, i) => ({ id: i + 1 }));
  const matches = slots.map((slot, i) => ({
    ...slot, id: i, round: 2, stage, playerA: i * 2 + 1, playerB: players[i * 2 + 1]?.id ?? null,
    isBye: !players[i * 2 + 1], status: players[i * 2 + 1] ? "pending" : "done",
    result: players[i * 2 + 1] ? null : "bye"
  }));
  let id = 100;
  const apply = (state, ...absent) => applyRoundAttendance(state, new Set(absent), {
    makeId: () => ++id,
    makeSlots: () => slots,
    recalculate: (roster) => roster
  });
  return { state: { players, matches, currentRound: 2, pointsBye: 2 }, apply };
};

test("two affected tables are combined without moving healthy or completed tables", () => {
  const { state, apply } = fixture();
  state.matches[3] = { ...state.matches[3], status: "done", result: "A", scoreA: 3 };
  const history = { id: "old", round: 1, playerA: 1, playerB: 8 };
  state.matches.unshift(history);
  const next = apply(state, 2, 4, 8);
  assert.equal(next.matches[0], history);
  assert.equal(next.matches[2], state.matches[3]);
  assert.equal(next.matches[3], state.matches[4]);
  assert.deepEqual([next.matches[1].playerA, next.matches[1].playerB], [1, 3]);
  assert.deepEqual([next.matches[1].table, next.matches[1].block, next.matches[1].time], [1, 1, "09:00"]);
  assert.deepEqual(presentPlayers(next.players).map((p) => p.id), [1, 3, 5, 6, 7, 8]);
});

test("an odd present roster gets one bye; a late arrival fills it without touching healthy tables", () => {
  const { state, apply } = fixture(4);
  const first = apply(state, 2);
  assert.equal(first.matches.find((m) => m.isBye).playerA, 1);
  const late = apply(JSON.parse(JSON.stringify(first)));
  assert.deepEqual(late.matches.map((m) => [m.playerA, m.playerB]), [[1, 2], [3, 4]]);
  assert.equal(late.matches[1].id, first.matches.find((m) => !m.isBye).id);
});

test("attendance can recover the knockout draw when everybody was marked absent", () => {
  const { state, apply } = fixture(4, "knockout");
  const empty = apply(state, 1, 2, 3, 4);
  assert.equal(empty.matches.length, 0);
  const restored = apply(empty, 3, 4);
  assert.deepEqual(restored.matches.map((m) => [m.stage, m.playerA, m.playerB]), [["knockout", 1, 2]]);
});

test("fixing a pending table protects it until explicitly unlocked", () => {
  const { state, apply } = fixture(4);
  const fixed = toggleTableLock(state, 0);
  assert.equal(apply(fixed, 1).matches[0], fixed.matches[0]);
  const unlocked = apply(toggleTableLock(fixed, 0), 1);
  assert.equal(unlocked.players[0].absent, true);
  assert.equal(unlocked.matches.find((m) => m.isBye).playerA, 2);
});

test("replacing an automatic bye removes its old scoring entry", () => {
  const { state, apply } = fixture(5);
  const adjusted = apply(state, 2);
  assert.equal(adjusted.matches.some((match) => match.isBye), false);
  assert.equal(adjusted.matches[1], state.matches[1]);
  assert.equal(adjusted.matches.find((match) => match.playerA === 1).playerB, 5);
});

test("knockout byes advance without awarding points", () => {
  const { state, apply } = fixture(4, "knockout");
  const bye = apply(state, 2).matches.find((match) => match.isBye);
  assert.equal(bye.stage, "knockout");
  assert.equal(bye.scoreA, 0);
  assert.equal(bye.status, "done");
});
