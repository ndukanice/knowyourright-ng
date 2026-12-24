import { afterEach, describe, expect, it, vi } from "vitest";
import { isAdmin } from "./admin";

afterEach(() => vi.unstubAllEnvs());

describe("isAdmin", () => {
  it("accepts only the exact password", () => {
    vi.stubEnv("ADMIN_UPLOAD_PASSWORD", "a-long-test-password");
    expect(isAdmin("a-long-test-password")).toBe(true);
    expect(isAdmin("wrong-password")).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });

  it("refuses everyone if the password is missing or too short", () => {
    vi.stubEnv("ADMIN_UPLOAD_PASSWORD", "");
    expect(isAdmin("")).toBe(false);
    vi.stubEnv("ADMIN_UPLOAD_PASSWORD", "short");
    expect(isAdmin("short")).toBe(false);
  });
});
