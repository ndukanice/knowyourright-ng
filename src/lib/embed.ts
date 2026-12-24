import { google } from "@ai-sdk/google";
import { embed, embedMany } from "ai";

const model = google.embedding("gemini-embedding-2");

// Must match the vector(768) column in the database.
export const DIMENSIONS = 768;
const providerOptions = { google: { outputDimensionality: DIMENSIONS } };

// This model is told what a text is for by a prefix. Documents and questions
// use different prefixes, so that a question lands near its answer.
export const asDocument = (title: string, text: string) =>
  `title: ${title} | text: ${text}`;
export const asQuestion = (question: string) =>
  `task: search result | query: ${question}`;

export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const { embeddings } = await embedMany({
    model,
    values: texts,
    providerOptions,
    maxRetries: 0, // the ingest script does its own, slower, retrying
  });
  return embeddings;
}

export async function embedQuestion(question: string): Promise<number[]> {
  const { embedding } = await embed({
    model,
    value: asQuestion(question),
    providerOptions,
  });
  return embedding;
}
