import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScoreHub",
  description: "SENG315 HW2 Group 5 - dice game score service",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <span className="brand">🎲 ScoreHub</span>
          <Link href="/">Play</Link>
          <Link href="/leaderboard">Leaderboard</Link>
          <Link href="/players">Players</Link>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
