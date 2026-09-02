import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard } from 'lucide-react';

const Register = () => {
    const [formData, setFormData] = useState({
        fullName: '',
        companyName: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signUp } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        if (formData.password !== formData.confirmPassword) {
            setError('As senhas não coincidem');
            setLoading(false);
            return;
        }

        // Use standard signUp from useAuth
        const { error } = await signUp({
            email: formData.email,
            password: formData.password,
            options: {
                data: {
                    full_name: formData.fullName,
                    company_name: formData.companyName,
                    plan_type: 'Plano Inicial',
                    access_level: 'client', // Default hidden
                    avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.fullName)}&background=random`
                }
            }
        });

        if (error) {
            console.error("Signup error:", error);
            if (error.message && error.message.includes('already registered')) {
                setError('Este endereço de e-mail já está cadastrado.');
            } else {
                setError(error.message);
            }
            setLoading(false);
        } else {
            // Em MySQL/PHP o registro já loga automaticamente ou redireciona
            navigate('/dashboard');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4 transition-colors duration-200">
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-xl w-full max-w-md p-8 border border-slate-100 dark:border-slate-700">
                <div className="flex justify-center mb-6">
                    <img src="/blokix_logo_transparente_preto.png" alt="Blokix" className="h-12 w-auto object-contain dark:hidden" />
                    <img src="/blokix_logo_transparente_branco.png" alt="Blokix" className="h-12 w-auto object-contain hidden dark:block" />
                </div>

                <h2 className="text-2xl font-bold text-center text-slate-800 dark:text-white mb-2">Criar Conta</h2>
                <p className="text-center text-slate-500 dark:text-slate-400 mb-8">Comece a construir landing pages incríveis</p>

                {error && (
                    <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-[5px] text-sm mb-6 text-center border border-red-100 dark:border-red-900/30">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome Completo</label>
                        <input
                            name="fullName"
                            type="text"
                            value={formData.fullName}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome da Empresa (Opcional)</label>
                        <input
                            name="companyName"
                            type="text"
                            value={formData.companyName}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                        <input
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            required
                        />
                    </div>



                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Senha</label>
                        <input
                            name="password"
                            type="password"
                            value={formData.password}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirmar Senha</label>
                        <input
                            name="confirmPassword"
                            type="password"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            className="w-full px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-[#1b98e0] hover:bg-[#1683c2] text-white font-semibold py-2.5 rounded-[5px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Criando conta...' : 'Criar Conta'}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    Já tem uma conta?{' '}
                    <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
                        Entrar
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
