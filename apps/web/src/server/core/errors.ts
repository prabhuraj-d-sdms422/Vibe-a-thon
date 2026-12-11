import { ZodError } from "zod";
import { log } from "./logger";

/** An expected failure with an HTTP status and a message that is safe to show the user. */
export class AppError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
    readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (message: string) => new AppError("not_found", 404, message);
export const conflict = (code: string, message: string) => new AppError(code, 409, message);
export const invalid = (message: string) => new AppError("validation", 422, message);

export function errorResponse(code: string, status: number, message: string, headers?: HeadersInit): Response {
  return Response.json({ error: { code, message } }, { status, headers });
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Parses a JSON request body; a malformed body is a 400, not a 500. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("malformed", 400, "The request body must be valid JSON.");
  }
}

/** The first problem, phrased for a person; a missing field names the field. */
function zodMessage(error: ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Check the details and try again.";
  if (issue.code === "invalid_type" && issue.message.endsWith("received undefined")) {
    return `Missing ${issue.path.join(".") || "value"}.`;
  }
  return issue.message;
}

function toResponse(error: unknown, request: Request | undefined): Response {
  if (error instanceof ZodError) return errorResponse("validation", 422, zodMessage(error));
  if (error instanceof AppError) {
    const headers = error.retryAfterSec ? { "Retry-After": String(error.retryAfterSec) } : undefined;
    return errorResponse(error.code, error.status, error.message, headers);
  }
  log.error("unhandled error", {
    method: request?.method,
    path: request ? new URL(request.url).pathname : undefined,
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  return errorResponse("internal", 500, "Something went wrong on our side. Try again.");
}

/** Wraps a route handler so every failure becomes `{error:{code,message}}` with the right status. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>): (...args: A) => Promise<Response> {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (error) {
      return toResponse(error, args[0] instanceof Request ? args[0] : undefined);
    }
  };
}
