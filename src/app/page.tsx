import { supabase, type Service } from '../lib/supabase';
import { HomeClient } from '../components/HomeClient';
import { connection } from 'next/server';
import { Suspense } from 'react';

export default function HomePage() {
    return (
        <Suspense fallback={<main className="min-h-screen" aria-label="Cargando servicios" />}>
            <HomePageContent />
        </Suspense>
    );
}

async function HomePageContent() {
    await connection();
    const { data } = await supabase
        .from('services')
        .select('id, name, description, duration_minutes, price, active')
        .eq('active', true)
        .order('price', { ascending: true });
    
    const services: Service[] = data || [];

    return <HomeClient initialServices={services} />;
}
