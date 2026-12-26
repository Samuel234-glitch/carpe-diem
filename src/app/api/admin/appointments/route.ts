import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";

function isAuthorized(request: Request) {
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) return false;
    const provided = request.headers.get("x-admin-password");
    return provided === adminPassword;
}

export async function GET(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: "Contraseña incorrecta." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const dateFilter = searchParams.get("date");

    const db = getServiceSupabase();

    let query = db
        .from("appointments")
        .select(
            `
            id,
            client_name,
            client_phone,
            client_email,
            start_time,
            end_time,
            status,
            reminder_sent,
            notes,
            created_at,
            services (
                name,
                duration_minutes,
                price
            )
        `
        )
        .order("start_time", { ascending: true });

    if (dateFilter) {
        const from = new Date(`${dateFilter}T00:00:00-03:00`).toISOString();
        const to = new Date(`${dateFilter}T23:59:59-03:00`).toISOString();
        query = query.gte("start_time", from).lte("start_time", to);
    }

    const { data, error } = await query;

    if (error) {
        console.error("Error en GET /api/admin/appointments:", error);
        return NextResponse.json({ error: "No se pudieron cargar los turnos." }, { status: 500 });
    }

    return NextResponse.json({ appointments: data || [] });
}

export async function PATCH(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const { id, status } = await request.json();

        if (!id || !["confirmed", "completed", "cancelled"].includes(status)) {
            return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
        }

        const db = getServiceSupabase();
        const { data, error } = await db
            .from("appointments")
            .update({ status })
            .eq("id", id)
            .select()
            .single();

        if (error) {
            console.error("Error al actualizar turno:", error);
            return NextResponse.json({ error: "No se pudo actualizar el turno." }, { status: 500 });
        }

        return NextResponse.json({ appointment: data });
    } catch {
        return NextResponse.json({ error: "Error interno." }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    if (!isAuthorized(request)) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const { id } = await request.json();

        if (!id || typeof id !== "string") {
            return NextResponse.json({ error: "ID de turno inválido." }, { status: 400 });
        }

        const db = getServiceSupabase();
        const { data, error } = await db
            .from("appointments")
            .delete()
            .eq("id", id)
            .select("id")
            .maybeSingle();

        if (error) {
            console.error("Error al eliminar turno:", error);
            return NextResponse.json({ error: "No se pudo eliminar el turno." }, { status: 500 });
        }

        if (!data) {
            return NextResponse.json(
                { error: "El turno no existe o ya fue eliminado." },
                { status: 404 }
            );
        }

        return NextResponse.json({ deletedId: data.id }, { status: 200 });
    } catch {
        return NextResponse.json({ error: "Error interno." }, { status: 500 });
    }
}