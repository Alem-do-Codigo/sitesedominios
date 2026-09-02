import React, { useEffect, useState } from 'react';
import { api, API_BASE_URL } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import {
    Search, Edit2, X, Save, User, Phone, Mail, Award,
    Plus, ChevronDown, ChevronRight, Globe, Settings, Trash2, Filter, AlertCircle, LogOut, Shield,
    Eye, EyeOff
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import UserMenu from '../components/UserMenu';
import LoadingSpinner from '../components/LoadingSpinner';

const AdminDashboard = () => {
    const { signUp, user: currentUser, signOut } = useAuth(); // Need signUp for creating users
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Filters
    const [roleFilter, setRoleFilter] = useState('all'); // 'all', 'admin', 'user'


    // UI States
    const [expandedUsers, setExpandedUsers] = useState({}); // { userId: true/false }
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null); // For editing user details
    const [domainProject, setDomainProject] = useState(null); // Project selected for Domain config
    const [deleteConfirm, setDeleteConfirm] = useState(null); // User object to confirm deletion
    const [deleting, setDeleting] = useState(false);

    // Create/Edit Form State
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '', // Only for creation
        confirmPassword: '', // Only for creation
        phone: '',
        company_name: '',
        domain: '',
        is_test: false,
        plan_type: 'Plano Inicial',
        role: 'user',
        active_modules: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Change-password form (edit modal only) — kept separate from `formData` because it's
    // submitted to its own admin-only Express endpoint, not the Supabase profile update.
    const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmNewPassword: '' });
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);

    // Domain Form State
    const [domainData, setDomainData] = useState({
        domain: '',
        is_test: false
    });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const [profilesRes, projectsRes] = await Promise.all([
                api.from('profiles').select('*').order('created_at', { ascending: false }),
                api.from('projects').select('*')
            ]);

            if (profilesRes.error) throw profilesRes.error;
            if (projectsRes.error) throw projectsRes.error;

            const profiles = profilesRes.data || [];
            const projects = projectsRes.data || [];

            const usersWithProjects = profiles.map(user => {
                const userProjects = projects.filter(p => p.user_id === user.id);
                return { ...user, project: userProjects[0] || null };
            });

            setUsers(usersWithProjects);
        } catch (error) {
            console.error('Error fetching users:', error);
            alert('Erro ao carregar usuários: ' + (error.message || error.error_description || JSON.stringify(error)));
        } finally {
            setLoading(false);
        }
    };

    // --- User Management ---

    const handleCreateUser = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            alert('As senhas não coincidem.');
            return;
        }

        try {
            // Check if email already exists (Auth API handles this, but we can double check profile)
            // Ideally we rely on signUp error.

            const { data, error } = await signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    persistSession: false,
                    data: {
                        full_name: formData.full_name,
                        company_name: formData.company_name || '',
                        plan_type: formData.plan_type,
                        role: formData.role,
                        phone: formData.phone,
                        active_modules: formData.active_modules || '',
                        avatar_url: `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.full_name)}&background=random`
                    }
                }
            });

            if (error) {
                if (error.message && error.message.includes('already registered')) {
                    alert('Este e-mail já está sendo utilizado por outro usuário.');
                } else {
                    throw error;
                }
                return;
            }

            const trimmedDomain = formData.domain.trim();
            const newUserId = data?.user?.id;
            if (trimmedDomain && newUserId) {
                const { error: projectError } = await api.from('projects').insert([{
                    title: formData.company_name || formData.full_name,
                    user_id: newUserId,
                    domain: trimmedDomain,
                    is_test: formData.is_test,
                    content: [],
                    is_published: false
                }]);
                if (projectError) {
                    console.error('Error creating initial project with domain:', projectError);
                    alert('Usuário criado, mas houve um erro ao configurar o domínio: ' + projectError.message);
                }
            }

            alert('Usuário criado com sucesso!');
            setIsCreateModalOpen(false);
            fetchUsers();
            resetForm();

        } catch (error) {
            console.error('Create user error:', error);
            alert('Erro ao criar usuário: ' + error.message);
        }
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        if (!editingUser) return;

        try {
            const { error } = await api
                .from('profiles')
                .update({
                    full_name: formData.full_name,
                    phone: formData.phone,
                    company_name: formData.company_name,
                    plan_type: formData.plan_type,
                    role: formData.role,
                    active_modules: formData.active_modules
                    // Email update in Auth is complex, skipping for now or handled separately
                })
                .eq('id', editingUser.id);

            if (error) throw error;

            const trimmedDomain = formData.domain.trim();
            if (editingUser.project) {
                const domainChanged = trimmedDomain !== (editingUser.project.domain || '');
                const testChanged = formData.is_test !== (editingUser.project.is_test || false);
                if (domainChanged || testChanged) {
                    const { error: domainError } = await api
                        .from('projects')
                        .update({ domain: trimmedDomain, is_test: formData.is_test })
                        .eq('id', editingUser.project.id);
                    if (domainError) throw domainError;
                }
            } else if (trimmedDomain) {
                const { error: domainError } = await api.from('projects').insert([{
                    title: formData.company_name || formData.full_name,
                    user_id: editingUser.id,
                    domain: trimmedDomain,
                    is_test: formData.is_test,
                    content: [],
                    is_published: false
                }]);
                if (domainError) throw domainError;
            }

            alert('Usuário atualizado!');
            closeEditModal();
            fetchUsers();
        } catch (error) {
            console.error('Update error:', error);
            alert('Erro ao atualizar: ' + error.message);
        }
    };

    const handleDeleteUser = async (userToDelete) => {
        // Prevent deleting yourself
        if (userToDelete.id === currentUser?.id) {
            alert('Você não pode excluir sua própria conta. Peça a outro administrador.');
            return;
        }
        // Show confirmation modal
        setDeleteConfirm(userToDelete);
    };

    const confirmDeleteUser = async () => {
        if (!deleteConfirm) return;
        setDeleting(true);
        try {
            const { error } = await api.from('profiles').delete().eq('id', deleteConfirm.id);
            if (error) throw error;
            setDeleteConfirm(null);
            fetchUsers();
        } catch (err) {
            alert('Erro ao excluir: ' + (err.message || JSON.stringify(err)));
        } finally {
            setDeleting(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (!editingUser) return;

        const { newPassword, confirmNewPassword } = passwordForm;
        if (!newPassword) return;

        if (newPassword.length < 6) {
            alert('A nova senha deve ter pelo menos 6 caracteres.');
            return;
        }
        if (newPassword !== confirmNewPassword) {
            alert('As senhas não coincidem.');
            return;
        }

        setChangingPassword(true);
        try {
            const { data: { session } } = await api.auth.getSession();
            if (!session?.access_token) throw new Error('Sessão expirada. Faça login novamente.');

            const response = await fetch(`${API_BASE_URL}/api/admin/users/${editingUser.id}/password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ password: newPassword })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Erro ao atualizar senha.');

            alert('Senha atualizada com sucesso!');
            setPasswordForm({ newPassword: '', confirmNewPassword: '' });
            setShowNewPassword(false);
        } catch (error) {
            console.error('Change password error:', error);
            alert('Erro ao alterar senha: ' + error.message);
        } finally {
            setChangingPassword(false);
        }
    };

    const togglePlanStatus = async (user) => {
        const newStatus = user.plan_status === 'active' ? 'inactive' : 'active';
        try {
            const { error } = await api
                .from('profiles')
                .update({ plan_status: newStatus })
                .eq('id', user.id);
            if (error) throw error;
            setUsers(users.map(u => u.id === user.id ? { ...u, plan_status: newStatus } : u));
        } catch (error) {
            alert('Erro ao atualizar status: ' + error.message);
        }
    };

    // --- Domain Management ---

    const openDomainModal = (project) => {
        setDomainProject(project);
        setDomainData({
            domain: project.domain || '',
            is_test: project.is_test || false
        });
    };

    const handleSaveDomain = async (e) => {
        e.preventDefault();
        if (!domainProject) return;

        try {
            const { error } = await api
                .from('projects')
                .update({
                    domain: domainData.domain,
                    is_test: domainData.is_test
                })
                .eq('id', domainProject.id);

            if (error) throw error;

            alert('Domínio salvo!');
            setDomainProject(null);
            fetchUsers(); // Refresh to show updated data if needed
        } catch (error) {
            alert('Erro ao salvar Domínio: ' + error.message);
        }
    };

    // --- Helpers ---

    const toggleExpand = (userId) => {
        setExpandedUsers(prev => ({ ...prev, [userId]: !prev[userId] }));
    };

    const resetForm = () => {
        setFormData({
            full_name: '',
            email: '',
            password: '',
            confirmPassword: '',
            phone: '',
            company_name: '',
            domain: '',
            is_test: false,
            plan_type: 'Plano Inicial',
            role: 'user',
            active_modules: ''
        });
        setShowPassword(false);
        setShowConfirmPassword(false);
    };

    const openCreateModal = () => {
        resetForm();
        setIsCreateModalOpen(true);
    };

    const openEditModal = (user) => {
        setFormData({
            full_name: user.full_name,
            email: user.email,
            password: '', // Don't edit password here
            confirmPassword: '',
            phone: user.phone || '',
            company_name: user.company_name || '',
            domain: user.project?.domain || '',
            is_test: user.project?.is_test || false,
            plan_type: user.plan_type,
            role: user.role || 'user',
            active_modules: user.active_modules || ''
        });
        setPasswordForm({ newPassword: '', confirmNewPassword: '' });
        setShowNewPassword(false);
        setEditingUser(user);
    };

    const closeEditModal = () => {
        setEditingUser(null);
        setPasswordForm({ newPassword: '', confirmNewPassword: '' });
        setShowNewPassword(false);
    };

    // --- Filtering ---
    const filteredUsers = users.filter(user => {
        const matchesSearch = (user.full_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
            (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === 'all' || user.role === roleFilter;

        return matchesSearch && matchesRole;
    });

    if (loading) return <div className="p-12 text-center text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 min-h-screen">Carregando painel...</div>;

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6 font-sans text-slate-900 dark:text-white transition-colors duration-200">
            <div className="max-w-7xl mx-auto">
                <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 py-4 border-b border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-4">
                        <img src="/blokix_logo_transparente_preto.png" alt="Logo" className="h-10 w-auto object-contain dark:hidden" />
                        <img src="/blokix_logo_transparente_branco.png" alt="Logo" className="h-10 w-auto object-contain hidden dark:block" />
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Painel Administrativo</h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Gerenciamento total do sistema</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={openCreateModal}
                            className="flex items-center gap-2 bg-[#1b98e0] hover:bg-[#1683c2] text-white px-4 py-2 rounded-[5px] text-sm font-medium shadow-sm transition-all"
                        >
                            <Plus size={16} /> Novo Usuário
                        </button>
                        <div className="h-8 w-px bg-slate-200 dark:bg-slate-700 mx-2"></div>
                        <UserMenu
                            user={currentUser}
                            hideAccountLink
                            roleLabelOverride="Master"
                            onLogout={async () => {
                                await signOut();
                                navigate('/login');
                            }}
                        />
                    </div>
                </header>

                {/* Filters & Search */}
                <div className="bg-white dark:bg-slate-800 p-4 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar nome ou e-mail..."
                            className="w-full pl-10 pr-4 py-2 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex gap-3 w-full md:w-auto">
                        <div className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 rounded-[5px] px-3 py-2 bg-slate-50 dark:bg-slate-900">
                            <Filter size={14} className="text-slate-500 dark:text-slate-400" />
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="bg-transparent text-sm text-slate-700 dark:text-slate-300 focus:outline-none"
                            >
                                <option value="all">Todos Funções</option>
                                <option value="admin" className="bg-white dark:bg-slate-800">Admin</option>
                                <option value="user" className="bg-white dark:bg-slate-800">Usuário</option>
                            </select>
                        </div>


                    </div>
                </div>

                {/* Users List */}
                <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
                            <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                                <tr>
                                    <th className="px-6 py-4">Usuário</th>
                                    <th className="px-6 py-4">E-mail</th>
                                    <th className="px-6 py-4">Tipo de Acesso</th>
                                    <th className="px-6 py-4">Acesso (Editor)</th>
                                    <th className="px-6 py-4 text-center">Domínio</th>
                                    <th className="px-6 py-4 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold shrink-0">
                                                    {user.full_name?.[0]?.toUpperCase() || <User size={18} />}
                                                </div>
                                                <div>
                                                    <div className="font-medium text-slate-900 dark:text-white">{user.full_name}</div>
                                                    {user.company_name && (
                                                        <div className="text-xs text-slate-400 dark:text-slate-500">{user.company_name}</div>
                                                    )}
                                                    {user.active_modules && user.active_modules.split(',').map(m => m.trim()).filter(Boolean).map(m => (
                                                        <span key={m} className="inline-flex items-center mt-1 mr-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
                                                            {m === 'intermediario_creditos' ? 'Intermediário de Créditos' : m === 'loja_virtual' ? 'Loja Virtual' : m}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2 text-xs">
                                                    <Mail size={14} className="text-slate-400" /> {user.email}
                                                </div>
                                                {user.phone && (
                                                    <div className="flex items-center gap-2 text-xs">
                                                        <Phone size={14} className="text-slate-400" /> {user.phone}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border ${user.role === 'admin' ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 border-purple-100 dark:border-purple-800' : 'bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border-slate-100 dark:border-slate-600'
                                                }`}>
                                                {user.role || 'user'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            {user.role === 'admin' ? (
                                                <span className="text-xs text-slate-400 italic">Acesso Total</span>
                                            ) : (
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        onClick={() => togglePlanStatus(user)}
                                                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${user.plan_status === 'active' ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                        title="Liberar acesso ao editor"
                                                    >
                                                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${user.plan_status === 'active' ? 'translate-x-5' : 'translate-x-1'}`} />
                                                    </button>
                                                    <span className={`text-xs font-medium ${user.plan_status === 'active' ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
                                                        {user.plan_status === 'active' ? 'Liberado' : 'Bloqueado'}
                                                    </span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {user.role === 'admin' ? (
                                                <span className="text-xs text-slate-400 italic">-</span>
                                            ) : user.project ? (
                                                <div className="flex flex-col items-center gap-2">
                                                    {user.project.domain && (
                                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{user.project.domain}</span>
                                                    )}
                                                    {user.project.is_test && (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                                                            Teste
                                                        </span>
                                                    )}
                                                    <button
                                                        onClick={() => openDomainModal(user.project)}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] text-xs font-medium transition-colors ${user.project.domain ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800 hover:bg-green-100' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600'
                                                            }`}
                                                    >
                                                        <Globe size={14} />
                                                        {user.project.domain ? 'Editar Domínio' : 'Config. Domínio'}
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400 italic">Sem projeto</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => openEditModal(user)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors">
                                                    <Edit2 size={16} />
                                                </button>
                                                {user.id !== currentUser?.id && (
                                                    <button onClick={() => handleDeleteUser(user)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors">
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Create/Edit Modals */}
            {(isCreateModalOpen || editingUser || domainProject || deleteConfirm) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    {/* Modal Content - Styled for Dark Mode */}
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-xl w-full max-w-lg p-6 animate-in fade-in zoom-in border border-slate-200 dark:border-slate-700">
                        {isCreateModalOpen && (
                            <>
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-white">Novo Usuário</h2>
                                    <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X size={20} /></button>
                                </div>
                                <form onSubmit={handleCreateUser} className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome</label>
                                            <input required type="text" value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Telefone</label>
                                            <input type="text" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome da Empresa</label>
                                            <input type="text" value={formData.company_name} onChange={e => setFormData({ ...formData, company_name: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Domínio</label>
                                            <input type="text" placeholder="exemplo.com" value={formData.domain} onChange={e => setFormData({ ...formData, domain: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                            <label className="flex items-center gap-2 mt-2 cursor-pointer">
                                                <input type="checkbox" checked={formData.is_test} onChange={e => setFormData({ ...formData, is_test: e.target.checked })} className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500" />
                                                <span className="text-xs text-slate-500 dark:text-slate-400">Projeto de Teste (não entra no backup do Storage)</span>
                                            </label>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">E-mail</label>
                                        <input required type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Senha</label>
                                            <div className="relative">
                                                <input required type={showPassword ? 'text' : 'password'} value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} className="w-full px-3 py-2 pr-10 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirmar Senha</label>
                                            <div className="relative">
                                                <input required type={showConfirmPassword ? 'text' : 'password'} value={formData.confirmPassword} onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })} className="w-full px-3 py-2 pr-10 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Plano</label>
                                            <input type="text" value="Plano Inicial" disabled className="w-full px-3 py-2 border rounded-[5px] bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 outline-none cursor-not-allowed" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Função</label>
                                            <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 outline-none">
                                                <option value="user">Usuário</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Módulos Ativos</label>
                                        <div className="flex flex-col gap-2">
                                            {[
                                                { key: 'intermediario_creditos', label: 'Intermediário de Créditos', id: 'create_mod_intermediario' },
                                                { key: 'loja_virtual', label: 'Loja Virtual', id: 'create_mod_loja_virtual' },
                                            ].map(mod => (
                                                <div key={mod.key} className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-[5px] border border-slate-100 dark:border-slate-800">
                                                    <input
                                                        type="checkbox"
                                                        id={mod.id}
                                                        checked={formData.active_modules?.includes(mod.key)}
                                                        onChange={e => {
                                                            const current = formData.active_modules || '';
                                                            const modulesList = current.split(',').map(m => m.trim()).filter(Boolean);
                                                            if (e.target.checked) {
                                                                if (!modulesList.includes(mod.key)) modulesList.push(mod.key);
                                                            } else {
                                                                const idx = modulesList.indexOf(mod.key);
                                                                if (idx > -1) modulesList.splice(idx, 1);
                                                            }
                                                            setFormData({ ...formData, active_modules: modulesList.join(',') });
                                                        }}
                                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                    />
                                                    <label htmlFor={mod.id} className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer flex-1">
                                                        {mod.label}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <button type="submit" className="w-full bg-[#1b98e0] hover:bg-[#1683c2] text-white py-2.5 rounded-[5px] font-medium mt-4">Criar Conta</button>
                                </form>
                            </>
                        )}

                        {editingUser && (
                            <>
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-white">Editar Usuário</h2>
                                    <button onClick={closeEditModal} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X size={20} /></button>
                                </div>
                                <form onSubmit={handleUpdateUser} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome</label>
                                        <input required type="text" value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Telefone</label>
                                        <input type="text" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome da Empresa</label>
                                            <input type="text" value={formData.company_name} onChange={e => setFormData({ ...formData, company_name: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Domínio</label>
                                            <input type="text" placeholder="exemplo.com" value={formData.domain} onChange={e => setFormData({ ...formData, domain: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Plano</label>
                                            <input type="text" value="Plano Inicial" disabled className="w-full px-3 py-2 border rounded-[5px] bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 outline-none cursor-not-allowed" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Função</label>
                                            <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700">
                                                <option value="user">Usuário</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
                                        <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Módulos Ativos</label>
                                        <div className="flex flex-col gap-2">
                                            {[
                                                { key: 'intermediario_creditos', label: 'Intermediário de Créditos', id: 'edit_mod_intermediario' },
                                                { key: 'loja_virtual', label: 'Loja Virtual', id: 'edit_mod_loja_virtual' },
                                            ].map(mod => (
                                                <div key={mod.key} className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-[5px] border border-slate-100 dark:border-slate-800">
                                                    <input
                                                        type="checkbox"
                                                        id={mod.id}
                                                        checked={formData.active_modules?.includes(mod.key)}
                                                        onChange={e => {
                                                            const current = formData.active_modules || '';
                                                            const modulesList = current.split(',').map(m => m.trim()).filter(Boolean);
                                                            if (e.target.checked) {
                                                                if (!modulesList.includes(mod.key)) modulesList.push(mod.key);
                                                            } else {
                                                                const idx = modulesList.indexOf(mod.key);
                                                                if (idx > -1) modulesList.splice(idx, 1);
                                                            }
                                                            setFormData({ ...formData, active_modules: modulesList.join(',') });
                                                        }}
                                                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                    />
                                                    <label htmlFor={mod.id} className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer flex-1">
                                                        {mod.label}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="pt-2 text-xs text-slate-400">
                                        Nota: para alterar o e-mail, utilize o painel do Supabase.
                                    </div>
                                    <button type="submit" className="w-full bg-[#1b98e0] hover:bg-[#1683c2] text-white py-2.5 rounded-[5px] font-medium mt-4">Salvar Alterações</button>
                                </form>

                                <div className="border-t border-slate-100 dark:border-slate-700 mt-6 pt-4">
                                    <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                                        <Shield size={14} /> Alterar Senha
                                    </h3>
                                    <form onSubmit={handleChangePassword} className="space-y-3">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nova Senha</label>
                                                <div className="relative">
                                                    <input
                                                        type={showNewPassword ? 'text' : 'password'}
                                                        value={passwordForm.newPassword}
                                                        onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                                        placeholder="Mínimo 6 caracteres"
                                                        className="w-full px-3 py-2 pr-10 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700"
                                                    />
                                                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                    </button>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirmar Nova Senha</label>
                                                <input
                                                    type={showNewPassword ? 'text' : 'password'}
                                                    value={passwordForm.confirmNewPassword}
                                                    onChange={e => setPasswordForm({ ...passwordForm, confirmNewPassword: e.target.value })}
                                                    placeholder="Repita a senha"
                                                    className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700"
                                                />
                                            </div>
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={!passwordForm.newPassword || changingPassword}
                                            className="w-full bg-slate-700 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2.5 rounded-[5px] font-medium transition-all"
                                        >
                                            {changingPassword ? 'Alterando...' : 'Alterar Senha'}
                                        </button>
                                    </form>
                                </div>
                            </>
                        )}

                        {domainProject && (
                            <>
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-white">Configuração de Domínio</h2>
                                    <button onClick={() => setDomainProject(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X size={20} /></button>
                                </div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Configurando domínio para: <strong>{domainProject.title}</strong></p>

                                <form onSubmit={handleSaveDomain} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Domínio</label>
                                        <input required type="text" placeholder="exemplo.com" value={domainData.domain} onChange={e => setDomainData({ ...domainData, domain: e.target.value })} className="w-full px-3 py-2 border rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700" />
                                    </div>

                                    <label className="flex items-start gap-3 cursor-pointer">
                                        <input
                                            type="checkbox" checked={domainData.is_test}
                                            onChange={e => setDomainData({ ...domainData, is_test: e.target.checked })}
                                            className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-slate-600 dark:text-slate-300">
                                            <span className="font-semibold">Projeto de Teste</span>
                                            <span className="block text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                                                A publicação não é copiada pro backup do Supabase Storage. Combine com publicar rodando o app localmente pra testar sem afetar produção.
                                            </span>
                                        </span>
                                    </label>

                                    <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-[5px] font-medium mt-4 flex justify-center items-center gap-2">
                                        <Save size={18} /> Salvar Domínio
                                    </button>
                                </form>
                            </>
                        )}

                        {deleteConfirm && (
                            <>
                                <div className="flex justify-between items-center mb-4">
                                    <h2 className="text-xl font-bold text-red-600 flex items-center gap-2"><AlertCircle size={22} /> Excluir Usuário</h2>
                                    <button onClick={() => setDeleteConfirm(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"><X size={20} /></button>
                                </div>

                                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-[5px] p-4 mb-5">
                                    <p className="text-sm text-red-800 dark:text-red-300 font-medium mb-2">Atenção: esta ação é irreversível!</p>
                                    <p className="text-sm text-red-700 dark:text-red-400">Ao excluir o usuário <strong>{deleteConfirm.full_name || deleteConfirm.email}</strong>, os seguintes dados serão permanentemente removidos:</p>
                                    <ul className="mt-3 space-y-1.5 text-sm text-red-700 dark:text-red-400">
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Perfil e dados pessoais</li>
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> {deleteConfirm.projects?.length || 0} projeto(s) e todas as páginas</li>
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Posts do blog, menus e templates</li>
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Formulários e submissões</li>
                                        <li className="flex items-center gap-2"><span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Mídias e arquivos enviados</li>
                                    </ul>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-900 rounded-[5px] p-3 mb-5 flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 dark:text-red-400 font-bold shrink-0">
                                        {deleteConfirm.full_name?.[0]?.toUpperCase() || <User size={18} />}
                                    </div>
                                    <div>
                                        <div className="font-medium text-slate-800 dark:text-white">{deleteConfirm.full_name}</div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">{deleteConfirm.email}</div>
                                    </div>
                                </div>

                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setDeleteConfirm(null)}
                                        className="flex-1 px-4 py-2.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[5px] font-medium border border-slate-200 dark:border-slate-700 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={confirmDeleteUser}
                                        disabled={deleting}
                                        className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-[5px] font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {deleting && <LoadingSpinner size="sm" />}
                                        {deleting ? 'Excluindo...' : 'Sim, Excluir Tudo'}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
