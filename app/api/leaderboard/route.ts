import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";
import { checkSort, checkOrder, parseLimit } from "@/lib/validation";
import { getLeaderboard } from "@/lib/leaderboard";

// GET /api/leaderboard?mode=&sort=&order=&limit=
export async function GET(req: Request) {
  const url = new URL(req.url);

  const mode = Number(url.searchParams.get("mode") ?? "1");
  if (mode !== 1 && mode !== 2 && mode !== 3)
    return errorResponse(400, "VALIDATION_ERROR", "mode must be 1, 2 or 3");

  const sort = url.searchParams.get("sort") ?? "score";
  const sortProblem = checkSort(sort);
  if (sortProblem) return errorResponse(400, "VALIDATION_ERROR", sortProblem);

  const order = url.searchParams.get("order") ?? "desc";
  const orderProblem = checkOrder(order);
  if (orderProblem) return errorResponse(400, "VALIDATION_ERROR", orderProblem);

  const limit = parseLimit(url.searchParams.get("limit") ?? undefined);
  if (limit === null)
    return errorResponse(400, "VALIDATION_ERROR", "limit must be an integer from 1 to 100");

  const rows = await getLeaderboard(mode, sort as "score" | "rolls", order as "desc" | "asc", limit);
  return NextResponse.json(rows);
}
