import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdminClient } from "@/lib/supabase/admin";
import { makePdf } from "@/test/make-pdf";
import { POST } from "./route";

// Replace the real database with a fake, so tests are free and repeatable.
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

const PASSWORD = "a-long-test-password";
const insertDocument = vi.fn();
const insertPages = vi.fn();
const deleteDocument = vi.fn();

beforeEach(() => {
  vi.stubEnv("ADMIN_UPLOAD_PASSWORD", PASSWORD);
  insertDocument.mockReturnValue({ data: { id: "doc-1" }, error: null });
  insertPages.mockResolvedValue({ error: null });
  vi.mocked(createAdminClient).mockReturnValue({
    from: (table: string) =>
      table === "pages"
        ? { insert: insertPages }
        : {
            insert: (row: unknown) => ({
              select: () => ({ single: async () => insertDocument(row) }),
            }),
            delete: () => ({ eq: deleteDocument }),
          },
  } as unknown as ReturnType<typeof createAdminClient>);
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
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("rejects a file that is not a PDF", async () => {
    const response = await upload(new TextEncoder().encode("plain text"));
    expect(response.status).toBe(400);
  });

  it("rejects a PDF with no text", async () => {
    const response = await upload(makePdf([""]));
    expect(response.status).toBe(422);
  });

  it("saves each page with its page number", async () => {
    const response = await upload(makePdf(["First", "Second"]));
    expect(response.status).toBe(200);
    expect(insertPages).toHaveBeenCalledWith([
      { document_id: "doc-1", page_number: 1, content: "First" },
      { document_id: "doc-1", page_number: 2, content: "Second" },
    ]);
  });

  it("reports a duplicate title", async () => {
    insertDocument.mockReturnValue({ data: null, error: { code: "23505" } });
    const response = await upload(makePdf(["First"]));
    expect(response.status).toBe(409);
  });

  it("removes the document if saving its pages fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    insertPages.mockResolvedValue({ error: { message: "boom" } });
    const response = await upload(makePdf(["First"]));
    expect(response.status).toBe(500);
    expect(deleteDocument).toHaveBeenCalledWith("id", "doc-1");
  });
});
