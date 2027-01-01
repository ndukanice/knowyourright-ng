import { isAdmin } from "@/lib/admin";
import { isDuplicate, saveDocument } from "@/lib/documents";
import { extractPages } from "@/lib/pdf";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

export async function POST(request: Request) {
  // Check who is asking before reading the file.
  if (!isAdmin(request.headers.get("x-admin-password"))) {
    return fail("Wrong admin password", 401);
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const title = String(formData.get("title") ?? "").trim();

  if (!title) return fail("Enter a title", 400);
  if (!(file instanceof File)) return fail("No file uploaded", 400);
  if (file.size > MAX_SIZE) return fail("File is larger than 10 MB", 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  // Every PDF starts with "%PDF", whatever the file is called.
  if (new TextDecoder().decode(bytes.slice(0, 4)) !== "%PDF") {
    return fail("Please upload a PDF file", 400);
  }

  let pages: string[];
  try {
    pages = await extractPages(bytes);
  } catch {
    return fail("Could not read this PDF", 422);
  }

  const emptyPages = pages.filter((page) => !page).length;
  if (emptyPages === pages.length) {
    return fail("No text found. The PDF may be a scanned image.", 422);
  }

  try {
    await saveDocument(title, file.name, pages);
  } catch (error) {
    if (isDuplicate(error)) return fail("A document with this title already exists", 409);
    console.error(error);
    return fail("Could not save the document", 500);
  }

  return Response.json({
    pageCount: pages.length,
    emptyPages,
    preview: pages.find(Boolean)?.slice(0, 500),
  });
}
