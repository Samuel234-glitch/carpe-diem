'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
    Calendar,
    CalendarOff,
    Check,
    Clock,
    Lock,
    LogOut,
    Phone,
    RefreshCw,
    Scissors,
    X,
    ArrowLeft,
} from 'lucide-react';
import { BlockedSlotsManager } from '@/src/components/admin/BlockedSlotsManager';

interface AdminAppointment {
    id: string;
    client_name: string;
    client_phone: string;
    client_email: string | null;
    start_time: string;
    end_time: string;
    status: 'confirmed' | 'cancelled' | 'completed';
    notes: string | null;
    services: {
        name: string;
        duration_minutes: number;
        price: number;
    } | null;
}

const LA_RIOJA_TZ = 'America/Argentina/La_Rioja';

function getTodayLocalISO() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: LA_RIOJA_TZ,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const y = parts.find((p) => p.type === 'year')?.value ?? '';
    const m = parts.find((p) => p.type === 'month')?.value ?? '';
    const d = parts.find((p) => p.type === 'day')?.value ?? '';
    return `${y}-${m}-${d}`;
}

export default function AdminPage() {
    const [password, setPassword] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [authError, setAuthError] = useState<string | null>(null);

    const [activeTab, setActiveTab] = useState<'agenda' | 'blocked'>('agenda');
    const [selectedDate, setSelectedDate] = useState<string>(() => getTodayLocalISO());
    const [showAllDates, setShowAllDates] = useState(false);
    const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
    const [loading, setLoading] = useState(false);
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    const fetchAppointments = useCallback(
        async (dateVal: string, allDates: boolean, silentUnauthorized = false) => {
            setLoading(true);
            if (!silentUnauthorized) {
                setAuthError(null);
            }
            try {
                const url = allDates
                    ? '/api/admin/appointments'
                    : `/api/admin/appointments?date=${encodeURIComponent(dateVal)}`;

                const res = await fetch(url, {
                    cache: 'no-store',
                    credentials: 'same-origin',
                });

                const data = await res.json().catch(() => ({}));

                if (!res.ok) {
                    if (res.status === 401) {
                        setIsAuthenticated(false);
                        setAppointments([]);
                        if (!silentUnauthorized) {
                            setAuthError('Tu sesión expiró. Volvé a ingresar.');
                        }
                    } else if (!silentUnauthorized) {
                        setAuthError(data.error || 'Error al cargar la agenda.');
                    }
                    return;
                }

                setIsAuthenticated(true);
                setAppointments(data.appointments || []);
            } catch {
                if (!silentUnauthorized) {
                    setAuthError('Error de conexión con el servidor.');
                }
            } finally {
                setLoading(false);
                setCheckingSession(false);
            }
        },
        []
    );

    useEffect(() => {
        void fetchAppointments(selectedDate, showAllDates, true);
    }, [fetchAppointments, selectedDate, showAllDates]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!password.trim()) return;

        setLoading(true);
        setAuthError(null);
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: password.trim() }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setAuthError(data.error || 'Contraseña incorrecta.');
                return;
            }

            setPassword('');
            setIsAuthenticated(true);
            await fetchAppointments(selectedDate, showAllDates);
        } catch {
            setAuthError('Error de conexión con el servidor.');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (
        id: string,
        newStatus: 'confirmed' | 'completed' | 'cancelled'
    ) => {
        setUpdatingId(id);
        try {
            const res = await fetch('/api/admin/appointments', {
                method: 'PATCH',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ id, status: newStatus }),
            });

            if (res.status === 401) {
                setIsAuthenticated(false);
                setAppointments([]);
                setAuthError('Tu sesión expiró. Volvé a ingresar.');
                return;
            }

            if (res.ok) {
                setAppointments((prev) =>
                    prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
                );
            }
        } finally {
            setUpdatingId(null);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/admin/logout', {
                method: 'POST',
                credentials: 'same-origin',
            });
        } finally {
            setIsAuthenticated(false);
            setPassword('');
            setAppointments([]);
            setAuthError(null);
        }
    };

    const stats = useMemo(() => {
        const active = appointments.filter((a) => a.status !== 'cancelled');
        const totalAmount = active.reduce(
            (acc, a) => acc + Number(a.services?.price || 0),
            0
        );
        return {
            confirmed: appointments.filter((a) => a.status === 'confirmed').length,
            completed: appointments.filter((a) => a.status === 'completed').length,
            totalAmount,
        };
    }, [appointments]);

    if (checkingSession) {
        return (
            <div className='flex min-h-screen items-center justify-center bg-neutral-950 text-xs tracking-wider text-neutral-400 uppercase'>
                Verificando sesión...
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className='flex min-h-screen flex-col items-center justify-center bg-neutral-950 px-4 text-white'>
                <div className='w-full max-w-sm border border-white/20 bg-black p-8'>
                    <div className='relative mx-auto mb-5 h-16 w-16 overflow-hidden rounded-full border border-white/25'>
                        <Image
                            src='/logo-carpe-diem.jpg'
                            alt='Carpe Diem'
                            fill
                            className='object-cover'
                        />
                    </div>

                    <h1 className='text-center text-lg font-semibold tracking-[0.2em] uppercase'>
                        Carpe Diem
                    </h1>
                    <p className='mt-1 text-center text-xs text-neutral-400'>
                        Acceso exclusivo de administración
                    </p>

                    <form onSubmit={handleLogin} className='mt-6 space-y-4'>
                        <div>
                            <label
                                htmlFor='admin-password'
                                className='mb-1.5 block text-xs tracking-wider text-neutral-400 uppercase'
                            >
                                Contraseña
                            </label>
                            <div className='relative'>
                                <Lock className='pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-neutral-500' />
                                <input
                                    id='admin-password'
                                    type='password'
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder='********'
                                    className='w-full border border-white/25 bg-neutral-950 py-3 px-4 pl-10 text-sm text-white focus:border-white focus:outline-none'
                                />
                            </div>
                        </div>

                        {authError && (
                            <p className='border border-white/30 bg-white/10 p-2.5 text-center text-xs text-white'>
                                {authError}
                            </p>
                        )}

                        <button
                            type='submit'
                            disabled={loading}
                            className='w-full bg-white py-3.5 text-xs font-semibold tracking-[0.2em] text-black uppercase transition hover:bg-neutral-200 disabled:opacity-50'
                        >
                            {loading ? 'Verificando...' : 'Ingresar a Agenda'}
                        </button>
                    </form>

                    <div className='mt-6 text-center'>
                        <Link
                            href='/'
                            className='inline-flex items-center gap-1.5 text-xs text-neutral-400 transition hover:text-white'
                        >
                            <ArrowLeft className='h-3.5 w-3.5' />
                            Volver a la web pública
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className='min-h-screen bg-neutral-50 text-neutral-950'>
            <header className='border-b border-neutral-200 bg-neutral-950 text-white'>
                <div className='mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6'>
                    <div className='flex items-center gap-3'>
                        <div className='relative h-9 w-9 overflow-hidden rounded-full border border-white/25 bg-black'>
                            <Image
                                src='/logo-carpe-diem.jpg'
                                alt='Carpe Diem'
                                fill
                                className='object-cover'
                            />
                        </div>

                        <div>
                            <span className='block text-sm font-semibold tracking-[0.2em] uppercase'>
                                Panel Carpe Diem
                            </span>
                            <span className='block text-[11px] text-neutral-400'>
                                Gestionar Turnos
                            </span>
                        </div>
                    </div>

                    <div className='flex items-center gap-3'>
                        <Link
                            href='/'
                            className='hidden border border-white/25 px-3 py-2 text-xs text-neutral-300 transition hover:border-white hover:text-white sm:inline-block'
                        >
                            Ver Web
                        </Link>
                        <button
                            type='button'
                            onClick={handleLogout}
                            className='flex items-center gap-1.5 border border-white/25 px-3 py-2 text-xs text-neutral-300 transition hover:border-white hover:text-white'
                        >
                            <LogOut className='h-3.5 w-3.5' />
                            Salir
                        </button>
                    </div>
                </div>
            </header>

            <main className='mx-auto max-w-6xl px-4 py-8 sm:px-6'>
                <div className='mb-6 flex border-b border-neutral-200'>
                    <button
                        type='button'
                        onClick={() => setActiveTab('agenda')}
                        className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition ${
                            activeTab === 'agenda'
                                ? 'border-black text-black'
                                : 'border-transparent text-neutral-500 hover:text-black'
                        }`}
                    >
                        <Calendar className='h-3.5 w-3.5' />
                        Agenda
                    </button>
                    <button
                        type='button'
                        onClick={() => setActiveTab('blocked')}
                        className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition ${
                            activeTab === 'blocked'
                                ? 'border-black text-black'
                                : 'border-transparent text-neutral-500 hover:text-black'
                        }`}
                    >
                        <CalendarOff className='h-3.5 w-3.5' />
                        Feriados y bloqueos
                    </button>
                </div>

                {activeTab === 'blocked' ? (
                    <BlockedSlotsManager />
                ) : (
                    <>
                        <div className='flex flex-col justify-between gap-4 border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center'>
                            <div className='flex flex-wrap items-center gap-3'>
                                <div className='relative'>
                                    <Calendar className='pointer-events-none absolute top-3 left-3 h-4 w-4 text-neutral-500' />
                                    <input
                                        type='date'
                                        value={selectedDate}
                                        disabled={showAllDates}
                                        onChange={(e) => {
                                            setShowAllDates(false);
                                            setSelectedDate(e.target.value);
                                        }}
                                        className='border border-neutral-300 py-2 pr-3 pl-9 text-sm focus:border-black focus:outline-none disabled:opacity-40'
                                    />
                                </div>

                                <button
                                    type='button'
                                    onClick={() => {
                                        setShowAllDates(false);
                                        setSelectedDate(getTodayLocalISO());
                                    }}
                                    className={`border px-3.5 py-2 text-xs font-medium uppercase transition ${
                                        !showAllDates && selectedDate === getTodayLocalISO()
                                            ? 'border-black bg-black text-white'
                                            : 'border-neutral-300 text-neutral-700 hover:border-black'
                                    }`}
                                >
                                    Hoy
                                </button>

                                <button
                                    type='button'
                                    onClick={() => setShowAllDates((prev) => !prev)}
                                    className={`border px-3.5 py-2 text-xs font-medium uppercase transition ${
                                        showAllDates
                                            ? 'border-black bg-black text-white'
                                            : 'border-neutral-300 text-neutral-700 hover:border-black'
                                    }`}
                                >
                                    {showAllDates ? 'Mostrando todos' : 'Ver todos'}
                                </button>
                            </div>

                            <button
                                type='button'
                                onClick={() => void fetchAppointments(selectedDate, showAllDates)}
                                disabled={loading}
                                className='inline-flex items-center justify-center gap-2 border border-black px-4 py-2 text-xs font-semibold tracking-wider uppercase transition hover:bg-black hover:text-white disabled:opacity-50'
                            >
                                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                                Actualizar
                            </button>
                        </div>

                        <div className='mt-6 grid grid-cols-3 gap-4'>
                            <div className='border border-neutral-200 bg-white p-4'>
                                <p className='text-[11px] font-medium tracking-wider text-neutral-500 uppercase'>
                                    Pendientes
                                </p>
                                <p className='mt-1 text-2xl font-semibold'>{stats.confirmed}</p>
                            </div>
                            <div className='border border-neutral-200 bg-white p-4'>
                                <p className='text-[11px] font-medium tracking-wider text-neutral-500 uppercase'>
                                    Realizados
                                </p>
                                <p className='mt-1 text-2xl font-semibold'>{stats.completed}</p>
                            </div>
                            <div className='border border-neutral-200 bg-white p-4'>
                                <p className='text-[11px] font-medium tracking-wider text-neutral-500 uppercase'>
                                    Estimado
                                </p>
                                <p className='mt-1 text-2xl font-semibold'>
                                    ${stats.totalAmount.toLocaleString('es-AR')}
                                </p>
                            </div>
                        </div>

                        <div className='mt-6 space-y-3'>
                            {loading ? (
                                <div className='border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500'>
                                    Cargando agenda...
                                </div>
                            ) : appointments.length === 0 ? (
                                <div className='border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500'>
                                    No hay turnos registrados para este filtro.
                                </div>
                            ) : (
                                appointments.map((appt) => {
                                    const start = new Date(appt.start_time);
                                    const end = new Date(appt.end_time);
                                    const timeRange = `${start.toLocaleTimeString('es-AR', {
                                        timeZone: LA_RIOJA_TZ,
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: false,
                                    })} - ${end.toLocaleTimeString('es-AR', {
                                        timeZone: LA_RIOJA_TZ,
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: false,
                                    })} hs`;
                                    const dateLabel = start.toLocaleDateString('es-AR', {
                                        timeZone: LA_RIOJA_TZ,
                                        weekday: 'short',
                                        day: '2-digit',
                                        month: '2-digit',
                                    });

                                    const cleanPhone = appt.client_phone.replace(/\D/g, '');
                                    const waPhone = cleanPhone.startsWith('54')
                                        ? cleanPhone
                                        : `549${cleanPhone}`;

                                    return (
                                        <div
                                            key={appt.id}
                                            className={`flex flex-col justify-between gap-4 border bg-white p-5 md:flex-row md:items-center ${
                                                appt.status === 'cancelled'
                                                    ? 'border-neutral-200 opacity-55'
                                                    : 'border-neutral-300'
                                            }`}
                                        >
                                            <div className='space-y-1.5'>
                                                <div className='flex flex-wrap items-center gap-2'>
                                                    <span className='inline-flex items-center gap-1 bg-black px-2.5 py-1 text-xs font-semibold text-white'>
                                                        <Clock className='h-3 w-3' />
                                                        {timeRange}
                                                    </span>
                                                    {showAllDates && (
                                                        <span className='border border-neutral-300 px-2 py-0.5 text-xs text-neutral-700 capitalize'>
                                                            {dateLabel}
                                                        </span>
                                                    )}
                                                    <span
                                                        className={`px-2 py-0.5 text-[11px] font-semibold uppercase ${
                                                            appt.status === 'confirmed'
                                                                ? 'bg-neutral-100 text-neutral-900'
                                                                : appt.status === 'completed'
                                                                    ? 'bg-neutral-900 text-white'
                                                                    : 'bg-neutral-200 text-neutral-600 line-through'
                                                        }`}
                                                    >
                                                        {appt.status === 'confirmed'
                                                            ? 'Confirmado'
                                                            : appt.status === 'completed'
                                                                ? 'Realizado'
                                                                : 'Cancelado'}
                                                    </span>
                                                </div>

                                                <p className='text-base font-semibold text-neutral-950'>
                                                    {appt.client_name}
                                                </p>

                                                <div className='flex flex-wrap items-center gap-4 text-xs text-neutral-600'>
                                                    <span className='flex items-center gap-1 font-medium text-neutral-900'>
                                                        <Scissors className='h-3.5 w-3.5' />
                                                        {appt.services?.name || 'Servicio'} ($
                                                        {Number(appt.services?.price || 0).toLocaleString('es-AR')})
                                                    </span>
                                                    <a
                                                        href={`https://wa.me/${waPhone}`}
                                                        target='_blank'
                                                        rel='noopener noreferrer'
                                                        className='inline-flex items-center gap-1 underline hover:text-black'
                                                    >
                                                        <Phone className='h-3.5 w-3.5' />
                                                        {appt.client_phone}
                                                    </a>
                                                </div>

                                                {appt.notes && (
                                                    <p className='text-xs text-neutral-500 italic'>
                                                        Nota: “{appt.notes}”
                                                    </p>
                                                )}
                                            </div>

                                            <div className='flex flex-wrap items-center gap-2'>
                                                {appt.status === 'confirmed' && (
                                                    <>
                                                        <button
                                                            type='button'
                                                            disabled={updatingId === appt.id}
                                                            onClick={() => handleStatusChange(appt.id, 'completed')}
                                                            className='inline-flex items-center gap-1.5 bg-black px-3.5 py-2 text-xs font-semibold text-white uppercase transition hover:bg-neutral-800 disabled:opacity-50'
                                                        >
                                                            <Check className='h-3.5 w-3.5' />
                                                            Realizado
                                                        </button>
                                                        <button
                                                            type='button'
                                                            disabled={updatingId === appt.id}
                                                            onClick={() => handleStatusChange(appt.id, 'cancelled')}
                                                            className='inline-flex items-center gap-1.5 bg-black px-3.5 py-2 text-xs font-semibold text-white uppercase transition hover:bg-neutral-800 disabled:opacity-50'
                                                        >
                                                            <X className='h-3.5 w-3.5' />
                                                            Cancelar
                                                        </button>
                                                    </>
                                                )}
                                                {appt.status !== 'confirmed' && (
                                                    <button
                                                        type='button'
                                                        disabled={updatingId === appt.id}
                                                        onClick={() => handleStatusChange(appt.id, 'confirmed')}
                                                        className='border border-neutral-300 px-3 py-1.5 text-xs text-neutral-600 transition hover:border-black hover:text-black disabled:opacity-50'
                                                    >
                                                        Reabrir Turno
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}