import { isAdmin } from "@/lib/admin";
import { extractPages } from "@/lib/pdf";
import { createAdminClient } from "@/lib/supabase/admin";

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

  const supabase = createAdminClient();

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .insert({ title, file_name: file.name, page_count: pages.length })
    .select("id")
    .single();

  if (documentError) {
    // 23505 is the Postgres code for "unique value already exists".
    if (documentError.code === "23505") {
      return fail("A document with this title already exists", 409);
    }
    console.error(documentError);
    return fail("Could not save the document", 500);
  }

  const { error: pagesError } = await supabase.from("pages").insert(
    pages.map((content, index) => ({
      document_id: document.id,
      page_number: index + 1,
      content,
    })),
  );

  if (pagesError) {
    console.error(pagesError);
    // Do not leave a document behind with no pages.
    await supabase.from("documents").delete().eq("id", document.id);
    return fail("Could not save the pages", 500);
  }

  return Response.json({
    pageCount: pages.length,
    emptyPages,
    preview: pages.find(Boolean)?.slice(0, 500),
  });
}
