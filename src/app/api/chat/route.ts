import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { streamAnswer } from "@/lib/answer";
import { type ChatMessage, MAX_QUESTION } from "@/lib/chat-types";
import { buildPrompt, INSTRUCTIONS, NOT_FOUND, sourceLabel } from "@/lib/prompt";
import { isRelevant, type Passage, retrieve } from "@/lib/retrieve";

export const maxDuration = 60;

const fail = (message: string, status: number) =>
  new Response(message, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  // Each question is answered on its own, so only the last message is used.
  const last = (body?.messages as ChatMessage[] | undefined)?.at(-1);
  const question = last?.parts
    ?.map((part) => (part.type === "text" ? part.text : ""))
    .join("")
    .trim();

  if (!question) return fail("Ask a question", 400);
  if (question.length > MAX_QUESTION) {
    return fail(`Keep your question under ${MAX_QUESTION} characters`, 400);
  }

  let passages: Passage[];
  try {
    passages = await retrieve(question); // 1. Retrieval
  } catch (error) {
    console.error(error);
    return fail("Search is unavailable right now. Please try again.", 503);
  }

  const stream = createUIMessageStream<ChatMessage>({
    execute: async ({ writer }) => {
      const id = "answer";
      const say = (delta: string) =>
        writer.write({ type: "text-delta", id, delta });

      writer.write({ type: "start" });
      writer.write({ type: "text-start", id });

      if (!isRelevant(passages)) {
        say(NOT_FOUND); // no need to ask the model at all
      } else {
        writer.write({
          type: "data-sources",
          data: passages.map((p) => ({
            label: sourceLabel(p),
            chapter: p.chapter,
            page: p.page_start,
            content: p.content,
          })),
        });
        // 2. Augment the prompt with the passages. 3. Generate the answer.
        const prompt = buildPrompt(question, passages);
        for await (const delta of streamAnswer(INSTRUCTIONS, prompt)) say(delta);
      }

      writer.write({ type: "text-end", id });
    },
    onError: (error) => {
      console.error(error);
      return "The AI is busy right now. Please try again shortly.";
    },
  });

  return createUIMessageStreamResponse({ stream });
}
