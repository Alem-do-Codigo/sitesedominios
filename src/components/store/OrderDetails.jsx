import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { normalizeImageUrl } from '../../utils/urlUtils';
import { ArrowLeft, MapPin, Package, CreditCard, ChevronDown } from 'lucide-react';

const OrderDetails = ({ order, onBack, onUpdateStatus }) => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchItems = async () => {
            const { data } = await api
                .from('order_items')
                .select('*, products(images)')
                .eq('order_id', order.id);
            setItems(data || []);
            setLoading(false);
        };
        fetchItems();
    }, [order.id]);

    const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const getStatusColor = (status) => {
        switch (status) {
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'paid': return 'bg-blue-100 text-blue-800';
            case 'shipped': return 'bg-indigo-100 text-indigo-800';
            case 'delivered': return 'bg-green-100 text-green-800';
            case 'cancelled': return 'bg-red-100 text-red-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    return (
        <div className="space-y-6 animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-[5px] transition-colors">
                    <ArrowLeft className="w-5 h-5 text-slate-500" />
                </button>
                <div>
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
                        Pedido #{order.id.slice(0, 8)}
                        <span className={`px-3 py-1 text-xs rounded-full ${getStatusColor(order.status)} uppercase font-bold tracking-wider`}>
                            {order.status}
                        </span>
                    </h2>
                    <p className="text-sm text-slate-500">{new Date(order.created_at).toLocaleString()}</p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
                {/* Left Column: Items */}
                <div className="col-span-2 space-y-6">
                    <div className="bg-white rounded-[5px] border border-slate-200 overflow-hidden shadow-sm">
                        <div className="px-6 py-4 border-b border-slate-100 font-semibold text-slate-700 bg-slate-50">
                            Itens do Pedido
                        </div>
                        <div className="p-6 space-y-4">
                            {loading ? <p>Carregando itens...</p> : items.map(item => (
                                <div key={item.id} className="flex gap-4 items-center">
                                    <div className="w-16 h-16 bg-slate-100 rounded-[5px] overflow-hidden border border-slate-100">
                                        {/* Ideally fetch actual product image url if stored or joined */}
                                        {normalizeImageUrl(item.productImage || item.products?.images?.[0]) ? (
                                            <img src={normalizeImageUrl(item.productImage || item.products?.images?.[0])} alt={item.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-300"><Package className="w-6 h-6" /></div>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-slate-800">{item.title}</p>
                                        <p className="text-sm text-slate-500">SKU: {item.sku || 'N/A'}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-medium text-slate-800">{formatMoney(item.unit_price)} x {item.quantity}</p>
                                        <p className="font-bold text-slate-900">{formatMoney(item.total_price)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-12">
                            <div className="text-right">
                                <p className="text-sm text-slate-500">Subtotal</p>
                                <p className="font-medium text-slate-800">{formatMoney(order.subtotal)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-slate-500">Entrega</p>
                                <p className="font-medium text-slate-800">{formatMoney(order.shipping_cost || 0)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-slate-500">Total</p>
                                <p className="text-lg font-bold text-slate-900">{formatMoney(order.total)}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Customer & Shipping */}
                <div className="col-span-1 space-y-6">
                    {/* Customer */}
                    <div className="bg-white rounded-[5px] border border-slate-200 overflow-hidden shadow-sm p-6">
                        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-slate-500" />
                            Cliente
                        </h3>
                        <div className="space-y-2 text-sm text-slate-600">
                            <p><span className="font-medium text-slate-900">{order.customer_name}</span></p>
                            <p>{order.customer_email}</p>
                            <p>Método de Pagamento: <span className="uppercase">{order.payment_method}</span></p>
                        </div>
                    </div>

                    {/* Address */}
                    <div className="bg-white rounded-[5px] border border-slate-200 overflow-hidden shadow-sm p-6">
                        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-slate-500" />
                            Entrega
                        </h3>
                        {order.shipping_address ? (
                            <div className="space-y-1 text-sm text-slate-600">
                                <p className="font-medium text-slate-900">{order.shipping_address.street}, {order.shipping_address.number}</p>
                                <p>{order.shipping_address.complement}</p>
                                <p>{order.shipping_address.district}</p>
                                <p>{order.shipping_address.city} - {order.shipping_address.state}</p>
                                <p>{order.shipping_address.cep}</p>
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400">Sem endereço cadastrado.</p>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="bg-white rounded-[5px] border border-slate-200 overflow-hidden shadow-sm p-6 space-y-3">
                        <h3 className="font-bold text-slate-800 mb-2">Ações</h3>
                        <select
                            className="w-full p-2 border border-slate-200 rounded-[5px] text-sm"
                            value={order.status}
                            onChange={(e) => onUpdateStatus(order.id, e.target.value)}
                        >
                            <option value="pending">Pendente</option>
                            <option value="paid">Pago</option>
                            <option value="processing">Em Preparo</option>
                            <option value="shipped">Enviado</option>
                            <option value="delivered">Entregue</option>
                            <option value="cancelled">Cancelado</option>
                        </select>
                        <button className="w-full py-2 bg-slate-800 text-white text-sm font-bold rounded-[5px] hover:bg-slate-900 transition-colors">
                            Salvar Alterações
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderDetails;
