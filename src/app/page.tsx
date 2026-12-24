import Chat from "@/components/Chat";

export default function Home() {
  return (
    <>
      {/* The green, white, green of the flag */}
      <div aria-hidden className="flex h-1.5">
        <div className="flex-1 bg-[#008751]" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-[#008751]" />
      </div>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-10 sm:px-6">
        <header className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Constitution of Nigeria, 1999
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">
            KnowYourRight <span className="text-brand">NG</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-muted">
            Ask about the Constitution of the Federal Republic of Nigeria. Each
            question is answered on its own, with the passages it came from.
          </p>
        </header>
        <p className="mt-6 rounded-xl border border-line bg-surface/70 px-4 py-3 text-sm text-muted">
          <strong className="text-foreground">For learning only, not legal advice.</strong>{" "}
          Includes alterations up to the Fifth (2023). It does not include the
          Sixth Alteration on state police reported in December 2026.
        </p>
        <Chat />
      </main>
    </>
  );
}
