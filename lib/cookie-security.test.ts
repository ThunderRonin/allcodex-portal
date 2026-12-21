import { afterEach, describe, expect, it, vi } from "vitest";
import { isCookieSecure } from "./cookie-security";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isCookieSecure", () => {
  it("defaults to secure in production when override is unset", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PORTAL_COOKIE_SECURE", "");
    expect(isCookieSecure()).toBe(true);
  });

  it("honors PORTAL_COOKIE_SECURE=false in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PORTAL_COOKIE_SECURE", "false");
    expect(isCookieSecure()).toBe(false);
  });

  it("honors PORTAL_COOKIE_SECURE=true outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("PORTAL_COOKIE_SECURE", "true");
    expect(isCookieSecure()).toBe(true);
  });
});
