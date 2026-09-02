import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../lib/api';

const CartContext = createContext({});

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);

    // Load from localStorage
    useEffect(() => {
        const savedCart = localStorage.getItem('lp_builder_cart');
        if (savedCart) {
            try {
                setCart(JSON.parse(savedCart));
            } catch (e) {
                console.error('Error parsing cart from storage:', e);
            }
        }
    }, []);

    // Save to localStorage
    useEffect(() => {
        localStorage.setItem('lp_builder_cart', JSON.stringify(cart));
    }, [cart]);

    const addToCart = (product, quantity = 1, variation = null) => {
        setCart(prev => {
            // Create a unique ID for the item (Product ID + Variation ID)
            const itemId = variation ? `${product.id}-${variation.id}` : product.id;

            const existingItemIndex = prev.findIndex(item => item.itemId === itemId);

            if (existingItemIndex > -1) {
                // Update quantity if exists
                const newCart = [...prev];
                newCart[existingItemIndex].quantity += quantity;
                return newCart;
            } else {
                // Add new item
                return [...prev, {
                    itemId,
                    productId: product.id,
                    productTitle: product.title,
                    productImage: (() => {
                        if (variation?.image_url) return variation.image_url;
                        const images = Array.isArray(product.images) ? product.images : (typeof product.images === 'string' ? JSON.parse(product.images || '[]') : []);
                        return images?.[0] || null;
                    })(),
                    price: variation ? (variation.promotional_price || variation.price) : (product.promotional_price || product.price),
                    originalPrice: variation ? variation.price : product.price, // For showing discounts
                    quantity,
                    variationId: variation?.id,
                    variationName: variation?.name,
                    weight: product.weight_kg, /* For shipping calc later */
                    dimensions: product.dimensions
                }];
            }
        });
        setIsCartOpen(true); // Open drawer on add
    };

    const removeFromCart = (itemId) => {
        setCart(prev => prev.filter(item => item.itemId !== itemId));
    };

    const updateQuantity = (itemId, newQuantity) => {
        if (newQuantity < 1) return;
        setCart(prev => prev.map(item => item.itemId === itemId ? { ...item, quantity: newQuantity } : item));
    };

    const clearCart = () => {
        setCart([]);
    };

    // Coupon State
    const [coupon, setCoupon] = useState(null);
    const [couponError, setCouponError] = useState('');
    const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

    const applyCoupon = async (code, projectId) => {
        setIsApplyingCoupon(true);
        setCouponError('');

        try {
            // Fetch coupon
            const { data, error } = await api
                .from('coupons')
                .select('*')
                .eq('code', code.toUpperCase())
                .eq('project_id', projectId)
                .eq('is_active', true)
                .single();

            if (error || !data) {
                setCouponError('Cupom inválido ou expirado.');
                setCoupon(null);
                return false;
            }

            // Validations
            const now = new Date();
            if (data.start_date && new Date(data.start_date) > now) {
                setCouponError('Este cupom ainda não está válido.');
                return false;
            }
            if (data.end_date && new Date(data.end_date) < now) {
                setCouponError('Este cupom expirou.');
                return false;
            }
            if (data.usage_limit && data.used_count >= data.usage_limit) {
                setCouponError('Este cupom esgotou.');
                return false;
            }

            // Min purchase check
            const currentSubtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
            if (data.min_purchase_amount && currentSubtotal < data.min_purchase_amount) {
                setCouponError(`Valor mínimo do pedido para este cupom: R$ ${data.min_purchase_amount.toFixed(2)}`);
                return false;
            }

            // Customer limit check (requires auth context or email input, skipping for public cart MVP but ideally check on checkout submit)

            setCoupon(data);
            return true;
        } catch (err) {
            console.error(err);
            setCouponError('Erro ao validar cupom.');
            return false;
        } finally {
            setIsApplyingCoupon(false);
        }
    };

    const removeCoupon = () => {
        setCoupon(null);
        setCouponError('');
    };

    const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

    const discountAmount = React.useMemo(() => {
        if (!coupon) return 0;

        // "all", "category", "product" scopes logic could go here
        // For MVP assuming "all" or we simply check apply_to logic:

        let applicableTotal = subtotal;

        // If specific scope (product/category), filter items
        /*
        if (coupon.apply_to === 'product') {
            applicableTotal = cart.filter(product => coupon.target_ids.includes(product.id))...
        }
        */
        // Keeping it simple ("all" scope) for now as requested by user prompts primarily focused on types. 
        // Complex scope logic can be added if requested.

        if (coupon.discount_type === 'fixed') {
            return coupon.discount_value; // Cap at subtotal? Math.min(coupon.discount_value, subtotal)
        } else if (coupon.discount_type === 'percentage') {
            return (applicableTotal * coupon.discount_value) / 100;
        } else if (coupon.discount_type === 'free_shipping') {
            return 0; // Discount applied to shipping cost field, not subtotal deduction directly usually.
        }
        return 0;
    }, [coupon, subtotal, cart]);

    const total = Math.max(0, subtotal - discountAmount); // + shipping cost (handled in checkout page usually)

    return (
        <CartContext.Provider value={{
            cart,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            isCartOpen,
            setIsCartOpen,
            subtotal,
            coupon,
            couponError,
            applyCoupon,
            removeCoupon,
            discountAmount,
            isApplyingCoupon,
            total
        }}>
            {children}
        </CartContext.Provider>
    );
};
