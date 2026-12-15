import Image from "next/image";
import { Camera, Clock, MapPin, Phone, ArrowUpRight } from 'lucide-react';

export function Footer() {
    return (
        <footer id="ubicacion" className="border-t border-neutral-200 bg-neutral-950 text-white">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
                <div className="grid gap-10 md:grid-cols-3">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="relative h-12 w-12 overflow-hidden rounded-full border border-white/25 bg-black">
                                <Image
                                    src='/logo-carpe-diem.jpg'
                                    alt="Carpe Diem"
                                    fill
                                    className="object-cover"
                                />
                            </div>
                            <div>
                                <p className="text-base font-semibold tracking-[0.2em] uppercase">
                                    Carpe Diem
                                </p>
                                <p className="text-xs text-neutral-400">
                                    Peluquería &amp; Estética Integral
                                </p>
                            </div>
                        </div>
                        <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                            Atención Profesional en La Rioja Capital. Reservá tu turno online las 24 horas.
                        </p>
                    </div>

                    <div>
                        <h4 className="text-xs font-semibold tracking-[0.2em] text-neutral-300 uppercase">
                            Horarios de Atención
                        </h4>
                        <ul className="mt-4 space-y-2.5 text-sm text-neutral-300">
                            <li className="flex items-start gap-2.5">
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-white" />
                                <div>
                                    <p className="font-medium text-white">Lunes a Sábados</p>
                                    <p className="text-neutral-400">09:30 a 13:00 hs</p>
                                    <p className="text-neutral-400">17:30 a 22:00 hs</p>
                                </div>
                            </li>
                            <li className="pl-6 text-xs text-neutral-500">Domingos: Cerrado</li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-xs font-semibold tracking-[0.2em] text-neutral-300 uppercase">
                            Contacto &amp; Ubicación
                        </h4>
                        <ul className="mt-4 space-y-3 text-sm">
                            <li>
                                <a href="https://wa.me/5493804936939"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2.5 text-neutral-300 transition hover:text-white"
                            >
                                <Phone className="h-4 w-4 text-white" />
                                3804 936939 (WhatsApp)
                                </a>
                            </li>
                            <li>
                                <a href="https://instagram.com/carpediem.lr"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2.5 text-neutral-300 transition hover:text-white"
                                >   
                                <Camera className="h-4 w-4 text-white" />
                                @carpediem.lr
                                </a>
                            </li>
                            <li>
                                <a 
                                    href="https://goo.gl/maps/fpdZ889HN1HsBEz67"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 text-neutral-300 transition hover:text-white"
                                >
                                    <MapPin className="h-4 w-4 shrink-0 text-white" />
                                    <span>Ver referencia en Google Maps</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-white/10 pt-8 text-xs text-neutral-500 sm:flex-row">
                    <p>© 2026 Carpe Diem. Todos los derechos reservados.</p>
                    <a href="/admin" className="transition hover:text-neutral-300">
                        Acceso Administración
                    </a>
                </div>
            </div>
        </footer>
    );
}
