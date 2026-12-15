import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export function getServiceSupabase() {
    if (!supabaseServiceRoleKey) {
        throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en .env.local');
    }
    return createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}


export interface Service {
    id: string;
    name: string;
    description: string;
    duration_minutes: number;
    price: number;
    active: boolean;
}

export interface Appointment {
    id?: string;
    service_id: string;
    client_name: string;
    client_phone: string;
    client_email?: string;
    start_time: string;
    end_time: string;
    status: 'confirmed' | 'canceled' | 'completed';
    notes?: string;
    reminder_sent?: boolean;
}