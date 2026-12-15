'use client';

import { ArrowUpRight, Clock, Scissors, Sparkles } from "lucide-react";

interface Service {
    id: string;
    name: string;
    price: number;
    duration_minutes: number;
    description?: string | null;
}

interface ServicesSectionProps {
    services: Service[];
    selectedServiceId: string;
    onSelectedService: (serviceId: string) => void;
}

export function ServicesSection({
    services,
    selectedServiceId,
    onSelectedService,
}: ServicesSectionProps) {
    const handleChoose = (serviceId: string) => {
        onSelectedService(serviceId);
        const el = document.getElementById('turnos');
        el?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <section id="servicios" className="border-b border-neutral-200 bg-white py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-8 md:flex-row md:items-end">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.25em] text-neutral-500 uppercase">
                            <Scissors className="h-3.5 w-3.5 text-black" />
                            Turnos Online
                        </div>
                        <h2 className="text-3xl font-light tracking-tight text-neutral-950 sm:text-4xl">
                            Servicios de Peluquería
                        </h2>
                    </div>
                    <p className="max-w-md text-sm text-neutral-600">
                        Seleccioná el servicio que necesitás para ver los horarios disponibles.
                    </p>
                </div>

                {services.length === 0 ? (
                    <div className="mt-10 border border-neutral-200 p-8 text-center text-sm text-neutral-500">
                        No hay servicios cargados en este momentos.
                    </div>
                ): (
                    <div className="mt-10 grid gap-4 sm:grid-cols-2">
                        {services.map((service) => {
                            const isSelected = selectedServiceId === service.id;
                            return (
                                <div
                                    key={service.id}
                                    className={`flex flex-col justify-between border p-6 transition ${
                                        isSelected
                                            ? 'border-black bg-neutral-950 text-white'
                                            : 'border-neutral-200 bg-white text-neutral-950 hover:border-black'
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-4">
                                            <h3 className="text-lg font-medium tracking-tight">
                                                {service.name}
                                            </h3>
                                            <span
                                                className={`shrink-0 text-base font-semibold ${
                                                    isSelected ? 'text-white' : 'text-neutral-950'
                                                }`}
                                            >
                                                ${Number(service.price).toLocaleString('es-AR')}
                                            </span>
                                        </div>

                                        {service.description && (
                                            <p
                                                className={`mt-2 text-sm landing-relaxed ${
                                                    isSelected ? 'text-neutral-300' : 'text-neutral-600'
                                                }`}
                                            >
                                                {service.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-6 flex items-center justify-between border-t border-current/10 pt-4">
                                        <span
                                            className={`flex items-center gap-1.5 text-xs ${
                                                isSelected ? 'text-neutral-300' : 'text-neutral-500'
                                            }`}
                                        >
                                            <Clock className="h-3.5 w-3.5" />
                                            Duración: {service.duration_minutes} min
                                        </span>

                                        <button
                                            type="button"
                                            onClick={() => handleChoose(service.id)}
                                            className={`px-4 py-2 text-xs font-semibold tracking-wider uppercase transition ${
                                                isSelected
                                                    ? 'bg-white text-black'
                                                    : 'bg-black text-white hover:bg-neutral-800'
                                            }`}
                                        >
                                            {isSelected ? 'Seleccionado' : 'Elegir turno'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div
                    id="estetica"
                    className="mt-16 border border-neutral-950 p-8 text-white sm:p-10"
                >
                    <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
                        <div className="max-w-2xl">
                            <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.25em] text-neutral-400 uppercase">
                                <Sparkles className="h-3.5 w-3.5 text-white" />
                                Centro de Estética Integral
                            </div>
                            <h3 className="text-2xl font-light tracking-tight sm:text-3xl">
                                Tratamientos faciales, corporales, cejas y pestañas
                            </h3>
                            <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                                Los turnos de estética integral se coordinan de forma personalizada según cada
                                tratamiento y evaluación previa. Escribinos directo por WhatsApp para asesorarte.
                            </p>
                        </div>

                        <a 
                            href="https://wa.me/5493804936939?text=Hola%20Carpe%20Diem%2C%20quiero%20consultar%20por%20servicios%20de%20est%C3%A9tica%20integral."
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center justify-center gap-2 border border-white bg-white px-6 py-4 text-xs font-semibold tracking-[0.2em] text-black uppercase transition hover:bg-transparent hover:text-white"
                        >
                            Consultar Estética
                            <ArrowUpRight className="h-4 w-4" />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
