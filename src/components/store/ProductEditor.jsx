import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { normalizeImageUrl } from '../../utils/urlUtils';
import { Save, ArrowLeft, Image as ImageIcon, Plus, X, ChevronDown } from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';
import ImagePickerModal from '../ImagePickerModal';
import RichTextEditor from '../RichTextEditor';

const ProductEditor = ({ product, projectId, onSave, onCancel }) => {
    const [loading, setLoading] = useState(false);
    const [showImagePicker, setShowImagePicker] = useState(false);

    // Lists
    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);
    const [tags, setTags] = useState([]);
    const [storeMode, setStoreMode] = useState('vitrine');

    // Form State
    const [formData, setFormData] = useState({
        title: '',
        short_description: '',
        description: '',
        price: 0,
        promotional_price: 0,
        price_on_request: false,
        status: 'draft',
        category_id: product?.category_id || '',
        brand_id: product?.brand_id || '',
        tag_ids: [],
        ...product, // Override defaults with existing product data if editing
        images: Array.isArray(product?.images) ? product.images : (typeof product?.images === 'string' ? JSON.parse(product.images || '[]') : []),
        marketplace_links: product?.dimensions && typeof product.dimensions === 'object' ? product.dimensions : (typeof product?.dimensions === 'string' ? JSON.parse(product.dimensions || '{}') : { mercadolivre: '', shopee: '', aliexpress: '', custom_link: '', custom_link_text: '' })
    });

    useEffect(() => {
        fetchData();
    }, [projectId]);

    const fetchData = async () => {
        const [catRes, brandRes, tagRes, settingsRes] = await Promise.all([
            api.from('categories').select('*').eq('project_id', projectId),
            api.from('brands').select('*').eq('project_id', projectId),
            api.from('tags').select('*').eq('project_id', projectId).order('name'),
            api.from('store_settings').select('store_mode').eq('project_id', projectId).single()
        ]);
        if (catRes.data) setCategories(catRes.data);
        if (brandRes.data) setBrands(brandRes.data);
        if (tagRes.data) setTags(tagRes.data);
        if (settingsRes.data?.store_mode) setStoreMode(settingsRes.data.store_mode);

        if (product?.id) {
            const { data: productTagRows } = await api.from('product_tags').select('tag_id').eq('product_id', product.id);
            if (productTagRows) setFormData(prev => ({ ...prev, tag_ids: productTagRows.map(r => r.tag_id) }));
        }
    };

    const toggleTag = (tagId) => {
        setFormData(prev => {
            const current = prev.tag_ids || [];
            const next = current.includes(tagId) ? current.filter(id => id !== tagId) : [...current, tagId];
            return { ...prev, tag_ids: next };
        });
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (name.startsWith('marketplace.')) {
            const platform = name.split('.')[1];
            setFormData(prev => ({
                ...prev,
                marketplace_links: { ...prev.marketplace_links, [platform]: value }
            }));
            return;
        }

        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            // marketplace_links/tag_ids are UI-only state — they must never be spread into
            // the row sent to Supabase, or PostgREST rejects the request with
            // "Could not find the 'marketplace_links' column".
            const { marketplace_links, tag_ids, ...productFields } = formData;
            const payload = {
                ...productFields,
                project_id: projectId,
                price: parseFloat(formData.price) || 0,
                promotional_price: parseFloat(formData.promotional_price) || 0,
                dimensions: marketplace_links, // Repurposing dimensions for marketplace links
                category_id: formData.category_id || null,
                brand_id: formData.brand_id || null,
                updated_at: new Date(),
                // Clean up fields we no longer use in UI but might exist in formData
                slug: formData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                type: 'physical'
            };

            let error;
            let productId = product?.id;
            if (product && product.id) {
                const res = await api.from('products').update(payload).eq('id', product.id);
                error = res.error;
            } else {
                const res = await api.from('products').insert([payload]).select('id').single();
                error = res.error;
                productId = res.data?.id;
            }

            if (error) throw error;

            if (productId) {
                await api.from('product_tags').delete().eq('product_id', productId);
                if ((tag_ids || []).length > 0) {
                    await api.from('product_tags').insert(tag_ids.map(tag_id => ({ product_id: productId, tag_id })));
                }
            }

            onSave();
        } catch (error) {
            console.error('Error saving product:', error);
            alert('Erro ao salvar produto: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const MAX_IMAGES = 6;

    const handleAddImage = (url) => {
        setFormData(prev => ({
            ...prev,
            images: [...(prev.images || []), url].slice(0, MAX_IMAGES)
        }));
    };

    const removeImage = (index) => {
        setFormData(prev => ({
            ...prev,
            images: (prev.images || []).filter((_, i) => i !== index)
        }));
    };

    return (
        <form onSubmit={handleSave} className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <button type="button" onClick={onCancel} className="text-slate-500 hover:text-slate-800 flex items-center gap-2">
                    <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-500">
                        {product ? 'Editando Produto' : 'Novo Produto'}
                    </span>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-2 bg-[#1b98e0] text-white rounded-[5px] font-medium hover:bg-[#1683c2] transition-colors disabled:opacity-70"
                    >
                        {loading ? <LoadingSpinner size="sm" /> : <Save className="w-4 h-4" />}
                        Salvar Produto
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
                {/* Left Column (Main Info) */}
                <div className="col-span-2 space-y-6">
                    {/* Basic Info */}
                    <div className="bg-white p-6 rounded-[5px] border border-slate-200 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Informações Básicas</h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Título do Produto</label>
                            <input
                                type="text"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Descrição Curta</label>
                            <textarea
                                name="short_description"
                                value={formData.short_description || ''}
                                onChange={handleChange}
                                rows={2}
                                maxLength={200}
                                placeholder="Resumo exibido em listagens e buscas"
                                className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                            ></textarea>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Descrição Longa</label>
                            <RichTextEditor
                                value={formData.description || ''}
                                onChange={(val) => setFormData(prev => ({ ...prev, description: val }))}
                            />
                        </div>
                    </div>

                    {/* Marketplace Links — only in Vitrine mode */}
                    {storeMode === 'vitrine' && (
                    <div className="bg-white p-6 rounded-[5px] border border-slate-200 shadow-sm space-y-4">
                        <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2">Links dos Marketplaces</h3>
                        <p className="text-xs text-slate-500 mb-2">Adicione os links do produto nas plataformas abaixo para redirecionamento.</p>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Link Mercado Livre</label>
                                <input
                                    type="url"
                                    name="marketplace.mercadolivre"
                                    value={formData.marketplace_links.mercadolivre || ''}
                                    onChange={handleChange}
                                    placeholder="https://produto.mercadolivre.com.br/..."
                                    className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Link Shopee</label>
                                <input
                                    type="url"
                                    name="marketplace.shopee"
                                    value={formData.marketplace_links.shopee || ''}
                                    onChange={handleChange}
                                    placeholder="https://shopee.com.br/..."
                                    className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Link AliExpress</label>
                                <input
                                    type="url"
                                    name="marketplace.aliexpress"
                                    value={formData.marketplace_links.aliexpress || ''}
                                    onChange={handleChange}
                                    placeholder="https://pt.aliexpress.com/item/..."
                                    className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                />
                            </div>
                            <div className="pt-4 border-t border-slate-100 flex gap-4">
                                <div className="flex-1">
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Link Personalizado</label>
                                    <input
                                        type="url"
                                        name="marketplace.custom_link"
                                        value={formData.marketplace_links.custom_link || ''}
                                        onChange={handleChange}
                                        placeholder="https://sualoja.com/..."
                                        className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                    />
                                </div>
                                <div className="w-1/3">
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Texto do Botão</label>
                                    <input
                                        type="text"
                                        name="marketplace.custom_link_text"
                                        value={formData.marketplace_links.custom_link_text || ''}
                                        onChange={handleChange}
                                        placeholder="Ver mais"
                                        className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                    )}

                    {/* Media Gallery */}
                    <div className="bg-white p-6 rounded-[5px] border border-slate-200 shadow-sm">
                        <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Imagens do Produto</h3>
                        <p className="text-xs text-slate-500 mb-4">A primeira imagem é usada como capa do produto no catálogo. Até {MAX_IMAGES} imagens.</p>

                        <div className="flex flex-wrap items-start gap-4">
                            {(formData.images || []).map((img, index) => (
                                <div key={index} className="relative w-32 aspect-square bg-slate-100 rounded-[5px] border border-slate-200 overflow-hidden group">
                                    <img src={normalizeImageUrl(img)} alt="" className="w-full h-full object-cover" />
                                    {index === 0 && (
                                        <span className="absolute bottom-1 left-1 bg-slate-900/70 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-[5px]">CAPA</span>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => removeImage(index)}
                                        className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}

                            {(formData.images || []).length < MAX_IMAGES && (
                                <button
                                    type="button"
                                    onClick={() => setShowImagePicker(true)}
                                    className="w-32 aspect-square bg-slate-50 rounded-[5px] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:border-blue-400 hover:text-blue-500 transition-all"
                                >
                                    <Plus className="w-6 h-6 mb-1" />
                                    <span className="text-[10px] font-medium">Add Imagem</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column (Settings) */}
                <div className="col-span-1 space-y-6">
                    {/* Status */}
                    <div className="bg-white p-6 rounded-[5px] border border-slate-200 shadow-sm">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Status do Produto</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="draft">Rascunho</option>
                            <option value="active">Ativo (Visível)</option>
                            <option value="archived">Arquivado</option>
                        </select>
                    </div>

                    {/* Pricing — only in Loja mode */}
                    {storeMode === 'loja' && (
                    <div className="bg-white p-6 rounded-[5px] border border-slate-200 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider text-xs">Preços</h3>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="price_on_request"
                                    checked={formData.price_on_request}
                                    onChange={handleChange}
                                    className="w-4 h-4 text-blue-600 rounded-[5px]"
                                />
                                <span className="text-xs text-slate-600">Não mostrar</span>
                            </label>
                        </div>

                        {!formData.price_on_request && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Preço de Venda</label>
                                    <CurrencyInput
                                        value={formData.price}
                                        onChange={(val) => setFormData(prev => ({ ...prev, price: val }))}
                                        className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-800"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-1">Preço Promocional</label>
                                    <CurrencyInput
                                        value={formData.promotional_price}
                                        onChange={(val) => setFormData(prev => ({ ...prev, promotional_price: val }))}
                                        className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-red-600"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                    )}

                    {/* Organization */}
                    <div className="bg-white p-6 rounded-[5px] border border-slate-200 shadow-sm space-y-4">
                        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider text-xs">Organização</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Categoria</label>
                                <div className="relative">
                                    <select
                                        name="category_id"
                                        value={formData.category_id}
                                        onChange={handleChange}
                                        className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                    >
                                        <option value="">Sem Categoria</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1">Marca</label>
                                <div className="relative">
                                    <select
                                        name="brand_id"
                                        value={formData.brand_id}
                                        onChange={handleChange}
                                        className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none appearance-none"
                                    >
                                        <option value="">Sem Marca</option>
                                        {brands.map(brand => (
                                            <option key={brand.id} value={brand.id}>{brand.name}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-2">Tags</label>
                                {tags.length === 0 ? (
                                    <p className="text-xs text-slate-400">Nenhuma tag cadastrada. Crie uma na aba "Tags" da loja.</p>
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {tags.map(tag => {
                                            const selected = (formData.tag_ids || []).includes(tag.id);
                                            return (
                                                <button
                                                    key={tag.id}
                                                    type="button"
                                                    onClick={() => toggleTag(tag.id)}
                                                    className="px-3 py-1 rounded-full text-xs font-bold transition-all"
                                                    style={selected
                                                        ? { backgroundColor: tag.color || '#0f172a', color: '#fff' }
                                                        : { backgroundColor: '#f1f5f9', color: '#64748b', border: '1px solid #e2e8f0' }
                                                    }
                                                >
                                                    {tag.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <ImagePickerModal
                isOpen={showImagePicker}
                onClose={() => setShowImagePicker(false)}
                projectId={projectId}
                onSelect={handleAddImage}
                initialFolder="products"
            />
        </form>
    );
};

const CurrencyInput = ({ value, onChange, className }) => {
    const [display, setDisplay] = useState('');

    useEffect(() => {
        setDisplay(new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0));
    }, [value]);

    const handleChange = (e) => {
        const raw = e.target.value.replace(/\D/g, '');
        const floatVal = parseFloat(raw) / 100;
        onChange(floatVal);
    };

    return (
        <input
            type="text"
            value={display}
            onChange={handleChange}
            className={className}
        />
    );
};

export default ProductEditor;
