import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Search, Filter, Eye, CheckCircle, Truck, AlertCircle, XCircle, Clock } from 'lucide-react';

const OrderList = ({ projectId, onViewDetails }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchOrders();
    }, [projectId, filterStatus]);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            let query = api
                .from('orders')
                .select('*')
                .eq('project_id', projectId)
                .order('created_at', { ascending: false });

            if (filterStatus !== 'all') {
                query = query.eq('status', filterStatus);
            }

            const { data, error } = await query;
            if (error) throw error;
            setOrders(data || []);
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (orderId, newStatus) => {
        try {
            const { error } = await api
                .from('orders')
                .update({ status: newStatus })
                .eq('id', orderId);

            if (error) throw error;

            // Refresh local state
            setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        } catch (error) {
            console.error('Error updating order:', error);
            alert('Não foi possível atualizar o pedido.');
        }
    };

    const StatusBadge = ({ status }) => {
        const styles = {
            pending: 'bg-yellow-100 text-yellow-800',
            paid: 'bg-blue-100 text-blue-800',
            processing: 'bg-purple-100 text-purple-800',
            shipped: 'bg-indigo-100 text-indigo-800',
            delivered: 'bg-green-100 text-green-800',
            cancelled: 'bg-red-100 text-red-800',
        };

        const labels = {
            pending: 'Pendente',
            paid: 'Pago',
            processing: 'Em Preparo',
            shipped: 'Enviado',
            delivered: 'Entregue',
            cancelled: 'Cancelado',
        };

        return (
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
                {labels[status] || status}
            </span>
        );
    };

    const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const filteredOrders = orders.filter(order =>
        order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.id.includes(searchTerm)
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800">Pedidos</h2>
                <div className="flex gap-2">
                    <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Buscar cliente ou ID..."
                            className="pl-9 pr-4 py-2 border border-slate-200 rounded-[5px] text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="p-2 border border-slate-200 rounded-[5px] text-sm bg-white outline-none focus:border-blue-500"
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                    >
                        <option value="all">Todos os Status</option>
                        <option value="pending">Pendente</option>
                        <option value="paid">Pago</option>
                        <option value="processing">Em Preparo</option>
                        <option value="shipped">Enviado</option>
                        <option value="delivered">Entregue</option>
                        <option value="cancelled">Cancelado</option>
                    </select>
                </div>
            </div>

            <div className="bg-white rounded-[5px] border border-slate-200 overflow-hidden shadow-sm">
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                            <th className="px-6 py-4 font-semibold text-slate-600">Pedido</th>
                            <th className="px-6 py-4 font-semibold text-slate-600">Cliente</th>
                            <th className="px-6 py-4 font-semibold text-slate-600">Data</th>
                            <th className="px-6 py-4 font-semibold text-slate-600">Status</th>
                            <th className="px-6 py-4 font-semibold text-slate-600">Total</th>
                            <th className="px-6 py-4 font-semibold text-slate-600 text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr><td colSpan="6" className="p-8 text-center text-slate-500">Carregando pedidos...</td></tr>
                        ) : filteredOrders.length === 0 ? (
                            <tr><td colSpan="6" className="p-8 text-center text-slate-500">Nenhum pedido encontrado.</td></tr>
                        ) : filteredOrders.map((order) => (
                            <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4 font-mono text-xs text-slate-500">
                                    #{order.id.slice(0, 8)}
                                </td>
                                <td className="px-6 py-4">
                                    <p className="font-medium text-slate-800">{order.customer_name}</p>
                                    <p className="text-xs text-slate-400">{order.customer_email}</p>
                                </td>
                                <td className="px-6 py-4 text-slate-500">
                                    {new Date(order.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4">
                                    <StatusBadge status={order.status} />
                                </td>
                                <td className="px-6 py-4 font-medium text-slate-700">
                                    {formatMoney(order.total)}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">

                                        {/* Quick Actions based on status */}
                                        {order.status === 'pending' && (
                                            <button
                                                onClick={() => handleUpdateStatus(order.id, 'paid')}
                                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-[5px]"
                                                title="Marcar como Pago"
                                            >
                                                <CheckCircle className="w-4 h-4" />
                                            </button>
                                        )}
                                        {order.status === 'paid' && (
                                            <button
                                                onClick={() => handleUpdateStatus(order.id, 'processing')}
                                                className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-[5px]"
                                                title="Preparar Envio"
                                            >
                                                <Clock className="w-4 h-4" />
                                            </button>
                                        )}
                                        {order.status === 'processing' && (
                                            <button
                                                onClick={() => handleUpdateStatus(order.id, 'shipped')}
                                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-[5px]"
                                                title="Marcar com Enviado"
                                            >
                                                <Truck className="w-4 h-4" />
                                            </button>
                                        )}

                                        <button
                                            onClick={() => onViewDetails(order)}
                                            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-[5px]"
                                            title="Ver Detalhes"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default OrderList;
