import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';
import BuilderIllustration from '../components/BuilderIllustration';

const Login = ({ register = false }) => {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [registered, setRegistered] = useState(false);
    const [error, setError] = useState(() => {
        const callback = new URLSearchParams(window.location.hash.slice(1));
        return callback.has('error') || callback.has('error_code') ? t('register.errorConfirmation') : '';
    });
    const [loading, setLoading] = useState(false);
    const [showRecover, setShowRecover] = useState(false);
    const [recoverEmail, setRecoverEmail] = useState('');
    const [recoverStatus, setRecoverStatus] = useState({ loading: false, error: '', success: '' });
    const [showPassword, setShowPassword] = useState(false);
    const { signIn, signUp, user } = useAuth();

    React.useEffect(() => {
        document.title = t(register ? 'register.pageTitle' : 'login.pageTitle');
    }, [t, register]);

    if (user) {
        if (user.role === 'admin' || user.access_level === 'admin') {
            return <Navigate to="/admin" replace />;
        }
        return <Navigate to="/dashboard" replace />;
    }

    const handleRecover = async (e) => {
        e.preventDefault();
        setRecoverStatus({ loading: true, error: '', success: '' });

        try {
            const { api } = await import('../lib/api');
            const { error } = await api.auth.resetPasswordForEmail(recoverEmail, {
                redirectTo: window.location.origin + '/update-password',
            });

            if (error) throw error;
            setRecoverStatus({ loading: false, error: '', success: t('recover.successMessage') });
        } catch (err) {
            setRecoverStatus({ loading: false, error: err.message || t('recover.errorGeneric'), success: '' });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const { error: loginError } = await signIn({ email, password });

            if (loginError) {
                let msg = loginError.message;
                if (msg === 'Invalid login credentials') {
                    msg = t('login.errorInvalidCredentials');
                } else if (msg === 'Email not confirmed') {
                    msg = t('login.errorEmailNotConfirmed');
                }
                setError(msg);
                setLoading(false);
                return;
            }

            // AuthContext already updated `user` directly inside signIn() — the redirect
            // guard above should unmount this page on the next render. Reset the button
            // anyway as a safety net, in case that redirect is ever delayed for some reason.
            setLoading(false);
        } catch (err) {
            let msg = err.message || t('login.errorGeneric');
            if (msg === 'Invalid login credentials') {
                msg = t('login.errorInvalidCredentials');
            }
            setError(msg);
            setLoading(false);
        }
    };

    const handleRegister = async (event) => {
        event.preventDefault();
        if (loading) return;
        setLoading(true);
        setError('');
        try {
            const { error: signupError } = await signUp({ fullName, email, password, confirmPassword });
            // A resposta mantém-se neutra mesmo quando a conta já existe.
            if (signupError && signupError.code !== 'user_already_exists' && signupError.code !== 'email_exists') throw signupError;
            setPassword('');
            setConfirmPassword('');
            setRegistered(true);
        } catch (cause) {
            const errorKeys = {
                signup_disabled: 'register.errorDisabled',
                email_provider_disabled: 'register.errorDisabled',
                over_email_send_rate_limit: 'register.errorRateLimit',
                over_request_rate_limit: 'register.errorRateLimit',
                weak_password: 'register.errorPassword',
                email_address_invalid: 'register.errorEmail',
            };
            const validationErrors = ['register.errorName', 'register.errorEmail', 'register.errorPassword', 'register.errorPasswordMismatch'];
            setError(t(validationErrors.includes(cause.message) ? cause.message : errorKeys[cause.code] || 'register.errorGeneric'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 transition-colors duration-200">
            {/* Ambient glow behind the card, on brand */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -left-40 w-[32rem] h-[32rem] bg-[#1b98e0]/20 rounded-full blur-3xl" />
                <div className="absolute -bottom-40 -right-40 w-[32rem] h-[32rem] bg-[#126392]/20 rounded-full blur-3xl" />
            </div>

            <div className="relative bg-white rounded-[5px] w-full max-w-4xl overflow-hidden grid grid-cols-1 md:grid-cols-2 border border-slate-100">
                {/* Left: form */}
                <div className="p-8 sm:p-12 flex flex-col justify-center">
                    {showRecover ? (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">{t('recover.title')}</h2>
                            <p className="text-slate-500 mb-6 text-sm">{t('recover.subtitle')}</p>

                            {recoverStatus.error && (
                                <div className="bg-red-50 text-red-600 p-3 rounded-[5px] text-sm mb-6 border border-red-100">{recoverStatus.error}</div>
                            )}
                            {recoverStatus.success && (
                                <div className="bg-green-50 text-green-600 p-3 rounded-[5px] text-sm mb-6 border border-green-100">{recoverStatus.success}</div>
                            )}

                            <form onSubmit={handleRecover} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">{t('recover.emailLabel')}</label>
                                    <input
                                        type="email"
                                        name="recover-email"
                                        id="recover-email"
                                        value={recoverEmail}
                                        onChange={(e) => setRecoverEmail(e.target.value)}
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-[5px] bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1b98e0] transition-all"
                                        required
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={recoverStatus.loading}
                                    className="w-full bg-[#1b98e0] hover:bg-[#1683c2] text-white font-semibold py-2.5 rounded-[5px] transition-colors disabled:opacity-50"
                                >
                                    {recoverStatus.loading ? t('recover.submitting') : t('recover.submit')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowRecover(false)}
                                    className="w-full text-slate-500 text-sm hover:text-slate-700 underline"
                                >
                                    {t('recover.backToLogin')}
                                </button>
                            </form>
                        </div>
                    ) : (
                        <>
                            <img src="/blokix_logo_transparente_preto.png" alt="Blokix" className="h-9 w-auto object-contain mb-8" />

                            <h2 className="text-2xl font-bold text-slate-800 mb-1">{t(register ? 'register.title' : 'login.title')}</h2>
                            <p className="text-slate-500 text-sm mb-8">{t(register ? 'register.subtitle' : 'login.subtitle')}</p>

                            {error && (
                                <div role="alert" className="bg-red-50 text-red-600 p-3 rounded-[5px] text-sm mb-6 border border-red-100">
                                    {error}
                                </div>
                            )}

                            {registered ? <p role="status" className="bg-green-50 text-green-700 p-3 rounded-[5px] text-sm border border-green-100">{t('register.success')}</p> : <form onSubmit={register ? handleRegister : handleSubmit} className="space-y-4">
                                {register && <div>
                                    <label htmlFor="register-name" className="block text-sm font-medium text-slate-700 mb-1">{t('register.nameLabel')}</label>
                                    <input id="register-name" name="name" autoComplete="name" required maxLength={200} value={fullName} onChange={event => setFullName(event.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-[5px] bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1b98e0]" />
                                </div>}
                                <div>
                                    <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1">{t('login.emailLabel')}</label>
                                    <input
                                        type="email"
                                        name="email"
                                        id="login-email"
                                        autoComplete="email"
                                        placeholder={t('login.emailPlaceholder')}
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-[5px] bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b98e0] focus:border-transparent transition-all"
                                        required
                                    />
                                </div>

                                <div>
                                    <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1">{t('login.passwordLabel')}</label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            id="login-password"
                                            autoComplete={register ? 'new-password' : 'current-password'}
                                            minLength={register ? 8 : undefined}
                                            aria-describedby={register ? 'password-hint' : undefined}
                                            placeholder={t('login.passwordPlaceholder')}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full pl-4 pr-10 py-2.5 border border-slate-200 rounded-[5px] bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1b98e0] focus:border-transparent transition-all"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={t(showPassword ? 'register.hidePassword' : 'register.showPassword')}
                                            aria-pressed={showPassword}
                                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1b98e0]"
                                        >
                                            {showPassword ? (
                                                <EyeOff className="h-5 w-5" />
                                            ) : (
                                                <Eye className="h-5 w-5" />
                                            )}
                                        </button>
                                    </div>
                                    {register && <p id="password-hint" className="mt-1 text-xs text-slate-500">{t('register.passwordHint')}</p>}
                                </div>

                                {register && <div>
                                    <label htmlFor="register-confirm-password" className="block text-sm font-medium text-slate-700 mb-1">{t('register.confirmPasswordLabel')}</label>
                                    <input id="register-confirm-password" name="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="w-full px-4 py-2.5 border border-slate-200 rounded-[5px] bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1b98e0]" />
                                </div>}

                                {!register && <div className="flex justify-end items-center">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setRecoverEmail(email);
                                            setShowRecover(true);
                                        }}
                                        className="text-sm text-[#1b98e0] hover:text-[#1683c2] font-medium"
                                    >
                                        {t('login.forgotPassword')}
                                    </button>
                                </div>}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full bg-[#1b98e0] hover:bg-[#1683c2] text-white font-semibold py-2.5 rounded-[5px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#1b98e0]/25"
                                >
                                    {t(register ? (loading ? 'register.submitting' : 'register.submit') : (loading ? 'login.submitting' : 'login.submit'))}
                                </button>
                            </form>}
                            <Link to={register ? '/login' : '/register'} className="mt-5 text-center text-sm font-medium text-[#126392] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1b98e0]">
                                {t(register ? 'register.backToLogin' : 'register.link')}
                            </Link>
                        </>
                    )}
                </div>

                {/* Right: animated builder illustration on the brand gradient */}
                <div className="hidden md:block relative bg-gradient-to-br from-[#1b98e0] via-[#126392] to-[#051b28] overflow-hidden">
                    <div className="absolute top-10 -right-16 w-72 h-72 bg-white/10 rounded-full blur-2xl" />
                    <div className="absolute bottom-0 -left-10 w-64 h-64 bg-[#1b98e0]/40 rounded-full blur-3xl" />
                    <div className="absolute top-1/3 right-1/4 w-40 h-40 border border-white/10 rounded-full" />

                    <div className="relative h-full flex flex-col justify-center px-14 py-12">
                        <BuilderIllustration />
                        <p className="text-white/90 text-xl font-semibold text-center mt-8 leading-snug">
                            {t('login.tagline')}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
