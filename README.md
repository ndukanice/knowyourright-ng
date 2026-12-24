# KnowYourRight NG

Ask questions about the 1999 Constitution of the Federal Republic of Nigeria and get answers with their sources. Built with RAG (retrieval-augmented generation). For learning only, not legal advice.

**Status:** upload, chunking, embeddings and chat with sources work. Each question is answered on its own.

## Run locally

1. `npm install`
2. Start Docker Desktop, then run `npx supabase start`. It runs Supabase locally and applies `supabase/migrations`.
3. Copy `.env.example` to `.env.local` and fill it in with the values from `npx supabase status`.
4. `npm run dev`, then upload the PDF at http://localhost:3000/admin
5. Add your Gemini key to `.env.local`, then `npm run ingest` to chunk and embed it.

```bash
npm test
npm run lint
npm run build
```
