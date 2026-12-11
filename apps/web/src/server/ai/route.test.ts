import { describe, expect, it, vi } from "vitest";

// Config is read once per test file; the key must be absent before the route first reads it.
vi.stubEnv("OPENROUTER_API_KEY", "");

const { POST } = await import("@/app/api/assistant/route");

function post(body: unknown, client: string): Request {
  return new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": client },
    body: JSON.stringify(body),
  });
}

const valid = { mode: "guest", locale: "en", messages: [{ role: "user", content: "Table for 2 tonight at 8" }] };

describe("POST /api/assistant", () => {
  it("answers 503 ai_not_configured when no key is set", async () => {
    const response = await POST(post(valid, "10.0.0.1"));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: { code: "ai_not_configured", message: "The assistant is off. Add OPENROUTER_API_KEY to .env to turn it on." },
    });
  });

  it.each([
    ["an unknown mode", { ...valid, mode: "admin" }],
    ["no messages", { ...valid, messages: [] }],
    ["a last message from the assistant", { ...valid, messages: [{ role: "assistant", content: "Hi" }] }],
    ["a message over 500 characters", { ...valid, messages: [{ role: "user", content: "x".repeat(501) }] }],
    ["more than 12 messages", { ...valid, messages: Array.from({ length: 13 }, () => ({ role: "user", content: "hi" })) }],
  ])("rejects %s with 422", async (_name, body) => {
    const response = await POST(post(body, "10.0.0.2"));
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe("validation");
  });
});
