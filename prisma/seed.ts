import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

// Demo data so the leaderboard and screenshots are not empty:
// 5 players, 4 rolls each, spread over the three modes.
async function main() {
  const names = ["alice", "bora", "cem", "deniz", "eylul"];
  const players = [];
  for (const username of names) {
    players.push(
      await prisma.player.upsert({ where: { username }, update: {}, create: { username } })
    );
  }
  let count = 0;
  for (const player of players) {
    for (let i = 0; i < 4; i++) {
      const mode = (i % 3) + 1;
      const points = mode + Math.floor(Math.random() * (mode * 5 + 1)); // mode .. mode*6
      await prisma.score.upsert({
        where: { eventId: `seed-${player.username}-${i}` },
        update: {},
        create: { eventId: `seed-${player.username}-${i}`, playerId: player.id, mode, points },
      });
      count++;
    }
  }
  console.log(`seeded ${players.length} players and ${count} scores`);
}

main().finally(() => prisma.$disconnect());
