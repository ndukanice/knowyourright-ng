-- Returns the chunks whose embeddings are closest to a question's embedding.
-- <=> is pgvector's cosine distance, so 1 - distance is the similarity:
-- the closer to 1, the closer in meaning.
create function public.match_chunks(
  query_embedding extensions.vector(768),
  match_count integer default 6
)
returns table (
  id bigint,
  chapter text,
  section text,
  page_start integer,
  page_end integer,
  content text,
  similarity double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select c.id, c.chapter, c.section, c.page_start, c.page_end, c.content,
         1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c
  where c.embedding is not null
  order by c.embedding <=> query_embedding
  limit least(match_count, 20);
$$;

grant execute on function public.match_chunks to anon, authenticated, service_role;
