import { POPULAR_GOOGLE_FONTS } from '../data/fonts';
import RichTextEditor from './RichTextEditor';
import React, { useState, useEffect, useContext, createContext, useRef } from 'react';
import { createPortal } from 'react-dom';
import ColorInput from './ColorInput';
import { Type, Image, Video, MousePointerClick, AlignLeft, AlignCenter, AlignRight, Box, Monitor, Layout, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Trash2, Plus, Grid, List, MapPin, AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, AlignJustify, Columns, FileText, Settings, Sparkles, Palette, Search, Bold, Italic, Underline, Link, Upload, X, ShoppingBag, ChevronDown, ChevronRight, User, Rows } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { api } from '../lib/api';
import { normalizeImageUrl } from '../utils/urlUtils';
/*
const GOOGLE_FONTS = [
    'Inter', 'Roboto', 'Open Sans', 'Lato', 'Montserrat',
    'Oswald', 'Raleway', 'Merriweather', 'Playfair Display',
    'Nunito', 'Poppins', 'Ubuntu'
];
*/

import { generateId, createBlock } from '../utils/blockFactories';
import { useDraggable } from '@dnd-kit/core';

// --- Helper Components ---

const DraggableWidgetButton = ({ type, subtype, icon: Icon, label, onClick, className }) => {
    const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
        id: `sidebar-${type}-${subtype || 'default'}`, // Stable ID for drag source
        data: { type: 'sidebar-item', blockType: type, blockSubtype: subtype }
    });

    return (
        <button
            ref={setNodeRef}
            {...listeners} // Only listeners on the button itself
            {...attributes}
            onClick={onClick}
            className={`${className} ${isDragging ? 'opacity-50' : ''}`}
        >
            <div className="p-2 bg-slate-50 dark:bg-slate-700 rounded-[5px] group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-colors pointer-events-none">
                <Icon className="w-6 h-6 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
            </div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white pointer-events-none">{label}</span>
        </button>
    );
};

const Label = ({ children }) => <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">{children}</label>;

const Input = ({ label, value, onChange, placeholder, type = "text", ...props }) => (
    <div className="space-y-1">
        {label && <Label>{label}</Label>}
        <input
            type={type}
            value={value || ''}
            onChange={onChange} // Assume onChange receives event for Input
            placeholder={placeholder}
            className="w-full p-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            {...props}
        />
    </div>
);

const Select = ({ label, value, onChange, options = [] }) => (
    <div className="space-y-1">
        {label && <Label>{label}</Label>}
        <select
            value={value}
            onChange={onChange}
            className="w-full p-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        >
            {options.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
        </select>
    </div>
);

const ProjectColorsContext = createContext([]);

const ColorPicker = ({ label, value, onChange }) => {
    const presets = useContext(ProjectColorsContext);
    return <ColorInput presets={presets} label={label} value={value || '#000000'} onChange={onChange} />;
};

const Range = ({ label, value, onChange, min, max, step = 1, viewMode }) => (
    <div className="space-y-2">
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
                {label && <Label>{label}</Label>}
            </div>
            <input
                type="number"
                value={value}
                onChange={onChange}
                className="w-16 h-6 text-xs text-right border border-slate-200 dark:border-slate-700 rounded-[5px] px-1 focus:border-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                step={step}
                min={min}
                max={max}
            />
        </div>
        <input
            type="range"
            value={parseFloat(value) || min}
            onChange={onChange}
            min={min}
            max={max}
            step={step}
            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-[5px] appearance-none cursor-pointer accent-blue-600"
        />
    </div>
);

const Section = ({ title, icon, children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between p-3 text-xs font-bold uppercase tracking-wider transition-colors ${isOpen ? 'bg-slate-800 dark:bg-slate-900 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
            >
                <div className="flex items-center gap-2">
                    {icon} {title}
                </div>
                {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
            {isOpen && (
                <div className="p-4 space-y-4 bg-white dark:bg-slate-800/50 animate-in slide-in-from-top-1 duration-200">
                    {children}
                </div>
            )}
        </div>
    );
};

const ImageInput = ({ label, value, onChange, onPick }) => (
    <div className="space-y-2">
        {label && <Label>{label}</Label>}
        <div className="flex gap-2">
            <div className="relative w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-[5px] border border-slate-200 dark:border-slate-700 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {value ? (
                    <img src={normalizeImageUrl(value)} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                    <Image className="w-6 h-6 text-slate-400 dark:text-slate-600" />
                )}
            </div>
            <div className="flex-1 space-y-2 flex flex-col justify-center">
                <input
                    type="text"
                    value={value || ''}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2 text-xs border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                />
                <button onClick={onPick} className="text-xs px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-[5px] text-slate-600 dark:text-slate-300 font-medium transition-colors w-full">
                    Escolher Imagem
                </button>
            </div>
        </div>
    </div>
);

const TextArea = ({ label, value, onChange, placeholder, rows = 4 }) => (
    <div className="space-y-1">
        {label && <Label>{label}</Label>}
        <textarea
            value={value || ''}
            onChange={onChange}
            placeholder={placeholder}
            rows={rows}
            className="w-full p-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-blue-500 outline-none resize-y bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
        />
    </div>
);

const SpacingControl = ({ label, values, onChange, type = 'padding', hideSuffix = false, labels = ['Sup', 'Dir', 'Inf', 'Esq'], viewMode = 'desktop' }) => {
    // values expected: { top, right, bottom, left } all strings with 'px'

    // Helper to strip 'px' and return number or empty string
    const toNum = (val) => val ? val.replace('px', '').trim() : '';

    // handleLocalChange constructs parameters suitable for mapped objects
    const handleLocalChange = (key, val) => {
        const newValue = val === '' ? '0px' : `${val}px`;
        const newValues = { ...values, [key]: newValue };
        onChange(newValues);
    };

    const Icon = viewMode === 'mobile' ? Smartphone : Monitor;

    return (
        <div className="space-y-2">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
                    <Icon className={`w-3 h-3 ${viewMode === 'mobile' ? 'text-blue-500' : 'text-slate-400 dark:text-slate-500'}`} />
                </div>
                {!hideSuffix && <span className="text-xs text-slate-400 dark:text-slate-500">px</span>}
            </div>
            <div className="grid grid-cols-4 gap-1">
                {['top', 'right', 'bottom', 'left'].map((side, index) => {
                    return (
                        <div key={side} className="flex flex-col items-center gap-1">
                            <input
                                type="number"
                                value={toNum(values[side])}
                                onChange={(e) => handleLocalChange(side, e.target.value)}
                                className="w-full text-center p-1 text-xs border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                placeholder="0"
                            />
                            <span className="text-[9px] text-slate-400 dark:text-slate-500 uppercase">{labels[index]}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    );
};


const BorderControl = ({ styles = {}, onChange, viewMode = 'desktop' }) => {
    // We reuse the SpacingControl logic (4 inputs) for Widths and Radii

    const handleWidthChange = (values) => {
        const newStyles = {
            borderTopWidth: values.top,
            borderRightWidth: values.right,
            borderBottomWidth: values.bottom,
            borderLeftWidth: values.left
        };
        if (!styles.borderStyle) newStyles.borderStyle = 'solid';
        if (!styles.borderColor) newStyles.borderColor = '#000000';
        onChange(newStyles);
    };

    const handleRadiusChange = (values) => {
        onChange({
            borderTopLeftRadius: values.top,
            borderTopRightRadius: values.right,
            borderBottomRightRadius: values.bottom,
            borderBottomLeftRadius: values.left
        });
    };

    return (
        <div className="space-y-4">
            {/* Color & Style */}
            <div className="space-y-3">
                <div>
                    <Label>Estilo</Label>
                    <select
                        className="w-full px-2 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                        value={styles.borderStyle || 'solid'}
                        onChange={(e) => onChange({ borderStyle: e.target.value })}
                    >
                        <option value="solid">Slido</option>
                        <option value="dashed">Tracejado</option>
                        <option value="dotted">Pontilhado</option>
                        <option value="none">Nenhum</option>
                    </select>
                </div>
                <div>
                    <ColorPicker
                        label="Cor da Borda"
                        value={styles.borderColor || '#000000'}
                        onChange={(val) => onChange({ borderColor: val })}
                        viewMode={viewMode}
                    />
                </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
                <SpacingControl
                    label="Espessura (em px)"
                    type="border"
                    values={{
                        top: styles.borderTopWidth || styles.borderWidth,
                        right: styles.borderRightWidth || styles.borderWidth,
                        bottom: styles.borderBottomWidth || styles.borderWidth,
                        left: styles.borderLeftWidth || styles.borderWidth
                    }}
                    onChange={handleWidthChange}
                    hideSuffix={true}
                    viewMode={viewMode}
                />
            </div>

            <div className="border-t border-slate-100 pt-3">
                <SpacingControl
                    label="Raio (em px)"
                    type="radius"
                    values={{
                        top: styles.borderTopLeftRadius || styles.borderRadius,
                        right: styles.borderTopRightRadius || styles.borderRadius,
                        bottom: styles.borderBottomRightRadius || styles.borderRadius,
                        left: styles.borderBottomLeftRadius || styles.borderRadius,
                    }}
                    onChange={handleRadiusChange}
                    hideSuffix={true}
                    labels={['TE', 'TD', 'BD', 'BE']}
                    viewMode={viewMode}
                />
            </div>
        </div>
    );
}



const FontDropdown = ({ value, onSelect, fonts }) => {
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0, width: 220 });
    const triggerRef = useRef(null);
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        // Load Google Fonts lazily when dropdown opens
        if (!document.getElementById('ep-font-preview')) {
            const googleFonts = fonts.filter(f => f !== 'Inter' && !f.startsWith('--'));
            const link = document.createElement('link');
            link.id = 'ep-font-preview';
            link.rel = 'stylesheet';
            link.href = `https://fonts.googleapis.com/css2?${googleFonts.slice(0, 50).map(n => `family=${n.replace(/ /g, '+')}`).join('&')}&display=swap`;
            document.head.appendChild(link);
        }
        const handler = (e) => {
            const inTrigger = triggerRef.current && triggerRef.current.contains(e.target);
            const inDropdown = dropdownRef.current && dropdownRef.current.contains(e.target);
            if (!inTrigger && !inDropdown) setOpen(false);
        };
        document.addEventListener('pointerdown', handler);
        return () => document.removeEventListener('pointerdown', handler);
    }, [open]);

    const handleOpen = () => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setCoords({ top: rect.bottom + 4, left: rect.left, width: Math.max(rect.width, 220) });
        }
        setOpen(v => !v);
    };

    const displayName = value === 'custom' ? 'Outra fonte...' : (value || 'Inter');

    return (
        <div className="relative">
            <div
                ref={triggerRef}
                onClick={handleOpen}
                className="w-full p-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer flex justify-between items-center"
                style={{ fontFamily: value && value !== 'custom' ? `'${value}', sans-serif` : 'inherit' }}
            >
                <span>{displayName}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }}>
                    <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
            </div>
            {open && createPortal(
                <div ref={dropdownRef} style={{
                    position: 'fixed', top: coords.top, left: coords.left, width: coords.width,
                    zIndex: 99999, background: '#ffffff', border: '1px solid #e2e8f0',
                    borderRadius: '5px', boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
                    maxHeight: '280px', overflowY: 'auto', padding: '4px',
                }}>
                    {fonts.map(font => {
                        const isSelected = (value || 'Inter') === font;
                        const isCustomOpt = font.startsWith('--');
                        return (
                            <div
                                key={font}
                                onClick={() => { onSelect(font); setOpen(false); }}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '5px',
                                    cursor: 'pointer',
                                    fontSize: isCustomOpt ? '12px' : '14px',
                                    fontFamily: isCustomOpt ? 'inherit' : `'${font}', sans-serif`,
                                    background: isSelected ? '#2563eb' : 'transparent',
                                    color: isSelected ? '#ffffff' : '#1e293b',
                                    transition: 'background 0.1s',
                                }}
                                onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = '#f1f5f9'; }}
                                onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                            >
                                {isCustomOpt ? font.replace(/^--/, '') : font}
                            </div>
                        );
                    })}
                </div>,
                document.body
            )}
        </div>
    );
};

