import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const API_BASE_URL = ''; // Adicionado para compatibilidade com componentes antigos

if (!supabaseUrl) {
    console.warn('AVISO: VITE_SUPABASE_URL não encontrada no .env');
}

const fetchWithTimeout = (url, options = {}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    return fetch(url, { ...options, signal: controller.signal })
        .finally(() => clearTimeout(timer));
};

export const supabase = createClient(
    supabaseUrl || 'https://placeholder.supabase.co',
    supabaseAnonKey || 'placeholder',
    {
        global: { fetch: fetchWithTimeout },
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
            lock: async (_name, _acquireTimeout, fn) => fn(),
        }
    }
);

export const api = supabase;
export default api;
