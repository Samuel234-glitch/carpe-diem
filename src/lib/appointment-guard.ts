const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUEST_PER_WINDOW =  8;

interface RateEntry {
    count: number;
    resetAt: number;
}

const rateStore = new Map<string, RateEntry>();

export function getClientIp(request: Request): string {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
        const first = forwarded.split(",")[0]?.trim();
        if (first) return first;
    }
    const realIp = request.headers.get("x-real-ip")?.trim();
    return realIp || "unknown";
}

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
    const now = Date.now();

    if (rateStore.size > 2000) {
        for (const [k, entry] of rateStore.entries()) {
            if (entry.resetAt <= now) rateStore.delete(k);
        }
    }

    const current = rateStore.get(key);
    if (!current || current.resetAt <= now) {
        rateStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
        return { allowed: true, retryAfterSec: 0 };
    }

    if (current.count >= MAX_REQUEST_PER_WINDOW) {
        const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
        return { allowed: false, retryAfterSec };
    }

    current.count += 1;
    return { allowed: true, retryAfterSec: 0 };
}

export interface ValidatedAppointmentInput {
    serviceId: string;
    clientName: string;
    clientPhone: string;
    clientEmail: string | null;
    startTime: Date;
    notes: string | null;
}

export function validateAppointmentPayload(
    raw: unknown
): { ok: true; data: ValidatedAppointmentInput } | { ok: false; error: string } {
    if (!raw || typeof raw !== "object") {
        return { ok: false, error: "Cuerpo de solicitud inválido." };
    }

    const body = raw as Record<string, unknown>;

    const serviceId = 
      typeof body.service_id === "string"
        ? body.service_id.trim()
        : typeof body.serviceId === "string"
          ? body.serviceId.trim()
          : "";

    const clientName =
      typeof body.client_name === "string"
        ? body.client_name.trim()
        : typeof body.clientName === "string"
          ? body.clientName.trim()
          : "";

    const rawPhone =
      typeof body.client_phone === "string"
        ? body.client_phone.trim()
        : typeof body.clientPhone === "string"
          ? body.clientPhone.trim()
          : "";

    const rawEmail =
      typeof body.client_email === "string"
        ? body.client_email.trim()
        : typeof body.clientEmail === "string"
          ? body.clientEmail.trim()
          : "";

    const rawStart =
      typeof body.start_time === "string"
        ? body.start_time.trim()
        : typeof body.startTime === "string"
          ? body.startTime.trim()
          : "";

    const rawNotes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 400) : "";

    if (!serviceId || serviceId.length > 100) {
        return { ok: false, error: "Seleccioná un servicio válido." };
    }

    if (clientName.length < 2 || clientName.length > 100) {
        return { ok: false, error: "Ingresá un nombre válido (2 a 100 carácteres)." };
    }

    const phoneDigits = rawPhone.replace(/\D/g, "");
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
        return { ok: false, error: "Ingresá un número de teléfono válido." };
    }

    let clientEmail: string | null = null;
    if (rawEmail) {
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) && rawEmail.length <= 160;
        if (!emailOk) {
            return { ok: false, error: "El correo electrónico no es válido." };
        }
        clientEmail = rawEmail.toLowerCase();
    }

    const startTime = new Date(rawStart);
    if (!rawStart || Number.isNaN(startTime.getTime())) {
        return { ok: false, error: "La fecha y hora del truno no son válidas." };
    }

    const minAllowed = Date.now() - 2 * 60 * 1000;
    if (startTime.getTime() < minAllowed) {
        return { ok: false, error: "No se pueden reservar turnos en el pasado." };
    }

    const maxAllowed = Date.now() + 180 * 24 * 60 * 60 * 1000;
    if (startTime.getTime() > maxAllowed) {
        return { ok: false, error: "La fecha seleccionada está fuera del rango habilitado." };
    }

    return {
        ok: true,
        data: {
            serviceId,
            clientName,
            clientPhone: phoneDigits,
            clientEmail,
            startTime,
            notes: rawNotes || null,
        },
    };
}