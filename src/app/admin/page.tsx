'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
    Calendar,
    Check,
    Clock,
    Lock,
    LogOut,
    Phone,
    RefreshCw,
    Scissors,
    Search,
    Trash2,
    X,
    ArrowLeft,
} from 'lucide-react';

const LA_RIOJA_TZ = 'America/Argentina/La_Rioja';

type StatusFilter = 'all' | 'confirmed' | 'completed' | 'cancelled';

interface AdminAppointment {
    id: string;
    client_name: string;
    client_phone: string;
    client_email: string | null;
    start_time: string;
    end_time: string;
    status: 'confirmed' | 'cancelled' | 'completed';
    reminder_sent?: boolean | null;
    notes: string | null;
    services: {
        name: string;
        duration_minutes: number;
        price: number;
    } | null;
}

function getTodayLocalISO() {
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

export default function AdminPage() {
    const [password, setPassword] = useState('');
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [authError, setAuthError] = useState<string | null>(null);

    const [todayStr, setTodayStr] = useState<string>('');
    const [selectedDate, setSelectedDate] = useState<string>('');
    const [showAllDates, setShowAllDates] = useState(false);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const [appointments, setAppoinments] = useState<AdminAppointment[]>([]);
    const [loading, setLoading] = useState(false);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [pendingDelete, setPendingDelete] = useState<AdminAppointment | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const fetchAppointments = useCallback(
        async (dateVal: string, allDates: boolean, silentAuthFail = false) => {
            setLoading(true);
            if (!silentAuthFail) setAuthError(null);
            setActionError(null);
            try {
                const url = allDates
                    ? '/api/admin/appointments'
                    : `/api/admin/appointments?date=${encodeURIComponent(dateVal)}`;

                const res = await fetch(url, {
                    credentials: 'include',
                });

                const data = await res.json();

                if (!res.ok) {
                    if (res.status === 401) {
                        setIsAuthenticated(false);
                        setAppoinments([]);
                        if (!silentAuthFail) {
                            setAuthError('Tu sesión expiró. Volvé a ingresar.');
                        }
                    } else if (!silentAuthFail) {
                        setActionError(data.error || 'Error al cargar la agenda.');
                    }
                    return;
                }

                setIsAuthenticated(true);
                setAppoinments(data.appointments || []);
            } catch {
                if (!silentAuthFail) {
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
        const today = getTodayLocalISO();
        setTodayStr(today);
        setSelectedDate(today);
        fetchAppointments(today, false, true);
    }, [fetchAppointments]);

    useEffect(() => {
        if (isAuthenticated && (showAllDates || selectedDate)) {
            fetchAppointments(selectedDate, showAllDates);
        }
    }, [isAuthenticated, selectedDate, showAllDates, fetchAppointments]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!password.trim()) return;

        setLoading(true);
        setAuthError(null);
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ password: password.trim() }),
            });

            const data = await res.json();
            if (!res.ok) {
                setAuthError(data.error || 'Contraseña incorrecta.');
                return;
            }

            setPassword('');
            setIsAuthenticated(true);
            await fetchAppointments(selectedDate || getTodayLocalISO(), showAllDates);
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
        setActionError(null);
        try {
            const res = await fetch('/api/admin/appointments', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ id, status: newStatus }),
            });

            const data = await res.json();
            if (!res.ok) {
                if (res.status === 401) {
                    setIsAuthenticated(false);
                    setAuthError('Tu sesión expiró. Volvé a ingresar.');
                } else {
                    setActionError(data.error || 'No se pudo actualizar el turno.');
                }
                return;
            }

            setAppoinments((prev) =>
                prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
            );
        } catch {
            setActionError('Error de conexión al actualizar el turno.');
        } finally {
            setUpdatingId(null);
        }
    };

    const handleConfirmDelete = async () => {
        if (!pendingDelete) return;
        const targetId = pendingDelete.id;

        setDeletingId(targetId);
        setActionError(null);
        try {
            const res = await fetch('/api/admin/appointments', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ id: targetId }),
            });

            const data = await res.json();
            if (!res.ok) {
                setPendingDelete(null);
                if (res.status === 401) {
                    setIsAuthenticated(false);
                    setAuthError('Tu sesión expiró. Volvé a ingresar.');
                } else {
                    setActionError(data.error || 'No se pudo eliminar el turno.');
                }
                return;
            }

            setAppoinments((prev) => prev.filter((a) => a.id !== targetId));
            setPendingDelete(null);
        } catch {
            setActionError('Error de conexión al eliminar el turno.');
            setPendingDelete(null);
        } finally {
            setDeletingId(null);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/admin/logout', {
                method: 'POST',
                credentials: 'include',
            });
        } finally {
            setIsAuthenticated(false);
            setPassword('');
            setAppoinments([]);
            setPendingDelete(null);
            setActionError(null);
            setAuthError(null);
        }
    };

    const stats = useMemo(() => {
        const confirmed = appointments.filter((a) => a.status === 'confirmed').length;
        const completedList = appointments.filter((a) => a.status === 'completed');
        const cancelled = appointments.filter((a) => a.status === 'cancelled').length;
        const active = appointments.filter((a) => a.status !== 'cancelled');

        const collectedAmount = completedList.reduce(
            (acc, a) => acc + Number(a.services?.price || 0),
            0
        );
        const estimatedAmount = active.reduce(
            (acc, a) => acc + Number(a.services?.price || 0),
            0
        );

        return {
            all: appointments.length,
            confirmed,
            completed: completedList.length,
            cancelled,
            collectedAmount,
            estimatedAmount,
        };
    }, [appointments]);

    const filteredAppointments = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const qDigits = searchQuery.replace(/\D/g, '');

        return appointments.filter((appt) => {
            if (statusFilter !== 'all' && appt.status !== statusFilter) {
                return false;
            }
            if (!q) return true;

            const matchName = appt.client_name.toLowerCase().includes(q);
            const matchService = (appt.services?.name || '').toLowerCase().includes(q);
            const apptDigits = appt.client_phone.replace(/\D/g, '');
            const matchPhone = qDigits.length > 0 && apptDigits.includes(qDigits);

            return matchName || matchService || matchPhone;
        });
    }, [appointments, statusFilter, searchQuery]);

    if (checkingSession) {
        return (
            <div className='flex min-h-screen items-center justify-center bg-neutral-950 text-xs tracking-[0.2em] text-neutral-400 uppercase'>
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
                            src="/logo-carpe-diem.jpg"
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
                            <label className='mb-1.5 block text-xs tracking-wider text-neutral-400 uppercase'>
                                Contraseña
                            </label>
                            <div className='relative'>
                                <Lock className='pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-neutral-500' />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder='********'
                                    className='w-full border border-white/25 bg-neutral-950 px-4 py-3 pl-10 text-sm text-white focus:border-white focus:outline-none'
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
                            href="/"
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

    const pendingStart = pendingDelete ? new Date(pendingDelete.start_time) : null;
    const pendingTime = pendingStart
        ? pendingStart.toLocaleTimeString('es-AR', {
              timeZone: LA_RIOJA_TZ,
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
          })
        : '';
    const pendingDate = pendingStart
        ? pendingStart.toLocaleDateString('es-AR', {
              timeZone: LA_RIOJA_TZ,
              day: '2-digit',
              month: '2-digit',
          })
        : '';

    const tabs: { key: StatusFilter; label: string; count: number }[] = [
        { key: 'all', label: 'Todos', count: stats.all },
        { key: 'confirmed', label: 'Pendientes', count: stats.confirmed },
        { key: 'completed', label: 'Realizados', count: stats.completed },
        { key: 'cancelled', label: 'Cancelados', count: stats.cancelled },
    ];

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
                            href="/"
                            className='hidden border border-white/25 px-3 py-2 text-xs text-neutral-300 transition hover:border-white hover:text-white sm:inline-block'
                        >
                            Ver Web
                        </Link>
                        <button
                            type="button"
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
                <div className='flex flex-col justify-between gap-4 border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center'>
                    <div className='flex flex-wrap items-center gap-3'>
                        <div className='relative'>
                            <Calendar className='pointer-events-none absolute top-3 left-3 h-4 w-4 text-neutral-500' />
                            <input
                                type="date"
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
                            type="button"
                            onClick={() => {
                                const target = todayStr || getTodayLocalISO();
                                if (!todayStr) setTodayStr(target);
                                setShowAllDates(false);
                                setSelectedDate(target);
                            }}
                            className={`border px-3.5 py-2 text-xs font-medium uppercase transition ${
                                !showAllDates && selectedDate === todayStr
                                    ? 'border-black bg-black text-white'
                                    : 'border-neutral-300 text-neutral-700 hover:border-black'
                            }`}
                        >
                            Hoy
                        </button>

                        <button
                            type="button"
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
                        type="button"
                        onClick={() => fetchAppointments(selectedDate, showAllDates)}
                        disabled={loading}
                        className='inline-flex items-center justify-center gap-2 border border-black px-4 py-2 text-xs font-semibold tracking-wider uppercase transition hover:bg-black hover:text-white'
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        Actualizar
                    </button>
                </div>

                {actionError && (
                    <div className='mt-4 border border-black bg-neutral-100 px-4 py-3 text-xs font-medium text-neutral-950'>
                        {actionError}
                    </div>
                )}

                <div className='mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4'>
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
                            Cobrado (Realizados)
                        </p>
                        <p className='mt-1 text-2xl font-semibold'>
                            ${stats.collectedAmount.toLocaleString('es-AR')}
                        </p>
                    </div>
                    <div className='border border-neutral-200 bg-white p-4'>
                        <p className='text-[11px] font-medium tracking-wider text-neutral-500 uppercase'>
                            Estimado (Activos)
                        </p>
                        <p className='mt-1 text-2xl font-semibold'>
                            ${stats.estimatedAmount.toLocaleString('es-AR')}
                        </p>
                    </div>
                </div>

                <div className='mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center'>
                    <div className='flex flex-wrap gap-2'>
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setStatusFilter(tab.key)}
                                className={`border px-3.5 py-2 text-xs font-semibold uppercase transition ${
                                    statusFilter === tab.key
                                        ? 'border-black bg-black text-white'
                                        : 'border-neutral-300 bg-white text-neutral-700 hover:border-black'
                                }`}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>

                    <div className='relative w-full sm:w-72'>
                        <Search className='pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-neutral-400' />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder='Buscar cliente o teléfono...'
                            className='w-full border border-neutral-300 bg-white py-2 pr-8 pl-9 text-sm focus:border-black focus:outline-none'
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                aria-label='Limpiar búsqueda'
                                onClick={() => setSearchQuery('')}
                                className='absolute top-2.5 right-2.5 text-neutral-400 hover:text-black'
                            >
                                <X className='h-4 w-4' />
                            </button>
                        )}
                    </div>
                </div>

                <div className='mt-5 space-y-3'>
                    {loading ? (
                        <div className='border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500'>
                            Cargando agenda...
                        </div>
                    ) : filteredAppointments.length === 0 ? (
                        <div className='border border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500'>
                            No hay turnos que coincidan con este filtro.
                        </div>
                    ) : (
                        filteredAppointments.map((appt) => {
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

                            const isBusy = updatingId === appt.id || deletingId === appt.id;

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
                                            {appt.status === 'confirmed' && (
                                                <span
                                                    className={`px-2 py-0.5 text-[11px] font-medium uppercase ${
                                                        appt.reminder_sent
                                                            ? 'border border-neutral-900 bg-neutral-900 text-white'
                                                            : 'border border-neutral-300 bg-white text-neutral-600'
                                                    }`}
                                                >
                                                    {appt.reminder_sent
                                                        ? 'Recordatorio enviado'
                                                        : 'Recordatorio pendiente'}
                                                </span>
                                            )}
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
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleStatusChange(appt.id, 'completed')}
                                                    className='inline-flex items-center gap-1.5 bg-black px-3.5 py-2 text-xs font-semibold text-white uppercase transition hover:bg-neutral-800 disabled:opacity-50'
                                                >
                                                    <Check className='h-3.5 w-3.5' />
                                                    Realizado
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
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
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleStatusChange(appt.id, 'confirmed')}
                                                className='border border-neutral-300 px-3 py-1.5 text-xs text-neutral-600 transition hover:border-black hover:text-black disabled:opacity-50'
                                            >
                                                Reabrir Turno
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => setPendingDelete(appt)}
                                            className='inline-flex items-center gap-1.5 border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:border-black hover:bg-black hover:text-white disabled:opacity-50'
                                        >
                                            <Trash2 className='h-3.5 w-3.5' />
                                            {deletingId === appt.id ? 'Eliminando...' : 'Eliminar'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </main>

            {pendingDelete && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delete-modal-title"
                    className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4'
                >
                    <div className='w-full max-w-sm border border-white/20 bg-neutral-950 p-7 text-white shadow-2xl'>
                        <div className='relative mx-auto mb-4 h-14 w-14 overflow-hidden rounded-full border border-white/25 bg-black'>
                            <Image
                                src='/logo-carpe-diem.jpg'
                                alt='Carpe Diem'
                                fill
                                className='object-cover'
                            />
                        </div>

                        <p className='text-center text-[11px] font-semibold tracking-[0.25em] text-neutral-400 uppercase'>
                            Carpe Diem
                        </p>
                        <h2
                            id='delete-modal-title'
                            className='mt-1.5 text-center text-base font-semibold tracking-wider uppercase'
                        >
                            ¿Eliminar este turno?
                        </h2>
                        <p className='mt-2 text-center text-xs text-neutral-300'>
                            Se quitará de forma permanente de la agenda. Esta acción no se puede deshacer.
                        </p>

                        <div className='mt-5 space-y-1 border border-white/15 bg-black p-3.5 text-xs'>
                            <p className='font-semibold text-white'>
                                {pendingDelete.client_name}
                            </p>
                            <p className='text-neutral-400'>
                                {pendingDelete.services?.name || 'Servicio'} · {pendingDate} · {pendingTime} hs
                            </p>
                        </div>

                        <div className='mt-6 flex gap-3'>
                            <button
                                type="button"
                                disabled={deletingId === pendingDelete.id}
                                onClick={() => setPendingDelete(null)}
                                className='flex-1 border border-white/30 py-3 text-xs font-semibold tracking-[0.18em] text-white uppercase transition hover:border-white hover:bg-white/10 disabled:opacity-50'
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={deletingId === pendingDelete.id}
                                onClick={handleConfirmDelete}
                                className='flex-1 bg-white py-3 text-xs font-semibold tracking-[0.18em] text-black uppercase transition hover:bg-neutral-200 disabled:opacity-50'
                            >
                                {deletingId === pendingDelete.id ? 'Eliminando...' : 'Sí, eliminar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}