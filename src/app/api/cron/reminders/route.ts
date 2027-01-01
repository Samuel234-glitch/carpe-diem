import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";
import { isCronRequestAuthorized } from "@/src/lib/cron-auth";
import {
  formatArgentinaWhatsApp,
  sendBookingReminder,
} from "@/src/lib/notifications";

export const runtime = "nodejs";

interface ReminderAppointment {
  id: string;
  client_name: string;
  client_phone: string | null;
  client_email: string | null;
  start_time: string;
  status: string;
  reminder_sent: boolean | null;
  services:
    | {
        name: string;
      }
    | {
        name: string;
      }[]
    | null;
}

function getServiceName(services: ReminderAppointment["services"]): string {
  if (!services) return "Servicio";
  if (Array.isArray(services)) return services[0]?.name || "Servicio";
  return services.name || "Servicio";
}

function hasAnyReminderChannel(appt: ReminderAppointment): boolean {
  const hasResend = Boolean(
    process.env.RESEND_API_KEY?.trim() && appt.client_email?.trim()
  );

  const hasTwilio = Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_WHATSAPP_FROM?.trim() &&
      appt.client_phone &&
      formatArgentinaWhatsApp(appt.client_phone)
  );

  return hasResend || hasTwilio;
}

export async function GET(request: Request) {
  if (!isCronRequestAuthorized(request)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const db = getServiceSupabase();

  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
    const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

    const { data: appointments, error } = await db
      .from("appointments")
      .select(
        `
        id,
        client_name,
        client_phone,
        client_email,
        start_time,
        status,
        reminder_sent,
        services (
          name
        )
      `
      )
      .eq("status", "confirmed")
      .or("reminder_sent.is.null,reminder_sent.eq.false")
      .gte("start_time", windowStart)
      .lte("start_time", windowEnd)
      .order("start_time", { ascending: true });

    if (error) {
      console.error("Error consultando turnos para recordatorios:", error);
      return NextResponse.json(
        { error: "No se pudieron consultar los turnos." },
        { status: 500 }
      );
    }

    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    for (const appt of (appointments || []) as ReminderAppointment[]) {
      if (!hasAnyReminderChannel(appt)) {
        skippedCount += 1;
        continue;
      }

      const { data: claimed, error: claimError } = await db
        .from("appointments")
        .update({ reminder_sent: true })
        .eq("id", appt.id)
        .eq("status", "confirmed")
        .or("reminder_sent.is.null,reminder_sent.eq.false")
        .select("id")
        .maybeSingle();

      if (claimError) {
        failedCount += 1;
        console.error(`Error reclamando turno ${appt.id}:`, claimError);
        continue;
      }

      if (!claimed) {
        skippedCount += 1;
        continue;
      }

      try {
        const sent = await sendBookingReminder({
          id: appt.id,
          clientName: appt.client_name,
          clientPhone: appt.client_phone ?? "",
          clientEmail: appt.client_email,
          serviceName: getServiceName(appt.services),
          startTimeISO: appt.start_time,
        });

        if (!sent) {
          await db
            .from("appointments")
            .update({ reminder_sent: false })
            .eq("id", appt.id);
          failedCount += 1;
          continue;
        }

        sentCount += 1;
      } catch (err) {
        await db
          .from("appointments")
          .update({ reminder_sent: false })
          .eq("id", appt.id);
        failedCount += 1;
        console.error(`Error enviando recordatorio para ${appt.id}:`, err);
      }
    }

    return NextResponse.json({
      ok: true,
      processed: (appointments || []).length,
      sent: sentCount,
      failed: failedCount,
      skipped: skippedCount,
    });
  } catch (err) {
    console.error("Error interno en GET /api/cron/reminders:", err);
    return NextResponse.json({ error: "Error interno." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}