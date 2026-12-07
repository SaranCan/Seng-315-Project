import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/errors";
import { checkUsername } from "@/lib/validation";

export async function GET() {
  const players = await prisma.player.findMany({ orderBy: { username: "asc" } });
  return NextResponse.json(players);
}

export async function POST(req: Request) {
  let body: { username?: unknown };
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "request body must be valid JSON");
  }
  const problem = checkUsername(body.username);
  if (problem) return errorResponse(400, "VALIDATION_ERROR", problem);
  const username = (body.username as string).trim();
  const existing = await prisma.player.findUnique({ where: { username } });
  if (existing) return errorResponse(409, "CONFLICT", "that username is already taken");
  const player = await prisma.player.create({ data: { username } });
  return NextResponse.json(player, { status: 201 });
}
