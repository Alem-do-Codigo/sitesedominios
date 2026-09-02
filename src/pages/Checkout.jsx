import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { api } from '../lib/api';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CreditCard, Truck, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const Checkout = () => {
    const { cart, subtotal, clearCart, discountAmount, coupon, total } = useCart();
    const { projectId } = useParams();
    const navigate = useNavigate();

    // Steps: 1. Customer, 2. Shipping, 3. Payment
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Form Data
    const [customer, setCustomer] = useState({
        email: '',
        fullName: '',
        document: '', // CPF
        phone: ''
    });

    const [shipping, setShipping] = useState({
        cep: '',
        street: '',
        number: '',
        complement: '',
        district: '',
        city: '',
        state: '',
        method: 'correios_pac' // default
    });

    const [paymentMethod, setPaymentMethod] = useState('pix');

    // Fetch Address from ViaCEP
    const handleCepBlur = async () => {
        if (shipping.cep.length >= 8) {
            setLoading(true);
            try {
                const cleanCep = shipping.cep.replace(/\D/g, '');
                const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
                const data = await res.json();
                if (!data.erro) {
                    setShipping(prev => ({
                        ...prev,
                        street: data.logradouro,
                        district: data.bairro,
                        city: data.localidade,
                        state: data.uf
                    }));
                }
            } catch (error) {
                console.error("Erro CEP:", error);
            } finally {
                setLoading(false);
            }
        }
    };

    const handlePlaceOrder = async () => {
        if (cart.length === 0) return;
        setLoading(true);

        try {
            // 1. Create/Update Customer
            // Simple check by email for now, ideally strictly auth or separate logic
            let customerId;
            const { data: existingCustomer } = await api.from('customers').select('id').eq('email', customer.email).eq('project_id', projectId).single();

            if (existingCustomer) {
                customerId = existingCustomer.id;
            } else {
                const { data: newCustomer, error: custError } = await api.from('customers').insert({
                    project_id: projectId,
                    full_name: customer.fullName,
                    email: customer.email,
                    document: customer.document,
                    phone: customer.phone,
                    addresses: [{ ...shipping, type: 'shipping' }]
                }).select().single();

                if (custError) throw custError;
                customerId = newCustomer.id;
            }

            // 2. Create Order
            const { data: order, error: orderError } = await api.from('orders').insert({
                project_id: projectId,
                customer_id: customerId,
                customer_name: customer.fullName,
                customer_email: customer.email,
                total: total, // now uses total from context (subtotal - discount)
                subtotal: subtotal,
                discount: discountAmount,
                coupon_code: coupon ? coupon.code : null,
                status: 'pending',
                payment_status: 'unpaid',
                payment_method: paymentMethod,
                shipping_address: shipping
            }).select().single();

            if (orderError) throw orderError;

            // 3. Create Order Items
            const orderItems = cart.map(item => ({
                order_id: order.id,
                product_id: item.productId,
                variation_id: item.variationId,
                title: item.productTitle + (item.variationName ? ` (${item.variationName})` : ''),
                quantity: item.quantity,
                unit_price: item.price,
                total_price: item.price * item.quantity
            }));

            const { error: itemsError } = await api.from('order_items').insert(orderItems);
            if (itemsError) throw itemsError;

            // Success
            clearCart();
            alert('Pedido realizado com sucesso! Em breve você receberá um email.');
            navigate(`/project/${projectId}/store`); // Redirect to store home or success page

        } catch (error) {
            console.error('Error placing order:', error);
            alert('Erro ao processar pedido. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    if (cart.length === 0) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="text-center">
                <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-slate-800">Seu carrinho está vazio</h2>
                <button onClick={() => navigate(-1)} className="mt-4 text-blue-600 hover:underline">Voltar para a loja</button>
            </div>
        </div>
    );

    const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="max-w-4xl mx-auto p-4 md:p-8">
                <div className="flex items-center gap-2 mb-8 text-slate-500 cursor-pointer" onClick={() => navigate(-1)}>
                    <ArrowLeft className="w-4 h-4" /> Voltar
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* LEFT COLUMN - STEPS */}
                    <div className="md:col-span-2 space-y-6">

                        {/* STEP 1: CUSTOMER */}
                        <div className={`bg-white p-6 rounded-lg border ${step === 1 ? 'border-blue-500 ring-4 ring-blue-50 shadow-lg' : 'border-slate-200 opacity-60'}`}>
                            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <span className="bg-slate-800 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
                                Dados Pessoais
                            </h2>
                            {step === 1 && (
                                <div className="space-y-4">
                                    <input placeholder="Nome Completo" className="w-full p-3 border rounded-lg" value={customer.fullName} onChange={e => setCustomer({ ...customer, fullName: e.target.value })} />
                                    <div className="grid grid-cols-2 gap-4">
                                        <input placeholder="Email" type="email" className="w-full p-3 border rounded-lg" value={customer.email} onChange={e => setCustomer({ ...customer, email: e.target.value })} />
                                        <input placeholder="Telefone" className="w-full p-3 border rounded-lg" value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })} />
                                    </div>
                                    <input placeholder="CPF / Documento" className="w-full p-3 border rounded-lg" value={customer.document} onChange={e => setCustomer({ ...customer, document: e.target.value })} />
                                    <button onClick={() => setStep(2)} className="w-full py-3 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 transition-colors">
                                        Continuar para Entrega
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* STEP 2: SHIPPING */}
                        <div className={`bg-white p-6 rounded-lg border ${step === 2 ? 'border-blue-500 ring-4 ring-blue-50 shadow-lg' : 'border-slate-200 opacity-60'}`}>
                            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <span className="bg-slate-800 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
                                Entrega
                            </h2>
                            {step === 2 && (
                                <div className="space-y-4">
                                    <div className="flex gap-4">
                                        <input
                                            placeholder="CEP"
                                            className="w-1/3 p-3 border rounded-lg"
                                            value={shipping.cep}
                                            onChange={e => setShipping({ ...shipping, cep: e.target.value })}
                                            onBlur={handleCepBlur}
                                        />
                                        <div className="flex-1 text-sm text-slate-500 flex items-center">{loading ? 'Buscando endereço...' : (shipping.street ? `${shipping.street}, ${shipping.district}` : '')}</div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-4">
                                        <input placeholder="Rua" className="col-span-2 p-3 border rounded-lg" value={shipping.street} onChange={e => setShipping({ ...shipping, street: e.target.value })} />
                                        <input placeholder="Número" className="p-3 border rounded-lg" value={shipping.number} onChange={e => setShipping({ ...shipping, number: e.target.value })} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <input placeholder="Bairro" className="p-3 border rounded-lg" value={shipping.district} onChange={e => setShipping({ ...shipping, district: e.target.value })} />
                                        <input placeholder="Complemento" className="p-3 border rounded-lg" value={shipping.complement} onChange={e => setShipping({ ...shipping, complement: e.target.value })} />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <input placeholder="Cidade" className="p-3 border rounded-lg" value={shipping.city} onChange={e => setShipping({ ...shipping, city: e.target.value })} />
                                        <input placeholder="Estado (UF)" className="p-3 border rounded-lg" value={shipping.state} onChange={e => setShipping({ ...shipping, state: e.target.value })} />
                                    </div>

                                    <div className="flex gap-2 justify-end">
                                        <button onClick={() => setStep(1)} className="px-4 py-2 text-slate-500">Voltar</button>
                                        <button onClick={() => setStep(3)} className="px-6 py-3 bg-slate-800 text-white font-bold rounded-lg hover:bg-slate-900 transition-colors">
                                            Continuar para Pagamento
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* STEP 3: PAYMENT */}
                        <div className={`bg-white p-6 rounded-lg border ${step === 3 ? 'border-blue-500 ring-4 ring-blue-50 shadow-lg' : 'border-slate-200 opacity-60'}`}>
                            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <span className="bg-slate-800 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs">3</span>
                                Pagamento
                            </h2>
                            {step === 3 && (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <button onClick={() => setPaymentMethod('pix')} className={`p-4 border rounded-lg flex flex-col items-center gap-2 transition-all ${paymentMethod === 'pix' ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                                            <div className="w-8 h-8 rounded-lg bg-current opacity-20" />
                                            <span className="font-bold">Pix</span>
                                        </button>
                                        <button onClick={() => setPaymentMethod('card')} className={`p-4 border rounded-lg flex flex-col items-center gap-2 transition-all ${paymentMethod === 'card' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 hover:bg-slate-50'}`}>
                                            <CreditCard className="w-8 h-8" />
                                            <span className="font-bold">Cartão</span>
                                        </button>
                                    </div>

                                    {paymentMethod === 'pix' && (
                                        <div className="bg-slate-50 p-4 rounded-lg text-sm text-slate-600">
                                            Você receberá o QR Code para pagamento na próxima tela.
                                        </div>
                                    )}

                                    <button onClick={handlePlaceOrder} disabled={loading} className="w-full py-4 bg-green-600 text-white font-bold text-lg rounded-lg hover:bg-green-700 transition-colors shadow-lg shadow-green-600/20 disabled:opacity-50 flex items-center justify-center gap-2">
                                        {loading ? <LoadingSpinner size="sm" /> : <Check className="w-5 h-5" />}
                                        Confirmar Compra
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN - SUMMARY */}
                    <div className="md:col-span-1">
                        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm sticky top-6">
                            <h3 className="font-bold text-slate-800 mb-4 pb-4 border-b border-slate-100">Resumo do Pedido</h3>
                            <div className="space-y-3 mb-4 max-h-60 overflow-y-auto">
                                {cart.map(item => (
                                    <div key={item.itemId} className="flex gap-3 text-sm">
                                        <div className="w-12 h-12 bg-slate-100 rounded-lg flex-shrink-0 bg-cover bg-center" style={{ backgroundImage: `url(${item.productImage})` }}></div>
                                        <div className="flex-1">
                                            <p className="font-medium text-slate-800 line-clamp-1">{item.productTitle}</p>
                                            <p className="text-slate-500">{item.quantity}x {formatMoney(item.price)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="space-y-2 py-4 border-t border-slate-100">
                                <div className="flex justify-between text-slate-600">
                                    <span>Subtotal</span>
                                    <span>{formatMoney(subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-slate-600">
                                    <span>Entrega</span>
                                    <span>R$ 0,00</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="flex justify-between text-green-600 font-medium">
                                        <span>Desconto {coupon ? `(${coupon.code})` : ''}</span>
                                        <span>-{formatMoney(discountAmount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-lg font-bold text-slate-900 pt-2">
                                    <span>Total</span>
                                    <span>{formatMoney(total)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Checkout;
