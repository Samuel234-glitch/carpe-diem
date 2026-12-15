import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/src/lib/supabase";
import { sendBookingConfirmation } from "@/src/lib/notifications";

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
    try {
        const body = await request.json();
        const { serviceId, startTime, clientName, clientPhone, clientEmail, notes } = body;

        if (!serviceId || !startTime || !clientName?.trim() || !clientPhone?.trim()) {
            return NextResponse.json(
                { error: 'Completá servicio, fecha/hora, nombre y teléfono.' },
                { status: 400 }
            );
        }

        const startDate = new Date(startTime);
        if (Number.isNaN(startDate.getTime())) {
            return NextResponse.json({ error: 'Fecha y hora inválidas.' }, { status: 400 });
        }

        const db = getServiceSupabase();

        const { data: service, error: serviceError } = await db
            .from('services')
            .select('id, name, duration_minutes, price, active')
            .eq('id', serviceId)
            .eq('active', true)
            .single();

        if (serviceError || !service) {
            return NextResponse.json({ error: 'Servicio no disponible.' }, { status: 404 });
        }

        const endDate = new Date(startDate.getTime() + service.duration_minutes * 60 * 1000);

        const startAR = getLaRiojaDateParts(startDate);
        const endAR = getLaRiojaDateParts(endDate);

        if (startAR.isSunday || endAR.isSunday) {
            return NextResponse.json(
                { error: 'Carpe Diem no atiende los domingos.' },
                { status: 400 }
            );
        }

        // Asegura que el servicio empiece y termine el mismo día en La Rioja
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
                { error: 'El horario elegido está fuera de las franjas de atención (09:30-13:00 y 17:30-22:00).' },
                { status: 400 }
            );
        }

        const { data: created, error: insertError } = await db
            .from('appointments')
            .insert({
                service_id: service.id,
                client_name: clientName.trim(),
                client_phone: clientPhone.trim(),
                client_email: clientEmail?.trim() || null,
                start_time: startDate.toISOString(),
                end_time: endDate.toISOString(),
                status: 'confirmed',
                notes: notes?.trim() || null,
            })
            .select()
            .single();

        if (insertError) {
            if (insertError.code === '23P01') {
                return NextResponse.json(
                    { error: 'Ese horario acaba de ser reservado por otra persona. Elegí otro disponible.' },
                    { status: 409 }
                );
            }
            console.error('Error al crear turno:', insertError);
            return NextResponse.json({ error: 'No se pudo registrar el turno.' }, { status: 500 });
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
        console.error('Error inesperado en POST /api/appointments:', err);
        return NextResponse.json({ error: 'Error interno en el servidor.' }, { status: 500 });
    }
}