import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";

// Vercel calls this once a day (see vercel.json). Supabase pauses free
// projects that are not used for a week, so this reads one row.
export async function GET() {
  await connection(); // run on every request, never at build time
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return Response.json({ ok: false }, { status: 503 });

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await supabase.from("documents").select("id").limit(1);
  if (error) {
    console.error("[keep-alive]", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true });
}
