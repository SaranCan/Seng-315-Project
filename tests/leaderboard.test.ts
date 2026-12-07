import { test } from "node:test";
import assert from "node:assert";
import { compareRows, type Row } from "../lib/leaderboard";

const row = (username: string, best: number, rolls: number): Row => ({ playerId: 0, username, best, rolls });

test("score desc: higher best first", () => {
  const rows = [row("a", 10, 5), row("b", 15, 5)];
  rows.sort(compareRows("score", "desc"));
  assert.deepEqual(rows.map((r) => r.username), ["b", "a"]);
});

test("score tie: fewer rolls ranks higher", () => {
  const rows = [row("a", 12, 9), row("b", 12, 3)];
  rows.sort(compareRows("score", "desc"));
  assert.deepEqual(rows.map((r) => r.username), ["b", "a"]);
});

test("score and rolls tie: alphabetical", () => {
  const rows = [row("zeynep", 12, 4), row("ali", 12, 4)];
  rows.sort(compareRows("score", "desc"));
  assert.deepEqual(rows.map((r) => r.username), ["ali", "zeynep"]);
});

test("score asc flips only the primary key", () => {
  const rows = [row("a", 15, 5), row("b", 10, 9), row("c", 10, 2)];
  rows.sort(compareRows("score", "asc"));
  // lowest best first; the tie on 10 is still broken by fewer rolls first
  assert.deepEqual(rows.map((r) => r.username), ["c", "b", "a"]);
});

test("rolls desc: most rolls first, tie -> higher best, then alphabetical", () => {
  const rows = [row("a", 8, 7), row("b", 16, 7), row("c", 16, 7), row("d", 5, 9)];
  rows.sort(compareRows("rolls", "desc"));
  assert.deepEqual(rows.map((r) => r.username), ["d", "b", "c", "a"]);
});

test("rolls asc: fewest rolls first, same fixed tie-breakers", () => {
  const rows = [row("a", 8, 7), row("b", 16, 2), row("c", 18, 2)];
  rows.sort(compareRows("rolls", "asc"));
  assert.deepEqual(rows.map((r) => r.username), ["c", "b", "a"]);
});
