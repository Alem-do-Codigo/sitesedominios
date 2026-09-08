import React, { useRef, useState, useCallback, useMemo, useEffect, useId } from 'react';
import ReactQuill, { Quill } from 'react-quill-new';
import { createPortal } from 'react-dom';
import { X, Palette, Link2, AlignLeft, AlignCenter, AlignRight, AlignJustify } from 'lucide-react';
import 'react-quill-new/dist/quill.snow.css';
import { FONT_LIST, ensureGoogleFontsLoaded } from '../utils/fontList';

// Allow any pixel size as inline style
const Size = Quill.import('attributors/style/size');
Size.whitelist = null;
Quill.register(Size, true);

// Allow any font family as inline style (same idea as Size above) — the
// values applied here are the same tokens used everywhere else in the editor
// ("Primary"/"Secondary"/a real font name), resolved to a real font at
// render time via resolveFontTokens (src/utils/fontList.js).
const Font = Quill.import('attributors/style/font');
Font.whitelist = null;
Quill.register(Font, true);

// ── Reusable color picker popup ───────────────────────────────────────────────
const ColorSwatchButton = ({ color, onChange, presets = [], title = 'Cor do texto', renderTrigger }) => {
    const [showPopup, setShowPopup] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const btnRef = useRef(null);
    const popupRef = useRef(null);
    const nativeRef = useRef(null);

    useEffect(() => {
        const handleOutside = (e) => {
            if (
                popupRef.current && !popupRef.current.contains(e.target) &&
                btnRef.current && !btnRef.current.contains(e.target)
            ) setShowPopup(false);
        };
        if (showPopup) document.addEventListener('pointerdown', handleOutside);
        return () => document.removeEventListener('pointerdown', handleOutside);
    }, [showPopup]);

    const open = (e) => {
        e.preventDefault();
        const rect = btnRef.current.getBoundingClientRect();
        setCoords({ top: rect.bottom + 6, left: rect.left });
        setShowPopup((v) => !v);
    };

    const pick = (c) => { onChange(c); setShowPopup(false); };

    const openNative = (e) => {
        e.preventDefault();
        setShowPopup(false);
        setTimeout(() => nativeRef.current?.click(), 50);
    };

    const hasPresets = presets.some(Boolean);

    return (
        <>
            <button ref={btnRef} type="button" title={title} onMouseDown={open}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px', padding: '3px 5px', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: '5px', height: '28px', justifyContent: 'center' }}
            >
                {renderTrigger(color)}
            </button>

            <input ref={nativeRef} type="color"
                defaultValue={color?.startsWith('#') ? color : '#000000'}
                onChange={(e) => onChange(e.target.value)}
                style={{ position: 'fixed', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
            />

            {showPopup && createPortal(
                <div ref={popupRef} style={{ position: 'fixed', zIndex: 99999, top: coords.top, left: coords.left, background: 'var(--editor-bg-primary, #ffffff)', borderRadius: '5px', padding: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.3)', border: '1px solid var(--editor-border, #e2e8f0)', minWidth: '180px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--editor-text-secondary, #64748b)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>CORES DO PROJETO</span>
                        <button onMouseDown={(e) => { e.preventDefault(); setShowPopup(false); }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--editor-text-secondary, #64748b)', display: 'flex', alignItems: 'center', padding: '2px' }}>
                            <X size={14} />
                        </button>
                    </div>
                    {hasPresets && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                            {presets.filter(Boolean).map((c, i) => (
                                <div key={i} onMouseDown={(e) => { e.preventDefault(); pick(c); }}
                                    style={{ width: '32px', height: '32px', borderRadius: '50%', background: c, cursor: 'pointer', border: '2px solid transparent', transition: 'all 0.2s', flexShrink: 0 }}
                                    onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--primary-color, #3b82f6)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                                    onMouseOut={(e) => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.transform = 'scale(1)'; }}
                                />
                            ))}
                        </div>
                    )}
                    <button onMouseDown={openNative}
                        style={{ width: '100%', padding: '8px', fontSize: '12px', fontWeight: '700', background: 'var(--editor-bg-secondary, #f8fafc)', border: '1px solid var(--editor-border, #e2e8f0)', borderRadius: '5px', cursor: 'pointer', color: 'var(--editor-text-main, #1e293b)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                        <Palette size={14} /> PERSONALIZAR
                    </button>
                </div>,
                document.body
            )}
        </>
    );
};

// ── Custom link button ─────────────────────────────────────────────────────────
const LinkButton = ({ getEditor, lastRange }) => {
    const [showPopup, setShowPopup] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0 });
    const [url, setUrl] = useState('');
    const btnRef = useRef(null);
    const popupRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const handleOutside = (e) => {
            if (
                popupRef.current && !popupRef.current.contains(e.target) &&
                btnRef.current && !btnRef.current.contains(e.target)
            ) setShowPopup(false);
        };
        if (showPopup) document.addEventListener('pointerdown', handleOutside);
        return () => document.removeEventListener('pointerdown', handleOutside);
    }, [showPopup]);

    const open = (e) => {
        e.preventDefault();
        const rect = btnRef.current.getBoundingClientRect();
        setCoords({ top: rect.bottom + 6, left: rect.left });
        const quill = getEditor();
        const range = lastRange.current;
        if (quill && range) {
            const fmt = quill.getFormat(range.index, range.length);
            setUrl(fmt.link || '');
        } else {
            setUrl('');
        }
        setShowPopup((v) => !v);
        setTimeout(() => inputRef.current?.focus(), 60);
    };

    const applyLink = (e) => {
        e.preventDefault();
        const quill = getEditor();
        if (!quill) return;
        if (lastRange.current) {
            quill.setSelection(lastRange.current.index, lastRange.current.length, 'silent');
        }
        quill.format('link', url || false);
        setShowPopup(false);
    };

    const removeLink = (e) => {
        e.preventDefault();
        const quill = getEditor();
        if (!quill) return;
        if (lastRange.current) {
            quill.setSelection(lastRange.current.index, lastRange.current.length, 'silent');
        }
        quill.format('link', false);
        setShowPopup(false);
    };

    return (
        <>
            <button ref={btnRef} type="button" title="Inserir link" onMouseDown={open}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '26px', height: '26px', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: '5px', padding: 0 }}
            >
                <Link2 size={14} />
            </button>

            {showPopup && createPortal(
                <div ref={popupRef} style={{ position: 'fixed', zIndex: 99999, top: coords.top, left: coords.left, background: 'var(--editor-bg-primary, #ffffff)', borderRadius: '5px', padding: '14px', boxShadow: '0 10px 40px rgba(0,0,0,0.3)', border: '1px solid var(--editor-border, #e2e8f0)', minWidth: '260px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--editor-text-secondary, #64748b)', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '0.5px' }}>INSERIR LINK</div>
                    <input
                        ref={inputRef}
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') applyLink(e); if (e.key === 'Escape') setShowPopup(false); }}
                        placeholder="https://..."
                        style={{ width: '100%', padding: '8px 10px', fontSize: '13px', border: '1px solid var(--editor-border, #e2e8f0)', borderRadius: '5px', outline: 'none', background: 'var(--editor-bg-secondary, #f8fafc)', color: 'var(--editor-text-main, #1e293b)', boxSizing: 'border-box', marginBottom: '8px' }}
                    />
                    <div style={{ display: 'flex', gap: '6px' }}>
                        <button onMouseDown={applyLink}
                            style={{ flex: 1, padding: '7px', fontSize: '12px', fontWeight: '700', background: 'var(--primary-color, #3b82f6)', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                        >Aplicar</button>
                        {url && (
                            <button onMouseDown={removeLink}
                                style={{ padding: '7px 10px', fontSize: '12px', fontWeight: '700', background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '5px', cursor: 'pointer' }}
                            >Remover</button>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

// ── Main editor ──────────────────────────────────────────────────────────────
const RichTextEditor = ({ value, onChange, label, projectColors = [] }) => {
    const quillRef = useRef(null);
    const lastRange = useRef(null);
    const toolbarId = `rte-${useId().replace(/:/g, '')}`;

    const [textColor, setTextColor] = useState('#1e293b');
    const [bgColor, setBgColor] = useState('transparent');
    const [currentAlign, setCurrentAlign] = useState('');
    const [fontSize, setFontSize] = useState('16');
    const [fontFamily, setFontFamily] = useState('');
    const [htmlMode, setHtmlMode] = useState(false);

    useEffect(() => { ensureGoogleFontsLoaded(); }, []);

    const getEditor = () => quillRef.current?.getEditor();

    useEffect(() => {
        const root = getEditor()?.root;
        if (root) root.setAttribute('aria-label', label || 'Conteúdo de texto rico');
    }, [label, htmlMode]);

    const handleSelectionChange = useCallback((range) => {
        if (range) {
            lastRange.current = range;
            // react-quill's onChangeSelection hands us the "unprivileged" editor
            // wrapper, which doesn't expose getFormat — only the full Quill
            // instance (from quillRef.current.getEditor()) does.
            const quill = getEditor();
            if (!quill) return;
            const fmt = quill.getFormat(range);
            if (fmt.color && typeof fmt.color === 'string') setTextColor(fmt.color);
            if (fmt.background && typeof fmt.background === 'string') setBgColor(fmt.background);
            setCurrentAlign(fmt.align || '');
            if (fmt.size) setFontSize(fmt.size.replace('px', ''));
            else setFontSize('16');
            setFontFamily(typeof fmt.font === 'string' ? fmt.font : '');
        }
    }, []);

    const applyFormat = useCallback((type, val) => {
        const quill = getEditor();
        if (!quill) return;
        if (lastRange.current) {
            quill.setSelection(lastRange.current.index, lastRange.current.length, 'silent');
        }
        quill.format(type, val);
    }, []);

    const handleColorChange = useCallback((color) => {
        setTextColor(color);
        applyFormat('color', color);
    }, [applyFormat]);

    const handleBgChange = useCallback((color) => {
        setBgColor(color);
        applyFormat('background', color);
    }, [applyFormat]);

    const handleAlignChange = useCallback((align) => {
        setCurrentAlign(align);
        applyFormat('align', align || false);
    }, [applyFormat]);

    const handleSizeChange = useCallback((e) => {
        const val = e.target.value;
        setFontSize(val);
        applyFormat('size', val + 'px');
    }, [applyFormat]);

    const handleFontChange = useCallback((e) => {
        const val = e.target.value;
        setFontFamily(val);
        applyFormat('font', val || false);
    }, [applyFormat]);

    const modules = useMemo(() => ({
        toolbar: { container: `#${toolbarId}` }
    }), [toolbarId]);

    const formats = ['size', 'font', 'bold', 'italic', 'underline', 'strike', 'color', 'background', 'list', 'align', 'link'];

    const ALIGN_BUTTONS = [
        { value: '',        Icon: AlignLeft,    title: 'Alinhar à esquerda' },
        { value: 'center',  Icon: AlignCenter,  title: 'Centralizar' },
        { value: 'right',   Icon: AlignRight,   title: 'Alinhar à direita' },
        { value: 'justify', Icon: AlignJustify, title: 'Justificar' },
    ];

    const btnBase = { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '26px', height: '26px', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: '5px', padding: 0 };

    return (
        <div className="rte-wrapper">
            {label && (
                <span style={{ fontSize: '11px', fontWeight: '600', color: 'var(--editor-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block' }}>
                    {label}
                </span>
            )}

            <div className="rte-custom-toolbar ql-toolbar ql-snow" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '2px' }}>

                {/* Font family — mesmas opções dos títulos de seção (FONT_LIST) */}
                <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <select value={fontFamily} title="Fonte"
                        onMouseDown={() => { lastRange.current = getEditor()?.getSelection() || lastRange.current; }}
                        onChange={handleFontChange}
                        style={{ height: '26px', fontSize: '12px', border: '1px solid #ccc', borderRadius: '5px', padding: '0 4px', background: '#fff', color: '#1e293b', cursor: 'pointer', outline: 'none', maxWidth: '110px' }}
                    >
                        {FONT_LIST.map((f) => (
                            <option key={f.value} value={f.value}>{f.label}</option>
                        ))}
                    </select>
                </span>

                {/* Font size */}
                <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <select value={fontSize} title="Tamanho da fonte"
                        onMouseDown={() => { lastRange.current = getEditor()?.getSelection() || lastRange.current; }}
                        onChange={handleSizeChange}
                        style={{ height: '26px', fontSize: '12px', border: '1px solid #ccc', borderRadius: '5px', padding: '0 4px', background: '#fff', color: '#1e293b', cursor: 'pointer', outline: 'none', minWidth: '52px' }}
                    >
                        {['8','9','10','11','12','13','14','15','16','18','20','22','24','28','32','36','42','48','56','64','72','96'].map(s => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </span>

                {/* Text color */}
                <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <ColorSwatchButton color={textColor} onChange={handleColorChange} presets={projectColors} title="Cor do texto"
                        renderTrigger={(c) => (
                            <>
                                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--editor-text-main, #1e293b)', lineHeight: 1 }}>A</span>
                                <span style={{ width: '14px', height: '3px', borderRadius: '5px', background: c || '#1e293b', display: 'block', flexShrink: 0 }} />
                            </>
                        )}
                    />
                </span>

                {/* HTML mode toggle */}
                <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <button type="button" title={htmlMode ? 'Modo Visual' : 'Editar HTML'}
                        onMouseDown={(e) => { e.preventDefault(); setHtmlMode(v => !v); }}
                        style={{ width: 'auto', minWidth: '32px', whiteSpace: 'nowrap', padding: '0 4px', height: '26px', fontSize: '11px', fontWeight: '700', border: `1px solid ${htmlMode ? 'var(--primary-color, #3b82f6)' : '#ccc'}`, borderRadius: '5px', cursor: 'pointer', fontFamily: 'monospace', background: htmlMode ? 'var(--primary-color, #3b82f6)' : 'transparent', color: htmlMode ? '#fff' : 'inherit' }}
                    >&lt;/&gt;</button>
                </span>

                {/* Quill-managed: bold, italic, underline, strike */}
                <div id={toolbarId} style={{ display: htmlMode ? 'none' : 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '2px', border: 'none', background: 'none', padding: 0 }}>
                    <span className="ql-formats">
                        <button className="ql-bold" />
                        <button className="ql-italic" />
                        <button className="ql-underline" />
                        <button className="ql-strike" />
                    </span>
                    <span className="ql-formats">
                        <button className="ql-list" value="ordered" />
                        <button className="ql-list" value="bullet" />
                    </span>
                    <span className="ql-formats">
                        <button className="ql-clean" />
                    </span>
                </div>

                {/* Background color — custom (outside Quill) */}
                {!htmlMode && (
                    <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center' }}>
                        <ColorSwatchButton color={bgColor} onChange={handleBgChange} presets={projectColors} title="Cor de fundo do texto"
                            renderTrigger={(c) => (
                                <>
                                    <span style={{ fontSize: '13px', fontWeight: '700', lineHeight: 1, background: (!c || c === 'transparent') ? 'transparent' : c, color: 'var(--editor-text-main, #1e293b)', padding: '0 2px', borderRadius: '5px', border: '1px solid #ccc' }}>A</span>
                                </>
                            )}
                        />
                    </span>
                )}

                {/* Alignment — custom buttons (outside Quill to keep selection) */}
                {!htmlMode && (
                    <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center', gap: '1px' }}>
                        {ALIGN_BUTTONS.map((button) => (
                            <button key={button.value} type="button" title={button.title}
                                onMouseDown={(e) => { e.preventDefault(); handleAlignChange(button.value); }}
                                style={{ ...btnBase, color: currentAlign === button.value ? 'var(--primary-color, #3b82f6)' : 'var(--editor-text-main, #444)' }}
                            >
                                {React.createElement(button.Icon, { size: 14 })}
                            </button>
                        ))}
                    </span>
                )}

                {/* Link — custom (outside Quill to keep selection) */}
                {!htmlMode && (
                    <span className="ql-formats" style={{ display: 'inline-flex', alignItems: 'center' }}>
                        <LinkButton getEditor={getEditor} lastRange={lastRange} />
                    </span>
                )}
            </div>

            {/* Editor area */}
            <div className="rte-editor-area">
                {htmlMode ? (
                    <textarea
                        aria-label={label || 'Conteúdo de texto rico'}
                        value={value || ''}
                        onChange={(e) => onChange(e.target.value)}
                        spellCheck={false}
                        style={{ display: 'block', width: '100%', minHeight: '350px', fontFamily: 'monospace', fontSize: '13px', lineHeight: '1.6', padding: '12px', boxSizing: 'border-box', resize: 'vertical', border: '1px solid #e2e8f0', borderTop: 'none', borderRadius: '0 0 5px 5px', outline: 'none', background: '#0f172a', color: '#e2e8f0' }}
                    />
                ) : (
                    <ReactQuill
                        ref={quillRef}
                        theme="snow"
                        value={value || ''}
                        onChange={onChange}
                        onChangeSelection={handleSelectionChange}
                        modules={modules}
                        formats={formats}
                    />
                )}
            </div>

            <style>{`
                .rte-wrapper { display: flex; flex-direction: column; gap: 0; }
                .rte-custom-toolbar {
                    background: #f8fafc !important;
                    border: 1px solid #e2e8f0 !important;
                    border-radius: 8px 8px 0 0 !important;
                    padding: 6px 8px !important;
                }
                .dark .rte-custom-toolbar { background: #1e293b !important; border-color: #334155 !important; }
                .dark .rte-custom-toolbar .ql-stroke { stroke: #94a3b8; }
                .dark .rte-custom-toolbar .ql-fill { fill: #94a3b8; }
                .rte-editor-area .ql-container.ql-snow {
                    border: 1px solid #e2e8f0 !important;
                    border-top: none !important;
                    border-radius: 0 0 8px 8px !important;
                    font-family: inherit;
                }
                .dark .rte-editor-area .ql-container.ql-snow { border-color: #334155 !important; }
                .rte-editor-area .ql-editor {
                    min-height: 350px; max-height: 350px; overflow-y: auto;
                    font-size: 14px; line-height: 1.7; color: #1e293b;
                }
                .dark .rte-editor-area .ql-editor { color: #e2e8f0; background: #0f172a; }
                .dark .rte-editor-area .ql-editor.ql-blank::before { color: #64748b; }
                .rte-editor-area .ql-snow .ql-tooltip { display: none !important; }
            `}</style>
        </div>
    );
};

export default RichTextEditor;
