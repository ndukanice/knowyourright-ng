# KnowYourRight NG

Ask questions about the 1999 Constitution of the Federal Republic of Nigeria and get answers with their sources. Built with RAG (retrieval-augmented generation). For learning only, not legal advice.

**Live demo:** https://knowyourright-ng.vercel.app

![KnowYourRight NG answering how old you must be to run for president, citing Section 131](docs/screenshot.png)

**Status:** upload, chunking, embeddings and chat with sources work. Each question is answered on its own.

## Run locally

1. `npm install`
2. Create a free [Neon](https://neon.com) project.
3. Copy `.env.example` to `.env.local` and add its connection string, then run `npm run db:setup` to create the tables.
4. `npm run dev`, then upload the PDF at http://localhost:3000/admin
5. Add your Gemini key to `.env.local`, then `npm run ingest` to chunk and embed it.

```bash
npm test
npm run lint
npm run build
```

## Deployment

1. `npm run db:setup` also creates a login that can only read, and saves its connection string in `.env.vercel`.
2. Import the repo into Vercel with that read-only `DATABASE_URL` and `GOOGLE_GENERATIVE_AI_API_KEY`. Without the admin password and a login that can write, nobody can upload on the live site.
3. In the Vercel Firewall, rate limit `/api/chat` to 10 requests per 10 minutes for each IP address.
