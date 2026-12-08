import Redis from "ioredis";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// Messaging layer integration test. Run it with the worker running in
// another terminal:
//   npm run worker        (terminal 1)
//   npm run test:worker   (terminal 2)
// It queues a score event directly onto the stream and then waits for the
// worker to persist it to the database.

async function main() {
  const redis = new Redis(process.env.REDIS_URL as string);
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });
  const player = await prisma.player.findFirstOrThrow();
  const eventId = await redis.xadd(
    "score-events", "*",
    "playerId", String(player.id),
    "mode", "2",
    "points", "11",
    "submittedAt", new Date().toISOString()
  );
  console.log(`queued test event ${eventId} for player '${player.username}'`);
  for (let i = 0; i < 20; i++) {
    const saved = await prisma.score.findUnique({ where: { eventId: eventId as string } });
    if (saved) {
      console.log(`PASS: worker persisted the event within ${i * 500} ms`);
      process.exit(0);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  console.error("FAIL: event was not persisted within 10 seconds (is the worker running?)");
  process.exit(1);
}

main();
