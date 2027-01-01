"use client";

import { useCallback, useEffect, useState } from "react";

export interface BlockedSlotItem {
    id: string;
    reason: string;
    start_time: string;
    end_time: string;
    created_at: string;
}

interface ConflictingAppointment {
    id: string;
    client_name: string;
    start_time: string;
}

const LA_RIOJA_TZ = "America/Argentina/La_Rioja";

function localInputToIsoLaRioja(localValue: string): string | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(localValue.trim());
    if (!match) return null;
    const isoWithOffset = `${match[1]}T${match[2]}:00-03:00`;
    const parsed = new Date(isoWithOffset);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function formatRangeLaRioja(startIso: string, endIso: string): string {
    const start = new Date(startIso);
    const end = new Date(endIso);

    const dateOpts: Intl.DateTimeFormatOptions = {
        timeZone: LA_RIOJA_TZ,
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    };
    const timeOpts: Intl.DateTimeFormatOptions = {
        timeZone: LA_RIOJA_TZ,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    };

    const startDate = start.toLocaleDateString("es-AR", dateOpts);
    const endDate = end.toLocaleDateString("es-AR", dateOpts);
    const startTime = start.toLocaleTimeString("es-AR", timeOpts);
    const endTime = end.toLocaleTimeString("es-AR", timeOpts);

    if (startDate === endDate) {
        return `${startDate} - ${startTime} a ${endTime} hs`;
    }
    return `${startDate} ${startTime} hs → ${endDate} ${endTime} hs`;
}

export function BlockedSlotsManager() {
    const [slots, setSlots] = useState<BlockedSlotItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [submiting, setSubmiting] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [reason, setReason] = useState("");
    const [startLocal, setStartLocal] = useState("");
    const [endLocal, setEndLocal] = useState("");

    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [warningConflicts, setWarningConflicts] = useState<ConflictingAppointment[]>([]);

    const loadSlots = useCallback(async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const res = await fetch("/api/admin/blocked-slots", {
                cache: "no-store",
                credentials: "same-origin",
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setErrorMsg(data.error || "No se pudieron cargar los bloqueos.");
                return;
            }
            setSlots(Array.isArray(data.blockedSlots) ? data.blockedSlots : []);
        } catch {
            setErrorMsg("Error de red al consultar los bloqueos.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadSlots();
    }, [loadSlots]);

    async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setErrorMsg(null);
        setWarningConflicts([]);

        const startIso = localInputToIsoLaRioja(startLocal);
        const endIso = localInputToIsoLaRioja(endLocal);

        if (!reason.trim() || !startIso || !endIso) {
            setErrorMsg("Completá el motivo, el inicio y el fin del bloqueo.");
            return;
        }

        setSubmiting(true);
        try {
            const res = await fetch("/api/admin/blocked-slots", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    reason: reason.trim(),
                    start_time: startIso,
                    end_time: endIso,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setErrorMsg(data.error || "No se pudo crear el bloqueo.");
                return;
            }

            if (Array.isArray(data.conflictingAppointments) && data.conflictingAppointments.length > 0) {
                setWarningConflicts(data.conflictingAppointments);
            }

            setReason("");
            setStartLocal("");
            setEndLocal("");
            await loadSlots();
        } catch {
            setErrorMsg("Error de red al guardar el bloqueo.");
        } finally {
            setSubmiting(false);
        }
    }

    async function handleDelete(id: string) {
        setErrorMsg(null);
        setDeletingId(id);
        try {
            const res = await fetch(`/api/admin/blocked-slots/${id}`, {
                method: "DELETE",
                credentials: "same-origin",
            });
            const data = await res.json().catch(() => ({}));
            if(!res.ok) {
                setErrorMsg(data.error || "No se pudo eliminar el bloqueo.");
                return;
            }
            setSlots((prev) => prev.filter((item) => item.id !== id));
        } catch {
            setErrorMsg("Error de red al eliminar el bloqueo.");
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <section className="rounded-xl border border-neutral-800 bg-neutral-950 p-5 text-neutral-100">
            <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">Feriados y bloqueos horarios</h2>
                    <p className="text-xs text-neutral-400">
                        Horario local de referencia: La Rioja (UTC-3). Bloquea nuevas reservas en ese rango.
                    </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadSlots()}
                  disabled={loading}
                  className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs hover:bg-neutral-900 disabled:opacity-50"
                >
                    Actualizar
                </button>
            </div>

            <form onSubmit={handleCreate} className="mb-5 grid gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Motivo (ej. Feriado, Vacaciones)"
                  maxLength={160}
                  required
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
                <input 
                  type="datatime-local"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  required
                  aria-label="Inicio del bloqueo"
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
                <input 
                  type="datatime-local"
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  required
                  aria-label="Fin del bloqueo"
                  className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={submiting}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-amber-400 disabled:opacity-50"
                >
                    {submiting ? "Guardando..." : "Bloquear rango"}
                </button>
            </form>

            {errorMsg && (
                <div className="mb-4 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
                    {errorMsg}
                </div>
            )}

            {warningConflicts.length > 0 && (
                <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-sm text-amber-200">
                    Bloqueo guardado, pero hay <strong>{warningConflicts.length}</strong>
                    confirmado(s) dentro del rango; revisalos manualmente en la agenda.
                </div>
            )}

            {loading ? (
                <p className="text-sm text-neutral-400">Cargando bloqueos...</p>
            ) : slots.length === 0 ? (
                <p className="text-sm text-neutral-400">No hay feriados ni bloqueos cargados.</p>
            ) : (
                <ul className="divide-y divide-neutral-800">
                    {slots.map((slot) => (
                        <li
                          key={slot.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                            <div>
                                <p className="text-sm font-medium text-neutral-100">{slot.reason}</p>
                                <p className="text-xs text-neutral-400">
                                    {formatRangeLaRioja(slot.start_time, slot.end_time)}
                                </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDelete(slot.id)}
                              disabled={deletingId === slot.id}
                              className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-300 hover:bg-red950/50 disabled:opacity-50"
                            >
                                {deletingId === slot.id ? "Eliminando..." : "Eliminar"}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}