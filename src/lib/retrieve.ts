import { db } from "./db";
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
  const embedding = JSON.stringify(await embedQuestion(question));
  // <=> is pgvector's cosine distance, so 1 - distance is the similarity:
  // the closer to 1, the closer in meaning.
  return db()<Passage[]>`
    select id::int, chapter, section, page_start, page_end, content,
           1 - (embedding <=> ${embedding}::vector) as similarity
    from chunks
    where embedding is not null
    order by embedding <=> ${embedding}::vector
    limit ${MATCH_COUNT}`;
}

// If even the closest passage is far away, there is nothing worth answering from.
export function isRelevant(passages: Passage[]): boolean {
  return passages.length > 0 && passages[0].similarity >= MIN_SIMILARITY;
}