const TypographyControl = ({ styles, onChange, viewMode }) => {
    const [customFont, setCustomFont] = useState('');
    const [showCustomInput, setShowCustomInput] = useState(false);

    const currentFont = styles.fontFamily?.replace(/'/g, "").split(',')[0] || 'Inter';
    const isCustom = !POPULAR_GOOGLE_FONTS.includes(currentFont) && currentFont !== 'Inter';

    const fontOptions = ['Inter', ...POPULAR_GOOGLE_FONTS, '--Outra (Digitar Nome)'];

    // ViewMode Icon Helper
    const Icon = styles._viewMode === 'mobile' ? Smartphone : Monitor;
    const viewModeLabel = styles._viewMode === 'mobile' ? 'Mobile' : 'Desktop';

    return (
        <div className="space-y-4">
            {/* Header with ViewMode Indicator if provided via a special key or context (Optional) */}
            {styles._viewMode && (
                <div className="flex justify-end">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Icon className="w-3 h-3" /> {viewModeLabel}
                    </span>
                </div>
            )}

            {/* Font Family */}
            <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fonte</label>
                <FontDropdown
                    value={isCustom ? 'custom' : currentFont}
                    fonts={fontOptions}
                    onSelect={(f) => {
                        if (f === '--Outra (Digitar Nome)') {
                            setShowCustomInput(true);
                        } else {
                            setShowCustomInput(false);
                            onChange('fontFamily', `'${f}', sans-serif`);
                        }
                    }}
                />

                {(showCustomInput || isCustom) && (
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Ex: Pacifico"
                            value={customFont || (isCustom ? currentFont : '')}
                            onChange={(e) => setCustomFont(e.target.value)}
                            className="flex-1 p-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                        />
                        <button
                            onClick={() => {
                                if (customFont) {
                                    onChange('fontFamily', `'${customFont}', sans-serif`);
                                }
                            }}
                            className="px-3 py-1 bg-[#1b98e0] text-white rounded-[5px] text-xs font-medium hover:bg-[#1683c2]"
                        >
                            Aplicar
                        </button>
                    </div>
                )}
            </div>

            {/* Font Size */}
            <Range
                label="Tamanho (px)"
                value={styles.fontSize?.replace('px', '') || '16'}
                onChange={(e) => onChange('fontSize', `${e.target.value}px`)}
                min={0} max={120} step={1}
                viewMode={viewMode}
            />

            {/* Weight & Transform */}
            <div className="grid grid-cols-2 gap-2">
                <Select
                    label="Peso"
                    value={styles.fontWeight || '400'}
                    onChange={(e) => onChange('fontWeight', e.target.value)}
                    options={[
                        { label: 'Leve (300)', value: '300' },
                        { label: 'Normal (400)', value: '400' },
                        { label: 'M�dio (500)', value: '500' },
                        { label: 'Seminegrito (600)', value: '600' },
                        { label: 'Negrito (700)', value: '700' },
                        { label: 'Extra (800)', value: '800' }
                    ]}
                />
                <Select
                    label="Transformar"
                    value={styles.textTransform || 'none'}
                    onChange={(e) => onChange('textTransform', e.target.value)}
                    options={[
                        { label: 'Normal', value: 'none' },
                        { label: 'MAI�SCULAS', value: 'uppercase' },
                        { label: 'min�sculas', value: 'lowercase' },
                        { label: 'Capitalizar', value: 'capitalize' }
                    ]}
                />
            </div>

            {/* Style & Decoration */}
            <div className="grid grid-cols-2 gap-2">
                <Select
                    label="Estilo"
                    value={styles.fontStyle || 'normal'}
                    onChange={(e) => onChange('fontStyle', e.target.value)}
                    options={[
                        { label: 'Normal', value: 'normal' },
                        { label: 'It�lico', value: 'italic' }
                    ]}
                />
                <Select
                    label="Decora��o"
                    value={styles.textDecoration || 'none'}
                    onChange={(e) => onChange('textDecoration', e.target.value)}
                    options={[
                        { label: 'Nenhuma', value: 'none' },
                        { label: 'Sublinhado', value: 'underline' },
                        { label: 'Tachado', value: 'line-through' }
                    ]}
                />
            </div>

            {/* Line Height */}
            <Range
                label="Altura da Linha"
                value={styles.lineHeight || '1.5'}
                onChange={(e) => onChange('lineHeight', e.target.value)}
                min={0} max={3} step={0.1}
                viewMode={viewMode}
            />

            {/* Letter Spacing */}
            <Range
                label="Espa�amento Letras (px)"
                value={styles.letterSpacing?.replace('px', '') || '0'}
                onChange={(e) => onChange('letterSpacing', e.target.value === '' ? '' : `${e.target.value}px`)}
                min={0} max={20} step={0.5}
                viewMode={viewMode}
            />

            {/* Word Spacing */}
            <Range
                label="Espa�amento Palavras (px)"
                value={styles.wordSpacing?.replace('px', '') || '0'}
                onChange={(e) => onChange('wordSpacing', e.target.value === '' ? '' : `${e.target.value}px`)}
                min={0} max={20} step={1}
                viewMode={viewMode}
            />
        </div>
    );
};


const VisibilityControl = ({ visibility, onChange }) => {
    const desktop = visibility?.desktop !== false;
    const mobile = visibility?.mobile !== false;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600 dark:text-slate-400">Desktop</span>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={desktop}
                        onChange={(e) => onChange({ ...visibility, desktop: e.target.checked })}
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1b98e0]"></div>
                </label>
            </div>
            <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600 dark:text-slate-400">Mobile</span>
                <label className="relative inline-flex items-center cursor-pointer">
                    <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={mobile}
                        onChange={(e) => onChange({ ...visibility, mobile: e.target.checked })}
                    />
                    <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#1b98e0]"></div>
                </label>
            </div>
        </div>
    );
};

const MenuSelector = ({ value, onChange }) => {
    const [menus, setMenus] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchMenus = async () => {
            const { data } = await api.from('menus').select('id, title').order('created_at', { ascending: false });
            if (data) setMenus(data);
            setLoading(false);
        };
        fetchMenus();
    }, []);

    if (loading) return <div className="text-xs text-slate-400">Carregando menus...</div>;

    return (
        <div className="space-y-2">
            <Label>Selecionar Menu</Label>
            <select
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-[5px] focus:border-blue-500 outline-none transition-colors"
            >
                <option value="">-- Selecione --</option>
                {menus.map(menu => (
                    <option key={menu.id} value={menu.id}>{menu.title}</option>
                ))}
            </select>
            {menus.length === 0 && <div className="text-xs text-orange-500">Nenhum menu criado. V� ao painel para criar.</div>}
        </div>
    );
};

const FormSelector = ({ value, onChange }) => {
    const [forms, setForms] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchForms = async () => {
            const { data } = await api.from('forms').select('id, title').order('created_at', { ascending: false });
            if (data) setForms(data);
            setLoading(false);
        };
        fetchForms();
    }, []);

    if (loading) return <div className="text-xs text-slate-400">Carregando formul�rios...</div>;

    return (
        <div className="space-y-2">
            <Label>Selecionar Formul�rio</Label>
            <select
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-[5px] focus:border-blue-500 outline-none transition-colors"
            >
                <option value="">-- Selecione --</option>
                {forms.map(form => (
                    <option key={form.id} value={form.id}>{form.title}</option>
                ))}
            </select>
            {forms.length === 0 && <div className="text-xs text-orange-500">Nenhum formul�rio criado. V� ao painel para criar.</div>}
        </div>
    );
};

