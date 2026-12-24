import { google } from "@ai-sdk/google";
import { streamText } from "ai";

// Tried in order: if one is busy or fails, the next one is used.
const MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
].filter((m): m is string => Boolean(m));

// Yields the answer a few words at a time, as the model writes it.
export async function* streamAnswer(instructions: string, prompt: string) {
  for (const modelId of MODELS) {
    let started = false;
    try {
      const result = streamText({
        model: google(modelId),
        instructions,
        prompt,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(18_000),
        onError: () => {}, // errors are handled in the loop below
      });
      for await (const part of result.stream) {
        if (part.type === "error") throw part.error;
        if (part.type === "abort") throw new Error("Timed out");
        if (part.type === "text-delta") {
          started = true;
          yield part.text;
        }
      }
      if (started) return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[chat] ${modelId} failed: ${message.slice(0, 120)}`);
      // Do not switch models halfway through an answer.
      if (started) throw error;
    }
  }
  throw new Error("All AI models failed");
}
