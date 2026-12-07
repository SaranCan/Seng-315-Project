// Hand-written input checks. Each function returns null when the value is
// fine, or a human-readable problem description when it is not.

export function checkUsername(value: unknown): string | null {
  if (typeof value !== "string") return "username must be a string";
  const name = value.trim();
  if (name.length < 2) return "username must be at least 2 characters";
  if (name.length > 20) return "username must be at most 20 characters";
  if (!/^[A-Za-z0-9_]+$/.test(name)) return "username may only contain letters, digits and underscore";
  return null;
}

export function checkMode(value: unknown): string | null {
  if (value !== 1 && value !== 2 && value !== 3) return "mode must be 1, 2 or 3";
  return null;
}

// A roll of N dice can only total between N*1 and N*6.
// Anything outside that range is impossible, so we reject it (anti-cheat).
export function checkPoints(points: unknown, mode: number): string | null {
  if (typeof points !== "number" || !Number.isInteger(points)) return "points must be an integer";
  if (points < mode || points > mode * 6)
    return `points must be between ${mode} and ${mode * 6} for ${mode} dice`;
  return null;
}

export function checkSort(value: unknown): string | null {
  if (value !== "score" && value !== "rolls") return "sort must be 'score' or 'rolls'";
  return null;
}

export function checkOrder(value: unknown): string | null {
  if (value !== "desc" && value !== "asc") return "order must be 'desc' or 'asc'";
  return null;
}

// Returns the parsed limit, 10 when not given, or null when invalid.
export function parseLimit(value: unknown): number | null {
  if (value === undefined || value === null) return 10;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 100) return null;
  return n;
}
