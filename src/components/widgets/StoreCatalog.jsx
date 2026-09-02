import React, { useState, useEffect, useMemo, useRef } from 'react';
import { api } from '../../lib/api';
import { ChevronUp, ChevronDown } from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';
import ProductGrid from './ProductGrid';

const SORT_OPTIONS = [
    { value: 'relevancia', label: 'Relevância' },
    { value: 'menor_preco', label: 'Menor preço' },
    { value: 'maior_preco', label: 'Maior preço' },
];

const FilterSection = ({ title, children }) => {
    const [open, setOpen] = useState(true);
    return (
        <div style={{ borderBottom: '1px solid #e2e8f0', padding: '16px 0' }}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '14px', fontWeight: 700, color: '#1e293b' }}
            >
                {title}
                <ChevronUp style={{ width: 16, height: 16, flexShrink: 0, transform: open ? 'none' : 'rotate(180deg)', transition: 'transform .15s' }} />
            </button>
            {open && <div style={{ marginTop: '14px' }}>{children}</div>}
        </div>
    );
};

const CheckboxRow = ({ checked, onChange, label, count }) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0', fontSize: '13px', color: '#334155', cursor: 'pointer' }}>
        <input type="checkbox" checked={checked} onChange={onChange} style={{ width: 14, height: 14, flexShrink: 0 }} />
        <span style={{ flex: 1 }}>{label}</span>
        {count !== undefined && <span style={{ color: '#94a3b8', fontSize: '12px' }}>({count})</span>}
    </label>
);

