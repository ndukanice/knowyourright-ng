// Run with: npm run ingest
// 1. Splits the saved pages into chunks.  2. Embeds each chunk.
// Safe to run again: it carries on from where it stopped.
import { createClient } from "@supabase/supabase-js";
import { chunkPages } from "../src/lib/chunk.ts";
import { asDocument, embedDocuments } from "../src/lib/embed.ts";

const BATCH = 20;
const WAIT_SECONDS = 30;

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) stop("Add the Supabase settings to .env.local");
const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data: documents, error } = await supabase.from("documents").select("id, title");
if (error) stop(`Database error: ${error.message}. Is Supabase running?`);
if (!documents.length) stop("Upload a PDF at /admin first");

for (const document of documents) {
  console.log(document.title);

  // Step 1: chunking. Free and quick, so redo it if the chunker has changed.
  const pages = await supabase
    .from("pages")
    .select("content")
    .eq("document_id", document.id)
    .order("page_number");
  if (pages.error) stop(pages.error.message);
  const chunks = chunkPages(pages.data.map((page) => page.content));

  const saved = await supabase
    .from("chunks")
    .select("content")
    .eq("document_id", document.id)
    .order("id");
  if (saved.error) stop(saved.error.message);

  const unchanged =
    saved.data.length === chunks.length &&
    saved.data.every((row, i) => row.content === chunks[i].content);

  if (!unchanged) {
    const removed = await supabase.from("chunks").delete().eq("document_id", document.id);
    if (removed.error) stop(removed.error.message);
    const inserted = await supabase
      .from("chunks")
      .insert(chunks.map((chunk) => ({ ...chunk, document_id: document.id })));
    if (inserted.error) stop(inserted.error.message);
  }
  console.log(`  ${chunks.length} chunks saved`);

  // Step 2: embeddings, only for chunks that do not have one yet.
  const todo = await supabase
    .from("chunks")
    .select("id, chapter, content")
    .eq("document_id", document.id)
    .is("embedding", null)
    .order("id");
  if (todo.error) stop(todo.error.message);
  if (todo.data.length && !process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    stop("Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local, then run this again");
  }

  let failures = 0;
  for (let i = 0; i < todo.data.length; ) {
    const batch = todo.data.slice(i, i + BATCH);
    let embeddings: number[][];
    try {
      embeddings = await embedDocuments(
        batch.map((row) =>
          asDocument(`${document.title}, ${row.chapter ?? "Preamble"}`, row.content),
        ),
      );
    } catch (cause) {
      // Usually the free tier's limit per minute: wait, then try again.
      const message = cause instanceof Error ? cause.message : String(cause);
      if (++failures > 5) stop(`Giving up: ${message}\nRun this again later.`);
      console.log(`  Waiting ${WAIT_SECONDS}s (${message.slice(0, 120)})`);
      await new Promise((resolve) => setTimeout(resolve, WAIT_SECONDS * 1000));
      continue;
    }

    for (const [j, row] of batch.entries()) {
      const updated = await supabase
        .from("chunks")
        .update({ embedding: JSON.stringify(embeddings[j]) })
        .eq("id", row.id);
      if (updated.error) stop(updated.error.message);
    }
    failures = 0;
    i += batch.length;
    console.log(`  Embedded ${i} of ${todo.data.length}`);
  }
}
console.log("Done");
