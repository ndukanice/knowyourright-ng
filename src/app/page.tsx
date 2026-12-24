import Chat from "@/components/Chat";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="text-3xl font-bold">KnowYourRight NG</h1>
      <p className="mt-3">
        Ask about the Constitution of the Federal Republic of Nigeria. Each
        question is answered on its own, with the passages it came from.
      </p>
      <p className="mt-2 text-sm text-gray-500">
        For learning only, not legal advice. Includes alterations up to the Fifth
        (2023). It does not include the Sixth Alteration on state police reported
        in December 2026.
      </p>
      <Chat />
    </main>
  );
}
