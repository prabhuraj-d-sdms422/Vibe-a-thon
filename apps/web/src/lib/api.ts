import type { ApiError } from "@/shared/contract";

/** An error the API returned in the {error:{code,message}} shape, or a network failure. */
export class RequestError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

const NETWORK_MESSAGE = "Can't reach Floorbook. Check the connection and try again.";

/** Typed JSON fetch against the Floorbook API. Throws RequestError with the server's message. */
export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new RequestError("network", NETWORK_MESSAGE, 0);
  }
  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (payload as ApiError | null)?.error;
    throw new RequestError(
      error?.code ?? "unknown",
      error?.message ?? "Something went wrong on our side. Try again.",
      response.status,
    );
  }
  return payload as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof RequestError ? error.message : NETWORK_MESSAGE;
}
