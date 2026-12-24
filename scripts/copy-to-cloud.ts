// Run with: npm run copy-to-cloud
// Copies the documents, pages and chunks (with their embeddings) from your
// local Supabase to the online one, so nothing needs embedding again.
// Online settings are read from .env.cloud, which Git ignores.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

function connect(env: NodeJS.Dict<string>, file: string) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  if (!url || !key) stop(`Add the Supabase URL and secret key to ${file}`);
  return { url, db: createClient(url, key, { auth: { persistSession: false } }) };
}

const local = connect(process.env, ".env.local");
const cloud = connect(parseEnv(readFileSync(".env.cloud", "utf8")), ".env.cloud");
if (local.url === cloud.url) stop(".env.cloud still points at your local database");

const documents = await local.db.from("documents").select("*");
if (documents.error) stop(`Local database: ${documents.error.message}`);

for (const document of documents.data) {
  const added = await cloud.db.from("documents").insert(document);
  if (added.error?.code === "23505") {
    console.log(`Already online, skipped: ${document.title}`);
    continue;
  }
  if (added.error) stop(`Online database: ${added.error.message}`);

  // If anything below fails, remove the half-copied document and stop.
  const undo = async (message: string): Promise<never> => {
    await cloud.db.from("documents").delete().eq("id", document.id);
    stop(message);
  };

  for (const table of ["pages", "chunks"]) {
    // 500 at a time: the API returns at most 1000 rows per request.
    for (let from = 0; ; from += 500) {
      const rows = await local.db
        .from(table)
        .select("*")
        .eq("document_id", document.id)
        .order("id")
        .range(from, from + 499);
      if (rows.error) await undo(rows.error.message);
      if (!rows.data?.length) break;

      // The online database numbers the rows itself.
      const copy = rows.data.map((row) => ({ ...row, id: undefined }));
      const saved = await cloud.db.from(table).insert(JSON.parse(JSON.stringify(copy))); // drops id
      if (saved.error) await undo(saved.error.message);
      console.log(`Copied ${from + copy.length} ${table}`);
      if (rows.data.length < 500) break;
    }
  }
}
console.log("Done");
