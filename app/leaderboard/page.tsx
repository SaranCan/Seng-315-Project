"use client";
import { useEffect, useState } from "react";

type Row = { rank: number; playerId: number; username: string; best: number; rolls: number };
type Sort = "score" | "rolls";
type Order = "desc" | "asc";

export default function LeaderboardPage() {
  const [mode, setMode] = useState(1);
  const [sort, setSort] = useState<Sort>("score");
  const [order, setOrder] = useState<Order>("desc");
  const [rows, setRows] = useState<Row[]>([]);
  const [newIds, setNewIds] = useState<Set<number>>(new Set());

  function clickHeader(column: Sort) {
    if (sort === column) {
      setOrder(order === "desc" ? "asc" : "desc"); // same column: toggle direction
    } else {
      setSort(column);
      setOrder("desc"); // new column: start descending
    }
  }

  useEffect(() => {
    let stopped = false;
    async function load() {
      const res = await fetch(`/api/leaderboard?mode=${mode}&sort=${sort}&order=${order}&limit=10`);
      if (!res.ok || stopped) return;
      const fresh: Row[] = await res.json();
      setRows((old) => {
        const oldIds = new Set(old.map((r) => r.playerId));
        setNewIds(new Set(fresh.filter((r) => !oldIds.has(r.playerId)).map((r) => r.playerId)));
        return fresh;
      });
    }
    load();
    const timer = setInterval(load, 2000); // poll so async updates show up on their own
    return () => { stopped = true; clearInterval(timer); };
  }, [mode, sort, order]);

  const arrow = (column: Sort) => (sort === column ? (order === "desc" ? " ▼" : " ▲") : "");

  return (
    <div className="card">
      <h1>Leaderboard</h1>
      <div className="tabs">
        {[1, 2, 3].map((m) => (
          <button key={m} className={`tab ${mode === m ? "tab-active" : ""}`} onClick={() => setMode(m)}>
            {m} {m === 1 ? "die" : "dice"}
          </button>
        ))}
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>#</th>
            <th>Player</th>
            <th className="sortable" onClick={() => clickHeader("score")} title="click to sort">
              Best score{arrow("score")}
            </th>
            <th className="sortable" onClick={() => clickHeader("rolls")} title="click to sort">
              Rolls{arrow("rolls")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.playerId} className={newIds.has(r.playerId) ? "row-new" : ""}>
              <td>{r.rank}</td>
              <td><a href={`/players/${r.playerId}`}>{r.username}</a></td>
              <td>{r.best}</td>
              <td>{r.rolls}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={4}>No scores yet for this mode - go roll!</td></tr>
          )}
        </tbody>
      </table>
      <p className="hint">
        Ties: same best score → fewer rolls ranks higher → then alphabetical. Updates every 2 s.
      </p>
    </div>
  );
}
