// Run with: npm run ingest
// 1. Splits the saved pages into chunks.  2. Embeds each chunk.
// Safe to run again: it carries on from where it stopped.
import { chunkPages } from "../src/lib/chunk.ts";
import { db } from "../src/lib/db.ts";
import { asDocument, embedDocuments } from "../src/lib/embed.ts";

const BATCH = 20;
const WAIT_SECONDS = 30;

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const sql = db();

const documents = await sql`select id, title from documents`;
if (!documents.length) stop("Upload a PDF at /admin first");

for (const document of documents) {
  console.log(document.title);

  // Step 1: chunking. Free and quick, so redo it if the chunker has changed.
  const pages = await sql`
    select content from pages where document_id = ${document.id} order by page_number`;
  const chunks = chunkPages(pages.map((page) => page.content));

  const saved = await sql`
    select content from chunks where document_id = ${document.id} order by id`;

  const unchanged =
    saved.length === chunks.length &&
    saved.every((row, i) => row.content === chunks[i].content);

  if (!unchanged) {
    await sql.begin(async (tx) => {
      await tx`delete from chunks where document_id = ${document.id}`;
      const rows = chunks.map((chunk) => ({ ...chunk, document_id: document.id as string }));
      await tx`insert into chunks ${tx(rows)}`;
    });
  }
  console.log(`  ${chunks.length} chunks saved`);

  // Step 2: embeddings, only for chunks that do not have one yet.
  const todo = await sql`
    select id, chapter, content from chunks
    where document_id = ${document.id} and embedding is null
    order by id`;
  if (todo.length && !process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    stop("Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local, then run this again");
  }

  let failures = 0;
  for (let i = 0; i < todo.length; ) {
    const batch = todo.slice(i, i + BATCH);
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
      await sql`
        update chunks set embedding = ${JSON.stringify(embeddings[j])}::vector
        where id = ${row.id}`;
    }
    failures = 0;
    i += batch.length;
    console.log(`  Embedded ${i} of ${todo.length}`);
  }
}
await sql.end();
console.log("Done");
