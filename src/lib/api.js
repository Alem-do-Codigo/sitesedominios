import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
const supabaseUrl = env.VITE_SUPABASE_URL || '';
const supabasePublishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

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
    supabasePublishableKey || 'placeholder',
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
