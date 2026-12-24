import { createClient } from "@supabase/supabase-js";
import { embedQuestion } from "./embed";

export type Passage = {
  id: number;
  chapter: string | null;
  section: string | null;
  page_start: number;
  page_end: number;
  content: string;
  similarity: number;
};

export const MATCH_COUNT = 6;
// Chosen by testing: real questions scored 0.59 to 0.83, unrelated ones 0.53
// to 0.61. This only stops obvious junk; the prompt handles the rest.
export const MIN_SIMILARITY = 0.58;

export async function retrieve(question: string): Promise<Passage[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Reading needs only the publishable key, so the chat cannot write anything.
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured");

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("match_chunks", {
    query_embedding: JSON.stringify(await embedQuestion(question)),
    match_count: MATCH_COUNT,
  });
  if (error) throw new Error(error.message);
  return data as Passage[];
}

// If even the closest passage is far away, there is nothing worth answering from.
export function isRelevant(passages: Passage[]): boolean {
  return passages.length > 0 && passages[0].similarity >= MIN_SIMILARITY;
}
