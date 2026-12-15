import { NextResponse } from "next/server";
import { supabase  } from "@/src/lib/supabase";
import { getAvailableSlots } from "@/src/lib/slots";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');
    const serviceId = searchParams.get('serviceId');

    if (!dateStr || !serviceId) {
        return NextResponse.json({ error: 'Faltam parámetros' }, { status: 400 });
    }

    const { data: service, error: sErr } = await supabase
        .from('services')
        .select('duration_minutes')
        .eq('id', serviceId)
        .single();

    if (sErr || !service) {
        return NextResponse.json({ error: 'Servicio no encontrado' }, { status: 404 });
    }

    const startOfDay = `${dateStr}T00:00:00Z`;
    const endOfDay = `${dateStr}T23:59:59Z`;

    const { data: appts, error: aErr } = await supabase
       .from('appointments')
       .select('start_time, end_time')
       .eq('status', 'confirmed')
       .gte('start_time', startOfDay)
       .lte('start_time', endOfDay);

    if (aErr) {
        return NextResponse.json({ error: 'Error al buscar turnos' }, { status: 500 });
    }

    const existing = (appts || []).map(a => ({
        start: new Date(a.start_time),
        end: new Date(a.end_time),
    }));

    const availableHours = getAvailableSlots(dateStr, service.duration_minutes, existing);

    return NextResponse.json({ slots: availableHours });
}