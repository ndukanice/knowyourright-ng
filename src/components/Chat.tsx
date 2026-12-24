"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import { type ChatMessage, MAX_QUESTION } from "@/lib/chat-types";

const transport = new DefaultChatTransport<ChatMessage>({ api: "/api/chat" });

export default function Chat() {
  const { messages, sendMessage, status, error } = useChat<ChatMessage>({ transport });
  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  return (
    <>
      <div className="mt-6 space-y-4" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id}>
            <p className="font-semibold">
              {message.role === "user" ? "You" : "KnowYourRight NG"}
            </p>
            {message.parts.map((part, index) =>
              part.type === "text" ? (
                <p key={index} className="whitespace-pre-wrap">{part.text}</p>
              ) : null,
            )}
            {message.parts.map((part) =>
              part.type === "data-sources" ? (
                <details key="sources" className="mt-2 text-sm">
                  <summary className="cursor-pointer">
                    Passages searched ({part.data.length})
                  </summary>
                  {part.data.map((source, i) => (
                    <div key={i} className="mt-3 border-l-2 border-green-700 pl-3">
                      <p className="font-medium">
                        {[source.label, source.label === source.chapter ? null : source.chapter, `PDF page ${source.page}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="whitespace-pre-wrap text-gray-500">{source.content}</p>
                    </div>
                  ))}
                </details>
              ) : null,
            )}
          </div>
        ))}
        {status === "submitted" && <p>Searching the Constitution...</p>}
        {error && <p role="alert" className="text-red-600">{error.message}</p>}
      </div>

      <form
        className="mt-6 flex gap-2"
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
          placeholder="Can the police detain me without charge?"
          className="min-w-0 flex-1 rounded border border-gray-300 p-2 dark:border-gray-700"
        />
        <button disabled={busy} className="rounded bg-green-700 px-4 py-2 text-white disabled:opacity-50">
          Ask
        </button>
      </form>
    </>
  );
}
