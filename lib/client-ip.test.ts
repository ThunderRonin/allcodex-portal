import { describe, expect, it } from "vitest";
import {
    PORTAL_CLIENT_IP_HEADER,
    getPortalClientIp,
    normalizeIp,
    parseTrustedProxies,
    resolveClientIp,
} from "./client-ip";

describe("Portal client IP resolution", () => {
    it("ignores client-supplied X-Forwarded-For from an untrusted socket", () => {
        expect(resolveClientIp("203.0.113.5", "198.51.100.1")).toBe("203.0.113.5");
    });

    it("trusts X-Forwarded-For from loopback", () => {
        expect(resolveClientIp("127.0.0.1", "198.51.100.1")).toBe("198.51.100.1");
        expect(resolveClientIp("::1", "198.51.100.1")).toBe("198.51.100.1");
    });

    it("walks the forwarded chain right-to-left skipping trusted proxies", () => {
        expect(
            resolveClientIp("127.0.0.1", "1.2.3.4, 10.0.0.2", ["10.0.0.2"]),
        ).toBe("1.2.3.4");
    });

    it("normalizes IPv4-mapped loopback before trusting it", () => {
        expect(resolveClientIp("::ffff:127.0.0.1", "2001:db8::10")).toBe("2001:db8::10");
    });

    it("returns null without a valid socket peer", () => {
        expect(resolveClientIp(undefined, "203.0.113.9")).toBeNull();
        expect(resolveClientIp("not-an-ip", "203.0.113.9")).toBeNull();
    });

    it("parses and normalizes TRUSTED_PROXIES", () => {
        expect(parseTrustedProxies(" 10.0.0.2, ::ffff:192.168.1.5, garbage ")).toEqual([
            "10.0.0.2",
            "192.168.1.5",
        ]);
        expect(parseTrustedProxies(undefined)).toEqual([]);
    });

    it("reads only the server-resolved client IP header", () => {
        const req = (headers: HeadersInit) => ({ headers: new Headers(headers) });

        expect(getPortalClientIp(req({ [PORTAL_CLIENT_IP_HEADER]: "203.0.113.7" }))).toBe("203.0.113.7");
        expect(getPortalClientIp(req({ [PORTAL_CLIENT_IP_HEADER]: "203.0.113.7, 10.0.0.1" }))).toBeNull();
        expect(getPortalClientIp(req({ "x-forwarded-for": "203.0.113.7" }))).toBeNull();
        expect(getPortalClientIp(req({}))).toBeNull();
        expect(normalizeIp("::ffff:203.0.113.7")).toBe("203.0.113.7");
    });
});
