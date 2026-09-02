import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { Plus, Edit, Trash, X, Save, Search, Tag, Calendar, Percent, DollarSign, Truck } from 'lucide-react';
import ConfirmationModal from '../ConfirmationModal';
import LoadingSpinner from '../LoadingSpinner';

const CouponManager = ({ projectId }) => {
    const { t } = useTranslation();
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [editingCoupon, setEditingCoupon] = useState(null);
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => {
        fetchCoupons();
    }, [projectId]);

    const fetchCoupons = async () => {
        setLoading(true);
        const { data, error } = await api
            .from('coupons')
            .select('*')
            .eq('project_id', projectId)
            .order('created_at', { ascending: false });

        if (data) setCoupons(data);
        setLoading(false);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;

        const { error } = await api.from('coupons').delete().eq('id', itemToDelete.id);
        if (error) {
            alert(t('couponManager.deleteError', { message: error.message }));
        } else {
            fetchCoupons();
        }
        setItemToDelete(null);
    };

    const handleSave = async (e) => {
        e.preventDefault();

        // Basic validation
        if (editingCoupon.discount_type !== 'free_shipping' && (!editingCoupon.discount_value || editingCoupon.discount_value <= 0)) {
            alert(t('couponManager.discountValueError'));
            return;
        }

        const payload = {
            project_id: projectId,
            code: editingCoupon.code.toUpperCase(), // Ensure uppercase
            discount_type: editingCoupon.discount_type,
            discount_value: editingCoupon.discount_type === 'free_shipping' ? 0 : parseFloat(editingCoupon.discount_value),
            min_purchase_amount: parseFloat(editingCoupon.min_purchase_amount || 0),
            usage_limit: editingCoupon.usage_limit ? parseInt(editingCoupon.usage_limit) : null,
            customer_usage_limit: editingCoupon.customer_usage_limit ? parseInt(editingCoupon.customer_usage_limit) : null,
            start_date: editingCoupon.start_date || null,
            end_date: editingCoupon.end_date || null,
            is_active: editingCoupon.is_active,
            apply_to: editingCoupon.apply_to || 'all'
            // target_ids not implemented in UI yet for simplicity, default null
        };

        let error;
        if (editingCoupon.id) {
            const { error: err } = await api.from('coupons').update(payload).eq('id', editingCoupon.id);
            error = err;
        } else {
            const { error: err } = await api.from('coupons').insert([payload]);
            error = err;
        }

        if (error) {
            alert(t('couponManager.saveError', { message: error.message }));
        } else {
            setEditingCoupon(null);
            fetchCoupons();
        }
    };

    const filteredCoupons = coupons.filter(c =>
        c.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getDiscountLabel = (coupon) => {
        switch (coupon.discount_type) {
            case 'percentage': return `${coupon.discount_value}% OFF`;
            case 'fixed': return `R$ ${coupon.discount_value.toFixed(2)} OFF`;
            case 'free_shipping': return t('couponManager.freeShippingLabel');
            default: return '-';
        }
    };

    const getStatus = (coupon) => {
        if (!coupon.is_active) return <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded-[5px] text-xs">{t('couponManager.statusInactive')}</span>;

        const now = new Date();
        if (coupon.start_date && new Date(coupon.start_date) > now) return <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded-[5px] text-xs">{t('couponManager.statusScheduled')}</span>;
        if (coupon.end_date && new Date(coupon.end_date) < now) return <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded-[5px] text-xs">{t('couponManager.statusExpired')}</span>;
        if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) return <span className="text-red-600 bg-red-50 px-2 py-0.5 rounded-[5px] text-xs">{t('couponManager.statusSoldOut')}</span>;

        return <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded-[5px] text-xs">{t('couponManager.statusActive')}</span>;
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">{t('couponManager.title')}</h2>
                    <p className="text-slate-500">{t('couponManager.subtitle')}</p>
                </div>
                <button
                    onClick={() => setEditingCoupon({
                        code: '',
                        discount_type: 'percentage',
                        discount_value: '',
                        is_active: true,
                        apply_to: 'all',
                        min_purchase_amount: 0
                    })}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" /> {t('couponManager.newButton')}
                </button>
            </div>

            {editingCoupon && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[5px] shadow-xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
                            <h3 className="font-bold text-slate-800">
                                {editingCoupon.id ? t('couponManager.editTitle') : t('couponManager.newTitle')}
                            </h3>
                            <button onClick={() => setEditingCoupon(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-6 space-y-6">

                            {/* Basics */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">{t('couponManager.codeLabel')}</label>
                                    <div className="relative">
                                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <input
                                            type="text"
                                            value={editingCoupon.code}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, code: e.target.value.toUpperCase() })}
                                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none uppercase font-bold tracking-wide"
                                            placeholder={t('couponManager.codePlaceholder')}
                                            required
                                        />
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">{t('couponManager.codeHint')}</p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">{t('couponManager.discountTypeLabel')}</label>
                                    <div className="flex bg-slate-100 p-1 rounded-[5px]">
                                        <button
                                            type="button"
                                            onClick={() => setEditingCoupon({ ...editingCoupon, discount_type: 'fixed' })}
                                            className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-[5px] transition-all ${editingCoupon.discount_type === 'fixed' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-800'}`}
                                        >
                                            <DollarSign className="w-3 h-3" /> {t('couponManager.fixed')}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditingCoupon({ ...editingCoupon, discount_type: 'percentage' })}
                                            className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-[5px] transition-all ${editingCoupon.discount_type === 'percentage' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-800'}`}
                                        >
                                            <Percent className="w-3 h-3" /> {t('couponManager.percentage')}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditingCoupon({ ...editingCoupon, discount_type: 'free_shipping' })}
                                            className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-[5px] transition-all ${editingCoupon.discount_type === 'free_shipping' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-800'}`}
                                        >
                                            <Truck className="w-3 h-3" /> {t('couponManager.freeShipping')}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Values */}
                            {editingCoupon.discount_type !== 'free_shipping' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">{t('couponManager.discountValueLabel')}</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={editingCoupon.discount_value}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, discount_value: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">{t('couponManager.minPurchaseLabel')}</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={editingCoupon.min_purchase_amount}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, min_purchase_amount: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                                            placeholder="0,00"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Limits & Dates */}
                            <div className="border-t border-slate-100 pt-4">
                                <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                                    <Calendar className="w-4 h-4" /> {t('couponManager.rulesTitle')}
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">{t('couponManager.startDateLabel')}</label>
                                        <input
                                            type="datetime-local"
                                            value={editingCoupon.start_date ? new Date(editingCoupon.start_date).toISOString().slice(0, 16) : ''}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, start_date: e.target.value || null })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">{t('couponManager.endDateLabel')}</label>
                                        <input
                                            type="datetime-local"
                                            value={editingCoupon.end_date ? new Date(editingCoupon.end_date).toISOString().slice(0, 16) : ''}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, end_date: e.target.value || null })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">{t('couponManager.usageLimitLabel')}</label>
                                        <input
                                            type="number"
                                            placeholder={t('couponManager.unlimited')}
                                            value={editingCoupon.usage_limit || ''}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, usage_limit: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-500 mb-1">{t('couponManager.customerLimitLabel')}</label>
                                        <input
                                            type="number"
                                            placeholder={t('couponManager.unlimited')}
                                            value={editingCoupon.customer_usage_limit || ''}
                                            onChange={e => setEditingCoupon({ ...editingCoupon, customer_usage_limit: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Status */}
                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    id="is_active"
                                    checked={editingCoupon.is_active}
                                    onChange={e => setEditingCoupon({ ...editingCoupon, is_active: e.target.checked })}
                                    className="w-4 h-4 text-blue-600 rounded-[5px] border-slate-300 focus:ring-blue-500"
                                />
                                <label htmlFor="is_active" className="text-sm font-medium text-slate-700">{t('couponManager.activeLabel')}</label>
                            </div>

                            <div className="pt-4 flex justify-end gap-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setEditingCoupon(null)}
                                    className="px-4 py-2 text-slate-600 hover:bg-slate-50 rounded-[5px]"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2]"
                                >
                                    {t('couponManager.saveCoupon')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-[5px] border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t('couponManager.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="p-12 flex justify-center text-slate-400">
                        <LoadingSpinner />
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                            <tr>
                                <th className="px-4 py-3">{t('couponManager.tableCode')}</th>
                                <th className="px-4 py-3">{t('couponManager.tableDiscount')}</th>
                                <th className="px-4 py-3">{t('couponManager.tableMin')}</th>
                                <th className="px-4 py-3">{t('couponManager.tableStatus')}</th>
                                <th className="px-4 py-3">{t('couponManager.tableUsage')}</th>
                                <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredCoupons.length > 0 ? (
                                filteredCoupons.map(item => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 font-bold text-slate-800 font-mono">{item.code}</td>
                                        <td className="px-4 py-3 text-slate-600">{getDiscountLabel(item)}</td>
                                        <td className="px-4 py-3 text-slate-500">
                                            {item.min_purchase_amount > 0 ? `R$ ${item.min_purchase_amount}` : '-'}
                                        </td>
                                        <td className="px-4 py-3">
                                            {getStatus(item)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500 text-xs">
                                            {item.used_count} / {item.usage_limit || '∞'}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => setEditingCoupon(item)}
                                                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => setItemToDelete(item)}
                                                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors"
                                                >
                                                    <Trash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="px-4 py-12 text-center text-slate-400">
                                        {t('couponManager.noResults')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            <ConfirmationModal
                isOpen={!!itemToDelete}
                onClose={() => setItemToDelete(null)}
                onConfirm={confirmDelete}
                title={t('couponManager.deleteTitle')}
                message={t('couponManager.deleteMessage', { code: itemToDelete?.code })}
                confirmText={t('common.delete')}
                cancelText={t('common.cancel')}
                type="danger"
            />
        </div>
    );
};

export default CouponManager;
