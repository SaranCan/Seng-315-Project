import { NextResponse } from "next/server";

// Every endpoint returns errors in the same shape so the UI and Postman
// always know where to look for the message.
export function errorResponse(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json(
    { error: { code, message, ...(details !== undefined ? { details } : {}) } },
    { status }
  );
}
