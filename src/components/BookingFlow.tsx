'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Phone,
  User,
  Mail,
  AlertCircle,
} from 'lucide-react';
import type { Service } from '../lib/supabase';

const LA_RIOJA_TZ = 'America/Argentina/La_Rioja';
const AR_OFFSET = '-03:00';

interface BookingFlowProps {
  services: Service[];
  selectedServiceId: string;
  onSelectService: (serviceId: string) => void;
}

function getTodayInLaRiojaISO() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: LA_RIOJA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function BookingFlow({
  services,
  selectedServiceId,
  onSelectService,
}: BookingFlowProps) {
  const [todayStr, setTodayStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedData, setConfirmedData] = useState<{
    serviceName: string;
    date: string;
    time: string;
    clientName: string;
  } | null>(null);

  useEffect(() => {
    const today = getTodayInLaRiojaISO();
    setTodayStr(today);
    setDateStr(today);
  }, []);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const isSunday = useMemo(() => {
    if (!dateStr) return false;
    const d = new Date(`${dateStr}T12:00:00${AR_OFFSET}`);
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: LA_RIOJA_TZ,
      weekday: 'short',
    }).format(d);
    return weekday === 'Sun';
  }, [dateStr]);

  // Consultar horarios disponibles cuando cambia servicio o fecha
  useEffect(() => {
    setSelectedTime('');
    setErrorMsg(null);

    if (!selectedServiceId || !dateStr || isSunday) {
      setSlots([]);
      return;
    }

    let cancelled = false;
    async function fetchAvailability() {
      setLoadingSlots(true);
      try {
        const res = await fetch(
          `/api/availability?date=${encodeURIComponent(dateStr)}&serviceId=${encodeURIComponent(
            selectedServiceId
          )}`
        );
        const data = await res.json();
        if (!cancelled) {
          if (res.ok) {
            setSlots(data.slots || []);
          } else {
            setSlots([]);
            setErrorMsg(data.error || 'No se pudieron cargar los horarios.');
          }
        }
      } catch {
        if (!cancelled) {
          setSlots([]);
          setErrorMsg('Error de conexión al consultar horarios.');
        }
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    }

    fetchAvailability();
    return () => {
      cancelled = true;
    };
  }, [selectedServiceId, dateStr, isSunday]);

  const morningSlots = slots.filter((t) => t < '14:00');
  const eveningSlots = slots.filter((t) => t >= '14:00');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedServiceId || !dateStr || !selectedTime) {
      setErrorMsg('Seleccioná servicio, fecha y horario antes de confirmar.');
      return;
    }

    setSubmitting(true);
    try {
      // Enviamos el horario exacto con zona horaria de La Rioja (-03:00)
      const startTimeAR = `${dateStr}T${selectedTime}:00${AR_OFFSET}`;

      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: selectedServiceId,
          startTime: startTimeAR,
          clientName,
          clientPhone,
          clientEmail,
          notes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'No se pudo reservar el turno.');
        return;
      }

      setConfirmedData({
        serviceName: selectedService?.name || 'Peluquería',
        date: dateStr,
        time: selectedTime,
        clientName: clientName.trim(),
      });
    } catch {
      setErrorMsg('Ocurrió un error de red al guardar el turno.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetBooking = () => {
    setConfirmedData(null);
    setSelectedTime('');
    setNotes('');
    setErrorMsg(null);
  };

  return (
    <section id="turnos" className="bg-neutral-50 py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-neutral-500 uppercase">
            Reserva Instantánea
          </p>
          <h2 className="mt-2 text-3xl font-light tracking-tight text-neutral-950 sm:text-4xl">
            Agendá tu Turno de Peluquería
          </h2>
          <p className="mt-2 text-sm text-neutral-600">
            Atención de Lunes a Sábados: 09:30 a 13:00 hs y 17:30 a 22:00 hs.
          </p>
        </div>

        {confirmedData ? (
          <div className="border border-black bg-white p-8 text-center sm:p-12">
            <CheckCircle2 className="mx-auto h-12 w-12 text-black" />
            <h3 className="mt-4 text-2xl font-medium text-neutral-950">
              ¡Turno confirmado!
            </h3>
            <p className="mt-2 text-sm text-neutral-600">
              Te esperamos en <strong>Carpe Diem</strong>, {confirmedData.clientName}.
            </p>

            <div className="mx-auto mt-6 max-w-md border border-neutral-200 bg-neutral-50 p-5 text-left text-sm">
              <div className="flex justify-between border-b border-neutral-200 pb-2">
                <span className="text-neutral-500">Servicio:</span>
                <span className="font-medium text-neutral-950">
                  {confirmedData.serviceName}
                </span>
              </div>
              <div className="flex justify-between border-b border-neutral-200 py-2">
                <span className="text-neutral-500">Fecha:</span>
                <span className="font-medium text-neutral-950">
                  {confirmedData.date.split('-').reverse().join('/')}
                </span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-neutral-500">Horario:</span>
                <span className="font-medium text-neutral-950">
                  {confirmedData.time} hs
                </span>
              </div>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={`https://wa.me/5493804936939?text=${encodeURIComponent(
                  `Hola Carpe Diem! Acabo de reservar un turno online:\n- Nombre: ${
                    confirmedData.clientName
                  }\n- Servicio: ${confirmedData.serviceName}\n- Fecha: ${confirmedData.date
                    .split('-')
                    .reverse()
                    .join('/')}\n- Hora: ${confirmedData.time} hs`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-black px-6 py-3.5 text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-neutral-800"
              >
                Enviar comprobante por WhatsApp
              </a>
              <button
                type="button"
                onClick={resetBooking}
                className="border border-neutral-300 px-6 py-3.5 text-xs font-semibold tracking-wider text-neutral-800 uppercase transition hover:border-black"
              >
                Sacar otro turno
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="space-y-8 border border-neutral-200 bg-white p-6 shadow-sm sm:p-10"
          >
            {/* Paso 1: Servicio */}
            <div>
              <label className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-neutral-950 uppercase">
                <span className="flex h-5 w-5 items-center justify-center bg-black text-[11px] text-white">
                  1
                </span>
                Elegí el servicio
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => onSelectService(e.target.value)}
                required
                className="w-full border border-neutral-300 bg-white px-4 py-3.5 text-sm text-neutral-950 focus:border-black focus:outline-none"
              >
                <option value="" disabled>
                  Seleccioná un servicio de peluquería...
                </option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.duration_minutes} min) — $
                    {Number(s.price).toLocaleString('es-AR')}
                  </option>
                ))}
              </select>
            </div>

            {/* Paso 2: Fecha y Horario */}
            <div className="border-t border-neutral-200 pt-8">
              <label className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-neutral-950 uppercase">
                <span className="flex h-5 w-5 items-center justify-center bg-black text-[11px] text-white">
                  2
                </span>
                Elegí fecha y horario disponible
              </label>

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs text-neutral-500">
                    Fecha del turno
                  </span>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-neutral-500" />
                    <input
                      type="date"
                      min={todayStr}
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      required
                      className="w-full border border-neutral-300 bg-white py-3 pr-4 pl-10 text-sm text-neutral-950 focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs text-neutral-500">
                    Horarios libres
                  </span>

                  {!selectedServiceId ? (
                    <div className="border border-dashed border-neutral-300 p-4 text-xs text-neutral-500">
                      Primero elegí un servicio para calcular la duración.
                    </div>
                  ) : isSunday ? (
                    <div className="border border-neutral-300 bg-neutral-100 p-4 text-xs text-neutral-700">
                      Los domingos el salón permanece cerrado. Elegí entre lunes y sábado.
                    </div>
                  ) : loadingSlots ? (
                    <div className="flex items-center gap-2 border border-neutral-200 p-4 text-xs text-neutral-600">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Buscando turnos disponibles...
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="border border-neutral-300 bg-neutral-100 p-4 text-xs text-neutral-700">
                      No quedan horarios disponibles para esta fecha. Probá otro día.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {morningSlots.length > 0 && (
                        <div>
                          <p className="mb-2 flex items-center gap-1 text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
                            <Clock className="h-3 w-3" /> Turno Mañana (09:30 – 13:00)
                          </p>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {morningSlots.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => setSelectedTime(slot)}
                                className={`border py-2 text-xs font-medium transition ${
                                  selectedTime === slot
                                    ? 'border-black bg-black text-white'
                                    : 'border-neutral-300 bg-white text-neutral-900 hover:border-black'
                                }`}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {eveningSlots.length > 0 && (
                        <div>
                          <p className="mb-2 flex items-center gap-1 text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
                            <Clock className="h-3 w-3" /> Turno Tarde (17:30 – 22:00)
                          </p>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {eveningSlots.map((slot) => (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => setSelectedTime(slot)}
                                className={`border py-2 text-xs font-medium transition ${
                                  selectedTime === slot
                                    ? 'border-black bg-black text-white'
                                    : 'border-neutral-300 bg-white text-neutral-900 hover:border-black'
                                }`}
                              >
                                {slot}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Paso 3: Datos personales */}
            <div className="border-t border-neutral-200 pt-8">
              <label className="mb-4 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-neutral-950 uppercase">
                <span className="flex h-5 w-5 items-center justify-center bg-black text-[11px] text-white">
                  3
                </span>
                Tus datos para confirmar
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-1 block text-xs text-neutral-600">
                    Nombre y Apellido *
                  </span>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-neutral-400" />
                    <input
                      type="text"
                      required
                      placeholder="Ej: Martín Gómez"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full border border-neutral-300 py-3 pr-4 pl-10 text-sm focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-xs text-neutral-600">
                    WhatsApp / Teléfono *
                  </span>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-neutral-400" />
                    <input
                      type="tel"
                      required
                      placeholder="Ej: 3804123456"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full border border-neutral-300 py-3 pr-4 pl-10 text-sm focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <span className="mb-1 block text-xs text-neutral-600">
                    Email (opcional, para recibir confirmación)
                  </span>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-neutral-400" />
                    <input
                      type="email"
                      placeholder="tuemail@ejemplo.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="w-full border border-neutral-300 py-3 pr-4 pl-10 text-sm focus:border-black focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <span className="mb-1 block text-xs text-neutral-600">
                    Comentario adicional (opcional)
                  </span>
                  <input
                    type="text"
                    placeholder="Ej: Corte con tijera arriba y degradé bajo"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full border border-neutral-300 px-4 py-3 text-sm focus:border-black focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 border border-black bg-neutral-100 p-4 text-xs text-neutral-950">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedServiceId || !selectedTime}
              className="flex w-full items-center justify-center gap-2 bg-black py-4 text-xs font-semibold tracking-[0.2em] text-white uppercase transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirmando turno...
                </>
              ) : (
                'Confirmar Reserva'
              )}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}