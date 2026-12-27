import { NextResponse } from "next/server";
import {
    ADMIN_COOKIE_NAME,
    createAdminSessionCookieValue,
    getAdminCookieOptions,
    verifyAdminPassword,
} from "@/src/lib/admin-auth";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const password = typeof body?.password === "string" ? body.password : "";

        if (!verifyAdminPassword(password)) {
            return NextResponse.json(
                { error: "Contraseña incorrecta." },
                { status: 401 }
            );
        }

        const token = createAdminSessionCookieValue();
        if (!token) {
            return NextResponse.json(
                { error: "Configuración de sesión incompleta." },
                { status: 500 }
            );
        }

        const response = NextResponse.json({ ok: true }, { status: 200 });
        response.cookies.set(ADMIN_COOKIE_NAME, token, getAdminCookieOptions());
        return response;
    } catch {
        return NextResponse.json({ error: "Error interno." }, { status: 500 });
    }
}