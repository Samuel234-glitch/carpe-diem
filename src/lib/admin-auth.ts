import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "cd_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function getSessionSecret(): string {
    const secret =
      process.env.ADMIN_SESSION_SECRET?.trim() ||
      process.env.ADMIN_PASSWORD?.trim() ||
      "";
    return secret;
}

function signPayload(payloadB64: string, secret: string): string {
    return crypto 
      .createHmac("sha256", secret)
      .update(payloadB64)
      .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminPassword(provided: string): boolean {
    const expected = process.env.ADMIN_PASSWORD?.trim();
    if (!expected || !provided) return false;
    return safeEqual(provided.trim(), expected);
}

export function createAdminSessionCookieValue(): string | null {
    const secret = getSessionSecret();
    if (!secret) return null;

    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
    const payload = JSON.stringify({ role: "admin", exp });
    const payloadB64 = Buffer.from(payload).toString("base64url");
    const sig = signPayload(payloadB64, secret);

    return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): boolean {
    const secret = getSessionSecret();
    if (!secret || !token) return false;

    const parts = token.split(".");
    if (parts.length !== 2) return false;

    const [payloadB64, providedSig] = parts;
    const expectedSig = signPayload(payloadB64, secret);
    if (!safeEqual(providedSig, expectedSig)) return false;

    try {
        const raw = Buffer.from(payloadB64, "base64url").toString("utf8");
        const parsed = JSON.parse(raw) as { role?: string; exp?: number };
        if (parsed.role !== "admin" || typeof parsed.exp !== "number") return false;
        return parsed.exp > Math.floor(Date.now() / 1000);
    } catch {
        return false;
    }
}

export async function isAdminRequestAuthorized(request?: Request): Promise<boolean> {
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (verifyAdminSessionToken(cookieToken)) {
        return true;
    }

    if (request) {
        const headerPwd = request.headers.get("x-admin-password");
        if (headerPwd && verifyAdminPassword(headerPwd)) {
            return true;
        }
    }
    
    return false;
}

export function getAdminCookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: SESSION_TTL_SECONDS,
    };
}