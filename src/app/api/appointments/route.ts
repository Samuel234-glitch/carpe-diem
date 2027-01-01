import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";
import { sendBookingConfirmation } from "@/src/lib/notifications";
import {
  checkRateLimit,
  getClientIp,
  validateAppointmentPayload,
} from "@/src/lib/appointment-guard";

const LA_RIOJA_TZ = "America/Argentina/La_Rioja";

const SHIFTS = [
  { startMin: 9 * 60 + 30, endMin: 13 * 60 },
  { startMin: 17 * 60 + 30, endMin: 22 * 60 },
];

function getLaRiojaDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: LA_RIOJA_TZ,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  return {
    isSunday: weekday === "Sun",
    dateKey: `${year}-${month}-${day}`,
    minutes: hour * 60 + minute,
  };
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`ip:${ip}`);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Demasiadas solicitudes. Intentá nuevamente en unos minutos." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSec) },
      }
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = validateAppointmentPayload(rawBody);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { serviceId, startTime, clientName, clientPhone, clientEmail, notes } =
      parsed.data;

    const phoneLimit = checkRateLimit(`phone:${clientPhone}`);
    if (!phoneLimit.allowed) {
      return NextResponse.json(
        { error: "Ya se registraron varios intentos para este teléfono." },
        {
          status: 429,
          headers: { "Retry-After": String(phoneLimit.retryAfterSec) },
        }
      );
    }

    const db = getServiceSupabase();

    const { data: service, error: serviceError } = await db
      .from("services")
      .select("id, name, duration_minutes, price, active")
      .eq("id", serviceId)
      .eq("active", true)
      .single();

    if (serviceError || !service) {
      return NextResponse.json(
        { error: "Servicio no disponible." },
        { status: 404 }
      );
    }

    const endDate = new Date(
      startTime.getTime() + service.duration_minutes * 60 * 1000
    );

    const startAR = getLaRiojaDateParts(startTime);
    const endAR = getLaRiojaDateParts(endDate);

    if (startAR.isSunday || endAR.isSunday) {
      return NextResponse.json(
        { error: "Carpe Diem no atiende los domingos." },
        { status: 400 }
      );
    }

    const fitsInShift =
      startAR.dateKey === endAR.dateKey &&
      SHIFTS.some(
        (shift) =>
          startAR.minutes >= shift.startMin &&
          endAR.minutes <= shift.endMin &&
          endAR.minutes > startAR.minutes
      );

    if (!fitsInShift) {
      return NextResponse.json(
        {
          error:
            "El horario elegido está fuera de las franjas de atención (09:30-13:00 y 17:30-22:00).",
        },
        { status: 400 }
      );
    }

    const { data: blockedRows, error: blockedError } = await db.rpc(
      "is_slot_blocked",
      {
        p_start: startTime.toISOString(),
        p_end: endDate.toISOString(),
      }
    );

    if (blockedError) {
      console.error("Error verificando bloqueos:", blockedError);
      return NextResponse.json(
        { error: "No se pudo verificar la disponibilidad del horario." },
        { status: 500 }
      );
    }

    const blockedSlot = Array.isArray(blockedRows) ? blockedRows[0] : null;
    if (blockedSlot) {
      return NextResponse.json(
        {
          error: `Horario no disponible por bloqueo (${blockedSlot.reason}).`,
        },
        { status: 409 }
      );
    }

    const { data: created, error: insertError } = await db
      .from("appointments")
      .insert({
        service_id: service.id,
        client_name: clientName,
        client_phone: clientPhone,
        client_email: clientEmail,
        start_time: startTime.toISOString(),
        end_time: endDate.toISOString(),
        status: "confirmed",
        reminder_sent: false,
        notes,
      })
      .select()
      .single();

    if (insertError) {
      if (insertError.code === "23P01") {
        return NextResponse.json(
          {
            error:
              "Ese horario acaba de ser reservado por otra persona. Elegí otro disponible.",
          },
          { status: 409 }
        );
      }
      console.error("Error al crear turno:", insertError);
      return NextResponse.json(
        { error: "No se pudo registrar el turno." },
        { status: 500 }
      );
    }

    await sendBookingConfirmation({
      id: created.id,
      clientName: created.client_name,
      clientPhone: created.client_phone,
      clientEmail: created.client_email,
      serviceName: service.name,
      startTimeISO: created.start_time,
    });

    return NextResponse.json(
      {
        appointment: created,
        service,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Error inesperado en POST /api/appointments:", err);
    return NextResponse.json(
      { error: "Error interno en el servidor." },
      { status: 500 }
    );
  }
}