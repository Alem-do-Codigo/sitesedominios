import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import { LayoutDashboard, Package, ShoppingBag, Users, Settings, Plus, Search, Filter, ArrowLeft, Tag, Tags, Award, ClipboardList } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ProductList from '../components/store/ProductList';
import ProductEditor from '../components/store/ProductEditor';
import SettingsPanel from '../components/store/SettingsPanel';
import OrderList from '../components/store/OrderList';
import OrderDetails from '../components/store/OrderDetails';
import CustomerList from '../components/store/CustomerList';
import CategoryManager from '../components/store/CategoryManager';
import BrandManager from '../components/store/BrandManager';
import TagManager from '../components/store/TagManager';
import CouponManager from '../components/store/CouponManager';

const StoreDashboard = () => {
    const { t } = useTranslation();
    const { projectId } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('products'); // products | orders | customers | settings | categories | brands
    const [project, setProject] = useState(null);
    const [editingProduct, setEditingProduct] = useState(null);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0); // Trigger to reload list

    const handleUpdateOrderStatus = async (orderId, newStatus) => {
        try {
            const { error } = await api.from('orders').update({ status: newStatus }).eq('id', orderId);
            if (error) throw error;
            setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: newStatus } : prev);
        } catch (error) {
            console.error('Error updating order:', error);
            alert(t('storeDashboard.updateOrderError'));
        }
    };

    useEffect(() => {
        fetchProject();
    }, [projectId]);

    const fetchProject = async () => {
        try {
            const { data, error } = await api.from('projects').select('*').eq('id', projectId).single();
            if (error) throw error;
            setProject(data);
        } catch (error) {
            console.error('Error fetching project:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleProductSave = () => {
        setEditingProduct(null);
        setRefreshTrigger(prev => prev + 1); // Reload list
    };

    const MenuButton = ({ id, label, icon: Icon }) => (
        <button
            onClick={() => {
                setActiveTab(id);
                setEditingProduct(null);
                setSelectedOrder(null);
            }}
            className={`flex items-center gap-3 w-full px-4 py-3 text-sm font-medium rounded-[5px] transition-colors ${activeTab === id ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 hover:bg-slate-100'}`}
        >
            <Icon className="w-5 h-5" />
            {label}
        </button>
    );

    if (loading) return (
        <div className="flex items-center justify-center h-screen bg-slate-50">
            <LoadingSpinner />
        </div>
    );

    return (
        <div className="flex h-screen bg-slate-100 font-sans">
            {/* Sidebar */}
            <div className="w-64 bg-white border-r border-slate-200 flex flex-col">
                <div className="p-6 border-b border-slate-100">
                    <div className="flex items-center gap-2 text-slate-500 mb-2 cursor-pointer hover:text-slate-800 transition-colors" onClick={() => navigate(`/project/${projectId}`)}>
                        <ArrowLeft className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-wider">{t('storeDashboard.backToProject')}</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-800 truncate">{project?.name}</h2>
                    <span className="text-xs text-slate-400">{t('storeDashboard.virtualStore')}</span>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    <MenuButton id="dashboard" label={t('storeDashboard.nav.overview')} icon={LayoutDashboard} />
                    <MenuButton id="products" label={t('storeDashboard.nav.products')} icon={Package} />
                    <MenuButton id="categories" label={t('storeDashboard.nav.categories')} icon={Tag} />
                    <MenuButton id="brands" label={t('storeDashboard.nav.brands')} icon={Award} />
                    <MenuButton id="tags" label={t('storeDashboard.nav.tags')} icon={Tags} />
                    <MenuButton id="orders" label={t('storeDashboard.nav.orders')} icon={ClipboardList} />
                    <MenuButton id="customers" label={t('storeDashboard.nav.customers')} icon={Users} />
                    <MenuButton id="settings" label={t('storeDashboard.nav.settings')} icon={Settings} />
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <header className="bg-white border-b border-slate-200 px-8 py-5 flex justify-between items-center sticky top-0 z-10">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">
                            {editingProduct !== null ? (editingProduct.id ? t('storeDashboard.editProduct') : t('storeDashboard.newProduct')) : (
                                activeTab === 'dashboard' ? t('storeDashboard.nav.overview') :
                                    activeTab === 'products' ? t('storeDashboard.nav.products') :
                                        activeTab === 'categories' ? t('storeDashboard.nav.categories') :
                                            activeTab === 'brands' ? t('storeDashboard.nav.brands') :
                                                activeTab === 'tags' ? t('storeDashboard.nav.tags') :
                                                activeTab === 'orders' ? (selectedOrder ? t('storeDashboard.orderDetails') : t('storeDashboard.nav.orders')) :
                                                    activeTab === 'customers' ? t('storeDashboard.nav.customers') : t('storeDashboard.nav.settings')
                            )}
                        </h1>
                        <p className="text-slate-500 text-sm mt-1">{t('storeDashboard.subtitle')}</p>
                    </div>

                    {activeTab === 'products' && editingProduct === null && (
                        <button
                            onClick={() => setEditingProduct({})}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] font-medium hover:bg-[#1683c2] transition-colors"
                        >
                            <Plus className="w-4 h-4" /> {t('storeDashboard.newProduct')}
                        </button>
                    )}

                    {editingProduct !== null && (
                        <button
                            onClick={() => setEditingProduct(null)}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-[5px] font-medium hover:bg-slate-50 transition-colors"
                        >
                            {t('common.cancel')}
                        </button>
                    )}
                </header>

                <main className="p-8">
                    {activeTab === 'dashboard' && (
                        <div className="text-center p-12 text-slate-500 bg-white rounded-[5px] border border-slate-200">
                            <LayoutDashboard className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                            <h3 className="text-lg font-medium text-slate-800">{t('storeDashboard.comingSoonTitle')}</h3>
                            <p>{t('storeDashboard.comingSoonBody')}</p>
                        </div>
                    )}

                    {activeTab === 'products' && (
                        editingProduct !== null ? (
                            <ProductEditor
                                product={editingProduct.id ? editingProduct : null}
                                projectId={projectId}
                                onSave={handleProductSave}
                                onCancel={() => setEditingProduct(null)}
                            />
                        ) : (
                            <ProductList
                                key={refreshTrigger}
                                projectId={projectId}
                                onEdit={setEditingProduct}
                            />
                        )
                    )}

                    {activeTab === 'categories' && (
                        <CategoryManager projectId={projectId} />
                    )}

                    {activeTab === 'brands' && (
                        <BrandManager projectId={projectId} />
                    )}

                    {activeTab === 'tags' && (
                        <TagManager projectId={projectId} />
                    )}

                    {activeTab === 'orders' && (
                        selectedOrder ? (
                            <OrderDetails
                                order={selectedOrder}
                                onBack={() => setSelectedOrder(null)}
                                onUpdateStatus={handleUpdateOrderStatus}
                            />
                        ) : (
                            <OrderList projectId={projectId} onViewDetails={setSelectedOrder} />
                        )
                    )}

                    {activeTab === 'customers' && (
                        <CustomerList projectId={projectId} />
                    )}

                    {activeTab === 'settings' && (
                        <SettingsPanel projectId={projectId} />
                    )}
                </main>
            </div>
        </div>
    );
};

export default StoreDashboard;
