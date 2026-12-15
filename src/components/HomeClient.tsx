'use client';

import { useState } from "react";
import type { Service } from "../lib/supabase";
import { Header } from "./Header";
import { ServicesSection } from "./ServicesSection";
import { BookingFlow } from "./BookingFlow";
import { Footer } from "./Footer";

export function HomeClient({ initialServices }: { initialServices: Service[] }) {
    const [selectedServiceId, setSelectedServiceId] = useState<string>(
        initialServices[0]?.id || ''
    );

    return (
        <div className="min-h-screen bg-white text-neutral-950">
            <Header />
            <main>
                <ServicesSection
                    services={initialServices}
                    selectedServiceId={selectedServiceId}
                    onSelectedService={setSelectedServiceId}
                />
                <BookingFlow 
                    services={initialServices}
                    selectedServiceId={selectedServiceId}
                    onSelectService={setSelectedServiceId}
                />
            </main>
            <Footer />
        </div>
    );
}