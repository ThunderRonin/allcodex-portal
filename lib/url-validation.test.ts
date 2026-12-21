import { afterEach, describe, expect, it, vi } from "vitest";
import { validateAllKnowerUrl } from "./url-validation";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("validateAllKnowerUrl", () => {
  it("rejects plain-HTTP public URLs in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLKNOWER_URL", "");
    expect(() => validateAllKnowerUrl("http://allknower.example.com")).toThrow(
      "AllKnower URL must use HTTPS in production",
    );
  });

  it("allows the operator-configured localhost backend in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLKNOWER_URL", "http://localhost:3001");
    expect(validateAllKnowerUrl("http://localhost:3001")).toBe("http://localhost:3001");
  });

  it("still rejects localhost in production when not the configured backend", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLKNOWER_URL", "http://localhost:3001");
    expect(() => validateAllKnowerUrl("http://localhost:9999")).toThrow(
      "AllKnower URL must use HTTPS in production",
    );
  });

  it("allows plain HTTP outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ALLKNOWER_URL", "");
    expect(validateAllKnowerUrl("http://localhost:3001")).toBe("http://localhost:3001");
  });
});
