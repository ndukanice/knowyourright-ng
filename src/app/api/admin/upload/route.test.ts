import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveDocument } from "@/lib/documents";
import { makePdf } from "@/test/make-pdf";
import { POST } from "./route";

// Replace the real database with a fake, so tests are free and repeatable.
vi.mock("@/lib/documents", async (original) => ({
  ...(await original<typeof import("@/lib/documents")>()),
  saveDocument: vi.fn(),
}));

const PASSWORD = "a-long-test-password";

beforeEach(() => {
  vi.stubEnv("ADMIN_UPLOAD_PASSWORD", PASSWORD);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

function upload(bytes: Uint8Array<ArrayBuffer>, password = PASSWORD) {
  const form = new FormData();
  form.set("title", "Test document");
  form.set("file", new File([bytes], "test.pdf", { type: "application/pdf" }));
  return POST(
    new Request("http://localhost/api/admin/upload", {
      method: "POST",
      headers: { "x-admin-password": password },
      body: form,
    }),
  );
}

describe("POST /api/admin/upload", () => {
  it("rejects a wrong password without touching the database", async () => {
    const response = await upload(makePdf(["Hello"]), "nope");
    expect(response.status).toBe(401);
    expect(saveDocument).not.toHaveBeenCalled();
  });

  it("rejects a file that is not a PDF", async () => {
    const response = await upload(new TextEncoder().encode("plain text"));
    expect(response.status).toBe(400);
  });

  it("rejects a PDF with no text", async () => {
    const response = await upload(makePdf([""]));
    expect(response.status).toBe(422);
  });

  it("saves the pages in order", async () => {
    const response = await upload(makePdf(["First", "Second"]));
    expect(response.status).toBe(200);
    expect(saveDocument).toHaveBeenCalledWith("Test document", "test.pdf", ["First", "Second"]);
  });

  it("reports a duplicate title", async () => {
    vi.mocked(saveDocument).mockRejectedValue(Object.assign(new Error("dup"), { code: "23505" }));
    const response = await upload(makePdf(["First"]));
    expect(response.status).toBe(409);
  });

  it("reports a database failure without showing details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(saveDocument).mockRejectedValue(new Error("secret detail"));
    const response = await upload(makePdf(["First"]));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret detail");
  });
});
