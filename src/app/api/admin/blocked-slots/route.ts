import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";
import { isAdminRequestAuthorized } from '@/src/lib/admin-auth';

export const runtime = "nodejs";

export async function GET(request: Request) {
    if (!(await isAdminRequestAuthorized(request))) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const db = getServiceSupabase();
        const { data, error } = await db
          .from("blocked_slots")
          .select("id, reason, start_time, end_time, created_at")
          .order("start_time", { ascending: true });

        if (error) {
            console.error("Error listando bloqueos:", error);
            return NextResponse.json(
                { error: "No se pudieron obtener los bloqueos." },
                { status: 500 }
            );
        }

        return NextResponse.json({ blockedSlots: data ?? [] }, { status: 200 });
    } catch (err) {
        console.error("Error inesperado en GET /api/admin/blocked-slots:", err);
        return NextResponse.json({ error: "Error interno." }, { status: 500 });
    }
}

export async function POST(request: Request) {
    if (!(await isAdminRequestAuthorized(request))) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== "object") {
            return NextResponse.json({ error: "Payload inválido." }, { status: 400 });
        }

        const raw = body as Record<string, unknown>;
        const reason = typeof raw.reason === "string" ? raw.reason.trim() : "";
        const startRaw =
          typeof raw.start_time === "string"
            ? raw.start_time.trim()
            : typeof raw.startTime === "string"
              ? raw.startTime.trim()
              : "";
        const endRaw =
          typeof raw.end_time === "string"
            ? raw.end_time.trim()
            : typeof raw.endTime === "string"
              ? raw.endTime.trim()
              : "";

        if (reason.length < 2 || reason.length > 160) {
            return NextResponse.json(
                { error: "Ingresá un motivo válido (2 a 160 carácteres)." },
                { status: 400 }
            );
        }

        const startDate = new Date(startRaw);
        const endDate = new Date(endRaw);

        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
            return NextResponse.json(
                { error: "Las fechas de inicio y fin no son válidas." },
                { status: 400 }
            );
        }

        if (endDate.getTime() <= startDate.getTime()) {
            return NextResponse.json(
                { error: "La fecha de fin debe ser posterior a la de inicio." },
                { status: 400 }
            );
        }

        const db = getServiceSupabase();

        const { data: conflicts, error: conflictsError } = await db
          .from("appointments")
          .select("id, client_name, start_time")
          .neq("status", "cancelled")
          .lt("start_time", endDate.toISOString())
          .gt("end_time", startDate.toISOString());

        if (conflictsError) {
            console.error("Error revisando turnos afectados por bloqueo:", conflictsError);
        }

        const { data: created, error: insertError } = await db
          .from("blocked_slots")
          .insert({
            reason,
            start_time: startDate.toISOString(),
            end_time: endDate.toISOString(),
          })
          .select("id, reason, start_time, end_time, created_at")
          .single();

        if (insertError) {
            console.error("Error creando bloqueo:", insertError);
            return NextResponse.json(
                { error: "No se pudo guardar el bloqueo." },
                { status: 500 }
            );
        }

        return NextResponse.json(
            {
                blockedSlots: created,
                conflictingAppointments: conflicts ?? [],
            },
            { status: 201 }
        );
    } catch (err) {
        console.error("Error inesperado en POST /api/admin/blocked-slots:", err);
        return NextResponse.json({ error: "Error interno." }, { status: 500 });
    }
}