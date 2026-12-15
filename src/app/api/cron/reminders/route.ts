import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";
import { sendBookingReminder } from "@/src/lib/notifications";

function isCronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const authHeader = request.headers.get('authorization');
  return authHeader === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  const now = new Date();
  const windowStart = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString();

  const db = getServiceSupabase();

  const { data: dueAppointments, error } = await db
    .from('appointments')
    .select(
      `
      id,
      client_name,
      client_phone,
      client_email,
      start_time,
      reminder_sent,
      services (
        name
      )
    `
    )
    .eq('status', 'confirmed')
    .eq('reminder_sent', false)
    .gte('start_time', windowStart)
    .lte('start_time', windowEnd);

  if (error) {
    console.error('Error buscando turnos para recordatorio:', error);
    return NextResponse.json({ error: 'Error al consultar turnos.' }, { status: 500 });
  }

  let processed = 0;

  for (const appt of dueAppointments || []) {
    const serviceObj = Array.isArray(appt.services) ? appt.services[0] : appt.services;
    const sent = await sendBookingReminder({
      id: appt.id,
      clientName: appt.client_name,
      clientEmail: appt.client_email,
      clientPhone: appt.client_phone,
      serviceName: serviceObj?.name || 'Peluquería',
      startTimeISO: appt.start_time,
    });

    if (sent) {
      await db 
        .from('appointments')
        .update({ reminder_sent: true })
        .eq('id', appt.id);
      processed += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    checked: (dueAppointments || []).length,
    remindersSent: processed,
  });
}
