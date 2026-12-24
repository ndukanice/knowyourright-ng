-- KnowYourRight NG: tables for the source document, its pages and its chunks.
-- Run this once in the Supabase SQL Editor.

-- pgvector adds the "vector" column type and the distance operators.
create extension if not exists vector with schema extensions;

-- One row per uploaded PDF.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  file_name text not null,
  page_count integer not null,
  created_at timestamptz not null default now()
);

-- The raw text of each page, so we can re-chunk without uploading again.
create table public.pages (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents (id) on delete cascade,
  page_number integer not null,
  content text not null,
  unique (document_id, page_number)
);

-- Small passages with their embeddings. Filled in the next step.
create table public.chunks (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.documents (id) on delete cascade,
  chapter text,
  section text,
  page_start integer not null,
  page_end integer not null,
  content text not null,
  embedding extensions.vector(768)
);

create index chunks_document_id_idx on public.chunks (document_id);

-- HNSW index: finds the nearest embeddings without comparing against every row.
create index chunks_embedding_idx on public.chunks
  using hnsw (embedding extensions.vector_cosine_ops);

-- Row Level Security: anyone may read (the constitution is public),
-- but there are no insert, update or delete policies, so visitors cannot write.
alter table public.documents enable row level security;
alter table public.pages enable row level security;
alter table public.chunks enable row level security;

create policy "Anyone can read documents" on public.documents
  for select using (true);
create policy "Anyone can read pages" on public.pages
  for select using (true);
create policy "Anyone can read chunks" on public.chunks
  for select using (true);

-- Table permissions for the Supabase API roles.
grant select on public.documents, public.pages, public.chunks to anon, authenticated;
grant select, insert, update, delete on public.documents, public.pages, public.chunks to service_role;
