import { db } from "./db";

// Saves a document and its pages together: if any page fails, nothing is kept.
export async function saveDocument(title: string, fileName: string, pages: string[]) {
  await db().begin(async (sql) => {
    const [document] = await sql`
      insert into documents (title, file_name, page_count)
      values (${title}, ${fileName}, ${pages.length})
      returning id`;
    const rows = pages.map((content, index) => ({
      document_id: document.id as string,
      page_number: index + 1,
      content,
    }));
    await sql`insert into pages ${sql(rows)}`;
  });
}

// 23505 is the Postgres code for "unique value already exists".
export const isDuplicate = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "23505";
