"use client";
import { useEffect, useState } from "react";

type Player = { id: number; username: string; createdAt: string };

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setPlayers(await (await fetch("/api/players")).json());
  }
  useEffect(() => {
    load();
  }, []);

  async function register(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(`${body.error.code}: ${body.error.message}`);
      return;
    }
    setUsername("");
    load();
  }

  return (
    <div className="card">
      <h1>Players</h1>
      <form onSubmit={register}>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="new username"
        />{" "}
        <button className="btn" type="submit">Register</button>
      </form>
      {error && <div className="error-box">{error}</div>}
      <table className="table">
        <thead>
          <tr><th>Player</th><th>Joined</th></tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <tr key={p.id}>
              <td><a href={`/players/${p.id}`}>{p.username}</a></td>
              <td>{new Date(p.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
