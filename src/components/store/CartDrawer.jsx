import React from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useNavigate } from 'react-router-dom';

const CartDrawer = () => {
    const {
        cart, isCartOpen, setIsCartOpen, removeFromCart, updateQuantity, subtotal,
        coupon, couponError, applyCoupon, removeCoupon, discountAmount, isApplyingCoupon, total
    } = useCart();

    const navigate = useNavigate();
    const [couponCode, setCouponCode] = React.useState('');

    // Clear local state when removed
    React.useEffect(() => {
        if (!coupon) setCouponCode('');
    }, [coupon]);

    if (!isCartOpen) return null;

    const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) return;

        // Need project ID to apply
        const pathParts = window.location.pathname.split('/');
        const projectIdIdx = pathParts.indexOf('project') + 1 || pathParts.indexOf('preview') + 1;
        const projectId = pathParts[projectIdIdx];

        if (projectId) {
            await applyCoupon(couponCode, projectId);
        } else {
            console.error('Project ID not found for coupon');
        }
    };

    const handleCheckout = () => {
        setIsCartOpen(false);
        const pathParts = window.location.pathname.split('/');
        const projectIdIdx = pathParts.indexOf('project') + 1 || pathParts.indexOf('preview') + 1;
        const projectId = pathParts[projectIdIdx];
        if (projectId) {
            navigate(`/project/${projectId}/checkout`);
        } else {
            alert('Erro: ID do projeto não encontrado.');
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
                onClick={() => setIsCartOpen(false)}
            />
            <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white">
                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <ShoppingBag className="w-5 h-5 text-blue-600" />
                        Seu Carrinho
                        <span className="text-sm font-normal text-slate-500 ml-2">({cart.length} itens)</span>
                    </h2>
                    <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                    {cart.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                            <ShoppingBag className="w-16 h-16 opacity-20" />
                            <p>Seu carrinho está vazio.</p>
                            <button onClick={() => setIsCartOpen(false)} className="px-6 py-2 bg-blue-50 text-blue-600 font-medium rounded-lg hover:bg-blue-100 transition-colors">
                                Continuar comprando
                            </button>
                        </div>
                    ) : (
                        cart.map((item) => (
                            <div key={item.itemId} className="flex gap-4 p-3 bg-white border border-slate-100 rounded-lg shadow-sm">
                                <div className="w-20 h-20 bg-slate-50 rounded-lg flex-shrink-0 overflow-hidden">
                                    {item.productImage ? (
                                        <img src={item.productImage} alt={item.productTitle} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <ShoppingBag className="w-8 h-8 opacity-50" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 flex flex-col justify-between">
                                    <div>
                                        <h3 className="font-medium text-slate-800 line-clamp-1">{item.productTitle}</h3>
                                        {item.variationName && <p className="text-xs text-slate-500 bg-slate-100 inline-block px-1.5 py-0.5 rounded-lg mt-1">{item.variationName}</p>}
                                    </div>
                                    <div className="flex items-end justify-between mt-2">
                                        <div className="flex items-center border border-slate-200 rounded-lg">
                                            <button onClick={() => updateQuantity(item.itemId, item.quantity - 1)} className="p-1 hover:bg-slate-50 text-slate-500 disabled:opacity-50" disabled={item.quantity <= 1}><Minus className="w-3 h-3" /></button>
                                            <span className="w-8 text-center text-sm font-medium text-slate-700">{item.quantity}</span>
                                            <button onClick={() => updateQuantity(item.itemId, item.quantity + 1)} className="p-1 hover:bg-slate-50 text-slate-500"><Plus className="w-3 h-3" /></button>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-slate-900">{formatMoney(item.price * item.quantity)}</p>
                                            {item.originalPrice > item.price && <p className="text-xs text-slate-400 line-through">{formatMoney(item.originalPrice * item.quantity)}</p>}
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => removeFromCart(item.itemId)} className="text-slate-400 hover:text-red-500 self-start p-1 transition-colors"><Trash2 className="w-4 h-4" /></button>
                            </div>
                        ))
                    )}
                </div>

                {cart.length > 0 && (
                    <div className="p-5 border-t border-slate-100 bg-slate-50 space-y-4">
                        {/* Coupon Input */}
                        <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase">Cupom de Desconto</label>
                            {coupon ? (
                                <div className="flex items-center justify-between bg-green-50 border border-green-200 p-2 rounded-lg">
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-green-700 font-bold text-sm">{coupon.code}</span>
                                        <span className="text-green-600 text-xs py-0.5 px-1.5 bg-green-100 rounded-full">
                                            {coupon.discount_type === 'free_shipping' ? 'Frete Grátis' : `-${formatMoney(discountAmount)}`}
                                        </span>
                                    </div>
                                    <button onClick={removeCoupon} className="text-green-600 hover:text-green-800 p-1">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm uppercase placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="Digite seu código"
                                        value={couponCode}
                                        onChange={(e) => setCouponCode(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                                    />
                                    <button
                                        onClick={handleApplyCoupon}
                                        disabled={isApplyingCoupon || !couponCode}
                                        className="px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 transition-colors disabled:opacity-50"
                                    >
                                        {isApplyingCoupon ? '...' : 'Aplicar'}
                                    </button>
                                </div>
                            )}
                            {couponError && <p className="text-red-500 text-xs">{couponError}</p>}
                        </div>

                        <div className="space-y-2 border-t border-slate-200 pt-4">
                            <div className="flex justify-between items-center text-sm text-slate-600">
                                <span>Subtotal</span>
                                <span>{formatMoney(subtotal)}</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between items-center text-sm text-green-600 font-medium">
                                    <span>Desconto</span>
                                    <span>-{formatMoney(discountAmount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                                <span className="text-slate-800 font-bold">Total</span>
                                <span className="text-xl font-bold text-slate-900">{formatMoney(total)}</span>
                            </div>
                        </div>

                        <button
                            onClick={handleCheckout}
                            className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow-lg shadow-green-600/20 transition-all flex items-center justify-center gap-2"
                        >
                            Finalizar Compra
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CartDrawer;
