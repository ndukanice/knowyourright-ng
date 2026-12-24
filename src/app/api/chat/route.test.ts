import { afterEach, describe, expect, it, vi } from "vitest";
import { streamAnswer } from "@/lib/answer";
import { NOT_FOUND } from "@/lib/prompt";
import { type Passage, retrieve } from "@/lib/retrieve";
import { POST } from "./route";

// Fake the search and the model; keep the real cut-off logic.
vi.mock("@/lib/answer", () => ({ streamAnswer: vi.fn() }));
vi.mock("@/lib/retrieve", async (original) => ({
  ...(await original<typeof import("@/lib/retrieve")>()),
  retrieve: vi.fn(),
}));

afterEach(() => vi.resetAllMocks());

const passage = (similarity: number): Passage => ({
  id: 1,
  chapter: "Chapter IV",
  section: "35",
  page_start: 49,
  page_end: 49,
  content: "35. Right to personal liberty",
  similarity,
});

const ask = (text: string) =>
  POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      body: JSON.stringify({ messages: [{ role: "user", parts: [{ type: "text", text }] }] }),
    }),
  );

describe("POST /api/chat", () => {
  it("rejects an empty or very long question before searching", async () => {
    expect((await ask("  ")).status).toBe(400);
    expect((await ask("a".repeat(501))).status).toBe(400);
    expect(retrieve).not.toHaveBeenCalled();
  });

  it("does not call the model when nothing is close enough", async () => {
    vi.mocked(retrieve).mockResolvedValue([passage(0.5)]);
    const body = await (await ask("jollof rice recipe")).text();
    expect(body).toContain(NOT_FOUND.slice(0, 30));
    expect(streamAnswer).not.toHaveBeenCalled();
  });

  it("gives the model the passages and returns the sources", async () => {
    vi.mocked(retrieve).mockResolvedValue([passage(0.8)]);
    vi.mocked(streamAnswer).mockImplementation(async function* () {
      yield "No. (Section 35)";
    });
    const body = await (await ask("Can police detain me?")).text();
    expect(body).toContain("data-sources");
    expect(body).toContain("No. (Section 35)");
    expect(vi.mocked(streamAnswer).mock.calls[0][1]).toContain("[Section 35]\n35. Right to personal liberty");
  });

  it("reports a search failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(retrieve).mockRejectedValue(new Error("database down"));
    expect((await ask("hello there")).status).toBe(503);
  });
});
