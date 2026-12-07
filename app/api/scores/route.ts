import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { redis, STREAM_KEY } from "@/lib/redis";
import { errorResponse } from "@/lib/errors";
import { checkMode, checkPoints, parseLimit } from "@/lib/validation";

// POST /api/scores  { playerId, mode, points }
// The API does NOT write the database here. It validates the submission and
// pushes an event onto the Redis Stream; the worker persists it asynchronously.
export async function POST(req: Request) {
  let body: { playerId?: unknown; mode?: unknown; points?: unknown };
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "request body must be valid JSON");
  }
  const modeProblem = checkMode(body.mode);
  if (modeProblem) return errorResponse(400, "VALIDATION_ERROR", modeProblem);
  const pointsProblem = checkPoints(body.points, body.mode as number);
  if (pointsProblem) return errorResponse(400, "VALIDATION_ERROR", pointsProblem);
  const playerId = Number(body.playerId);
  if (!Number.isInteger(playerId) || playerId < 1)
    return errorResponse(400, "VALIDATION_ERROR", "playerId must be a positive integer");

  const player = await prisma.player.findUnique({ where: { id: playerId } });
  if (!player) return errorResponse(404, "NOT_FOUND", "player not found");

  try {
    const eventId = await redis.xadd(
      STREAM_KEY,
      "*",
      "playerId", String(playerId),
      "mode", String(body.mode),
      "points", String(body.points),
      "submittedAt", new Date().toISOString()
    );
    return NextResponse.json({ status: "queued", eventId }, { status: 202 });
  } catch (err) {
    console.error("could not reach redis:", err);
    return errorResponse(503, "QUEUE_UNAVAILABLE", "score queue is not reachable, try again later");
  }
}

// GET /api/scores?playerId=&mode=&limit=   score history with filters
export async function GET(req: Request) {
  const url = new URL(req.url);
  const where: { playerId?: number; mode?: number } = {};

  const playerIdParam = url.searchParams.get("playerId");
  if (playerIdParam !== null) {
    const playerId = Number(playerIdParam);
    if (!Number.isInteger(playerId) || playerId < 1)
      return errorResponse(400, "VALIDATION_ERROR", "playerId must be a positive integer");
    const player = await prisma.player.findUnique({ where: { id: playerId } });
    if (!player) return errorResponse(404, "NOT_FOUND", "player not found");
    where.playerId = playerId;
  }

  const modeParam = url.searchParams.get("mode");
  if (modeParam !== null) {
    const mode = Number(modeParam);
    if (mode !== 1 && mode !== 2 && mode !== 3)
      return errorResponse(400, "VALIDATION_ERROR", "mode must be 1, 2 or 3");
    where.mode = mode;
  }

  const limit = parseLimit(url.searchParams.get("limit") ?? undefined);
  if (limit === null)
    return errorResponse(400, "VALIDATION_ERROR", "limit must be an integer from 1 to 100");

  const scores = await prisma.score.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { player: { select: { username: true } } },
  });
  return NextResponse.json(scores);
}
