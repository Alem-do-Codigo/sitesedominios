import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Search, Mail, Phone, MapPin, User, FileText, Edit, X, Save } from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';

const CustomerList = ({ projectId }) => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchCustomers();
    }, [projectId]);

    const fetchCustomers = async () => {
        try {
            setLoading(true);
            const { data, error } = await api
                .from('customers')
                .select('*')
                .eq('project_id', projectId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setCustomers(data || []);
        } catch (error) {
            console.error('Error fetching customers:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredCustomers = customers.filter(customer =>
        customer.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.document?.includes(searchTerm)
    );

    const [editingCustomer, setEditingCustomer] = useState(null);

    const handleAddressChange = (index, field, value) => {
        const newAddresses = [...(editingCustomer.addresses || [])];
        newAddresses[index] = { ...newAddresses[index], [field]: value };
        setEditingCustomer({ ...editingCustomer, addresses: newAddresses });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            const { error } = await api
                .from('customers')
                .update({
                    full_name: editingCustomer.full_name,
                    email: editingCustomer.email,
                    phone: editingCustomer.phone,
                    document: editingCustomer.document,
                    addresses: editingCustomer.addresses
                })
                .eq('id', editingCustomer.id);

            if (error) throw error;

            setCustomers(customers.map(c => c.id === editingCustomer.id ? editingCustomer : c));
            setEditingCustomer(null);
        } catch (error) {
            console.error('Error updating customer:', error);
            alert('Erro ao atualizar cliente.');
        }
    };

    if (loading) return (
        <div className="flex justify-center p-12">
            <LoadingSpinner />
        </div>
    );

    return (
        <>
            <div className="bg-white rounded-[5px] border border-slate-200 shadow-sm overflow-hidden relative">
                {/* Header / Search */}
                <div className="p-6 border-b border-slate-100 flex justify-between items-center gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar cliente por nome, email ou CPF..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-[5px] text-sm outline-none focus:border-blue-500"
                        />
                    </div>
                    <div className="text-sm text-slate-500">
                        Total: <span className="font-bold text-slate-800">{filteredCustomers.length}</span>
                    </div>
                </div>

                {/* List */}
                <div className="divide-y divide-slate-100">
                    {filteredCustomers.length === 0 ? (
                        <div className="p-12 text-center text-slate-500">
                            Nenhum cliente encontrado.
                        </div>
                    ) : (
                        filteredCustomers.map(customer => (
                            <div key={customer.id} className="p-6 hover:bg-slate-50 transition-colors flex items-start gap-4 group">
                                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                                    <User className="w-5 h-5" />
                                </div>

                                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                            {customer.full_name}
                                            <button onClick={() => setEditingCustomer(customer)} className="text-slate-300 hover:text-blue-600 transition-colors opacity-0 group-hover:opacity-100">
                                                <Edit className="w-4 h-4" />
                                            </button>
                                        </h3>
                                        <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                                            <Mail className="w-3 h-3" /> {customer.email}
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                                            <Phone className="w-3 h-3" /> {customer.phone || 'Não informado'}
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                                            <FileText className="w-3 h-3" /> CPF: {customer.document || 'Não informado'}
                                        </div>
                                    </div>

                                    <div className="text-sm text-slate-600">
                                        <h4 className="font-semibold text-slate-700 mb-1 flex items-center gap-2">
                                            <MapPin className="w-3 h-3" /> Endereços
                                        </h4>
                                        {customer.addresses && customer.addresses.length > 0 ? (
                                            <div className="space-y-1">
                                                {customer.addresses.map((addr, idx) => (
                                                    <div key={idx} className="bg-slate-50 p-2 rounded-[5px] text-xs border border-slate-100">
                                                        <p className="font-medium">{addr.street}, {addr.number}</p>
                                                        <p>{addr.district} - {addr.city}/{addr.state}</p>
                                                        <p>{addr.cep}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 italic">Nenhum endereço salvo</span>
                                        )}
                                    </div>
                                </div>

                                <div className="text-xs text-slate-400 whitespace-nowrap">
                                    Cadastrado em {new Date(customer.created_at).toLocaleDateString()}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {editingCustomer && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-[5px] shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
                            <h3 className="font-bold text-slate-800">Editar Cliente</h3>
                            <button onClick={() => setEditingCustomer(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleUpdate} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 mb-1">Nome Completo</label>
                                <input
                                    required
                                    className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                    value={editingCustomer.full_name}
                                    onChange={e => setEditingCustomer({ ...editingCustomer, full_name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 mb-1">Email</label>
                                <input
                                    required
                                    type="email"
                                    className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                    value={editingCustomer.email}
                                    onChange={e => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 mb-1">Telefone</label>
                                    <input
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                        value={editingCustomer.phone || ''}
                                        onChange={e => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 mb-1">CPF</label>
                                    <input
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                        value={editingCustomer.document || ''}
                                        onChange={e => setEditingCustomer({ ...editingCustomer, document: e.target.value })}
                                    />
                                </div>
                            </div>
                            {/* Address Editor */}
                            <div className="pt-4 border-t border-slate-100">
                                <div className="flex justify-between items-center mb-2">
                                    <label className="block text-xs font-semibold text-slate-500">Endereços</label>
                                    <button
                                        type="button"
                                        onClick={() => setEditingCustomer({
                                            ...editingCustomer,
                                            addresses: [...(editingCustomer.addresses || []), { street: '', number: '', district: '', city: '', state: '', cep: '' }]
                                        })}
                                        className="text-xs text-blue-600 hover:underline font-medium"
                                    >
                                        + Adicionar
                                    </button>
                                </div>

                                {editingCustomer.addresses?.map((addr, idx) => (
                                    <div key={idx} className="bg-slate-50 p-3 rounded-[5px] border border-slate-200 space-y-2 mb-3 relative group/addr">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const newAddr = [...editingCustomer.addresses];
                                                newAddr.splice(idx, 1);
                                                setEditingCustomer({ ...editingCustomer, addresses: newAddr });
                                            }}
                                            className="absolute top-2 right-2 text-slate-400 hover:text-red-500 opacity-0 group-hover/addr:opacity-100 transition-opacity"
                                            title="Remover Endereço"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>

                                        <div className="grid grid-cols-3 gap-2">
                                            <input
                                                placeholder="CEP"
                                                className="w-full px-2 py-1.5 border border-slate-200 rounded-[5px] text-xs"
                                                value={addr.cep || ''}
                                                onChange={e => handleAddressChange(idx, 'cep', e.target.value)}
                                            />
                                            <input
                                                placeholder="Rua"
                                                className="col-span-2 w-full px-2 py-1.5 border border-slate-200 rounded-[5px] text-xs"
                                                value={addr.street || ''}
                                                onChange={e => handleAddressChange(idx, 'street', e.target.value)}
                                            />
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            <input
                                                placeholder="Número"
                                                className="w-full px-2 py-1.5 border border-slate-200 rounded-[5px] text-xs"
                                                value={addr.number || ''}
                                                onChange={e => handleAddressChange(idx, 'number', e.target.value)}
                                            />
                                            <input
                                                placeholder="Bairro"
                                                className="col-span-2 w-full px-2 py-1.5 border border-slate-200 rounded-[5px] text-xs"
                                                value={addr.district || ''}
                                                onChange={e => handleAddressChange(idx, 'district', e.target.value)}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            <input
                                                placeholder="Cidade"
                                                className="w-full px-2 py-1.5 border border-slate-200 rounded-[5px] text-xs"
                                                value={addr.city || ''}
                                                onChange={e => handleAddressChange(idx, 'city', e.target.value)}
                                            />
                                            <input
                                                placeholder="Estado"
                                                className="w-full px-2 py-1.5 border border-slate-200 rounded-[5px] text-xs"
                                                value={addr.state || ''}
                                                onChange={e => handleAddressChange(idx, 'state', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                ))}
                                {(!editingCustomer.addresses || editingCustomer.addresses.length === 0) && (
                                    <div className="text-center py-4 bg-slate-50 rounded-[5px] border border-dashed border-slate-200 text-xs text-slate-400">
                                        Nenhum endereço cadastrado
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end pt-4 gap-2">
                                <button type="button" onClick={() => setEditingCustomer(null)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-[5px]">Cancelar</button>
                                <button type="submit" className="px-4 py-2 text-sm bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] flex items-center gap-2">
                                    <Save className="w-4 h-4" /> Salvar Alterações
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default CustomerList;
