import { afterEach, describe, expect, it, vi } from "vitest";
import { chatFetch, RATE_LIMITED } from "./chat-fetch";

afterEach(() => vi.unstubAllGlobals());

const reply = (status: number) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", { status })));

describe("chatFetch", () => {
  it("explains the rate limit in plain words", async () => {
    reply(429);
    await expect(chatFetch("/api/chat")).rejects.toThrow(RATE_LIMITED);
  });

  it("passes other responses through", async () => {
    reply(200);
    expect((await chatFetch("/api/chat")).status).toBe(200);
  });
});
