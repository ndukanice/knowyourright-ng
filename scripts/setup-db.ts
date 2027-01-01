// Run with: npm run db:setup
// 1. Creates the tables.  2. Creates a login that can only read, for the live
// site, and saves its connection string in .env.vercel (Git ignores it).
// Safe to run again, but the read-only login then gets a new password.
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { db } from "../src/lib/db.ts";

const READER = "site_reader";
const sql = db();

await sql.unsafe(readFileSync("db/schema.sql", "utf8"));

const password = randomBytes(24).toString("hex");
const [existing] = await sql`select 1 from pg_roles where rolname = ${READER}`;
await sql.unsafe(`${existing ? "alter" : "create"} role ${READER} login password '${password}'`);
await sql.unsafe(`grant usage on schema public to ${READER}`);
await sql.unsafe(`grant select on documents, pages, chunks to ${READER}`);

const url = new URL(process.env.DATABASE_URL!);
url.username = READER;
url.password = password;
writeFileSync(".env.vercel", `DATABASE_URL=${url}\n`);

await sql.end();
console.log("Tables ready. The live site's read-only DATABASE_URL is in .env.vercel");
