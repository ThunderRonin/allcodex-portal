import { isIP } from "node:net";

/** Internal header set by Portal's server after resolving the trustworthy client IP. */
export const PORTAL_CLIENT_IP_HEADER = "x-portal-client-ip";

/** Loopback addresses are always trusted to supply X-Forwarded-For (same-host reverse proxy). */
export const LOOPBACK_PROXIES = ["127.0.0.1", "::1"] as const;

/** Normalize IPv4-mapped IPv6 addresses (e.g. ::ffff:127.0.0.1) to plain IPv4. */
export function normalizeIp(raw: string): string {
    const trimmed = raw.trim();
    if (trimmed.toLowerCase().startsWith("::ffff:")) {
        const v4 = trimmed.slice(7);
        if (isIP(v4) === 4) return v4;
    }
    return trimmed;
}

/** Parse a comma-separated TRUSTED_PROXIES value into normalized, valid IP addresses. */
export function parseTrustedProxies(raw: string | undefined): string[] {
    return (raw ?? "")
        .split(",")
        .map(normalizeIp)
        .filter((ip) => isIP(ip) !== 0);
}

/**
 * Resolve the real client IP for Portal requests.
 *
 * The socket peer is authoritative. X-Forwarded-For is honored only when the
 * socket peer is loopback or listed in `trustedProxies`, walking the chain
 * right-to-left so client-supplied entries cannot spoof the key.
 */
export function resolveClientIp(
    socketIp: string | null | undefined,
    forwardedFor: string | string[] | null | undefined,
    trustedProxies: readonly string[] = [],
): string | null {
    const directRaw = typeof socketIp === "string" ? normalizeIp(socketIp) : "";
    const direct = directRaw && isIP(directRaw) !== 0 ? directRaw : null;
    const trusted = new Set<string>([...LOOPBACK_PROXIES, ...trustedProxies.map(normalizeIp)]);

    if (direct && trusted.has(direct)) {
        const rawForwarded = Array.isArray(forwardedFor) ? forwardedFor.join(",") : forwardedFor;
        if (rawForwarded) {
            const hops = rawForwarded
                .split(",")
                .map(normalizeIp)
                .filter((ip) => isIP(ip) !== 0);
            for (let i = hops.length - 1; i >= 0; i--) {
                if (!trusted.has(hops[i])) return hops[i];
            }
        }
    }

    return direct;
}

/**
 * Read the sanitized client IP placed on the request by Portal's server.
 * Returns null for missing or malformed values; raw client headers are never trusted.
 */
export function getPortalClientIp(request: { headers: { get(name: string): string | null } }): string | null {
    const raw = request.headers.get(PORTAL_CLIENT_IP_HEADER);
    if (!raw) return null;
    const normalized = normalizeIp(raw);
    return isIP(normalized) !== 0 ? normalized : null;
}
