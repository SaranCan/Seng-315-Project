import Redis from "ioredis";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// Messaging layer consumer. Runs as its own long-lived process:
//   npm run worker
// Reads score events from the stream with a consumer group and persists
// them with Prisma. Unacked events survive crashes (pending list) and get
// reclaimed on startup, and the unique eventId makes reprocessing harmless.

const STREAM = "score-events";
const GROUP = "scorers";
const CONSUMER = "worker-1";

const redis = new Redis(process.env.REDIS_URL as string, { maxRetriesPerRequest: null });
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

function fieldsToObject(fields: string[]): Record<string, string> {
  const obj: Record<string, string> = {};
  for (let i = 0; i < fields.length; i += 2) obj[fields[i]] = fields[i + 1];
  return obj;
}

async function ensureGroup() {
  try {
    await redis.xgroup("CREATE", STREAM, GROUP, "0", "MKSTREAM");
    console.log(`created consumer group '${GROUP}'`);
  } catch (err) {
    // the group already existing is fine
    if (!String((err as Error).message).includes("BUSYGROUP")) throw err;
  }
}

async function handleEvent(id: string, fields: string[]) {
  const data = fieldsToObject(fields);
  const playerId = Number(data.playerId);
  const mode = Number(data.mode);
  const points = Number(data.points);
  const existing = await prisma.score.findUnique({ where: { eventId: id } });
  if (existing) {
    console.log(`event ${id} already saved, skipping (idempotent)`);
  } else {
    await prisma.score.create({ data: { eventId: id, playerId, mode, points } });
    console.log(`saved: player ${playerId} rolled ${points} with ${mode} dice (event ${id})`);
  }
  await redis.xack(STREAM, GROUP, id);
}

async function claimPending() {
  // take over events that were delivered to a consumer but never acked
  // (for example: the worker crashed in the middle of processing)
  let cursor = "0-0";
  for (;;) {
    const res = (await redis.xautoclaim(STREAM, GROUP, CONSUMER, 60_000, cursor, "COUNT", 50)) as [
      string,
      [string, string[]][],
    ];
    cursor = res[0];
    const entries = res[1] ?? [];
    for (const [id, fields] of entries) {
      try {
        await handleEvent(id, fields);
      } catch (err) {
        console.error(`failed to reprocess ${id}:`, err);
      }
    }
    if (entries.length === 0 || cursor === "0-0") break;
  }
}

async function main() {
  await ensureGroup();
  await claimPending();
  console.log(`worker '${CONSUMER}' listening on stream '${STREAM}'...`);
  for (;;) {
    const res = (await redis.xreadgroup(
      "GROUP", GROUP, CONSUMER,
      "COUNT", 10,
      "BLOCK", 5000,
      "STREAMS", STREAM, ">"
    )) as [string, [string, string[]][]][] | null;
    if (!res) continue; // BLOCK timed out with no new events, just loop
    for (const [, entries] of res) {
      for (const [id, fields] of entries) {
        try {
          await handleEvent(id, fields);
        } catch (err) {
          // no xack -> the event stays pending and is retried later
          console.error(`failed to process ${id}, leaving it pending:`, err);
        }
      }
    }
  }
}

main().catch((err) => {
  console.error("worker crashed:", err);
  process.exit(1);
});
