import type { UIMessage } from "ai";

export type Source = {
  label: string;
  chapter: string | null;
  page: number;
  content: string;
};

// A chat message that can carry its sources alongside its text.
export type ChatMessage = UIMessage<never, { sources: Source[] }>;

export const MAX_QUESTION = 500;
