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

const MAX_BODY_BYTES = 16 * 1024;
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Parses a JSON request body. Only `application/json` is accepted (a cross-site form can't send it
 * without a CORS preflight), bodies over 16 KB are refused before parsing, malformed JSON is a 400.
 */
export async function readJson(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    throw new AppError("unsupported_media_type", 415, "Send the request body as JSON.");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    throw new AppError("payload_too_large", 413, "The request is too large.");
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new AppError("payload_too_large", 413, "The request is too large.");
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError("malformed", 400, "The request body must be valid JSON.");
  }
}

/** State-changing calls must come from Floorbook's own pages: browsers label cross-site requests (CSRF). */
function assertSameOrigin(request: Request): void {
  if (SAFE_METHODS.has(request.method)) return;
  const forbidden = new AppError("forbidden", 403, "This request must come from Floorbook itself.");
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site" || site === "same-site") throw forbidden;
  const origin = request.headers.get("origin");
  if (origin === null) return;
  try {
    if (new URL(origin).host !== new URL(request.url).host) throw forbidden;
  } catch {
    throw forbidden;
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
      if (args[0] instanceof Request) assertSameOrigin(args[0]);
      return await fn(...args);
    } catch (error) {
      return toResponse(error, args[0] instanceof Request ? args[0] : undefined);
    }
  };
}
