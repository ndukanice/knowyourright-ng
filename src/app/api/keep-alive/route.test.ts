import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const limit = vi.hoisted(() => vi.fn());
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ from: () => ({ select: () => ({ limit }) }) }),
}));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("GET /api/keep-alive", () => {
  it("succeeds when the database answers", async () => {
    limit.mockResolvedValue({ error: null });
    expect((await GET()).status).toBe(200);
  });

  it("fails without showing details when the database does not answer", async () => {
    limit.mockResolvedValue({ error: { code: "", message: "secret detail" } });
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("secret detail");
  });

  it("fails when Supabase is not set up", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await GET()).status).toBe(503);
    expect(limit).not.toHaveBeenCalled();
  });
});
