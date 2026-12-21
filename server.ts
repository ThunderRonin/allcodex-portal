import { createServer } from "node:http";
import {
    PORTAL_CLIENT_IP_HEADER,
    parseTrustedProxies,
    resolveClientIp,
} from "./lib/client-ip";

const port = Number(process.env.PORT) || 3000;
const hostname = "0.0.0.0";
const trustedProxies = parseTrustedProxies(process.env.TRUSTED_PROXIES);

async function main() {
    const env = process.env as Record<string, string | undefined>;
    if (!env.NODE_ENV) env.NODE_ENV = "production";
    const next = (await import("next")).default;
    const app = next({ dev: false, hostname, port });
    const handle = app.getRequestHandler();
    await app.prepare();

    const server = createServer((req, res) => {
        const rawForwarded = req.headers["x-forwarded-for"];
        const forwarded = Array.isArray(rawForwarded) ? rawForwarded.join(",") : rawForwarded;
        const clientIp = resolveClientIp(req.socket.remoteAddress, forwarded, trustedProxies);

        // Overwrite any client-supplied values so only the resolved peer/proxy IP is trusted.
        delete req.headers[PORTAL_CLIENT_IP_HEADER];
        if (clientIp) {
            req.headers[PORTAL_CLIENT_IP_HEADER] = clientIp;
            req.headers["x-forwarded-for"] = clientIp;
        } else {
            delete req.headers["x-forwarded-for"];
        }

        Promise.resolve(handle(req, res)).catch((err) => {
            console.error("Portal request error:", err);
            if (!res.headersSent) res.statusCode = 500;
            if (!res.writableEnded) res.end("Internal Server Error");
        });
    });

    server.listen(port, hostname, () => {
        console.log(`AllCodex Portal listening on http://${hostname}:${port}`);
    });
}

main().catch((err) => {
    console.error("Portal failed to start:", err);
    process.exit(1);
});