const PopupSelector = ({ value, onChange, projectId }) => {
    const [popups, setPopups] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchPopups = async () => {
            if (!projectId) return;
            const { data } = await api.from('templates').select('id, name').eq('project_id', projectId).eq('type', 'popup').order('created_at', { ascending: false });
            if (data) setPopups(data);
            setLoading(false);
        };
        fetchPopups();
    }, [projectId]);

    if (loading) return <div className="text-xs text-slate-400">Carregando popups...</div>;

    return (
        <div className="space-y-2">
            <Label>Selecionar Popup</Label>
            <select
                value={value || ''}
                onChange={(e) => onChange(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-[5px] focus:border-blue-500 outline-none transition-colors"
            >
                <option value="">-- Selecione --</option>
                {popups.map(popup => (
                    <option key={popup.id} value={popup.id}>{popup.name}</option>
                ))}
            </select>
            {popups.length === 0 && <div className="text-xs text-orange-500">Nenhum popup encontrado. V� em Modelos Padr�o &gt; Popups para criar.</div>}
        </div>
    );
};

const PageSelector = ({ value, onChange, projectId }) => {
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);

    React.useEffect(() => {
        const fetchPages = async () => {
            if (!projectId) return;
            const { data } = await api.from('pages').select('id, title, slug').eq('project_id', projectId).order('title', { ascending: true });
            if (data) setPages(data);
            setLoading(false);
        };
        fetchPages();
    }, [projectId]);

    if (loading) return <div className="text-xs text-slate-400">Carregando p�ginas...</div>;

    return (
        <div className="space-y-2">
            <Label>Selecionar P�gina</Label>
            <select
                value={value || ''}
                onChange={(e) => {
                    const selectedPage = pages.find(p => p.id === e.target.value);
                    onChange(e.target.value, selectedPage?.slug);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-[5px] focus:border-blue-500 outline-none transition-colors"
            >
                <option value="">-- Selecione --</option>
                {pages.map(page => (
                    <option key={page.id} value={page.id}>{page.title} (/{page.slug})</option>
                ))}
            </select>
            {pages.length === 0 && <div className="text-xs text-orange-500">Nenhuma p�gina encontrada.</div>}
        </div>
    );
};

const findBlockById = (blocks, id) => {
    for (const b of blocks) {
        if (b.id === id) return b;
        if (b.type === 'container' && b.children) {
            const found = findBlockById(b.children, id);
            if (found) return found;
        }
    }
    return null;
};

const updateBlockInTree = (blocks, blockId, updater) => {
    return blocks.map(b => {
        if (b.id === blockId) return updater(b);
        if (b.type === 'container' && b.children) {
            return { ...b, children: updateBlockInTree(b.children, blockId, updater) };
        }
        return b;
    });
};

const EditorPanel = ({ sections, setSections, activeSelection, setActiveSelection, onPickImage, onPickIcon, viewMode = 'desktop', templateType = null, pageSettings, setPageSettings, activeTab, setActiveTab, projectId, projectColors = [] }) => {

    const updatePageSettings = (key, value) => {
        setPageSettings(prev => ({ ...prev, [key]: value }));
    };

    const updatePageBackground = (key, value) => {
        setPageSettings(prev => ({ ...prev, background: { ...prev.background, [key]: value } }));
    };

    const activeSection = sections.find(s => s.id === activeSelection.id) ||
        sections.find(s => !!findBlockById(s.blocks, activeSelection.id));

    let activeBlock = null;
    const [activeBlockTab, setActiveBlockTab] = useState('content');
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        if (activeSelection.type === 'block') {
            setActiveBlockTab('content');
        }
    }, [activeSelection.id]);

    useEffect(() => {
        if (activeBlock?.type === 'product-grid') {
            const fetchCategories = async () => {
                const { data } = await api.from('categories').select('id, name').eq('project_id', projectId);
                if (data) setCategories(data);
            };
            fetchCategories();
        }
    }, [activeBlock?.type, projectId]);

    if (activeSelection.type === 'block' && activeSection) {
        activeBlock = findBlockById(activeSection.blocks, activeSelection.id);
    }


    // --- Updates ---

    const updateSection = (key, value) => {
        if (!activeSection) return;
        setSections(prev => prev.map(s => s.id === activeSection.id ? { ...s, [key]: value } : s));
    };

    const updateSectionBackground = (key, value) => {
        if (!activeSection) return;
        setSections(prev => prev.map(s => s.id === activeSection.id ? {
            ...s,
            background: { ...s.background, [key]: value }
        } : s));
    };

    const updateSectionStyles = (newStyles) => {
        if (!activeSection) return;
        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;

            if (viewMode === 'mobile') {
                return { ...s, mobileStyles: { ...s.mobileStyles, ...newStyles } };
            }
            return { ...s, styles: { ...s.styles, ...newStyles } };
        }));
    };

    const updateSectionVisibility = (newVisibility) => {
        if (!activeSection) return;
        setSections(prev => prev.map(s => s.id === activeSection.id ? { ...s, visibility: newVisibility } : s));
    };

    const updateSectionFlex = (key, value) => {
        if (!activeSection) return;
        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;

            if (viewMode === 'mobile') {
                return { ...s, mobileStyles: { ...s.mobileStyles, [key]: value } };
            }
            // Use sectionStyles for specific flex props to avoid pollution if wanted, 
            // or just mix into styles. For now, let's put it in a dedicated 'sectionStyles' 
            // object or mix it into 'styles' if we refactored PreviewPanel to read from there.
            // PreviewPanel reads from 'section.sectionStyles' in my last edit? 
            // Wait, I used 'section.sectionStyles' in PreviewPanel.
            // So I must insure I write to 'sectionStyles'.

            return { ...s, sectionStyles: { ...s.sectionStyles, [key]: value } };
        }));
    };

    const updateSectionLayout = (key, value) => {
        if (!activeSection) return;
        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;
            const newLayout = { ...s.layout, [key]: value };
            if (key === 'align' && value === 'center') newLayout.imagePosition = 'none';
            if (key === 'imagePosition' && value !== 'none') newLayout.align = 'left';
            return { ...s, layout: newLayout };
        }));
    };

    const updateBlock = (key, value) => {
        if (!activeBlock || !activeSection) return;
        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;
            return { ...s, blocks: updateBlockInTree(s.blocks, activeBlock.id, b => ({ ...b, [key]: value })) };
        }));
    };

    const updateBlockStyles = (key, value) => {
        if (!activeBlock || !activeSection) return;
        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;
            return {
                ...s, blocks: updateBlockInTree(s.blocks, activeBlock.id, b => {
                    if (viewMode === 'mobile') {
                        return { ...b, mobileStyles: { ...b.mobileStyles, [key]: value } };
                    }
                    return { ...b, styles: { ...b.styles, [key]: value } };
                })
            };
        }));
    };

    const updateBlockStylesBatch = (newStyles) => {
        if (!activeBlock || !activeSection) return;
        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;
            return {
                ...s, blocks: updateBlockInTree(s.blocks, activeBlock.id, b => {
                    if (viewMode === 'mobile') {
                        return { ...b, mobileStyles: { ...b.mobileStyles, ...newStyles } };
                    }
                    return { ...b, styles: { ...b.styles, ...newStyles } };
                })
            };
        }));
    };

    const updateBlockVisibility = (newVisibility) => {
        updateBlock('visibility', newVisibility);
    };


    const addBlock = (type, subtype = null) => {
        if (!activeSection) return;

        const newBlock = createBlock(type, subtype);

        setSections(prev => prev.map(s => {
            if (s.id !== activeSection.id) return s;

            if (activeBlock && activeBlock.type === 'container') {
                const addBlockToContainer = (blocks) => {
                    return blocks.map(b => {
                        if (b.id === activeBlock.id) {
                            return { ...b, children: [...(b.children || []), newBlock] };
                        }
                        if (b.type === 'container' && b.children) {
                            return { ...b, children: addBlockToContainer(b.children) };
                        }
                        return b;
                    });
                };
                return { ...s, blocks: addBlockToContainer(s.blocks) };
            }

            return { ...s, blocks: [...s.blocks, newBlock] };
        }));
    };



    const deleteActiveElement = () => {
        if (activeSelection.type === 'section') {
            if (sections.length <= 1) return;
            setSections(prev => prev.filter(s => s.id !== activeSection.id));
            setActiveSelection({ type: 'section', id: sections[0].id });
        } else if (activeSelection.type === 'block') {
            setSections(prev => prev.map(s => {
                if (s.id !== activeSection.id) return s;
                const newBlocks = s.blocks.filter(b => b.id !== activeBlock.id)
                    .map(b => {
                        if (b.type === 'container') {
                            return { ...b, children: b.children.filter(c => c.id !== activeBlock.id) };
                        }
                        return b;
                    });
                return { ...s, blocks: newBlocks };
            }));
            setActiveSelection({ type: 'section', id: activeSection.id });
        }
    }


    // --- Render ---

    return (
        <ProjectColorsContext.Provider value={projectColors}>
        <div className="w-full h-full flex flex-row overflow-hidden bg-white">
            {/* --- LEFT ICON SIDEBAR --- */}
            <div className="w-[60px] bg-slate-900 flex flex-col items-center py-6 gap-6 flex-shrink-0 z-30">


                <div className="flex flex-col gap-4 w-full px-2">
                    <button
                        onClick={() => {
                            if (activeSection) setActiveSelection({ type: 'section', id: activeSection.id });
                            setActiveTab('widgets');
                        }}
                        className={`w-full aspect-square flex items-center justify-center rounded-[5px] transition-all relative group ${activeSelection.type === 'section' && activeTab === 'widgets' ? 'bg-white/15 text-white shadow-inner' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                    >
                        <Plus className="w-5 h-5" />
                        <span className="absolute left-14 bg-slate-800 text-white text-xs font-medium px-2 py-1 rounded-[5px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none shadow-xl border border-slate-700">Widgets</span>
                    </button>


                    <button
                        onClick={() => {
                            if (activeSection) setActiveSelection({ type: 'section', id: activeSection.id });
                            setActiveTab('page');
                        }}
                        className={`w-full aspect-square flex items-center justify-center rounded-[5px] transition-all relative group ${activeSelection.type === 'section' && activeTab === 'page' ? 'bg-white/15 text-white shadow-inner' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
                    >
                        <Monitor className="w-5 h-5" />
                        <span className="absolute left-14 bg-slate-800 text-white text-xs font-medium px-2 py-1 rounded-[5px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none shadow-xl border border-slate-700">P�gina</span>
                    </button>


                </div>
            </div>

            {/* --- RIGHT PANEL CONTENT --- */}
            <div className="flex-1 h-full flex flex-col bg-slate-50 overflow-y-auto border-r border-slate-200">

                <div className="p-4 border-b border-slate-200 bg-white sticky top-0 z-10 flex justify-between items-center shadow-sm">
                    <div className="flex items-center gap-2">
                        {activeSelection.type === 'block' ? (
                            <button onClick={() => setActiveSelection({ type: 'section', id: activeSection.id })} className="p-1 hover:bg-slate-100 rounded-[5px]">
                                <ArrowLeft className="w-5 h-5 text-slate-600" />
                            </button>
                        ) : (
                            <div className="p-1"><Layout className="w-5 h-5 text-slate-400" /></div>
                        )}
                        <div className="flex flex-col">
                            <span className="text-xs text-slate-500 font-semibold uppercase">{activeSelection.type === 'block' ? 'Editando Bloco' : 'Configurando Se��o'}</span>
                            <span className="text-sm font-bold text-slate-800 truncate w-32">
                                {activeBlock ? (
                                    activeBlock.type === 'text' ? (activeBlock.subtype === 'title' ? 'T�tulo' : 'Texto') :
                                        activeBlock.type === 'image' ? 'Imagem' :
                                            activeBlock.type === 'video' ? 'V�deo' :
                                                activeBlock.type === 'button' ? 'Bot�o' :
                                                    activeBlock.type === 'container' ? 'Container' :
                                                        activeBlock.type === 'form-widget' ? 'Formul�rio' :
                                                            activeBlock.type === 'product-grid' ? 'Lista de Produtos' :
                                                                activeBlock.type
                                ) : activeSection ? activeSection.title : 'Selecione algo'}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="p-4 space-y-8 pb-32">

                    {/* --- BLOCK EDITING --- */}
                    {activeSelection.type === 'block' && activeBlock && (
                        <div className="animate-in slide-in-from-right duration-200">



                            {/* POST GRID / PRODUCT SPECIFIC LOGIC */}
                            {(activeBlock.type === 'post-grid' || activeBlock.type === 'product-grid') ? (
                                <>
                                    {activeBlock.type === 'post-grid' && (
                                        <Section title="Configura��o do Grid" icon={<Settings className="w-4 h-4" />}>
                                            <Range label="Colunas" value={activeBlock.content?.columns || 3} onChange={e => updateBlock('content', { ...activeBlock.content, columns: parseInt(e.target.value) })} min={1} max={4} step={1} />
                                            <Range label="Limite de Posts" value={activeBlock.content?.limit || 6} onChange={e => updateBlock('content', { ...activeBlock.content, limit: parseInt(e.target.value) })} min={1} max={12} step={1} />
                                            <div className="space-y-2 pt-2">
                                                <Label>Elementos Vis�veis</Label>
                                                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={activeBlock.content?.showImage !== false} onChange={e => updateBlock('content', { ...activeBlock.content, showImage: e.target.checked })} /> <span className="text-sm">Imagem</span></label>
                                                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={activeBlock.content?.showCategory !== false} onChange={e => updateBlock('content', { ...activeBlock.content, showCategory: e.target.checked })} /> <span className="text-sm">Categoria (Badge)</span></label>
                                                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={activeBlock.content?.showExcerpt !== false} onChange={e => updateBlock('content', { ...activeBlock.content, showExcerpt: e.target.checked })} /> <span className="text-sm">Resumo</span></label>
                                                <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={activeBlock.content?.showDate !== false} onChange={e => updateBlock('content', { ...activeBlock.content, showDate: e.target.checked })} /> <span className="text-sm">Data</span></label>
                                            </div>
                                            <div className="pt-2">
                                                <Input label="Texto do Bot�o" value={activeBlock.content?.buttonText || 'Ler mais'} onChange={e => updateBlock('content', { ...activeBlock.content, buttonText: e.target.value })} />
                                            </div>
                                        </Section>
                                    )}

                                    {/* PRODUCT GRID SETTINGS */}
                                    {activeBlock.type === 'product-grid' && (
                                        <Section title="Configura��o da Vitrine" icon={<ShoppingBag className="w-4 h-4" />}>
                                            <div className="space-y-4">
                                                <div>
                                                    <Label>Cole��o / Filtro</Label>
                                                    <select
                                                        value={activeBlock.content?.filter || 'all'}
                                                        onChange={(e) => updateBlock('content', { ...activeBlock.content, filter: e.target.value })}
                                                        className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-[5px] text-sm text-slate-700 outline-none focus:border-blue-500"
                                                    >
                                                        <option value="all">Todos os Produtos</option>
                                                        <option value="featured">Em Destaque</option>
                                                        <optgroup label="Categorias">
                                                            {categories.map(cat => (
                                                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                                                            ))}
                                                        </optgroup>
                                                    </select>
                                                </div>

                                                <Range
                                                    label="Colunas"
                                                    value={activeBlock.content?.columns || 4}
                                                    onChange={e => updateBlock('content', { ...activeBlock.content, columns: parseInt(e.target.value) })}
                                                    min={1} max={4} step={1}
                                                />

                                                <Range
                                                    label="Limite de Produtos"
                                                    value={activeBlock.content?.limit || 12}
                                                    onChange={e => updateBlock('content', { ...activeBlock.content, limit: parseInt(e.target.value) })}
                                                    min={1} max={24} step={1}
                                                />

                                                <div className="pt-2 border-t border-slate-100">
                                                    <Label>Exibi��o</Label>
                                                    <label className="flex items-center gap-2 cursor-pointer mt-2">
                                                        <input
                                                            type="checkbox"
                                                            checked={activeBlock.content?.showPrice !== false}
                                                            onChange={e => updateBlock('content', { ...activeBlock.content, showPrice: e.target.checked })}
                                                            className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-slate-600">Mostrar Pre�o</span>
                                                    </label>
                                                </div>

                                                <div className="pt-2">
                                                    <Input
                                                        label="Texto do Bot�o"
                                                        value={activeBlock.content?.buttonText || 'Comprar'}
                                                        onChange={e => updateBlock('content', { ...activeBlock.content, buttonText: e.target.value })}
                                                    />
                                                </div>

                                                <div className="pt-2">
                                                    <ColorPicker
                                                        label="Cor do Bot�o"
                                                        value={activeBlock.styles?.buttonColor || '#2563EB'}
                                                        onChange={val => updateBlockStyles('buttonColor', val)}
                                                    />
                                                </div>
                                            </div>
                                        </Section>
                                    )}

                                    <div className="space-y-1">
                                        {/* 1. Grid Layout */}
                                        <Section title="Layout do Grid" icon={<Layout className="w-4 h-4" />}>
                                            <SpacingControl
                                                label="Gaps (Col / Linha)"
                                                type="gap"
                                                labels={['', 'Col', 'Row', '']}
                                                values={{
                                                    right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.gridColumnGap || '24px',
                                                    bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.gridRowGap || '24px',
                                                }}
                                                onChange={(vals) => {
                                                    const newStyles = {};
                                                    if (vals.right) newStyles.gridColumnGap = vals.right;
                                                    if (vals.bottom) newStyles.gridRowGap = vals.bottom;
                                                    updateBlockStylesBatch(newStyles);
                                                }}
                                                viewMode={viewMode}
                                            />
                                            <div className="pt-2">
                                                <Label>Alinhamento Texto</Label>
                                                <div className="flex bg-slate-100 p-1 rounded-[5px]">
                                                    {['left', 'center', 'right'].map(align => (
                                                        <button key={align} onClick={() => updateBlockStylesBatch({ gridTextAlign: align })} className={`flex-1 p-1 rounded-[5px] ${activeBlock.styles?.gridTextAlign === align ? 'bg-white shadow' : ''}`}>
                                                            {align === 'left' && <AlignLeft className="w-4 h-4 mx-auto" />}
                                                            {align === 'center' && <AlignCenter className="w-4 h-4 mx-auto" />}
                                                            {align === 'right' && <AlignRight className="w-4 h-4 mx-auto" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </Section>

                                        {/* 2. Container (Card) */}
                                        <Section title="Cart�o (Container)" icon={<Box className="w-4 h-4" />}>
                                            <ColorPicker label="Fundo (Normal)" value={activeBlock.styles?.cardBgColor || '#ffffff'} onChange={v => updateBlockStylesBatch({ cardBgColor: v })} />
                                            {/* Hover color would require a more complex state or pseudo-selector strategy in preview. For now, let's store it. */}
                                            {/* <ColorPicker label="Fundo (Hover)" value={activeBlock.styles?.cardBgColorHover || '#ffffff'} onChange={v => updateBlockStylesBatch({ cardBgColorHover: v })} /> */}

                                            <SpacingControl
                                                label="Padding Interno"
                                                values={{
                                                    top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.cardPaddingTop || '24px',
                                                    right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.cardPaddingRight || '24px',
                                                    bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.cardPaddingBottom || '24px',
                                                    left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.cardPaddingLeft || '24px',
                                                }}
                                                onChange={(vals) => {
                                                    const s = {};
                                                    if (vals.top) s.cardPaddingTop = vals.top;
                                                    if (vals.right) s.cardPaddingRight = vals.right;
                                                    if (vals.bottom) s.cardPaddingBottom = vals.bottom;
                                                    if (vals.left) s.cardPaddingLeft = vals.left;
                                                    updateBlockStylesBatch(s);
                                                }}
                                                viewMode={viewMode}
                                            />
                                            <BorderControl
                                                styles={{
                                                    borderWidth: activeBlock.styles?.cardBorderWidth || '1px',
                                                    borderColor: activeBlock.styles?.cardBorderColor || '#e2e8f0',
                                                    borderStyle: activeBlock.styles?.cardBorderStyle || 'solid',
                                                    borderRadius: activeBlock.styles?.cardBorderRadius || '12px'
                                                }}
                                                onChange={(newS) => {
                                                    // Map generic border control out back to card-specific keys
                                                    const s = {};
                                                    if (newS.borderWidth !== undefined) s.cardBorderWidth = newS.borderWidth; // specific keys? BorderControl gives generic.
                                                    // Actually BorderControl gives borderTopWidth etc if complex, or borderWidth if simple.
                                                    // Let's simplify and assume uniform border for cards for now or map properly.
                                                    // The BorderControl above uses 'borderTopWidth' etc.
                                                    // We need to decide if we want full granular border for cards. Let's do simple uniform for the Card.
                                                    if (newS.borderWidth) s.cardBorderWidth = newS.borderWidth;
                                                    if (newS.borderColor) s.cardBorderColor = newS.borderColor;
                                                    if (newS.borderStyle) s.cardBorderStyle = newS.borderStyle;
                                                    if (newS.borderRadius) s.cardBorderRadius = newS.borderRadius;
                                                    // Handle the granular output from BorderControl if it provides it
                                                    if (newS.borderTopWidth) s.cardBorderWidth = newS.borderTopWidth;
                                                    if (newS.borderTopLeftRadius) s.cardBorderRadius = newS.borderTopLeftRadius;
                                                    updateBlockStylesBatch(s);
                                                }}
                                                viewMode={viewMode}
                                            />
                                            {/* Shadow */}
                                            <Select label="Sombra" value={activeBlock.styles?.cardShadow || 'none'} onChange={e => updateBlockStylesBatch({ cardShadow: e.target.value })}
                                                options={[
                                                    { label: 'Nenhuma', value: 'none' },
                                                    { label: 'Suave', value: '0 1px 2px 0 rgb(0 0 0 / 0.05)' },
                                                    { label: 'M�dia', value: '0 4px 6px -1px rgb(0 0 0 / 0.1)' },
                                                    { label: 'Forte', value: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }
                                                ]}
                                            />
                                        </Section>

                                        {/* 3. Image */}
                                        <Section title="Imagem" icon={<Image className="w-4 h-4" />}>
                                            <Range label="Raio (Radius px)" value={parseInt(activeBlock.styles?.imageRadius || '0')} onChange={e => updateBlockStylesBatch({ imageRadius: `${e.target.value}px` })} min={0} max={50} />
                                            <Input label="Margem Inferior (px)" value={(viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.imageMb?.replace('px', '') || '0'} onChange={e => updateBlockStylesBatch({ imageMb: `${e.target.value}px` })} suffix="px" />
                                        </Section>

                                        {/* 4. Typography (Title) */}
                                        <Section title="Tipografia: T�tulo" icon={<Type className="w-4 h-4" />}>
                                            <TypographyControl
                                                styles={{
                                                    fontFamily: activeBlock.styles?.titleFontFamily,
                                                    fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.titleFontSize,
                                                    fontWeight: activeBlock.styles?.titleFontWeight,
                                                    lineHeight: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.titleLineHeight,
                                                    textTransform: activeBlock.styles?.titleTransform,
                                                    letterSpacing: activeBlock.styles?.titleLetterSpacing,
                                                    _viewMode: viewMode // Pass viewMode for icon
                                                }}
                                                onChange={(k, v) => {
                                                    // Map generic keys back to title-prefixed keys
                                                    const keyMap = {
                                                        fontFamily: 'titleFontFamily',
                                                        fontSize: 'titleFontSize',
                                                        fontWeight: 'titleFontWeight',
                                                        lineHeight: 'titleLineHeight',
                                                        textTransform: 'titleTransform',
                                                        letterSpacing: 'titleLetterSpacing',
                                                        wordSpacing: 'titleWordSpacing',
                                                        fontStyle: 'titleFontStyle',
                                                        textDecoration: 'titleTextDecoration'
                                                    };
                                                    updateBlockStylesBatch({ [keyMap[k] || k]: v });
                                                }}
                                            />
                                            <div className="h-2"></div>
                                            <ColorPicker label="Cor" value={activeBlock.styles?.titleColor || '#1e293b'} onChange={v => updateBlockStylesBatch({ titleColor: v })} />
                                            <Input label="Margem Inferior" value={(viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.titleMb?.replace('px', '') || '12'} onChange={e => updateBlockStylesBatch({ titleMb: `${e.target.value}px` })} suffix="px" />
                                        </Section>

                                        {/* 5. Typography (Excerpt) */}
                                        <Section title="Tipografia: Resumo" icon={<Type className="w-4 h-4" />}>
                                            <TypographyControl
                                                styles={{
                                                    fontFamily: activeBlock.styles?.excerptFontFamily,
                                                    fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.excerptFontSize,
                                                    fontWeight: activeBlock.styles?.excerptFontWeight,
                                                    lineHeight: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.excerptLineHeight,
                                                    _viewMode: viewMode
                                                }}
                                                onChange={(k, v) => {
                                                    const keyMap = { fontFamily: 'excerptFontFamily', fontSize: 'excerptFontSize', fontWeight: 'excerptFontWeight', lineHeight: 'excerptLineHeight', letterSpacing: 'excerptLetterSpacing' };
                                                    updateBlockStylesBatch({ [keyMap[k] || k]: v });
                                                }}
                                            />
                                            <ColorPicker label="Cor" value={activeBlock.styles?.excerptColor || '#475569'} onChange={v => updateBlockStylesBatch({ excerptColor: v })} />
                                            <Input label="Margem Inferior" value={(viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.excerptMb?.replace('px', '') || '16'} onChange={e => updateBlockStylesBatch({ excerptMb: `${e.target.value}px` })} suffix="px" />
                                        </Section>

                                        {/* 6. Typography (Meta) */}
                                        <Section title="Tipografia: Meta Dados" icon={<Type className="w-4 h-4" />}>
                                            <TypographyControl
                                                styles={{
                                                    fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.metaFontSize,
                                                    fontWeight: activeBlock.styles?.metaFontWeight,
                                                    _viewMode: viewMode
                                                }}
                                                onChange={(k, v) => {
                                                    const keyMap = { fontSize: 'metaFontSize', fontWeight: 'metaFontWeight' };
                                                    updateBlockStylesBatch({ [keyMap[k] || k]: v });
                                                }}
                                            />
                                            <ColorPicker label="Cor" value={activeBlock.styles?.metaColor || '#64748b'} onChange={v => updateBlockStylesBatch({ metaColor: v })} />
                                            <Input label="Margem Inferior" value={(viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.metaMb?.replace('px', '') || '8'} onChange={e => updateBlockStylesBatch({ metaMb: `${e.target.value}px` })} suffix="px" />
                                        </Section>

                                        {/* 7. Button Style */}
                                        <Section title="Bot�o / Link" icon={<MousePointerClick className="w-4 h-4" />}>
                                            <TypographyControl
                                                styles={{
                                                    fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.btnFontSize,
                                                    fontWeight: activeBlock.styles?.btnFontWeight,
                                                    _viewMode: viewMode
                                                }}
                                                onChange={(k, v) => {
                                                    const keyMap = { fontSize: 'btnFontSize', fontWeight: 'btnFontWeight' };
                                                    updateBlockStylesBatch({ [keyMap[k] || k]: v });
                                                }}
                                            />
                                            <ColorPicker label="Cor do Texto" value={activeBlock.styles?.btnColor || '#2563EB'} onChange={v => updateBlockStylesBatch({ btnColor: v })} />
                                            {/* Optional background if it's a button style */}
                                        </Section>
                                    </div>

                                </>
                            ) : (
                                /* STANDARD BLOCK EDITING (NON-POST-GRID) */
                                <>



                                    {/* BUTTON SPECIFIC LAYOUT */}
                                    {activeBlock.type === 'button' && (
                                        <div className="flex flex-col h-full"> {/* Button Specific Layout */}

                                            {/* 1. CONTE�DO */}
                                            <Section title="Conte�do" icon={<Type className="w-4 h-4" />} defaultOpen={true}>
                                                <Input label="Texto do Bot�o" value={activeBlock.content} onChange={e => updateBlock('content', e.target.value)} />

                                                <div className="pt-2 border-t border-slate-100 mt-2">
                                                    <Label>Link</Label>
                                                    <div className="flex gap-2 p-1 bg-slate-100 rounded-[5px] mb-3 mt-1">
                                                        <button
                                                            onClick={() => updateBlock('linkType', 'url')}
                                                            className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${(!activeBlock.linkType || activeBlock.linkType === 'url') ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                        >
                                                            URL Externa
                                                        </button>
                                                        <button
                                                            onClick={() => updateBlock('linkType', 'page')}
                                                            className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${activeBlock.linkType === 'page' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                        >
                                                            P�gina Interna
                                                        </button>
                                                    </div>

                                                    {activeBlock.linkType === 'page' ? (
                                                        <PageSelector
                                                            value={activeBlock.pageId}
                                                            onChange={(id, slug) => {
                                                                updateBlock('pageId', id);
                                                                updateBlock('targetPageSlug', slug);
                                                            }}
                                                            projectId={projectId}
                                                        />
                                                    ) : (
                                                        <Input
                                                            label="URL ou �ncora"
                                                            value={activeBlock.actionUrl}
                                                            onChange={e => updateBlock('actionUrl', e.target.value)}
                                                            placeholder="https://... ou #secao"
                                                        />
                                                    )}

                                                    <div className="space-y-2 pt-3 mt-2">
                                                        <label className="flex items-center gap-2 cursor-pointer select-none group">
                                                            <input
                                                                type="checkbox"
                                                                checked={activeBlock.target === '_blank'}
                                                                onChange={e => updateBlock('target', e.target.checked ? '_blank' : '_self')}
                                                                className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                                            />
                                                            <span className="text-xs text-slate-600 group-hover:text-slate-800">Abrir em nova janela</span>
                                                        </label>
                                                        <label className="flex items-center gap-2 cursor-pointer select-none group">
                                                            <input
                                                                type="checkbox"
                                                                checked={activeBlock.rel === 'nofollow'}
                                                                onChange={e => updateBlock('rel', e.target.checked ? 'nofollow' : '')}
                                                                className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                                            />
                                                            <span className="text-xs text-slate-600 group-hover:text-slate-800">No Follow (N�o seguir)</span>
                                                        </label>
                                                    </div>
                                                </div>
                                            </Section>

                                            {/* 2. TIPOGRAFIA */}
                                            <Section title="Tipografia" icon={<Type className="w-4 h-4" />}>
                                                <TypographyControl
                                                    styles={{
                                                        fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.fontSize,
                                                        fontWeight: activeBlock.styles.fontWeight,
                                                        fontFamily: activeBlock.styles.fontFamily,
                                                        textTransform: activeBlock.styles.textTransform,
                                                        letterSpacing: activeBlock.styles.letterSpacing,
                                                        _viewMode: viewMode
                                                    }}
                                                    onChange={(k, v) => updateBlockStyles(k, v)}
                                                />
                                            </Section>

                                            {/* 3. ESTILO (Cores + Espa�amento) */}
                                            <Section title="Estilo" icon={<Palette className="w-4 h-4" />}>
                                                <ColorPicker label="Cor do Texto" value={activeBlock.styles.color} onChange={val => updateBlockStyles('color', val)} />
                                                <div className="h-2"></div>
                                                <ColorPicker label="Cor de Fundo" value={activeBlock.styles.backgroundColor} onChange={val => updateBlockStyles('backgroundColor', val)} />

                                                <div className="h-4 border-t border-slate-100 my-4"></div>

                                                <div className="space-y-4">
                                                    <Label>�cone / Imagem</Label>

                                                    <ImageInput
                                                        label="Upload de Imagem (PNG/SVG)"

                                                        value={activeBlock.contentIconImage}
                                                        onChange={val => updateBlock('contentIconImage', val)}
                                                        onPick={onPickImage}
                                                    />

                                                    <div className="space-y-1">
                                                        <Label>�cone</Label>
                                                        <div className="flex gap-2">
                                                            <div className="relative w-10 h-10 bg-slate-100 rounded-[5px] border border-slate-200 flex items-center justify-center flex-shrink-0">
                                                                {/* Dynamic Icon Preview */}
                                                                {(() => {
                                                                    const Icon = activeBlock.contentIconName ? (LucideIcons[activeBlock.contentIconName] || null) : null;
                                                                    return Icon ? <Icon className="w-5 h-5 text-slate-600" /> : <Box className="w-5 h-5 text-slate-300" />;
                                                                })()}
                                                            </div>
                                                            <div className="flex-1 flex gap-2">
                                                                <input
                                                                    type="text"
                                                                    value={activeBlock.contentIconName || ''}
                                                                    onChange={e => updateBlock('contentIconName', e.target.value)}
                                                                    placeholder="Nome do �cone"
                                                                    className="flex-1 min-w-0 p-2 text-xs border border-slate-200 rounded-[5px] focus:border-blue-500 outline-none"
                                                                />
                                                                <button
                                                                    onClick={() => onPickIcon((iconName) => updateBlock('contentIconName', iconName))}
                                                                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-[5px] text-slate-600 transition-colors"
                                                                    title="Escolher �cone"
                                                                >
                                                                    <Search className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2">
                                                        <Select
                                                            label="Posi��o"
                                                            value={activeBlock.styles.iconPosition || 'left'}
                                                            onChange={e => updateBlockStyles('iconPosition', e.target.value)}
                                                            options={[
                                                                { label: 'Esquerda', value: 'left' },
                                                                { label: 'Direita', value: 'right' }
                                                            ]}
                                                        />
                                                        <Range
                                                            label="Tamanho (px)"
                                                            value={parseInt(activeBlock.styles.iconSize || 20)}
                                                            onChange={e => updateBlockStyles('iconSize', `${e.target.value}px`)}
                                                            min={10}
                                                            max={100}
                                                            step={1}
                                                            viewMode={viewMode}
                                                        />
                                                    </div>

                                                    <Range
                                                        label="Espa�amento (Gap)"
                                                        value={parseInt(activeBlock.styles.iconGap || 8)}
                                                        onChange={e => updateBlockStyles('iconGap', `${e.target.value}px`)}
                                                        min={0}
                                                        max={50}
                                                        step={1}
                                                        viewMode={viewMode}
                                                    />
                                                </div>

                                                <div className="h-4 border-t border-slate-100 my-4"></div>

                                                <SpacingControl
                                                    label="Padding (Interno)"
                                                    type="padding"
                                                    values={{
                                                        top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingTop,
                                                        right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingRight,
                                                        bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingBottom,
                                                        left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingLeft
                                                    }}
                                                    onChange={(vals) => {
                                                        const newStyles = {};
                                                        if (vals.top !== undefined) newStyles.paddingTop = vals.top;
                                                        if (vals.right !== undefined) newStyles.paddingRight = vals.right;
                                                        if (vals.bottom !== undefined) newStyles.paddingBottom = vals.bottom;
                                                        if (vals.left !== undefined) newStyles.paddingLeft = vals.left;
                                                        updateBlockStylesBatch(newStyles);
                                                    }}
                                                    hideSuffix={true}
                                                    viewMode={viewMode}
                                                />
                                                <div className="h-4"></div>
                                                <SpacingControl
                                                    label="Margem (Externa)"
                                                    type="margin"
                                                    values={{
                                                        top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginTop,
                                                        right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginRight,
                                                        bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginBottom,
                                                        left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginLeft
                                                    }}
                                                    onChange={(vals) => {
                                                        const newStyles = {};
                                                        if (vals.top !== undefined) newStyles.marginTop = vals.top;
                                                        if (vals.right !== undefined) newStyles.marginRight = vals.right;
                                                        if (vals.bottom !== undefined) newStyles.marginBottom = vals.bottom;
                                                        if (vals.left !== undefined) newStyles.marginLeft = vals.left;
                                                        updateBlockStylesBatch(newStyles);
                                                    }}
                                                    hideSuffix={true}
                                                    viewMode={viewMode}
                                                />
                                            </Section>

                                            {/* 4. BORDA */}
                                            <Section title="Borda" icon={<Box className="w-4 h-4" />}>
                                                <BorderControl styles={viewMode === 'mobile' ? (activeBlock.mobileStyles || {}) : activeBlock.styles} onChange={updateBlockStylesBatch} viewMode={viewMode} />
                                            </Section>

                                            {/* 5. VISIBILIDADE */}
                                            <Section title="Visibilidade" icon={<Monitor className="w-4 h-4" />}>
                                                <VisibilityControl
                                                    visibility={activeBlock.visibility}
                                                    onChange={updateBlockVisibility}
                                                />
                                            </Section>

                                            <div className="mt-4 pt-4 border-t border-slate-200">
                                                <button onClick={deleteActiveElement} className="w-full py-2 text-red-600 border border-red-200 rounded-[5px] hover:bg-red-50 text-sm font-semibold flex items-center justify-center gap-2">
                                                    <Trash2 className="w-4 h-4" /> Excluir Bot�o
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {activeBlock.type !== 'container' && activeBlock.type !== 'button' && activeBlock.type !== 'form-widget' && (
                                        <Section title="Conte�do" icon={<Type className="w-4 h-4" />} defaultOpen={true}>
                                            {activeBlock.type === 'menu-widget' ? (
                                                <MenuSelector
                                                    value={activeBlock.content?.menuId}
                                                    onChange={(val) => updateBlock('content', { ...activeBlock.content, menuId: val })}
                                                />
                                            ) : activeBlock.type === 'image' ? (
                                                <ImageInput
                                                    label="Imagem"
                                                    value={activeBlock.content}
                                                    onChange={val => updateBlock('content', val)}
                                                    onPick={onPickImage}
                                                />
                                            ) : activeBlock.type === 'video' ? (
                                                <div className="space-y-4">
                                                    <div className="flex gap-2 p-1 bg-slate-100 rounded-[5px]">
                                                        <button
                                                            onClick={() => updateBlock('contentSource', 'upload')}
                                                            className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${activeBlock.contentSource !== 'url' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                        >
                                                            Galeria
                                                        </button>
                                                        <button
                                                            onClick={() => updateBlock('contentSource', 'url')}
                                                            className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${activeBlock.contentSource === 'url' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                        >
                                                            URL Externa
                                                        </button>
                                                    </div>

                                                    {activeBlock.contentSource === 'url' ? (
                                                        <Input
                                                            label="URL do V�deo"
                                                            value={activeBlock.content}
                                                            onChange={e => updateBlock('content', e.target.value)}
                                                            placeholder="https://exemplo.com/video.mp4"
                                                        />
                                                    ) : (
                                                        <ImageInput
                                                            label="V�deo da Galeria"
                                                            value={activeBlock.content}
                                                            onChange={val => updateBlock('content', val)}
                                                            onPick={onPickImage}
                                                            type="video"
                                                        />
                                                    )}
                                                </div>
                                            ) : activeBlock.type === 'button' ? (
                                                <div className="flex flex-col h-full"> {/* Button Specific Layout */}

                                                    {/* 1. CONTE�DO */}
                                                    <Section title="Conte�do" icon={<Type className="w-4 h-4" />} defaultOpen={true}>
                                                        <Input label="Texto do Bot�o" value={activeBlock.content} onChange={e => updateBlock('content', e.target.value)} />

                                                        <div className="pt-2 border-t border-slate-100 mt-2">
                                                            <Label>Link</Label>
                                                            <div className="flex gap-2 p-1 bg-slate-100 rounded-[5px] mb-3 mt-1">
                                                                <button
                                                                    onClick={() => updateBlock('linkType', 'url')}
                                                                    className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${(!activeBlock.linkType || activeBlock.linkType === 'url') ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                                >
                                                                    URL
                                                                </button>
                                                                <button
                                                                    onClick={() => updateBlock('linkType', 'page')}
                                                                    className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${activeBlock.linkType === 'page' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                                >
                                                                    P�gina
                                                                </button>
                                                                <button
                                                                    onClick={() => updateBlock('linkType', 'popup')}
                                                                    className={`flex-1 py-1.5 text-xs font-medium rounded-[5px] transition-all ${activeBlock.linkType === 'popup' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                                                >
                                                                    Popup
                                                                </button>
                                                            </div>

                                                            {activeBlock.linkType === 'page' ? (
                                                                <PageSelector
                                                                    value={activeBlock.pageId}
                                                                    onChange={(id, slug) => {
                                                                        updateBlock('pageId', id);
                                                                        updateBlock('targetPageSlug', slug);
                                                                    }}
                                                                    projectId={projectId}
                                                                />
                                                            ) : activeBlock.linkType === 'popup' ? (
                                                                <PopupSelector
                                                                    value={activeBlock.popupId}
                                                                    onChange={(val) => updateBlock('popupId', val)}
                                                                    projectId={projectId}
                                                                />
                                                            ) : (
                                                                <Input
                                                                    label="URL ou �ncora"
                                                                    value={activeBlock.actionUrl}
                                                                    onChange={e => updateBlock('actionUrl', e.target.value)}
                                                                    placeholder="https://... ou #secao"
                                                                />
                                                            )}

                                                            <div className="space-y-2 pt-3 mt-2">
                                                                <label className="flex items-center gap-2 cursor-pointer select-none group">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={activeBlock.target === '_blank'}
                                                                        onChange={e => updateBlock('target', e.target.checked ? '_blank' : '_self')}
                                                                        className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                                                    />
                                                                    <span className="text-xs text-slate-600 group-hover:text-slate-800">Abrir em nova janela</span>
                                                                </label>
                                                                <label className="flex items-center gap-2 cursor-pointer select-none group">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={activeBlock.rel === 'nofollow'}
                                                                        onChange={e => updateBlock('rel', e.target.checked ? 'nofollow' : '')}
                                                                        className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                                                    />
                                                                    <span className="text-xs text-slate-600 group-hover:text-slate-800">No Follow (N�o seguir)</span>
                                                                </label>
                                                            </div>
                                                        </div>
                                                    </Section>

                                                    {/* 2. TIPOGRAFIA */}
                                                    <Section title="Tipografia" icon={<Type className="w-4 h-4" />}>
                                                        <TypographyControl
                                                            styles={{
                                                                fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.fontSize,
                                                                lineHeight: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.lineHeight,
                                                                letterSpacing: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.letterSpacing,
                                                                wordSpacing: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.wordSpacing,
                                                                fontWeight: activeBlock.styles.fontWeight,
                                                                fontFamily: activeBlock.styles.fontFamily,
                                                                textTransform: activeBlock.styles.textTransform,
                                                                fontStyle: activeBlock.styles.fontStyle,
                                                                textDecoration: activeBlock.styles.textDecoration,
                                                                _viewMode: viewMode
                                                            }}
                                                            onChange={(k, v) => updateBlockStyles(k, v)}
                                                        />
                                                    </Section>

                                                    {/* 3. ESTILO (Cores + Espa�amento) */}
                                                    <Section title="Estilo" icon={<Palette className="w-4 h-4" />}>
                                                        <ColorPicker label="Cor do Texto" value={activeBlock.styles.color} onChange={val => updateBlockStyles('color', val)} />
                                                        <div className="h-2"></div>
                                                        <ColorPicker label="Cor de Fundo" value={activeBlock.styles.backgroundColor} onChange={val => updateBlockStyles('backgroundColor', val)} />

                                                        <div className="h-4 border-t border-slate-100 my-4"></div>

                                                        <div className="space-y-4">
                                                            <Label>�cone / Imagem</Label>

                                                            <ImageInput
                                                                label="Upload de Imagem (PNG/SVG)"
                                                                value={activeBlock.contentIconImage}
                                                                onChange={val => updateBlock('contentIconImage', val)}
                                                                onPick={onPickImage}
                                                            />

                                                            <Input
                                                                label="Nome do �cone (Lucide)"
                                                                value={activeBlock.contentIconName}
                                                                onChange={e => updateBlock('contentIconName', e.target.value)}
                                                                placeholder="ex: ArrowRight, User, etc."
                                                            />

                                                            <div className="grid grid-cols-2 gap-2">
                                                                <Select
                                                                    label="Posi��o"
                                                                    value={activeBlock.styles.iconPosition || 'left'}
                                                                    onChange={e => updateBlockStyles('iconPosition', e.target.value)}
                                                                    options={[
                                                                        { label: 'Esquerda', value: 'left' },
                                                                        { label: 'Direita', value: 'right' }
                                                                    ]}
                                                                />
                                                                <Range
                                                                    label="Tamanho (px)"
                                                                    value={parseInt(activeBlock.styles.iconSize || 20)}
                                                                    onChange={e => updateBlockStyles('iconSize', `${e.target.value}px`)}
                                                                    min={10}
                                                                    max={100}
                                                                    step={1}
                                                                    viewMode={viewMode}
                                                                />
                                                            </div>

                                                            <Range
                                                                label="Espa�amento (Gap)"
                                                                value={parseInt(activeBlock.styles.iconGap || 8)}
                                                                onChange={e => updateBlockStyles('iconGap', `${e.target.value}px`)}
                                                                min={0}
                                                                max={50}
                                                                step={1}
                                                                viewMode={viewMode}
                                                            />
                                                        </div>

                                                        <div className="h-4 border-t border-slate-100 my-4"></div>

                                                        <SpacingControl
                                                            label="Padding (Interno)"
                                                            type="padding"
                                                            values={{
                                                                top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingTop,
                                                                right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingRight,
                                                                bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingBottom,
                                                                left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingLeft
                                                            }}
                                                            onChange={(vals) => {
                                                                const newStyles = {};
                                                                if (vals.top !== undefined) newStyles.paddingTop = vals.top;
                                                                if (vals.right !== undefined) newStyles.paddingRight = vals.right;
                                                                if (vals.bottom !== undefined) newStyles.paddingBottom = vals.bottom;
                                                                if (vals.left !== undefined) newStyles.paddingLeft = vals.left;
                                                                updateBlockStylesBatch(newStyles);
                                                            }}
                                                            hideSuffix={true}
                                                            viewMode={viewMode}
                                                        />
                                                        <div className="h-4"></div>
                                                        <SpacingControl
                                                            label="Margem (Externa)"
                                                            type="margin"
                                                            values={{
                                                                top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginTop,
                                                                right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginRight,
                                                                bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginBottom,
                                                                left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginLeft
                                                            }}
                                                            onChange={(vals) => {
                                                                const newStyles = {};
                                                                if (vals.top !== undefined) newStyles.marginTop = vals.top;
                                                                if (vals.right !== undefined) newStyles.marginRight = vals.right;
                                                                if (vals.bottom !== undefined) newStyles.marginBottom = vals.bottom;
                                                                if (vals.left !== undefined) newStyles.marginLeft = vals.left;
                                                                updateBlockStylesBatch(newStyles);
                                                            }}
                                                            hideSuffix={true}
                                                            viewMode={viewMode}
                                                        />
                                                    </Section>

                                                    {/* 4. BORDA */}
                                                    <Section title="Borda" icon={<Box className="w-4 h-4" />}>
                                                        <BorderControl styles={viewMode === 'mobile' ? (activeBlock.mobileStyles || {}) : activeBlock.styles} onChange={updateBlockStylesBatch} viewMode={viewMode} />
                                                    </Section>

                                                    {/* 5. VISIBILIDADE */}
                                                    <Section title="Visibilidade" icon={<Monitor className="w-4 h-4" />}>
                                                        <VisibilityControl
                                                            visibility={activeBlock.visibility}
                                                            onChange={updateBlockVisibility}
                                                        />
                                                    </Section>

                                                    <div className="mt-4 pt-4 border-t border-slate-200">
                                                        <button onClick={deleteActiveElement} className="w-full py-2 text-red-600 border border-red-200 rounded-[5px] hover:bg-red-50 text-sm font-semibold flex items-center justify-center gap-2">
                                                            <Trash2 className="w-4 h-4" /> Excluir Bot�o
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <RichTextEditor label="Conte�do" value={activeBlock.content} onChange={val => updateBlock('content', val)} />
                                            )}
                                        </Section>
                                    )}

                                    {activeBlock.type !== 'button' && activeBlock.type !== 'form-widget' && (
                                        <>
                                            <Section title="Espa�amento" icon={<Layout className="w-4 h-4" />}>
                                                <SpacingControl
                                                    label="Margem (em px)"
                                                    type="margin"
                                                    values={{
                                                        top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginTop,
                                                        right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginRight,
                                                        bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginBottom,
                                                        left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.marginLeft
                                                    }}
                                                    onChange={(vals) => {
                                                        const newStyles = {};
                                                        if (vals.top !== undefined) newStyles.marginTop = vals.top;
                                                        if (vals.right !== undefined) newStyles.marginRight = vals.right;
                                                        if (vals.bottom !== undefined) newStyles.marginBottom = vals.bottom;
                                                        if (vals.left !== undefined) newStyles.marginLeft = vals.left;
                                                        updateBlockStylesBatch(newStyles);
                                                    }}
                                                    hideSuffix={true}
                                                    viewMode={viewMode}
                                                />
                                                <div className="h-1"></div>
                                                <SpacingControl
                                                    label="Padding (em px)"
                                                    type="padding"
                                                    values={{
                                                        top: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingTop,
                                                        right: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingRight,
                                                        bottom: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingBottom,
                                                        left: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.paddingLeft
                                                    }}
                                                    onChange={(vals) => {
                                                        const newStyles = {};
                                                        if (vals.top !== undefined) newStyles.paddingTop = vals.top;
                                                        if (vals.right !== undefined) newStyles.paddingRight = vals.right;
                                                        if (vals.bottom !== undefined) newStyles.paddingBottom = vals.bottom;
                                                        if (vals.left !== undefined) newStyles.paddingLeft = vals.left;
                                                        updateBlockStylesBatch(newStyles);
                                                    }}
                                                    hideSuffix={true}
                                                    viewMode={viewMode}
                                                />
                                            </Section>

                                            {activeBlock.type === 'container' && (
                                                <Section title="Layout (Flex)" icon={<Layout className="w-4 h-4" />}>
                                                    <div className="grid grid-cols-2 gap-2 mb-4">
                                                        <button
                                                            onClick={() => updateBlockStyles('flexDirection', 'row')}
                                                            className={`p-2 border rounded-[5px] flex flex-col items-center gap-1 ${activeBlock.styles.flexDirection === 'row' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-slate-200'}`}
                                                        >
                                                            <Columns className="w-4 h-4" /> <span className="text-xs">Horizontal</span>
                                                        </button>
                                                        <button
                                                            onClick={() => updateBlockStyles('flexDirection', 'column')}
                                                            className={`p-2 border rounded-[5px] flex flex-col items-center gap-1 ${activeBlock.styles.flexDirection !== 'row' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-slate-200'}`}
                                                        >
                                                            <Rows className="w-4 h-4" /> <span className="text-xs">Vertical</span>
                                                        </button>
                                                    </div>

                                                    <Range
                                                        label="Espa�amento (Gap)"
                                                        value={parseInt(activeBlock.styles.gap?.replace('px', '') || '0')}
                                                        onChange={e => updateBlockStyles('gap', `${e.target.value}px`)}
                                                        min={0}
                                                        max={100}
                                                        step={1}
                                                        viewMode={viewMode}
                                                    />

                                                    <div className="pt-2">
                                                        <Label>Alinhamento ({activeBlock.styles.flexDirection === 'row' ? 'Horizontal' : 'Vertical'})</Label>
                                                        <div className="flex bg-slate-100 p-1 rounded-[5px] mt-1">
                                                            {['flex-start', 'center', 'flex-end', 'space-between'].map(align => (
                                                                <button
                                                                    key={align}
                                                                    onClick={() => updateBlockStyles(activeBlock.styles.flexDirection === 'row' ? 'justifyContent' : 'alignItems', align)}
                                                                    className={`flex-1 p-2 rounded-[5px] ${(activeBlock.styles.flexDirection === 'row' ? activeBlock.styles.justifyContent : activeBlock.styles.alignItems) === align
                                                                        ? 'bg-white shadow text-blue-600'
                                                                        : 'text-slate-400 hover:text-slate-600'
                                                                        }`}
                                                                    title={align}
                                                                >
                                                                    {align === 'flex-start' && <AlignVerticalJustifyStart className="w-4 h-4 mx-auto" />}
                                                                    {align === 'center' && <AlignVerticalJustifyCenter className="w-4 h-4 mx-auto" />}
                                                                    {align === 'flex-end' && <AlignVerticalJustifyEnd className="w-4 h-4 mx-auto" />}
                                                                    {align === 'space-between' && <AlignJustify className="w-4 h-4 mx-auto" />}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </Section>
                                            )}

                                            {activeBlock.type === 'container' && (
                                                <Section title="Dimens�es" icon={<Box className="w-4 h-4" />}>
                                                    <Range
                                                        label="Largura (%)"
                                                        value={parseInt(activeBlock.styles.width?.replace('%', '') || 100)}
                                                        onChange={e => updateBlockStyles('width', `${e.target.value}%`)}
                                                        min={10}
                                                        max={100}
                                                        step={1}
                                                        viewMode={viewMode}
                                                    />
                                                    <div className="flex justify-between items-center mt-2">
                                                        <Label>Altura M�nima</Label>
                                                        <span className="text-xs text-slate-400">
                                                            {parseInt(activeBlock.styles.minHeight) ? `${parseInt(activeBlock.styles.minHeight)}px` : 'Auto'}
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        className="w-full h-2 bg-slate-200 rounded-[5px] appearance-none cursor-pointer accent-blue-600"
                                                        min="0"
                                                        max="800"
                                                        step="10"
                                                        value={parseInt(activeBlock.styles.minHeight) || 0}
                                                        onChange={(e) => {
                                                            const val = parseInt(e.target.value);
                                                            updateBlockStyles('minHeight', val === 0 ? 'auto' : `${val}px`);
                                                        }}
                                                    />
                                                </Section>
                                            )}

                                            {activeBlock.type !== 'container' && (
                                                <Section title="Tipografia" icon={<Type className="w-4 h-4" />}>
                                                    <TypographyControl
                                                        styles={{
                                                            fontSize: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.fontSize,
                                                            lineHeight: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.lineHeight,
                                                            letterSpacing: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.letterSpacing,
                                                            wordSpacing: (viewMode === 'mobile' ? activeBlock.mobileStyles : activeBlock.styles)?.wordSpacing,
                                                            fontWeight: activeBlock.styles.fontWeight,
                                                            fontFamily: activeBlock.styles.fontFamily,
                                                            textTransform: activeBlock.styles.textTransform,
                                                            fontStyle: activeBlock.styles.fontStyle,
                                                            textDecoration: activeBlock.styles.textDecoration,
                                                            _viewMode: viewMode
                                                        }}
                                                        onChange={(k, v) => updateBlockStyles(k, v)}
                                                    />
                                                </Section>
                                            )}

                                            <Section title="Estilo" icon={<Palette className="w-4 h-4" />}>
                                                <ColorPicker label="Cor do Texto" value={activeBlock.styles.color} onChange={val => updateBlockStyles('color', val)} />
                                                <div className="h-2"></div>
                                                <ColorPicker label="Cor de Fundo" value={activeBlock.styles.backgroundColor} onChange={val => updateBlockStyles('backgroundColor', val)} />
                                                <div className="h-2"></div>
                                                <Range
                                                    label="Opacidade Fundo"
                                                    value={activeBlock.styles.backgroundOpacity ?? 1}
                                                    onChange={e => updateBlockStyles('backgroundOpacity', e.target.value)}
                                                    min={0}
                                                    max={1}
                                                    step={0.1}
                                                    viewMode={viewMode}
                                                />
                                            </Section>

                                            <Section title="Borda" icon={<Box className="w-4 h-4" />}>
                                                <BorderControl styles={viewMode === 'mobile' ? (activeBlock.mobileStyles || {}) : activeBlock.styles} onChange={updateBlockStylesBatch} viewMode={viewMode} />
                                            </Section>

                                            <Section title="Visibilidade" icon={<Monitor className="w-4 h-4" />}>
                                                <VisibilityControl
                                                    visibility={activeBlock.visibility}
                                                    onChange={updateBlockVisibility}
                                                />
                                            </Section>

                                            <div className="mt-4 pt-4 border-t border-slate-200">
                                                <button onClick={deleteActiveElement} className="w-full py-2 text-red-600 border border-red-200 rounded-[5px] hover:bg-red-50 text-sm font-semibold flex items-center justify-center gap-2">
                                                    <Trash2 className="w-4 h-4" /> Excluir Bloco
                                                </button>
                                            </div>
                                        </>
                                    )}

                                    {activeBlock.type === 'menu-widget' && (
                                        <Section title="Estilo do Menu" icon={<Settings className="w-4 h-4" />}>
                                            <div className="grid grid-cols-2 gap-2">
                                                <button
                                                    onClick={() => updateBlockStyles('flexDirection', 'row')}
                                                    className={`p-2 border rounded-[5px] flex flex-col items-center gap-1 ${activeBlock.styles.flexDirection === 'row' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-slate-200'}`}
                                                >
                                                    <Columns className="w-4 h-4" /> <span className="text-xs">Horizontal</span>
                                                </button>
                                                <button
                                                    onClick={() => updateBlockStyles('flexDirection', 'column')}
                                                    className={`p-2 border rounded-[5px] flex flex-col items-center gap-1 ${activeBlock.styles.flexDirection !== 'row' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'bg-white border-slate-200'}`}
                                                >
                                                    <Rows className="w-4 h-4" /> <span className="text-xs">Vertical</span>
                                                </button>
                                            </div>

                                            <div className="space-y-4 pt-4">
                                                <TypographyControl styles={viewMode === 'mobile' ? (activeBlock.mobileStyles || {}) : activeBlock.styles} onChange={(k, v) => updateBlockStyles(k, v)} viewMode={viewMode} />
                                                <div className="h-4" />
                                                <ColorPicker label="Cor Normal" value={activeBlock.styles.textColor} onChange={val => updateBlockStyles('textColor', val)} viewMode={viewMode} />
                                                <ColorPicker label="Cor Hover" value={activeBlock.styles.hoverColor} onChange={val => updateBlockStyles('hoverColor', val)} viewMode={viewMode} />
                                                <ColorPicker label="Cor Ativo" value={activeBlock.styles.activeColor || '#2563EB'} onChange={val => updateBlockStyles('activeColor', val)} viewMode={viewMode} />
                                                <Input label="Espaçamento (Gap)" value={activeBlock.styles.gap?.replace('px', '')} onChange={e => updateBlockStyles('gap', `${e.target.value}px`)} suffix="px" viewMode={viewMode} />
                                            </div>
                                        </Section>
                                    )}

                                    {activeBlock.type === 'form-widget' && (
                                        <>
                                            <Section title="Formul�rio" icon={<Settings className="w-4 h-4" />}>
                                                <FormSelector
                                                    value={activeBlock.content?.formId}
                                                    onChange={(id) => updateBlock('content', { formId: id })}
                                                />
                                            </Section>

                                            <Section title="Estilo dos Campos" icon={<Box className="w-4 h-4" />}>
                                                <ColorPicker label="Cor do Fundo" value={activeBlock.styles?.inputBgColor || '#ffffff'} onChange={val => updateBlockStyles('inputBgColor', val)} viewMode={viewMode} />
                                                <ColorPicker label="Cor do Texto" value={activeBlock.styles?.inputTextColor || '#334155'} onChange={val => updateBlockStyles('inputTextColor', val)} viewMode={viewMode} />
                                                <ColorPicker label="Cor da Borda" value={activeBlock.styles?.inputBorderColor || '#cbd5e1'} onChange={val => updateBlockStyles('inputBorderColor', val)} viewMode={viewMode} />
                                                <TypographyControl
                                                    styles={{
                                                        fontFamily: activeBlock.styles?.inputFontFamily,
                                                        fontSize: activeBlock.styles?.inputFontSize,
                                                        fontWeight: activeBlock.styles?.inputFontWeight,
                                                        lineHeight: activeBlock.styles?.inputLineHeight,
                                                        letterSpacing: activeBlock.styles?.inputLetterSpacing,
                                                        wordSpacing: activeBlock.styles?.inputWordSpacing,
                                                        textTransform: activeBlock.styles?.inputTextTransform,
                                                        fontStyle: activeBlock.styles?.inputFontStyle,
                                                        textDecoration: activeBlock.styles?.inputTextDecoration,
                                                        _viewMode: viewMode
                                                    }}
                                                    onChange={(key, val) => {
                                                        const suffix = key.charAt(0).toUpperCase() + key.slice(1);
                                                        updateBlockStyles(`input${suffix}`, val);
                                                    }}
                                                    viewMode={viewMode}
                                                />
                                                <div className="h-4"></div>
                                                <Range label="Arredondamento" value={parseInt(activeBlock.styles?.inputRadius || 8)} onChange={e => updateBlockStyles('inputRadius', e.target.value)} min={0} max={30} step={1} viewMode={viewMode} />
                                                <Range label="Padding Vertical" value={parseInt(activeBlock.styles?.inputPaddingY || 10)} onChange={e => updateBlockStyles('inputPaddingY', e.target.value)} min={4} max={30} step={1} viewMode={viewMode} />
                                                <Range label="Padding Horizontal" value={parseInt(activeBlock.styles?.inputPaddingX || 14)} onChange={e => updateBlockStyles('inputPaddingX', e.target.value)} min={4} max={30} step={1} viewMode={viewMode} />
                                            </Section>

                                            <Section title="Estilo dos R�tulos" icon={<Type className="w-4 h-4" />}>
                                                <ColorPicker label="Cor do Texto" value={activeBlock.styles?.labelColor || '#1e293b'} onChange={val => updateBlockStyles('labelColor', val)} viewMode={viewMode} />
                                                <TypographyControl
                                                    styles={{
                                                        fontFamily: activeBlock.styles?.labelFontFamily,
                                                        fontSize: activeBlock.styles?.labelFontSize,
                                                        fontWeight: activeBlock.styles?.labelFontWeight,
                                                        lineHeight: activeBlock.styles?.labelLineHeight,
                                                        letterSpacing: activeBlock.styles?.labelLetterSpacing,
                                                        wordSpacing: activeBlock.styles?.labelWordSpacing,
                                                        textTransform: activeBlock.styles?.labelTextTransform,
                                                        fontStyle: activeBlock.styles?.labelFontStyle,
                                                        textDecoration: activeBlock.styles?.labelTextDecoration,
                                                        _viewMode: viewMode
                                                    }}
                                                    onChange={(key, val) => {
                                                        const suffix = key.charAt(0).toUpperCase() + key.slice(1);
                                                        updateBlockStyles(`label${suffix}`, val);
                                                    }}
                                                    viewMode={viewMode}
                                                />
                                                <div className="h-4"></div>
                                                <Range label="Espa�o Inferior" value={parseInt(activeBlock.styles?.labelMarginBottom || 6)} onChange={e => updateBlockStyles('labelMarginBottom', e.target.value)} min={0} max={20} step={1} viewMode={viewMode} />
                                            </Section>

                                            <Section title="Estilo do Bot�o" icon={<MousePointerClick className="w-4 h-4" />}>
                                                <Input label="Texto do Bot�o" value={activeBlock.styles?.buttonText || 'Enviar'} onChange={e => updateBlockStyles('buttonText', e.target.value)} />
                                                <TypographyControl
                                                    styles={{
                                                        fontFamily: activeBlock.styles?.buttonFontFamily,
                                                        fontSize: activeBlock.styles?.buttonFontSize,
                                                        fontWeight: activeBlock.styles?.buttonFontWeight,
                                                        lineHeight: activeBlock.styles?.buttonLineHeight,
                                                        letterSpacing: activeBlock.styles?.buttonLetterSpacing,
                                                        wordSpacing: activeBlock.styles?.buttonWordSpacing,
                                                        textTransform: activeBlock.styles?.buttonTextTransform,
                                                        fontStyle: activeBlock.styles?.buttonFontStyle,
                                                        textDecoration: activeBlock.styles?.buttonTextDecoration,
                                                        _viewMode: viewMode
                                                    }}
                                                    onChange={(key, val) => {
                                                        const suffix = key.charAt(0).toUpperCase() + key.slice(1);
                                                        updateBlockStyles(`button${suffix}`, val);
                                                    }}
                                                    viewMode={viewMode}
                                                />
                                                <div className="h-4"></div>
                                                <ColorPicker label="Cor do Fundo" value={activeBlock.styles?.buttonBgColor || '#2563eb'} onChange={val => updateBlockStyles('buttonBgColor', val)} viewMode={viewMode} />
                                                <ColorPicker label="Cor do Texto" value={activeBlock.styles?.buttonTextColor || '#ffffff'} onChange={val => updateBlockStyles('buttonTextColor', val)} viewMode={viewMode} />
                                                <Range label="Arredondamento" value={parseInt(activeBlock.styles?.buttonRadius || 8)} onChange={e => updateBlockStyles('buttonRadius', e.target.value)} min={0} max={50} step={1} viewMode={viewMode} />
                                                <Select
                                                    label="Largura"
                                                    value={activeBlock.styles?.buttonWidth || 'auto'}
                                                    onChange={e => updateBlockStyles('buttonWidth', e.target.value)}
                                                    options={[
                                                        { label: 'Autom�tico', value: 'auto' },
                                                        { label: 'Total (100%)', value: '100%' }
                                                    ]}
                                                />
                                                <Range label="Padding Vertical" value={parseInt(activeBlock.styles?.buttonPaddingY || 12)} onChange={e => updateBlockStyles('buttonPaddingY', e.target.value)} min={8} max={30} step={1} viewMode={viewMode} />
                                            </Section>
                                        </>
                                    )}

                                    {activeBlock.type === 'video' && (
                                        <Section title="Reprodu��o" icon={<Settings className="w-4 h-4" />}>
                                            <div className="space-y-2">
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={activeBlock.styles.autoplay || false}
                                                        onChange={e => updateBlockStyles('autoplay', e.target.checked)}
                                                        className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm text-slate-600">Autoplay (Mudo)</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={activeBlock.styles.controls !== false}
                                                        onChange={e => updateBlockStyles('controls', e.target.checked)}
                                                        className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm text-slate-600">Controles</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={activeBlock.styles.loop || false}
                                                        onChange={e => updateBlockStyles('loop', e.target.checked)}
                                                        className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm text-slate-600">Loop</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={activeBlock.styles.muted || false}
                                                        onChange={e => updateBlockStyles('muted', e.target.checked)}
                                                        className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className="text-sm text-slate-600">Mudo</span>
                                                </label>
                                            </div>
                                        </Section>
                                    )}






                                    {activeBlock.type !== 'image' && activeBlock.type !== 'video' && activeBlock.type !== 'container' && activeBlock.type !== 'menu-widget' && activeBlock.type !== 'button' && activeBlock.type !== 'text' && activeBlock.type !== 'form-widget' && (
                                        <Section title="Tipografia" icon={<Type className="w-4 h-4" />}>
                                            <TypographyControl styles={activeBlock.styles} onChange={(k, v) => updateBlockStyles(k, v)} viewMode={viewMode} />
                                            <div className="h-4" />
                                            <ColorPicker
                                                label="Cor do Texto"
                                                value={activeBlock.styles.color}
                                                onChange={(val) => updateBlockStyles('color', val)}
                                                viewMode={viewMode}
                                            />
                                        </Section>
                                    )}

                                    {activeBlock.type !== 'button' && activeBlock.type !== 'text' && activeBlock.type !== 'form-widget' && activeBlock.type !== 'container' && (
                                        <Section title="Estilo" icon={<Palette className="w-4 h-4" />}>

                                            {activeBlock.type === 'image' && (
                                                <>
                                                    <Range
                                                        label="Opacidade"
                                                        value={activeBlock.styles.opacity || 1}
                                                        onChange={e => updateBlockStyles('opacity', parseFloat(e.target.value))}
                                                        min={0}
                                                        max={1}
                                                        step={0.1}
                                                        viewMode={viewMode}
                                                    />
                                                    <Range
                                                        label="Largura (%)"
                                                        value={parseInt(activeBlock.styles.width?.replace('%', '') || 100)}
                                                        onChange={e => updateBlockStyles('width', `${e.target.value}%`)}
                                                        min={0}
                                                        max={100}
                                                        step={1}
                                                        viewMode={viewMode}
                                                    />
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex justify-between items-center">
                                                            <Label>Altura</Label>
                                                            <span className="text-xs text-slate-400">
                                                                {parseInt(activeBlock.styles.height) ? `${parseInt(activeBlock.styles.height)}px` : 'Auto'}
                                                            </span>
                                                        </div>
                                                        <input
                                                            type="range"
                                                            className="w-full h-2 bg-slate-200 rounded-[5px] appearance-none cursor-pointer accent-blue-600 hover:accent-blue-700"
                                                            min="0"
                                                            max="800"
                                                            step="10"
                                                            value={parseInt(activeBlock.styles.height) || 0}
                                                            onChange={(e) => {
                                                                const val = parseInt(e.target.value);
                                                                updateBlockStyles('height', val === 0 ? 'auto' : `${val}px`);
                                                            }}
                                                        />
                                                    </div>
                                                </>
                                            )}

                                            <ColorPicker label="Cor de Fundo" value={activeBlock.styles.backgroundColor || 'transparent'} onChange={val => updateBlockStyles('backgroundColor', val)} />

                                            <div className="pt-2">
                                                <Label>Borda</Label>
                                                <BorderControl styles={viewMode === 'mobile' ? (activeBlock.mobileStyles || {}) : activeBlock.styles} onChange={updateBlockStylesBatch} />
                                            </div>
                                        </Section>
                                    )}

                                </>
                            )}
                            {/* END STANDARD BLOCK EDITING */}

                            {activeBlock.type !== 'button' && activeBlock.type !== 'text' && activeBlock.type !== 'container' && (
                                <>
                                    <Section title="Visibilidade" icon={<Monitor className="w-4 h-4" />}>
                                        <VisibilityControl
                                            visibility={activeBlock.visibility}
                                            onChange={updateBlockVisibility}
                                        />
                                    </Section>

                                    <button onClick={deleteActiveElement} className="w-full py-2 text-red-600 border border-red-200 rounded-[5px] hover:bg-red-50 text-sm font-semibold flex items-center justify-center gap-2">
                                        <Trash2 className="w-4 h-4" /> Excluir
                                    </button>
                                </>
                            )}
                        </div>
                    )}


                    {/* --- SECTION EDITING --- */}
                    {activeSelection.type === 'section' && activeSection && (
                        <div className="animate-in slide-in-from-left duration-200 flex flex-col h-full">



                            {/* TEAR 1: WIDGETS */}
                            {activeTab === 'widgets' && (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-3">
                                        <DraggableWidgetButton onClick={() => addBlock('text', 'title')} type="text" subtype="title" icon={Type} label="T�tulo" className="p-4 bg-white border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('text', 'subtitle')} type="text" subtype="subtitle" icon={AlignLeft} label="Texto" className="p-4 bg-white border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('image')} type="image" icon={Image} label="Imagem" className="p-4 bg-white border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('video')} type="video" icon={Video} label="V�deo" className="p-4 bg-white border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('button')} type="button" icon={MousePointerClick} label="Bot�o" className="p-4 bg-white border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('menu-widget')} type="menu-widget" icon={List} label="Menu" className="p-4 bg-white border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('container')} type="container" icon={Box} label="Container" className="col-span-1 p-3 bg-indigo-50 border border-indigo-100 rounded-[5px] hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('grid')} type="grid" icon={Columns} label="Grid 3x3" className="col-span-1 p-3 bg-fuchsia-50 border border-fuchsia-100 rounded-[5px] hover:border-fuchsia-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('grid-2col')} type="grid-2col" icon={Columns} label="Grid 2 Colunas" className="col-span-1 p-3 bg-teal-50 border border-teal-100 rounded-[5px] hover:border-teal-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('form-widget')} type="form-widget" icon={FileText} label="Formul�rio" className="col-span-1 p-3 bg-slate-50 border border-slate-200 rounded-[5px] hover:border-blue-500 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('post-grid')} type="post-grid" icon={Grid} label="Grid de Posts" className="col-span-1 p-3 bg-orange-50 border border-orange-100 rounded-[5px] hover:border-orange-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('product-grid')} type="product-grid" icon={ShoppingBag} label="Lista de Produtos" className="col-span-1 p-3 bg-blue-50 border border-blue-100 rounded-[5px] hover:border-blue-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />

                                        <DraggableWidgetButton onClick={() => addBlock('customer-auth')} type="customer-auth" icon={User} label="�rea do Cliente" className="col-span-1 p-3 bg-emerald-50 border border-emerald-100 rounded-[5px] hover:border-emerald-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-grab active:cursor-grabbing text-center" />
                                    </div>
                                </div>
                            )}

                            {/* TEAR 1.5: BLOG DYNAMIC WIDGETS (Only for Templates) */}
                            {activeTab === 'widgets' && templateType === 'single_post' && (
                                <div className="space-y-4 pt-4 border-t border-slate-200">
                                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Conte�do Din�mico (Blog)</h4>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button onClick={() => addBlock('dynamic-post-title')} className="p-3 bg-amber-50 border border-amber-100 rounded-[5px] hover:border-amber-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-pointer text-center">
                                            <Type className="w-5 h-5 text-amber-500 group-hover:text-amber-600" />
                                            <span className="text-xs font-semibold text-amber-900">T�tulo do Post</span>
                                        </button>
                                        <button onClick={() => addBlock('dynamic-post-content')} className="p-3 bg-amber-50 border border-amber-100 rounded-[5px] hover:border-amber-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-pointer text-center">
                                            <FileText className="w-5 h-5 text-amber-500 group-hover:text-amber-600" />
                                            <span className="text-xs font-semibold text-amber-900">Conte�do</span>
                                        </button>
                                        <button onClick={() => addBlock('dynamic-featured-image')} className="p-3 bg-amber-50 border border-amber-100 rounded-[5px] hover:border-amber-300 hover:shadow-sm transition-all flex flex-col items-center justify-center gap-2 group cursor-pointer text-center">
                                            <Image className="w-5 h-5 text-amber-500 group-hover:text-amber-600" />
                                            <span className="text-xs font-semibold text-amber-900">Imagem Destaque</span>
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* TEAR 3: PAGE SETTINGS */}
                            {activeTab === 'page' && (
                                <div className="space-y-8 animate-in fade-in duration-300">
                                    <Section title="Espaçamento Global" icon={<Layout className="w-4 h-4" />}>
                                        <SpacingControl
                                            label="Padding da P�gina"
                                            type="padding"
                                            values={{
                                                top: pageSettings?.paddingTop,
                                                right: pageSettings?.paddingRight,
                                                bottom: pageSettings?.paddingBottom,
                                                left: pageSettings?.paddingLeft
                                            }}
                                            onChange={(vals) => {
                                                if (vals.top !== undefined) updatePageSettings('paddingTop', vals.top);
                                                if (vals.right !== undefined) updatePageSettings('paddingRight', vals.right);
                                                if (vals.bottom !== undefined) updatePageSettings('paddingBottom', vals.bottom);
                                                if (vals.left !== undefined) updatePageSettings('paddingLeft', vals.left);
                                            }}
                                            viewMode={viewMode}
                                        />
                                        <div className="h-4"></div>
                                        <SpacingControl
                                            label="Margem da P�gina"
                                            type="margin"
                                            values={{
                                                top: pageSettings?.marginTop,
                                                right: pageSettings?.marginRight,
                                                bottom: pageSettings?.marginBottom,
                                                left: pageSettings?.marginLeft
                                            }}
                                            onChange={(vals) => {
                                                if (vals.top !== undefined) updatePageSettings('marginTop', vals.top);
                                                if (vals.right !== undefined) updatePageSettings('marginRight', vals.right);
                                                if (vals.bottom !== undefined) updatePageSettings('marginBottom', vals.bottom);
                                                if (vals.left !== undefined) updatePageSettings('marginLeft', vals.left);
                                            }}
                                            viewMode={viewMode}
                                        />
                                    </Section>

                                    <Section title="Plano de Fundo da P�gina" icon={<Image className="w-4 h-4" />}>
                                        <div className="space-y-4">
                                            <Select
                                                label="Tipo"
                                                value={pageSettings?.background?.type || 'color'}
                                                onChange={(e) => updatePageBackground('type', e.target.value)}
                                                options={[{ label: 'Cor Sólida', value: 'color' }, { label: 'Imagem', value: 'image' }, { label: 'Gradiente', value: 'gradient' }]}
                                                viewMode={viewMode}
                                            />
                                            {pageSettings?.background?.type === 'image' && (
                                                <>
                                                    <ImageInput
                                                        label="Imagem de Fundo"
                                                        value={pageSettings?.background?.imageUrl}
                                                        onChange={(val) => updatePageBackground('imageUrl', val)}
                                                        onPick={onPickImage}
                                                        viewMode={viewMode}
                                                    />
                                                    <Range
                                                        label="Opacidade da Sobreposi��o"
                                                        value={pageSettings?.background?.overlayOpacity || 0}
                                                        onChange={(e) => updatePageBackground('overlayOpacity', parseFloat(e.target.value))}
                                                        min={0} max={1} step={0.1}
                                                        viewMode={viewMode}
                                                    />
                                                </>
                                            )}
                                            {pageSettings?.background?.type === 'color' && (
                                                <ColorPicker
                                                    label="Cor de Fundo"
                                                    value={pageSettings?.background?.imageUrl || '#ffffff'}
                                                    onChange={(val) => updatePageBackground('imageUrl', val)}
                                                    viewMode={viewMode}
                                                />
                                            )}
                                            {pageSettings?.background?.type === 'gradient' && (
                                                <>
                                                    <Select
                                                        label="Dire��o"
                                                        value={pageSettings?.background?.gradientType || 'vertical'}
                                                        onChange={(e) => updatePageBackground('gradientType', e.target.value)}
                                                        options={[{ label: 'Vertical', value: 'vertical' }, { label: 'Horizontal', value: 'horizontal' }]}
                                                        viewMode={viewMode}
                                                    />
                                                    <ColorPicker
                                                        label="Cor Inicial"
                                                        value={pageSettings?.background?.gradientStartColor || '#ffffff'}
                                                        onChange={(val) => updatePageBackground('gradientStartColor', val)}
                                                        viewMode={viewMode}
                                                    />
                                                    <ColorPicker
                                                        label="Cor Final"
                                                        value={pageSettings?.background?.gradientEndColor || '#eeeeee'}
                                                        onChange={(val) => updatePageBackground('gradientEndColor', val)}
                                                        viewMode={viewMode}
                                                    />
                                                </>
                                            )}
                                        </div>
                                    </Section>

                                    <Section title="Efeitos Visuais" icon={<Sparkles className="w-4 h-4" />}>
                                        <Select
                                            label="Efeito"
                                            value={pageSettings?.effect || 'none'}
                                            onChange={(e) => updatePageSettings('effect', e.target.value)}
                                            options={[
                                                { label: 'Nenhum', value: 'none' },
                                                { label: 'Neve Caindo', value: 'snow' }
                                            ]}
                                            viewMode={viewMode}
                                        />
                                    </Section>
                                </div>
                            )}

                            {/* TEAR 2: SETTINGS */}
                            {activeTab === 'settings' && (
                                <div className="space-y-8 animate-in fade-in duration-300">
                                    <Section title="Configura��o" icon={<Settings className="w-4 h-4" />}>
                                        <Input label="T�tulo Interno" value={activeSection.title} onChange={e => updateSection('title', e.target.value)} />
                                    </Section>

                                    <Section title="Plano de Fundo" icon={<Image className="w-4 h-4" />}>
                                        <div className="space-y-4">
                                            <Select
                                                label="Tipo"
                                                value={activeSection.background.type}
                                                onChange={(e) => updateSectionBackground('type', e.target.value)}
                                                options={[{ label: 'Imagem', value: 'image' }, { label: 'Gradiente', value: 'gradient' }, { label: 'Cor Sólida', value: 'color' }]}
                                            />
                                            {activeSection.background.type === 'image' && (
                                                <>
                                                    <ImageInput label="URL da Imagem" value={activeSection.background.imageUrl} onChange={val => updateSectionBackground('imageUrl', val)} onPick={onPickImage} />
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <ColorPicker label="Cor Overlay" value={activeSection.background.overlayColor || '#000000'} onChange={val => updateSectionBackground('overlayColor', val)} />
                                                        <Range label="Opacidade" value={activeSection.background.overlayOpacity || 0} onChange={e => updateSectionBackground('overlayOpacity', parseFloat(e.target.value))} min={0} max={1} step={0.1} />
                                                    </div>
                                                    <label className="flex items-center gap-2 cursor-pointer pt-2">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={activeSection.background.fixed || false} 
                                                            onChange={e => updateSectionBackground('fixed', e.target.checked)} 
                                                            className="rounded-[5px] border-slate-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-slate-600">Efeito Parallax (Fixo)</span>
                                                    </label>
                                                </>
                                            )}
                                            {activeSection.background.type === 'color' && (
                                                <ColorPicker label="Cor" value={activeSection.background.imageUrl} onChange={val => updateSectionBackground('imageUrl', val)} />
                                            )}
                                            {activeSection.background.type === 'gradient' && (
                                                <>
                                                    <Select
                                                        label="Dire��o"
                                                        value={activeSection.background.gradientType}
                                                        onChange={(e) => updateSectionBackground('gradientType', e.target.value)}
                                                        options={[{ label: 'Horizontal', value: 'horizontal' }, { label: 'Vertical', value: 'vertical' }]}
                                                    />
                                                    <ColorPicker label="Cor Inicial" value={activeSection.background.gradientStartColor} onChange={val => updateSectionBackground('gradientStartColor', val)} />
                                                    <ColorPicker label="Cor Final" value={activeSection.background.gradientEndColor} onChange={val => updateSectionBackground('gradientEndColor', val)} />
                                                </>
                                            )}
                                        </div>
                                    </Section>

                                    <Section title="Layout (Conte�do)" icon={<Layout className="w-4 h-4" />}>
                                        <div className="space-y-6">

                                            {/* 1. Content Width */}
                                            <div className="space-y-4 pt-2 border-b border-slate-100 pb-4">
                                                <Select
                                                    label="Largura do Conte�do"
                                                    value={activeSection.layout.contentWidth || 'boxed'}
                                                    onChange={e => updateSectionLayout('contentWidth', e.target.value)}
                                                    options={[{ label: 'Encaixotado', value: 'boxed' }, { label: 'Largura Total', value: 'full' }]}
                                                />

                                                {(activeSection.layout.contentWidth === 'boxed' || !activeSection.layout.contentWidth) && (
                                                    <Range
                                                        label="Largura M�xima (px)"
                                                        value={parseInt((viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.maxWidth || '1140')}
                                                        onChange={e => {
                                                            const val = `${e.target.value}px`;
                                                            const newStyles = { maxWidth: val };
                                                            updateSectionStyles(newStyles);
                                                        }}
                                                        min={300}
                                                        max={1920}
                                                        step={10}
                                                    />
                                                )}
                                                <Range
                                                    label="Altura Mínima (px)"
                                                    value={parseInt((viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.minHeight || '0')}
                                                    onChange={e => {
                                                        const val = `${e.target.value}px`;
                                                        const newStyles = { minHeight: val };
                                                        updateSectionStyles(newStyles);
                                                    }}
                                                    min={0}
                                                    max={1000}
                                                    step={10}
                                                />
                                            </div>

                                            {/* 2. Flex Direction */}
                                            <div>
                                                <Label>Direção</Label>
                                                <div className="grid grid-cols-4 gap-1 mt-1 bg-slate-100 dark:bg-slate-900/50 p-1 rounded-[5px]">
                                                    {[
                                                        { val: 'row', icon: <ArrowRight className="w-4 h-4" />, label: 'Linha' },
                                                        { val: 'column', icon: <ArrowDown className="w-4 h-4" />, label: 'Coluna' },
                                                        { val: 'row-reverse', icon: <ArrowLeft className="w-4 h-4" />, label: 'Linha Inv.' },
                                                        { val: 'column-reverse', icon: <ArrowUp className="w-4 h-4" />, label: 'Col. Inv.' }
                                                    ].map(opt => {
                                                        const currentDir = (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.sectionStyles)?.flexDirection || 'column';
                                                        const isActive = currentDir === opt.val;
                                                        return (
                                                            <button
                                                                key={opt.val}
                                                                onClick={() => updateSectionFlex('flexDirection', opt.val)}
                                                                className={`p-1.5 rounded-[5px] flex items-center justify-center transition-all ${isActive ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                                title={opt.label}
                                                            >
                                                                {opt.icon}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* 3. Contextual Alignment Controls */}
                                            {(() => {
                                                const currentDir = (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.sectionStyles)?.flexDirection || 'column';
                                                const isColumn = currentDir.includes('column');

                                                // Justify Content (Main Axis)
                                                const justifyOptions = [
                                                    { val: 'flex-start', icon: isColumn ? <AlignVerticalJustifyStart className="w-4 h-4" /> : <AlignLeft className="w-4 h-4" />, label: 'Início' },
                                                    { val: 'center', icon: isColumn ? <AlignVerticalJustifyCenter className="w-4 h-4" /> : <AlignCenter className="w-4 h-4" />, label: 'Centro' },
                                                    { val: 'flex-end', icon: isColumn ? <AlignVerticalJustifyEnd className="w-4 h-4" /> : <AlignRight className="w-4 h-4" />, label: 'Fim' },
                                                    { val: 'space-between', icon: <AlignJustify className="w-4 h-4 rotate-90" />, label: 'Espaço Entre' },
                                                    { val: 'space-around', icon: <AlignJustify className="w-4 h-4" />, label: 'Espaço Ao Redor' },
                                                ];

                                                // Align Items (Cross Axis)
                                                const alignOptions = [
                                                    { val: 'flex-start', icon: isColumn ? <AlignLeft className="w-4 h-4" /> : <AlignVerticalJustifyStart className="w-4 h-4" />, label: 'Início' },
                                                    { val: 'center', icon: isColumn ? <AlignCenter className="w-4 h-4" /> : <AlignVerticalJustifyCenter className="w-4 h-4" />, label: 'Centro' },
                                                    { val: 'flex-end', icon: isColumn ? <AlignRight className="w-4 h-4" /> : <AlignVerticalJustifyEnd className="w-4 h-4" />, label: 'Fim' },
                                                    { val: 'stretch', icon: <Box className="w-4 h-4" />, label: 'Esticar' },
                                                ];

                                                return (
                                                    <>
                                                        <div>
                                                            <Label>Justificar Conteúdo ({isColumn ? 'Vertical' : 'Horizontal'})</Label>
                                                            <div className="flex gap-1 mt-1 bg-slate-100 dark:bg-slate-900/50 p-1 rounded-[5px] overflow-x-auto">
                                                                {justifyOptions.map(opt => {
                                                                    const currentJustify = (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.sectionStyles)?.justifyContent || 'flex-start';
                                                                    const isActive = currentJustify === opt.val;
                                                                    return (
                                                                        <button
                                                                            key={opt.val}
                                                                            onClick={() => updateSectionFlex('justifyContent', opt.val)}
                                                                            className={`flex-1 p-1.5 rounded-[5px] flex items-center justify-center transition-all ${isActive ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                                            title={opt.label}
                                                                        >
                                                                            {opt.icon}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>

                                                        <div>
                                                            <Label>Alinhar Itens ({isColumn ? 'Horizontal' : 'Vertical'})</Label>
                                                            <div className="flex gap-1 mt-1 bg-slate-100 dark:bg-slate-900/50 p-1 rounded-[5px]">
                                                                {alignOptions.map(opt => {
                                                                    const currentAlign = (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.sectionStyles)?.alignItems || 'stretch';
                                                                    const isActive = currentAlign === opt.val;
                                                                    return (
                                                                        <button
                                                                            key={opt.val}
                                                                            onClick={() => updateSectionFlex('alignItems', opt.val)}
                                                                            className={`flex-1 p-1.5 rounded-[5px] flex items-center justify-center transition-all ${isActive ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
                                                                            title={opt.label}
                                                                        >
                                                                            {opt.icon}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    </>
                                                );
                                            })()}

                                            {/* Gap Controls */}
                                            <div className="grid grid-cols-2 gap-3">
                                                <Input
                                                    type="number"
                                                    label="Gap Coluna (px)"
                                                    value={parseInt((viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.sectionStyles)?.columnGap?.replace('px', '') || '0')}
                                                    onChange={e => updateSectionFlex('columnGap', `${e.target.value}px`)}
                                                    suffix="px"
                                                    min="0"
                                                    viewMode={viewMode}
                                                />
                                                <Input
                                                    type="number"
                                                    label="Gap Linha (px)"
                                                    value={parseInt((viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.sectionStyles)?.rowGap?.replace('px', '') || '0')}
                                                    onChange={e => updateSectionFlex('rowGap', `${e.target.value}px`)}
                                                    suffix="px"
                                                    min="0"
                                                    viewMode={viewMode}
                                                />
                                            </div>
                                        </div>
                                    </Section>

                                    <Section title="Espa�amento" icon={<Layout className="w-4 h-4" />}>
                                        <SpacingControl
                                            label="Padding (em px)"
                                            type="padding"
                                            values={{
                                                top: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.paddingTop,
                                                right: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.paddingRight,
                                                bottom: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.paddingBottom,
                                                left: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.paddingLeft
                                            }}
                                            onChange={(vals) => {
                                                const newStyles = {};
                                                if (vals.top !== undefined) newStyles.paddingTop = vals.top;
                                                if (vals.right !== undefined) newStyles.paddingRight = vals.right;
                                                if (vals.bottom !== undefined) newStyles.paddingBottom = vals.bottom;
                                                if (vals.left !== undefined) newStyles.paddingLeft = vals.left;
                                                updateSectionStyles(newStyles);
                                            }}
                                            hideSuffix={true}
                                            viewMode={viewMode}
                                        />
                                        <div className="h-4"></div>
                                        <SpacingControl
                                            label="Margem (em px)"
                                            type="margin"
                                            values={{
                                                top: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.marginTop,
                                                right: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.marginRight,
                                                bottom: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.marginBottom,
                                                left: (viewMode === 'mobile' ? activeSection.mobileStyles : activeSection.styles)?.marginLeft
                                            }}
                                            onChange={(vals) => {
                                                const newStyles = {};
                                                if (vals.top !== undefined) newStyles.marginTop = vals.top;
                                                if (vals.right !== undefined) newStyles.marginRight = vals.right;
                                                if (vals.bottom !== undefined) newStyles.marginBottom = vals.bottom;
                                                if (vals.left !== undefined) newStyles.marginLeft = vals.left;
                                                updateSectionStyles(newStyles);
                                            }}
                                            hideSuffix={true}
                                            viewMode={viewMode}
                                        />
                                    </Section>

                                    <Section title="Visibilidade" icon={<Monitor className="w-4 h-4" />}>
                                        <VisibilityControl
                                            visibility={activeSection.visibility}
                                            onChange={updateSectionVisibility}
                                        />
                                    </Section>

                                    <Section title="Borda" icon={<Box className="w-4 h-4" />}>
                                        <BorderControl
                                            styles={viewMode === 'mobile' ? (activeSection.mobileStyles || {}) : activeSection.styles}
                                            onChange={updateSectionStyles}
                                            viewMode={viewMode}
                                        />
                                    </Section>

                                    <button onClick={deleteActiveElement} className="w-full py-2 text-red-600 border border-red-200 rounded-[5px] hover:bg-red-50 text-sm font-semibold">Excluir Se��o</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
        </ProjectColorsContext.Provider>
    );
};

export default EditorPanel;
