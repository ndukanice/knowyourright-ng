# KnowYourRight NG

Ask questions about the 1999 Constitution of the Federal Republic of Nigeria and get answers with their sources. Built with RAG (retrieval-augmented generation). For learning only, not legal advice.

**Live demo:** https://knowyourright-ng.vercel.app

![KnowYourRight NG answering how old you must be to run for president, citing Section 131](docs/screenshot.png)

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

## Deployment

1. Create a Supabase project and run the files in `supabase/migrations` in its SQL Editor, in order.
2. Put its URL and secret key in `.env.cloud`, then run `npm run copy-to-cloud` to copy the local documents and embeddings.
3. Import the repo into Vercel with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `GOOGLE_GENERATIVE_AI_API_KEY`. Without the secret key and admin password, nobody can upload on the live site.
4. In the Vercel Firewall, rate limit `/api/chat` to 10 requests per 10 minutes for each IP address.

A daily Vercel cron job (`vercel.json`) calls `/api/keep-alive`, which makes one small database request, because Supabase pauses free projects after about a week without use.
