import crypto from "crypto";

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

export function isCronRequestAuthorized(request: Request): boolean {
    const expectedSecret = process.env.CRON_SECRET?.trim();
    if (!expectedSecret) return false;

    const authHeader = request.headers.get("authorization")?.trim() ?? "";
    if (authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice("Bearer ".length).trim();
        if (token && safeEqual(token, expectedSecret)) {
            return true;
        }
    }

    const headerSecret = request.headers.get("x-cron-secret")?.trim() ?? "";
    if (headerSecret && safeEqual(headerSecret, expectedSecret)) {
        return true;
    }

    return false;
}