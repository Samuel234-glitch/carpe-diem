import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, getAdminCookieOptions } from "@/src/lib/admin-auth";

export async function POST() {
    const response = NextResponse.json({ ok: true }, { status: 200 });
    response.cookies.set(ADMIN_COOKIE_NAME, "", {
        ...getAdminCookieOptions(),
        maxAge: 0,
    });
    return response;
}