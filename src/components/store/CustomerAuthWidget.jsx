import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { User, Package, LogOut, X, Lock, Mail, ChevronRight } from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';
import * as Dialog from '@radix-ui/react-dialog';

const CustomerAuthWidget = ({ projectId, buttonText = "Minha Conta", buttonStyle = "primary" }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [view, setView] = useState('login'); // login | register | profile
    const [customer, setCustomer] = useState(null);
    const [loading, setLoading] = useState(false);
    const [orders, setOrders] = useState([]);

    // Forms
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');

    // Check local storage for session
    useEffect(() => {
        const stored = localStorage.getItem(`customer_session_${projectId}`);
        if (stored) {
            setCustomer(JSON.parse(stored));
            setView('profile');
        }
    }, [projectId]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data, error } = await api.rpc('customer_login', {
                p_email: email,
                p_password: password
            });

            if (error) throw error;
            if (!data) throw new Error('Email ou senha inválidos.');

            setCustomer(data);
            localStorage.setItem(`customer_session_${projectId}`, JSON.stringify(data));
            setView('profile');
            fetchOrders(data.id);
        } catch (error) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Check if exists
            const { data: exists } = await api.from('customers').select('id').eq('email', email).eq('project_id', projectId).single();
            if (exists) throw new Error('Este email já está cadastrado.');

            const { data, error } = await api.from('customers').insert({
                project_id: projectId,
                full_name: fullName,
                email: email,
                password: password // Plaintext for prototype, use hash in prod
            }).select().single();

            if (error) throw error;

            setCustomer(data);
            localStorage.setItem(`customer_session_${projectId}`, JSON.stringify(data));
            setView('profile');
        } catch (error) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem(`customer_session_${projectId}`);
        setCustomer(null);
        setView('login');
        setOrders([]);
        setEmail('');
        setPassword('');
    };

    const fetchOrders = async (customerId) => {
        if (!customerId) return;
        const { data } = await api.from('orders')
            .select('*')
            .eq('customer_id', customerId)
            .order('created_at', { ascending: false });
        setOrders(data || []);
    };

    useEffect(() => {
        if (view === 'profile' && customer) {
            fetchOrders(customer.id);
        }
    }, [view, customer]);

    const getStatusLabel = (status) => {
        const map = {
            'pending': 'Pendente',
            'paid': 'Pago',
            'processing': 'Em Processamento',
            'shipped': 'Enviado',
            'delivered': 'Entregue',
            'cancelled': 'Cancelado'
        };
        return map[status] || status;
    };

    const getStatusColor = (status) => {
        const map = {
            'pending': 'bg-yellow-100 text-yellow-800',
            'paid': 'bg-green-100 text-green-800',
            'processing': 'bg-blue-100 text-blue-800',
            'shipped': 'bg-purple-100 text-purple-800',
            'delivered': 'bg-green-100 text-green-800',
            'cancelled': 'bg-red-100 text-red-800'
        };
        return map[status] || 'bg-slate-100 text-slate-800';
    };

    const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${buttonStyle === 'primary' ? 'bg-blue-600 text-white hover:bg-blue-700' :
                        buttonStyle === 'outline' ? 'border-2 border-blue-600 text-blue-600 hover:bg-blue-50' :
                            'text-slate-600 hover:text-slate-900'
                    }`}
            >
                <User className="w-5 h-5" />
                {buttonText}
            </button>

            <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 bg-black/50 z-[100] animate-in fade-in" />
                    <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-lg shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden z-[101] animate-in zoom-in-95 focus:outline-none">

                        {/* Header */}
                        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <Dialog.Title className="text-lg font-bold text-slate-800">
                                {view === 'login' ? 'Identifique-se' : view === 'register' ? 'Criar Conta' : 'Minha Conta'}
                            </Dialog.Title>
                            <Dialog.Close asChild>
                                <button className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
                                    <X className="w-5 h-5" />
                                </button>
                            </Dialog.Close>
                        </div>

                        {/* Content */}
                        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">

                            {/* LOGIN VIEW */}
                            {view === 'login' && (
                                <form onSubmit={handleLogin} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                        <div className="relative">
                                            <Mail className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-10 p-3 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors" placeholder="seu@email.com" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Senha</label>
                                        <div className="relative">
                                            <Lock className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-10 p-3 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors" placeholder="******" />
                                        </div>
                                    </div>
                                    <button type="submit" disabled={loading} className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors flex justify-center items-center gap-2">
                                        {loading ? <LoadingSpinner size="sm" /> : 'Entrar'}
                                    </button>

                                    <div className="text-center pt-4 border-t border-slate-100">
                                        <p className="text-sm text-slate-600">Ainda não tem conta?</p>
                                        <button type="button" onClick={() => setView('register')} className="text-blue-600 font-bold hover:underline">Cadastre-se</button>
                                    </div>
                                </form>
                            )}

                            {/* REGISTER VIEW */}
                            {view === 'register' && (
                                <form onSubmit={handleRegister} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Nome Completo</label>
                                        <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors" placeholder="Seu Nome" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors" placeholder="seu@email.com" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Senha</label>
                                        <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-blue-500 transition-colors" placeholder="Crie uma senha" />
                                    </div>
                                    <button type="submit" disabled={loading} className="w-full py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors flex justify-center items-center gap-2">
                                        {loading ? <LoadingSpinner size="sm" /> : 'Criar Conta'}
                                    </button>

                                    <div className="text-center pt-4 border-t border-slate-100">
                                        <button type="button" onClick={() => setView('login')} className="text-slate-500 hover:text-slate-800 text-sm">Voltar para o Login</button>
                                    </div>
                                </form>
                            )}

                            {/* PROFILE VIEW */}
                            {view === 'profile' && customer && (
                                <div>
                                    <div className="flex items-center gap-4 mb-8">
                                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-2xl">
                                            {customer.full_name?.charAt(0)}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg text-slate-800">{customer.full_name}</h3>
                                            <p className="text-slate-500 text-sm">{customer.email}</p>
                                        </div>
                                    </div>

                                    <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                        <Package className="w-5 h-5" /> Meus Pedidos
                                    </h4>

                                    <div className="space-y-3 mb-8">
                                        {orders.length === 0 ? (
                                            <p className="text-slate-500 text-sm italic">Nenhum pedido encontrado.</p>
                                        ) : (
                                            orders.map(order => (
                                                <div key={order.id} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition-colors">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <div>
                                                            <span className="text-xs text-slate-400 block mb-1">#{order.id.slice(0, 8)}</span>
                                                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(order.status)}`}>
                                                                {getStatusLabel(order.status)}
                                                            </span>
                                                        </div>
                                                        <span className="font-bold text-slate-800">{formatMoney(order.total)}</span>
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {new Date(order.created_at).toLocaleDateString()}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    <button onClick={handleLogout} className="w-full py-3 border border-red-200 text-red-600 font-medium rounded-lg hover:bg-red-50 transition-colors flex justify-center items-center gap-2">
                                        <LogOut className="w-4 h-4" /> Sair da conta
                                    </button>
                                </div>
                            )}

                        </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </>
    );
};

export default CustomerAuthWidget;
