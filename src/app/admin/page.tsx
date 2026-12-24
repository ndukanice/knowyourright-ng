"use client";

import { useState } from "react";

type Result = { pageCount: number; emptyPages: number; preview: string };

const field = "w-full rounded border border-line bg-surface p-2";

export default function AdminPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password"));
    formData.delete("password"); // sent as a header instead

    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "x-admin-password": password },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) setError(data.error);
      else setResult(data);
    } catch {
      setError("The upload failed. Check the terminal for details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl p-6">
      <h1 className="mb-6 text-2xl font-bold">Upload a document</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          Title
          <input
            name="title"
            required
            defaultValue="Constitution of the Federal Republic of Nigeria 1999"
            className={field}
          />
        </label>
        <label className="block">
          PDF file
          <input
            name="file"
            type="file"
            accept="application/pdf"
            required
            className={field}
          />
        </label>
        <label className="block">
          Admin password
          <input name="password" type="password" required className={field} />
        </label>
        <button
          disabled={busy}
          className="rounded-full bg-brand px-6 py-2 font-semibold text-on-brand disabled:opacity-50"
        >
          {busy ? "Uploading..." : "Upload"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}
      {result && (
        <section className="mt-6">
          <p>
            Saved {result.pageCount} pages ({result.emptyPages} had no text).
          </p>
          <h2 className="mt-4 font-semibold">Start of the extracted text</h2>
          <pre className="mt-2 whitespace-pre-wrap text-sm">{result.preview}</pre>
        </section>
      )}
    </main>
  );
}
