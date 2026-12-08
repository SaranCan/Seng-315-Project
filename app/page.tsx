"use client";
import { useEffect, useState } from "react";

type Player = { id: number; username: string };
type Message = { kind: "ok" | "error"; text: string };

export default function PlayPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [playerId, setPlayerId] = useState<number | null>(null);
  const [mode, setMode] = useState(3);
  const [dice, setDice] = useState<number[]>([]);
  const [message, setMessage] = useState<Message | null>(null);
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    fetch("/api/players")
      .then((res) => res.json())
      .then((list: Player[]) => {
        setPlayers(list);
        if (list.length > 0) setPlayerId(list[0].id);
      });
  }, []);

  async function roll() {
    if (playerId === null) {
      setMessage({ kind: "error", text: "Register a player first (Players page)." });
      return;
    }
    setRolling(true);
    setMessage(null);
    const values = Array.from({ length: mode }, () => 1 + Math.floor(Math.random() * 6));
    setDice(values);
    const points = values.reduce((a, b) => a + b, 0);
    const res = await fetch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId, mode, points }),
    });
    const body = await res.json();
    if (res.status === 202) {
      setMessage({
        kind: "ok",
        text: `You rolled ${points}! Queued as event ${body.eventId} - check the leaderboard in a moment.`,
      });
    } else {
      setMessage({ kind: "error", text: `${body.error.code}: ${body.error.message}` });
    }
    setRolling(false);
  }

  const total = dice.reduce((a, b) => a + b, 0);

  return (
    <div className="card">
      <h1>Roll the dice</h1>
      <p>
        <label>
          Player:{" "}
          <select value={playerId ?? ""} onChange={(e) => setPlayerId(Number(e.target.value))}>
            {players.map((p) => (
              <option key={p.id} value={p.id}>{p.username}</option>
            ))}
          </select>
        </label>{" "}
        <label>
          Dice:{" "}
          <select value={mode} onChange={(e) => { setMode(Number(e.target.value)); setDice([]); }}>
            <option value={1}>1 die</option>
            <option value={2}>2 dice</option>
            <option value={3}>3 dice</option>
          </select>
        </label>{" "}
        <button className="btn" onClick={roll} disabled={rolling}>Roll!</button>
      </p>
      <p>
        {dice.map((value, i) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img key={i} className="dice-img" src={`/dice/dice-${value}.svg`} alt={`die showing ${value}`} />
        ))}
        {dice.length > 0 && <strong style={{ fontSize: 24, marginLeft: 8 }}>= {total}</strong>}
      </p>
      {message && <div className={message.kind === "ok" ? "ok-box" : "error-box"}>{message.text}</div>}
      <p className="hint">
        Your roll is sent to the REST API, queued on a Redis Stream, and saved to the database by a
        separate worker - the leaderboard updates a moment later.
      </p>
    </div>
  );
}
