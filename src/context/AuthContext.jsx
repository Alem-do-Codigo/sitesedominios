import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { api } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const mountedRef = useRef(true);
    const initDone = useRef(false);

    const normalizeUser = (sessionUser, profile) => {
        if (!sessionUser) return null;
        const merged = { ...sessionUser, ...profile };
        return {
            ...merged,
            role: merged.access_level || merged.role || 'client',
            access_level: merged.access_level || merged.role || 'client'
        };
    };

    const fetchProfile = useCallback(async (sessionUser) => {
        if (!sessionUser) return {};
        try {
            // Sem timeout aqui, uma consulta lenta/travada deixava o login preso pra sempre
            // em "Entrando..." mesmo com a sessão já criada com sucesso no Supabase — só um
            // F5 (que refaz o fluxo do zero) revelava que o usuário já estava autenticado.
            const { data, error } = await Promise.race([
                api.from('profiles').select('*').eq('id', sessionUser.id).single(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('PROFILE_TIMEOUT')), 6000))
            ]);

            if (error && error.code !== 'PGRST116') {
                console.error("Error fetching profile:", error);
            }
            return data || {};
        } catch (err) {
            console.warn("Profile fetch warning:", err.message);
            return {};
        }
    }, []);

    // Renova sessão silenciosamente (chamado ao voltar à aba)
    const refreshSession = useCallback(async () => {
        if (!mountedRef.current) return;
        try {
            const { data: { session } } = await api.auth.getSession();
            if (session?.user) {
                const profile = await fetchProfile(session.user);
                if (mountedRef.current) {
                    setUser(normalizeUser(session.user, profile));
                }
            } else {
                if (mountedRef.current) setUser(null);
            }
        } catch (err) {
            console.warn("Session refresh on visibility:", err.message);
        }
    }, [fetchProfile]);

    useEffect(() => {
        mountedRef.current = true;
        if (initDone.current) return;
        initDone.current = true;

        const initAuth = async () => {
            try {
                const sessionResult = await Promise.race([
                    api.auth.getSession(),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('SESSION_TIMEOUT')), 4000))
                ]);

                const session = sessionResult?.data?.session;
                if (session?.user) {
                    const profile = await fetchProfile(session.user);
                    if (mountedRef.current) {
                        setUser(normalizeUser(session.user, profile));
                        setLoading(false);
                    }
                    return;
                }
            } catch (error) {
                console.warn("Auth init:", error.message === 'SESSION_TIMEOUT'
                    ? 'Session check timed out, proceeding without auth'
                    : error.message);
            }

            if (mountedRef.current) {
                setUser(null);
                setLoading(false);
            }
        };

        initAuth();

        const { data: listener } = api.auth.onAuthStateChange(async (event, session) => {
            if (!mountedRef.current) return;

            if (event === 'TOKEN_REFRESHED') {
                // Atualiza sessão renovada automaticamente pelo SDK
                if (session?.user) {
                    const profile = await fetchProfile(session.user);
                    if (mountedRef.current) setUser(normalizeUser(session.user, profile));
                }
            } else if (event === 'SIGNED_OUT' || event === 'TOKEN_EXPIRED') {
                if (mountedRef.current) setUser(null);
            }
            // SIGNED_IN é tratado pelo signIn() diretamente — ignorado aqui
            // para evitar double-render e a piscada na tela de login.
        });

        // Renova sessão quando o usuário volta à aba após inatividade
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                refreshSession();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            mountedRef.current = false;
            listener?.subscription?.unsubscribe();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [fetchProfile, refreshSession]);

    const value = {
        signUp: (data) => api.auth.signUp(data),
        signIn: async (data) => {
            // 30s — mais tolerante a reconexões após inatividade
            const timeout = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('LOGIN_TIMEOUT')), 30000)
            );
            let result;
            try {
                result = await Promise.race([api.auth.signInWithPassword(data), timeout]);
            } catch (err) {
                return { data: null, error: { message: 'Servidor demorou para responder. Tente novamente.' } };
            }
            // Atualiza o usuário diretamente para garantir o redirect imediato.
            // O onAuthStateChange ignora SIGNED_IN para evitar o double-render.
            if (result.data?.user) {
                const profile = await fetchProfile(result.data.user);
                if (mountedRef.current) setUser(normalizeUser(result.data.user, profile));
            }
            return result;
        },
        signOut: async () => {
            await api.auth.signOut();
            setUser(null);
        },
        user,
        loading
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
