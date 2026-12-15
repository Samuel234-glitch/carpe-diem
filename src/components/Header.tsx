'use client';

import Image from 'next/image';
import { Calendar, Clock, MapPin } from 'lucide-react';

export function Header() {
    return (
        <header className='relative bg-neutral-950 text-white'>
            <nav className='relative z-20 mx-auto flex max-w-6xl items-center justify-between border-b border-white/15 px-4 py-4 sm:px-6'>
                <a href="#" className='flex items-center gap-3'>
                    <div className='relative h-10 w-10 overflow-hidden rounded-full border border-white/25 bg-black'>
                        <Image
                            src="/logo-carpe-diem.jpg"
                            alt="Carpe Diem Logo"
                            fill
                            className='object-cover'
                            priority
                        />
                    </div>
                    <div className='leading-tight'>
                        <span className='block text-sm font-semibold tracking-[0.2em] uppercase'>
                            Carpe Diem
                        </span>
                        <span className='block text-[11px] tracking-widest text-neutral-400 uppercase'>
                            Peluquería &amp; Estética
                        </span>
                    </div>
                </a>

                <div className='hidden items-center gap-8 text-xs font-medium tracking-widest text-neutral-300 uppercase md:flex'>
                    <a href="#servicios" className='transition hover:text-white'>
                        Servicios
                    </a>
                    <a href="#estetica" className='transition hover:text-white'>
                        Estética Integral
                    </a>
                    <a href="#turnos" className='transition hover:text-white'>
                        Reservar Turno
                    </a>
                    <a href="#ubicacion" className='transition hover:text-white'>
                        Contacto
                    </a>
                </div>

                <a 
                    href="#turnos"
                    className='rounded-none border border-white bg-white px-4 py-2 text-xs font-semibold tracking-wider text-black upercase transition hover:bg-transparent hover:text-white'
                >
                    Sacar Turno 
                </a>
            </nav>

            <div className='relative isolate flex min-h-[72vh] items-center overflow-hidden px-4 py-20 sm:px-6'>
                <Image
                    src="/header-bg.jpeg"
                    alt="Salón"
                    fill
                    priority
                    className='object-cover object-center grayscale'
                />
                <div className='absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/55' />

                <div className='relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center'>
                    <div className='relative mb-6 h-24 w-24 overflow-hidden rounded-full border border-white/30 bg-black shadow-2xl sm:h-28 sm:w-28'>
                        <Image
                            src="/logo-carpe-diem.jpg"
                            alt="Carpe Diem"
                            fill
                            className='object-cover'
                            priority
                        />
                    </div>

                    <p className='mb-3 text-xs font-medium tracking-[0.3em] text-neutral-300 uppercase'>
                        La Rioja Capital
                    </p>

                    <h1 className='max-w-2xl text-4xl font-light tracking-tight text-white sm:text-6xl'>
                        Tu estilo, sin esperas ni mensajes de más.
                    </h1>

                    <p className='mt-5 max-w-xl text-sm leading-relaxed text-neutral-300 sm:text-base'>
                        Elegí tu servicio de peluquería, seleccioná el día y reservá tu lugar al instante.
                    </p>

                    <div className='mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row'>
                        <a 
                            href="#turnos"
                            className='flex w-full items-center justify-center gap-2 bg-white px-8 py-4 text-xs font-semibold tracking-[0.2em] text-black uppercase transition hover:bg-neutral-200 sm:w-auto'
                        >
                            <Calendar className='h-4 w-4' />
                            Reservar Turno Online
                        </a>
                        <a 
                            href="#servicios"
                            className='flex w-full items-center justify-center border border-white/40 px-8 py-4 text-xs font-medium tracking-[0.2em] text-white uppercase transition hover:border-white hover:bg-white/10 sm:w-auto'
                        >
                            Ver Servicios
                        </a>
                    </div>

                    <div className='mt-12 flex flex-wrap items-center justify-center gap-4 border-t border-white/15 pt-6 text-xs text-neutral-300'>
                        <span className='flex items-center gap-2'>
                            <Clock className='h-4 w-4 text-white' />
                            Lun a Sáb: 09:30 - 13:00 y 17:30 - 22:00 hs
                        </span>
                        <span className='flex items-center gap-2'>
                            <MapPin className='h-4 w-4 text-white' />
                            La Rioja Capital, Argentina
                        </span>
                    </div>
                </div>
            </div>
        </header>
    );
}