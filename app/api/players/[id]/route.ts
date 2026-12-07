import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/errors";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const playerId = Number(id);
  if (!Number.isInteger(playerId) || playerId < 1)
    return errorResponse(400, "VALIDATION_ERROR", "player id must be a positive integer");
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: { scores: { orderBy: { createdAt: "desc" }, take: 20 } },
  });
  if (!player) return errorResponse(404, "NOT_FOUND", "player not found");
  return NextResponse.json(player);
}
