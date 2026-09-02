import React, { useState } from 'react';
import { Lock, CreditCard } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

import { useNavigate } from 'react-router-dom';

const PlanActivationPopup = () => {
    const { user, signOut } = useAuth();
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogout = async () => {
        await signOut();
        navigate('/login');
    };

    const handleCheckout = async () => {
        setLoading(true);
        try {
            // Using a relative URL or environment variable for the backend
            // In localhost dev it's usually on port 3001
            const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
            
            const response = await fetch(`${backendUrl}/api/stripe/create-checkout-session`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: user.id,
                    userEmail: user.email,
                    returnUrl: window.location.href // Returns to the same dashboard
                })
            });

            const data = await response.json();
            
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error('Erro ao gerar link de pagamento');
            }
        } catch (error) {
            console.error('Checkout error:', error);
            alert('Não foi possível iniciar o pagamento. Tente novamente mais tarde.');
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl max-w-md w-full p-8 text-center relative overflow-hidden animate-in zoom-in duration-300">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
                
                <div className="w-20 h-20 bg-blue-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                    <Lock className="w-10 h-10 text-blue-600 dark:text-blue-400" />
                </div>
                
                <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Conta Inativa</h2>
                <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
                    Para acessar o construtor de sites e todos os seus recursos, você precisa ativar o <strong className="text-slate-800 dark:text-white">Plano Inicial</strong>.
                </p>
                
                <div className="bg-slate-50 dark:bg-slate-900 rounded-[5px] p-4 mb-8 text-left border border-slate-100 dark:border-slate-700">
                    <div className="flex justify-between items-center mb-2">
                        <span className="font-semibold text-slate-800 dark:text-white">Plano Inicial</span>
                        <span className="font-bold text-lg text-blue-600 dark:text-blue-400">R$49/mês</span>
                    </div>
                    <ul className="text-sm text-slate-500 dark:text-slate-400 space-y-2 mt-4">
                        <li>✓ Sites e páginas ilimitadas</li>
                        <li>✓ Hospedagem inclusa (FTP)</li>
                        <li>✓ Formulários e Leads</li>
                    </ul>
                </div>

                <button
                    onClick={handleCheckout}
                    disabled={loading}
                    className="w-full bg-[#1b98e0] text-white rounded-[5px] py-4 font-bold text-lg hover:bg-[#1683c2] hover:shadow-lg hover:shadow-blue-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    {loading ? <LoadingSpinner size="sm" /> : <CreditCard className="w-6 h-6" />}
                    {loading ? 'Redirecionando...' : 'Ativar Plano Agora'}
                </button>
                
                <p className="text-xs text-slate-400 mt-6 mb-4 flex items-center justify-center gap-1">
                    Pagamento 100% seguro via Stripe
                </p>

                <button
                    onClick={handleLogout}
                    className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
                >
                    Sair da conta
                </button>
            </div>
        </div>
    );
};

export default PlanActivationPopup;
