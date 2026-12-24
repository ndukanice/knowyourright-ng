import { extractText, getDocumentProxy } from "unpdf";

// Tidy the spacing but keep line breaks: section numbers start on their own line,
// and we will need that when we split the text into chunks.
export function cleanPageText(text: string): string {
  return text
    .replace(/\u0000/g, "") // Postgres cannot store null characters
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\r?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Returns one string per page, so index 0 is page 1.
export async function extractPages(bytes: Uint8Array): Promise<string[]> {
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map(cleanPageText);
}
