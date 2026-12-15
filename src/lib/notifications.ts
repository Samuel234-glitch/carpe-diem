import { Resend } from "resend";
import twilio from 'twilio';

export interface NotificationPayload {
    id: string;
    clientName: string;
    clientPhone: string;
    clientEmail?: string | null;
    serviceName: string;
    startTimeISO: string;
}

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const twilioClient =
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;

function formatArgentinaWhatsApp(rawPhone: string): string | null {
    const digits = rawPhone.replace(/\D/g, '');
    if (!digits) return null;

    if (digits.startsWith('549') && digits.length >= 12) {
        return `whatsapp:+${digits}`;
    }
    if (digits.startsWith('549') && digits.length >= 11) {
        return `whatsapp:+549${digits.slice(2)}`;
    }
    if (digits.startsWith('0')) {
        return `whatsapp:+549${digits.slice(1)}`;
    }
    return `whatsapp:+549${digits}`;
}

function formatDateTimeAR(isoString: string) {
    const date = new Date(isoString);
    const dateStr = date.toLocaleDateString('es-AR', {
        timeZone: 'America/Argentina/La_Rioja',
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
    });
    const timeStr = date.toLocaleDateString('es-AR', {
        timeZone: 'America/Argentina/La_Rioja',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });
    return { dateStr, timeStr };
}

export async function sendBookingConfirmation(payload: NotificationPayload) {
    const { dateStr, timeStr } = formatDateTimeAR(payload.startTimeISO);

    if (resend && payload.clientEmail) {
        const formAddress =
          process.env.RESEND_FROM_EMAIL || 'Carpe Diem <onboarding@resend.dev>';

        try {
            await resend.emails.send({
                from: formAddress,
                to: payload.clientEmail,
                subject: `Turno confirmado en Carpe Diem - ${dateStr} a las ${timeStr} hs`,
                html: `
                  <div style="font-family: Arial, sans-serif, max-width: 520px; margin: 0 auto; color: #111;">
                    <h2 style="margin-bottom: 4px;">Carpe Diem - Peluquería &amp; Estética </h2>
                    <p style="color: #555; margin-top: 0;">La Rioja Capital</p>
                    <p>Hola <strong>${payload.clientName}</strong>, tu turno quedó confirmado:</p>
                    <ul style="line-height: 1.7; padding-left: 18px;">
                      <li><strong>Servicio:</strong> ${payload.serviceName}</li>
                      <li><strong>Día:</strong> ${dateStr}</li>
                      <li><strong>Horario:</strong> ${timeStr} hs</li>
                    </ul>
                    <p style="font-size: 13px; color: #555;">
                      Si necesitás reprogramar o cancelar, avisános por WhatsApp al <strong>3804 936939</strong>.
                    </p>
                  </div>
                `,
            });
        } catch (err) {
            console.error('Error enviando email de confirmación con Resend:', err);
        }
    }

    const toWhatsApp = formatArgentinaWhatsApp(payload.clientPhone);
    const fromWhatsApp = process.env.TWILIO_WHATSAPP_FROM;

    if (twilioClient && toWhatsApp && fromWhatsApp) {
        const body =
          `Hola ${payload.clientName}, tu turno en *Carpe Diem* está confirmado:\n` +
          `- Servicio: ${payload.serviceName}\n` +
          `- Día: ${dateStr}\n` +
          `- Hora: ${timeStr} hs\n` +
          `Cualquier consulta escribinos al 3804 936939.`;

        try {
            await twilioClient.messages.create({
                from: fromWhatsApp,
                to: fromWhatsApp,
                body,
            });
        } catch (err) {
            console.error('Error enviando WhatsApp de confirmación:', err);
        }
    }
}

export async function sendBookingReminder(payload: NotificationPayload) {
    const { dateStr, timeStr } = formatDateTimeAR(payload.startTimeISO);
    let sentAny = false;

    const toWhatsApp = formatArgentinaWhatsApp(payload.clientPhone);
    const fromWhatsApp = process.env.TWILIO_WHATSAPP_FROM;

    if (twilioClient && toWhatsApp && fromWhatsApp) {
        const body =
          `Recordatorio de *Carpe Diem*: te esperamos hoy (${dateStr}) a las *${timeStr} hs* ` +
          `para tu servicio de *${payload.serviceName}*.\n` +
          `Si no podés asistir, avisanos así liberamos el lugar.`;

        try {
            await twilioClient.messages.create({
                from: fromWhatsApp,
                to: toWhatsApp,
                body,
            });
            sentAny = true;
        } catch (err) {
            console.error('Error enviando recordatorio al WhatsApp:', err);
        }
    }

    if (resend && payload.clientEmail) {
        const formAddress =
          process.env.RESEND_FROM_EMAIL || 'Carpe Diem <onboarding@resend.dev>';

        try {
            await resend.emails.send({
                from: formAddress,
                to: payload.clientEmail,
                subject: `Recordatorio de tu turno de hoy a las ${timeStr} hs - Carpe Diem`,
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #111;">
                    <h3>Recordatorio de turno - Carpe Diem</h3>
                    <p>Hola <strong>${payload.clientName}</strong>, te recordamos tu turno programado:</p>
                    <ul style="line-height: 1.7; padding-left: 18px;">
                      <li><strong>Servicio:</strong> ${payload.serviceName}</li>
                      <li><strong>Día:</strong> ${dateStr}</li>
                      <li><strong>Horario:</strong> ${timeStr} hs</li>
                    </ul>
                  </div>
                `,
            });
            sentAny = true;
        } catch (err) {
            console.error('Error enviando recordatorio al Email:', err);
        }
    }

    return sentAny;
}