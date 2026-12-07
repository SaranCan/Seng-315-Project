"use client";
import { use, useEffect, useState } from "react";

type Score = { id: number; points: number; mode: number; createdAt: string };
type Player = { id: number; username: string; scores: Score[] };

export default function PlayerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [player, setPlayer] = useState<Player | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/players/${id}`).then(async (res) => {
      const body = await res.json();
      if (!res.ok) setError(body.error.message);
      else setPlayer(body);
    });
  }, [id]);

  if (error) {
    return (
      <div className="card">
        <div className="error-box">{error}</div>
      </div>
    );
  }
  if (!player) return <div className="card">Loading...</div>;
  return (
    <div className="card">
      <h1>{player.username}</h1>
      <h3>Last {player.scores.length} rolls</h3>
      <table className="table">
        <thead>
          <tr><th>When</th><th>Dice</th><th>Points</th></tr>
        </thead>
        <tbody>
          {player.scores.map((s) => (
            <tr key={s.id}>
              <td>{new Date(s.createdAt).toLocaleString()}</td>
              <td>{s.mode}</td>
              <td>{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
