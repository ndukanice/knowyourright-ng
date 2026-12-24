import { createHash, timingSafeEqual } from "node:crypto";

const MIN_LENGTH = 12;

const hash = (value: string) => createHash("sha256").update(value).digest();

// True only if the server has a long enough password set and it matches.
export function isAdmin(password: string | null): boolean {
  const expected = process.env.ADMIN_UPLOAD_PASSWORD;
  if (!expected || expected.length < MIN_LENGTH || !password) return false;
  // Compare in constant time, so response timing gives no hints.
  return timingSafeEqual(hash(password), hash(expected));
}
