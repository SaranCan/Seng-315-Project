import { prisma } from "./prisma";

export type Row = { playerId: number; username: string; best: number; rolls: number };

// Ordering rules (FR4 in the design doc):
//   sort=score -> best score is the primary key (direction flips with `order`),
//                 ties: fewer rolls ranks higher, then alphabetical username.
//   sort=rolls -> roll count is the primary key (direction flips with `order`),
//                 ties: higher best score, then alphabetical username.
// `order` flips ONLY the primary key; tie-breakers always stay the same.
export function compareRows(sort: "score" | "rolls", order: "desc" | "asc") {
  const dir = order === "desc" ? -1 : 1; // -1 means bigger value sorts first
  return (a: Row, b: Row): number => {
    if (sort === "score") {
      if (a.best !== b.best) return (a.best - b.best) * dir;
      if (a.rolls !== b.rolls) return a.rolls - b.rolls;
    } else {
      if (a.rolls !== b.rolls) return (a.rolls - b.rolls) * dir;
      if (a.best !== b.best) return b.best - a.best;
    }
    return a.username.localeCompare(b.username);
  };
}

export async function getLeaderboard(
  mode: number,
  sort: "score" | "rolls",
  order: "desc" | "asc",
  limit: number
) {
  // aggregate per player: best score and number of rolls in this mode
  const groups = await prisma.score.groupBy({
    by: ["playerId"],
    where: { mode },
    _max: { points: true },
    _count: { _all: true },
  });
  const players = await prisma.player.findMany({
    where: { id: { in: groups.map((g) => g.playerId) } },
    select: { id: true, username: true },
  });
  const byId = new Map(players.map((p) => [p.id, p.username]));
  const rows: Row[] = groups.map((g) => ({
    playerId: g.playerId,
    username: byId.get(g.playerId) ?? "?",
    best: g._max.points ?? 0,
    rolls: g._count._all,
  }));
  rows.sort(compareRows(sort, order));
  return rows.slice(0, limit).map((r, i) => ({ rank: i + 1, ...r }));
}