const SortDropdown = ({ value, onChange }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const current = SORT_OPTIONS.find(o => o.value === value) || SORT_OPTIONS[0];

    useEffect(() => {
        const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    return (
        <div ref={ref} style={{ position: 'relative' }}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 14px', borderRadius: '999px', border: '1px solid #e2e8f0', background: '#fff', fontSize: '13px', fontWeight: 600, color: '#1e293b', cursor: 'pointer' }}
            >
                <span style={{ color: '#94a3b8', fontWeight: 400 }}>Ordenado por</span> {current.label}
                <ChevronDown style={{ width: 14, height: 14 }} />
            </button>
            {open && (
                <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 8px 20px rgba(0,0,0,.1)', zIndex: 20, minWidth: '160px', overflow: 'hidden' }}>
                    {SORT_OPTIONS.map(o => (
                        <button
                            key={o.value}
                            type="button"
                            onClick={() => { onChange(o.value); setOpen(false); }}
                            style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', fontSize: '13px', border: 'none', background: o.value === value ? '#f1f5f9' : '#fff', color: '#1e293b', cursor: 'pointer' }}
                        >
                            {o.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

// Fetches the full active catalog once and does all filtering/sorting/counting
// client-side — adequate for small/medium stores and avoids needing count
// RPCs/views in Postgres just to power sidebar facet numbers.
const StoreCatalog = ({ projectId, data = {}, style = {}, primaryFont, secondaryFont }) => {
    const [allProducts, setAllProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    const [selectedTags, setSelectedTags] = useState([]);
    const [selectedBrands, setSelectedBrands] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [priceMinInput, setPriceMinInput] = useState('');
    const [priceMaxInput, setPriceMaxInput] = useState('');
    const [priceMin, setPriceMin] = useState('');
    const [priceMax, setPriceMax] = useState('');
    const [sort, setSort] = useState('relevancia');

    useEffect(() => {
        fetchAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const { data: rows, error } = await api
                .from('products')
                .select('*, categories(name), brands(name), product_tags(tags(id,name,color))')
                .eq('project_id', projectId)
                .eq('status', 'active')
                .order('created_at', { ascending: false })
                .limit(500);
            if (error) throw error;
            setAllProducts(rows || []);
        } catch (error) {
            console.error('Error fetching store catalog:', error);
        } finally {
            setLoading(false);
        }
    };

    const priceOf = (p) => (p.promotional_price > 0 ? p.promotional_price : p.price);

    // Same cents-based mask as the currency inputs in the product editor —
    // digits typed build up "125,00" from the right instead of a raw number field.
    const formatCentsDigits = (digits) => {
        if (!digits) return '';
        return (parseFloat(digits) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    const handlePriceDigitsChange = (setter) => (e) => setter(e.target.value.replace(/\D/g, ''));

    const toggleValue = (arr, setArr, value) => setArr(arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value]);

    // excludeFacet lets facet counts reflect every OTHER active filter without
    // zeroing out the facet's own options as soon as one of them is selected.
    const matchesFilters = (p, excludeFacet) => {
        if (excludeFacet !== 'tags' && selectedTags.length > 0) {
            const ids = (p.product_tags || []).map(pt => pt.tags?.id).filter(Boolean);
            if (!selectedTags.some(id => ids.includes(id))) return false;
        }
        if (excludeFacet !== 'brands' && selectedBrands.length > 0 && !selectedBrands.includes(p.brand_id)) return false;
        if (excludeFacet !== 'categories' && selectedCategories.length > 0 && !selectedCategories.includes(p.category_id)) return false;
        if (excludeFacet !== 'price') {
            const price = priceOf(p);
            if (priceMin !== '' && price < parseFloat(priceMin)) return false;
            if (priceMax !== '' && price > parseFloat(priceMax)) return false;
        }
        return true;
    };

    const tagFacets = useMemo(() => {
        const base = allProducts.filter(p => matchesFilters(p, 'tags'));
        const map = new Map();
        base.forEach(p => (p.product_tags || []).forEach(pt => {
            const t = pt.tags;
            if (!t) return;
            const entry = map.get(t.id) || { ...t, count: 0 };
            entry.count += 1;
            map.set(t.id, entry);
        }));
        return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allProducts, selectedBrands, selectedCategories, priceMin, priceMax]);

    const brandFacets = useMemo(() => {
        const base = allProducts.filter(p => matchesFilters(p, 'brands'));
        const map = new Map();
        base.forEach(p => {
            if (!p.brand_id || !p.brands?.name) return;
            const entry = map.get(p.brand_id) || { id: p.brand_id, name: p.brands.name, count: 0 };
            entry.count += 1;
            map.set(p.brand_id, entry);
        });
        return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allProducts, selectedTags, selectedCategories, priceMin, priceMax]);

    const categoryFacets = useMemo(() => {
        const base = allProducts.filter(p => matchesFilters(p, 'categories'));
        const map = new Map();
        base.forEach(p => {
            if (!p.category_id || !p.categories?.name) return;
            const entry = map.get(p.category_id) || { id: p.category_id, name: p.categories.name, count: 0 };
            entry.count += 1;
            map.set(p.category_id, entry);
        });
        return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allProducts, selectedTags, selectedBrands, priceMin, priceMax]);

    const filteredSorted = useMemo(() => {
        let list = allProducts.filter(p => matchesFilters(p, null));
        if (sort === 'menor_preco') list = [...list].sort((a, b) => priceOf(a) - priceOf(b));
        else if (sort === 'maior_preco') list = [...list].sort((a, b) => priceOf(b) - priceOf(a));
        return list;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [allProducts, selectedTags, selectedBrands, selectedCategories, priceMin, priceMax, sort]);

    const applyPrice = () => {
        setPriceMin(priceMinInput ? String(parseFloat(priceMinInput) / 100) : '');
        setPriceMax(priceMaxInput ? String(parseFloat(priceMaxInput) / 100) : '');
    };

    if (loading) {
        return <div className="p-8 flex justify-center"><LoadingSpinner size="sm" /></div>;
    }

    return (
        <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start', width: '100%' }}>
            <aside style={{ width: '240px', flexShrink: 0 }}>
                <FilterSection title="Destaques">
                    {tagFacets.length === 0 ? (
                        <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Nenhuma tag cadastrada.</p>
                    ) : tagFacets.map(t => (
                        <CheckboxRow key={t.id} checked={selectedTags.includes(t.id)} onChange={() => toggleValue(selectedTags, setSelectedTags, t.id)} label={t.name} count={t.count} />
                    ))}
                </FilterSection>

                <FilterSection title="Preço">
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                        <div style={{ flex: 1 }}>
                            <label style={{ display: 'block', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Mínimo</label>
                            <input type="text" inputMode="numeric" placeholder="0,00" value={formatCentsDigits(priceMinInput)} onChange={handlePriceDigitsChange(setPriceMinInput)} style={{ width: '100%', padding: '8px', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <label style={{ display: 'block', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>Máximo</label>
                            <input type="text" inputMode="numeric" placeholder="0,00" value={formatCentsDigits(priceMaxInput)} onChange={handlePriceDigitsChange(setPriceMaxInput)} style={{ width: '100%', padding: '8px', border: '1px solid #e2e8f0', borderRadius: '6px', fontSize: '13px', boxSizing: 'border-box' }} />
                        </div>
                    </div>
                    <button type="button" onClick={applyPrice} style={{ width: '100%', padding: '9px', borderRadius: '999px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '13px', fontWeight: 700, cursor: 'pointer', color: '#1e293b' }}>
                        Aplicar
                    </button>
                </FilterSection>

                <FilterSection title="Marca">
                    <div style={{ maxHeight: '190px', overflowY: 'auto', paddingRight: '4px' }}>
                        {brandFacets.length === 0 ? (
                            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Nenhuma marca cadastrada.</p>
                        ) : brandFacets.map(b => (
                            <CheckboxRow key={b.id} checked={selectedBrands.includes(b.id)} onChange={() => toggleValue(selectedBrands, setSelectedBrands, b.id)} label={b.name} count={b.count} />
                        ))}
                    </div>
                </FilterSection>

                <FilterSection title="Categoria">
                    <div style={{ maxHeight: '190px', overflowY: 'auto', paddingRight: '4px' }}>
                        {categoryFacets.length === 0 ? (
                            <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>Nenhuma categoria cadastrada.</p>
                        ) : categoryFacets.map(c => (
                            <CheckboxRow key={c.id} checked={selectedCategories.includes(c.id)} onChange={() => toggleValue(selectedCategories, setSelectedCategories, c.id)} label={c.name} count={c.count} />
                        ))}
                    </div>
                </FilterSection>
            </aside>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                    <SortDropdown value={sort} onChange={setSort} />
                </div>
                <ProductGrid
                    projectId={projectId}
                    products={filteredSorted}
                    columns={style?.columns || 4}
                    showPrice={true}
                    buttonText={data.buttonText || 'Ver Produto'}
                    buttonColor={style?.accentColor || '#385090'}
                    showDiscountBadge={data.showDiscountBadge !== false}
                    showTag={data.showTag !== false}
                    showBrand={data.showBrand === true}
                    showOldPrice={data.showOldPrice !== false}
                    cardStyle={style || {}}
                    primaryFont={primaryFont}
                    secondaryFont={secondaryFont}
                />
            </div>
        </div>
    );
};

export default StoreCatalog;
