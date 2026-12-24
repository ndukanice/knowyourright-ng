"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { chatFetch } from "@/lib/chat-fetch";
import { type ChatMessage, MAX_QUESTION } from "@/lib/chat-types";

const transport = new DefaultChatTransport<ChatMessage>({
  api: "/api/chat",
  fetch: chatFetch,
});

export default function Chat() {
  const { messages, sendMessage, status, error } = useChat<ChatMessage>({ transport });
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  return (
    <>
      <div className="mt-8 flex-1 space-y-5" aria-live="polite">
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === "user"
                ? "ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-4 py-3 text-on-brand shadow-sm"
                : "rounded-2xl rounded-bl-sm border border-line bg-surface px-5 py-4 shadow-sm"
            }
          >
            <p className={message.role === "user" ? "sr-only" : "mb-2 font-serif font-semibold text-brand"}>
              {message.role === "user" ? "You" : "KnowYourRight NG"}
            </p>
            {message.parts.map((part, index) =>
              part.type === "text" ? (
                <p key={index} className="whitespace-pre-wrap leading-relaxed">{part.text}</p>
              ) : null,
            )}
            {message.parts.map((part) =>
              part.type === "data-sources" ? (
                <details key="sources" className="mt-4 border-t border-line pt-3 text-sm">
                  <summary className="cursor-pointer font-medium text-brand hover:text-brand-strong">
                    Passages searched ({part.data.length})
                  </summary>
                  {part.data.map((source, i) => (
                    <div key={i} className="mt-3 rounded-r-lg border-l-4 border-gold bg-background/60 py-2 pl-3 pr-2">
                      <p className="font-semibold">
                        {[source.label, source.label === source.chapter ? null : source.chapter, `PDF page ${source.page}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-muted">{source.content}</p>
                    </div>
                  ))}
                </details>
              ) : null,
            )}
          </div>
        ))}
        {status === "submitted" && (
          <p className="animate-pulse text-muted">Searching the Constitution...</p>
        )}
        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error.message}</p>}
      </div>

      {/* Stays at the bottom of the screen while you read */}
      <div className="sticky bottom-0 bg-gradient-to-t from-background via-background to-transparent pb-5 pt-6">
        <form
          className="flex gap-2 rounded-full border border-line bg-surface p-1.5 shadow-lg focus-within:border-brand"
          onSubmit={(event) => {
            event.preventDefault();
            if (!input.trim() || busy) return;
            sendMessage({ text: input });
            setInput("");
          }}
        >
          <input
            aria-label="Your question"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={MAX_QUESTION}
            placeholder="e.g. Can the police detain me without charge?"
            className="min-w-0 flex-1 bg-transparent px-4 outline-none placeholder:text-muted"
          />
          <button
            disabled={busy}
            className="rounded-full bg-brand px-6 py-2.5 font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-50"
          >
            Ask
          </button>
        </form>
      </div>
    </>
  );
}
