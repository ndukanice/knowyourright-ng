-- KnowYourRight NG: the source document, its pages and its chunks.
-- Applied by: npm run db:setup. Safe to run again.

-- pgvector adds the "vector" column type and the distance operators.
create extension if not exists vector;

-- One row per uploaded PDF.
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  file_name text not null,
  page_count integer not null,
  created_at timestamptz not null default now()
);

-- The raw text of each page, so we can re-chunk without uploading again.
create table if not exists pages (
  id bigint generated always as identity primary key,
  document_id uuid not null references documents (id) on delete cascade,
  page_number integer not null,
  content text not null,
  unique (document_id, page_number)
);

-- Small passages with their embeddings. Filled by: npm run ingest.
create table if not exists chunks (
  id bigint generated always as identity primary key,
  document_id uuid not null references documents (id) on delete cascade,
  chapter text,
  section text,
  page_start integer not null,
  page_end integer not null,
  content text not null,
  embedding vector(768)
);

create index if not exists chunks_document_id_idx on chunks (document_id);

-- HNSW index: finds the nearest embeddings without comparing against every row.
create index if not exists chunks_embedding_idx on chunks
  using hnsw (embedding vector_cosine_ops);
