import React, { useState, useCallback } from 'react';
import { X, Wand2, Type, Image, Box, Terminal, Play, Upload } from 'lucide-react';
import JSZip from 'jszip';
import LoadingSpinner from './LoadingSpinner';
import { generateHTML } from '../utils/htmlGenerator';

const ImportAIModal = ({ isOpen, onClose, onImport }) => {
    const [code, setCode] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [preview, setPreview] = useState(null);
    const [isDragOver, setIsDragOver] = useState(false);

    if (!isOpen) return null;

    const handleFileUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsProcessing(true);
        try {
            if (file.name.endsWith('.zip')) {
                const zip = new JSZip();
                const contents = await zip.loadAsync(file);

                // Filter out directories and hidden files (optional)
                const allFiles = Object.keys(contents.files).filter(filename => !contents.files[filename].dir && !filename.includes('__MACOSX') && !filename.includes('.DS_Store'));

                // Scoring system to find the best entry point
                let bestFile = null;
                let maxScore = -1;

                const scoreFile = (filename) => {
                    let score = 0;
                    const name = filename.split('/').pop(); // Get basename

                    // High priority filenames
                    if (name === 'App.tsx' || name === 'App.jsx') score += 100;
                    else if (name === 'main.tsx' || name === 'main.jsx') score += 80;
                    else if (name === 'index.tsx' || name === 'index.jsx') score += 60;
                    else if (name === 'index.html') score += 10;
                    // Boost if in src folder
                    if (filename.includes('src/')) score += 5;
                    // Penalize if in node_modules or dist
                    if (filename.includes('node_modules/') || filename.includes('dist/') || filename.includes('build/')) score -= 100;

                    return score;
                };

                for (const filename of allFiles) {
                    const score = scoreFile(filename);
                    if (score > maxScore) {
                        maxScore = score;
                        bestFile = filename;
                    }
                }

                // Fallback: extensions
                if (!bestFile || maxScore <= 0) {
                    bestFile = allFiles.find(f => f.endsWith('.tsx') && !f.includes('d.ts')) ||
                        allFiles.find(f => f.endsWith('.jsx')) ||
                        allFiles.find(f => f.endsWith('.html'));
                }

                if (bestFile) {
                    // console.log('Found best file:', bestFile, 'Score:', maxScore); 
                    const content = await contents.files[bestFile].async('string');
                    setCode(content);
                } else {
                    alert('Nenhum arquivo de código relevante (App.jsx, index.html, etc) encontrado no ZIP.');
                }
            } else if (file.name.match(/\.(html|jsx|tsx|txt|js|ts)$/i)) {
                const text = await file.text();
                setCode(text);
            } else {
                alert('Formato de arquivo não suportado. Use ZIP, HTML, JSX ou TSX.');
            }
        } catch (error) {
            console.error('Error reading file:', error);
            alert('Erro ao ler arquivo.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            setIsProcessing(true);
            try {
                if (file.name.endsWith('.zip')) {
                    const zip = new JSZip();
                    const contents = await zip.loadAsync(file);
                    const allFiles = Object.keys(contents.files).filter(filename => !contents.files[filename].dir && !filename.includes('__MACOSX') && !filename.includes('.DS_Store'));

                    // Scoring system (duplicated for now, better to extract later but keeping it self-contained in tool call)
                    let bestFile = null;
                    let maxScore = -1;

                    const scoreFile = (filename) => {
                        let score = 0;
                        const name = filename.split('/').pop();

                        if (name === 'App.tsx' || name === 'App.jsx') score += 100;
                        else if (name === 'main.tsx' || name === 'main.jsx') score += 80;
                        else if (name === 'index.tsx' || name === 'index.jsx') score += 60;
                        else if (name === 'index.html') score += 10;

                        if (filename.includes('src/')) score += 5;
                        if (filename.includes('node_modules/') || filename.includes('dist/') || filename.includes('build/')) score -= 100;

                        return score;
                    };

                    for (const filename of allFiles) {
                        const score = scoreFile(filename);
                        if (score > maxScore) {
                            maxScore = score;
                            bestFile = filename;
                        }
                    }

                    if (!bestFile || maxScore <= 0) {
                        bestFile = allFiles.find(f => f.endsWith('.tsx') && !f.includes('d.ts')) ||
                            allFiles.find(f => f.endsWith('.jsx')) ||
                            allFiles.find(f => f.endsWith('.html'));
                    }

                    if (bestFile) {
                        const content = await contents.files[bestFile].async('string');
                        setCode(content);
                    } else {
                        alert('Nenhum arquivo de código relevante encontrado no ZIP.');
                    }
                } else if (file.name.match(/\.(html|jsx|tsx|txt|js|ts)$/i)) {
                    const text = await file.text();
                    setCode(text);
                }
            } catch (error) {
                console.error(error);
                alert('Erro ao processar arquivo solto.');
            } finally {
                setIsProcessing(false);
            }
        }
    };

    const parseHTML = (htmlString) => {
        // Pre-process to protect CamelCase tags from being lowercased by DOMParser if possible
        // DOMParser 'text/html' always lowercases tags. 
        // We can't easily prevent this without using XML mode, but XML mode fails on void tags (e.g. <br>, <img src=...>) if they aren't self-closed.
        // Let's stick to HTML parser but handle the lowercase result.

        // Actually, for React components <Navbar /> -> HTML parser sees <navbar></navbar>.
        // That's fine, we just need to detect it.
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');
        return doc.body;
    };

    const convertNodeToBlock = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const text = node.textContent.trim();
            if (!text) return null;
            // Text nodes directly inside a container often need a wrapper, 
            // but for simplicity we convert orphaned text to a basic span-like block
            // or we might skip them if we handle element nodes properly.
            // Let's focus on Element nodes primarily.
            return null;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return null;

        const tagName = node.tagName.toLowerCase();
        const styles = window.getComputedStyle(node);
        // Note: getComputedStyle only works for elements in the DOM. 
        // For parsed detached nodes, we must parse the 'style' attribute manually.
        const styleAttr = node.getAttribute('style') || '';
        const inlineStyles = styleAttr.split(';').reduce((acc, style) => {
            const [key, value] = style.split(':');
            if (key && value) {
                // Convert kebab-case to camelCase
                const camelKey = key.trim().replace(/-([a-z])/g, g => g[1].toUpperCase());
                acc[camelKey] = value.trim();

                // Map common CSS to our internal styles
                if (key.trim() === 'background-color') acc.backgroundColor = value.trim();
                if (key.trim() === 'color') acc.color = value.trim();
                if (key.trim() === 'font-size') acc.fontSize = value.trim();
                if (key.trim() === 'font-weight') acc.fontWeight = value.trim();
                if (key.trim() === 'text-align') acc.textAlign = value.trim();
                if (key.trim() === 'margin') acc.margin = value.trim();
                if (key.trim() === 'padding') acc.padding = value.trim();
                if (key.trim() === 'border-radius') acc.borderRadius = value.trim();
            }
            return acc;
        }, {});

        // Clean up common React props if user pasted JSX
        // (DOMParser treats className as an attribute in XML mode, but in HTML mode it expects class.
        // If user pastes <div className="...">, DOMParser might see className as a custom attribute.
        // We aren't using the class for styling usually in this builder (inline styles preferred for AI), so we skip class parsing for now unless strictly needed.)

        const id = Math.random().toString(36).substr(2, 9);
        const className = node.getAttribute('class') || node.getAttribute('className') || '';

        const commonBlockProps = {
            id,
            className,
            styles: { ...inlineStyles },
            mobileStyles: {},
            visibility: { desktop: true, mobile: true }
        };

        // --- Container Mappings ---
        const containerTags = ['div', 'section', 'article', 'main', 'header', 'footer', 'nav', 'aside', 'form', 'ul', 'ol', 'li'];

        // Check if it's a known container or a likely React Component (custom tag)
        const isContainer = containerTags.includes(tagName);
        // Custom tags often don't have standard HTML names. treating them as containers allows us to at least render their layout presence if user converts them later or imports individually.
        // We exclude specific void tags or text tags handled below.

        if (isContainer || (!['p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'button', 'img', 'input', 'label'].includes(tagName))) {
            const children = Array.from(node.childNodes)
                .map(convertNodeToBlock)
                .filter(Boolean);

            const display = inlineStyles.display;

            // If it's a custom component (e.g. <Navbar />), it might be empty in this file but have children in React. 
            // We'll mark it visually.
            const isCustomComponent = !containerTags.includes(tagName) && tagName.includes('-'); // Web component or just unknown? 
            // React components count as 'unknown' native tags usually. 

            // If it has no children and is a custom tag, give it some placeholder content/style
            let customStyles = {};
            if (children.length === 0 && !isContainer) {
                customStyles = {
                    minHeight: '50px',
                    border: '1px dashed #cbd5e1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#f8fafc',
                    color: '#64748b',
                    fontSize: '12px'
                };
            }

            return {
                type: 'container',
                ...commonBlockProps,
                // Add a label prop if we supported it, or put it in styles/metadata? 
                // We don't have a 'label' field in block schema easily visible, but we can use accessible label or just content if we changed type.
                // For now, let's just make it a container.
                styles: {
                    ...commonBlockProps.styles,
                    display: 'flex',
                    flexDirection: inlineStyles.flexDirection || 'column',
                    alignItems: inlineStyles.alignItems || 'stretch',
                    justifyContent: inlineStyles.justifyContent || 'flex-start',
                    gap: inlineStyles.gap || '0px',
                    paddingTop: inlineStyles.paddingTop || inlineStyles.padding || '0px',
                    paddingRight: inlineStyles.paddingRight || inlineStyles.padding || '0px',
                    paddingBottom: inlineStyles.paddingBottom || inlineStyles.padding || '0px',
                    paddingLeft: inlineStyles.paddingLeft || inlineStyles.padding || '0px',
                    // Apply placeholder styles
                    ...customStyles
                },
                children: children.length === 0 && !isContainer ? [
                    {
                        type: 'text',
                        subtype: 'paragraph',
                        id: Math.random().toString(36).substr(2, 9),
                        content: `Componente: <${node.tagName.toLowerCase()}>`,
                        styles: { fontSize: '12px', color: '#94a3b8', textAlign: 'center' },
                        visibility: { desktop: true, mobile: true },
                        mobileStyles: {}
                    }
                ] : children
            };
        }

        // --- Text Mappings ---
        if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'strong', 'em', 'small', 'li', 'a', 'label'].includes(tagName)) {
            // Treat specific text tags
            let subtype = 'text';
            if (['h1', 'h2', 'h3'].includes(tagName)) subtype = 'title';
            if (['p'].includes(tagName)) subtype = 'paragraph'; // or 'subtitle' in our builder terms logic

            // If it's an anchor, we might want a button or just a text link. 
            // For now, let's treat simple <a> as text with href, but our builder handles 'button' blocks for links often.
            // If it has button-like styles (padding, bg color), treat as button.
            if (tagName === 'a' && (inlineStyles.backgroundColor || inlineStyles.border)) {
                return {
                    type: 'button',
                    ...commonBlockProps,
                    content: node.textContent.trim(),
                    actionUrl: node.getAttribute('href') || '#',
                    styles: {
                        ...commonBlockProps.styles,
                        backgroundColor: inlineStyles.backgroundColor || '#2563EB',
                        color: inlineStyles.color || '#ffffff',
                        padding: inlineStyles.padding || '10px 20px',
                        borderRadius: inlineStyles.borderRadius || '8px',
                    }
                };
            } else if (tagName === 'button') {
                return {
                    type: 'button',
                    ...commonBlockProps,
                    content: node.textContent.trim(),
                    actionUrl: '#',
                    styles: {
                        ...commonBlockProps.styles,
                        backgroundColor: inlineStyles.backgroundColor || '#2563EB',
                        color: inlineStyles.color || '#ffffff',
                        padding: inlineStyles.padding || '10px 20px',
                        borderRadius: inlineStyles.borderRadius || '8px',
                    }
                };
            }

            return {
                type: 'text',
                subtype,
                ...commonBlockProps,
                content: node.textContent.trim() || 'Texto',
                styles: {
                    ...commonBlockProps.styles,
                    // Map tag defaults if no inline style
                    fontSize: inlineStyles.fontSize || (tagName === 'h1' ? '32px' : tagName === 'h2' ? '24px' : '16px'),
                    fontWeight: inlineStyles.fontWeight || (tagName.startsWith('h') ? '700' : '400'),
                    color: inlineStyles.color || '#1e293b',
                    textAlign: inlineStyles.textAlign || 'left',
                }
            };
        }

        // --- Image Mappings ---
        if (tagName === 'img') {
            return {
                type: 'image',
                ...commonBlockProps,
                content: node.getAttribute('src') || '',
                styles: {
                    ...commonBlockProps.styles,
                    width: inlineStyles.width || '100%',
                    height: inlineStyles.height || 'auto',
                    objectFit: inlineStyles.objectFit || 'cover',
                    borderRadius: inlineStyles.borderRadius || '0px',
                }
            };
        }

        return null;
    };

    // Note: React files usually have return (...), we might need to regex extract the return statement if it's a full component file.
    // But let's first see if the user content is pure JSX or a full file.
    // If it's a full file with imports, we ideally want to extract what's inside the main function's return.

    const extractJSXFromComponent = (code) => {
        // Simple heuristic to find the return (...) of the component
        // This is very basic and fragile, but handles simple AI exports
        const returnMatch = code.match(/return\s*\(\s*([\s\S]*?)\s*\);/);
        if (returnMatch && returnMatch[1]) {
            return returnMatch[1];
        }
        // Fallback: checks for return <...
        const simpleReturn = code.match(/return\s+(<[\s\S]*)/);
        if (simpleReturn && simpleReturn[1]) {
            // Try to balance it? Hard without parser.
            // Let's assume the user code might be just the JSX part or use the logic as is.
            // If parseHTML fails on full JS file, we might need this.
        }
        return code;
    };

    const handleProcess = () => {
        if (!code.trim()) return;
        setIsProcessing(true);
        try {
            // Pre-process: If it looks like a full React component file, try to extract JSX
            let processedCode = code;
            if (code.includes('import React') || code.includes('export default')) {
                const extracted = extractJSXFromComponent(code);
                if (extracted !== code) {
                    // console.log("Extracted JSX from component");
                    processedCode = extracted;
                }
            }

            // 1. Basic cleaning for JSX-to-HTML friendly format
            let cleanCode = processedCode
                .replace(/className=/g, 'class=')
                .replace(/style={{([^}]+)}}/g, (match, styleContent) => {
                    return `style="${styleContent.replace(/,/g, ';').replace(/'/g, '').replace(/"/g, '')}"`;
                });

            // 2. Wrap in a root if multiple top-level elements
            if (!cleanCode.trim().startsWith('<')) {
                // Might be just text or weird format
            }

            const rootNode = parseHTML(cleanCode);

            // 3. Convert children to sections/blocks
            const newSections = [];

            // We need to decide if the root elements are Sections or Blocks inside a Section.
            // Strategy: Create one wrapper section and put everything inside.

            const rootChildren = Array.from(rootNode.childNodes);
            // Filter out script tags and style tags if they appear as blocks (though convertNodeToBlock handles mapping)
            const generatedBlocks = rootChildren.map(convertNodeToBlock).filter(Boolean);

            if (generatedBlocks.length > 0) {
                const newSection = {
                    id: `section_${Math.random().toString(36).substr(2, 9)}`,
                    title: 'Importado da IA',
                    background: {
                        type: 'color',
                        imageUrl: '#ffffff',
                        overlayOpacity: 0
                    },
                    layout: {
                        align: 'center',
                        imagePosition: 'none',
                        contentWidth: 'default'
                    },
                    styles: {
                        paddingTop: '80px',
                        paddingBottom: '80px',
                        gap: '20px'
                    },
                    blocks: generatedBlocks,
                    visibility: { desktop: true, mobile: true }
                };
                newSections.push(newSection);
                setPreview(newSections);
            } else {
                // If we failed to find blocks (maybe because it's a full doc with body?), try identifying body
                if (rootNode.tagName === 'BODY') {
                    // logic already handles body children if parseHTML returns body
                }

                // If generatedBlocks is empty, and we had code, maybe it failed to map tags?
                if (code.length > 0) {
                    alert('Não foi possível identificar elementos compatíveis (div, p, h1, etc).');
                }
            }

        } catch (error) {
            console.error('Import Error:', error);
            alert('Erro ao processar o código.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleConfirmImport = () => {
        if (preview) {
            onImport(preview);
            onClose();
            setCode('');
            setPreview(null);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in duration-200 border border-transparent dark:border-slate-700">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-[5px]">
                            < Wand2 className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 dark:text-white">Importar com IA</h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Cole o código ou arraste um ZIP do Google Gemini/ChatGPT</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Input Side */}
                    <div className="flex-1 flex flex-col border-r border-slate-100 dark:border-slate-700 p-4 bg-slate-900">
                        <div className="flex items-center gap-2 mb-2 text-slate-400 dark:text-slate-500 text-xs uppercase tracking-wider font-semibold">
                            <Terminal className="w-4 h-4" />
                            Código HTML / React
                        </div>
                        <div
                            className={`border-2 border-dashed rounded-[5px] p-4 mb-4 text-center transition-colors ${isDragOver ? 'border-purple-500 bg-purple-500/10' : 'border-slate-700 hover:border-slate-600'}`}
                            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                            onDragLeave={() => setIsDragOver(false)}
                            onDrop={handleDrop}
                        >
                            <input
                                type="file"
                                id="file-upload"
                                className="hidden"
                                accept=".zip,.html,.jsx,.tsx,.txt,.js"
                                onChange={handleFileUpload}
                            />
                            <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center gap-2">
                                <Upload className="w-8 h-8 text-slate-500" />
                                <span className="text-sm text-slate-400">
                                    Arraste um <strong>ZIP</strong> ou clique para upload
                                </span>
                                <span className="text-xs text-slate-600">Suporta ZIP, HTML, JSX, TSX</span>
                            </label>
                        </div>

                        <textarea
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            placeholder="Ou cole o código aqui..."
                            className="flex-1 w-full bg-slate-800 text-slate-300 font-mono text-sm p-4 rounded-[5px] outline-none focus:ring-1 focus:ring-purple-500 resize-none border border-slate-700"
                            spellCheck={false}
                        />
                        <div className="mt-4 flex justify-end">
                            <button
                                onClick={handleProcess}
                                disabled={!code.trim() || isProcessing}
                                className="px-4 py-2 bg-purple-600 text-white rounded-[5px] font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all shadow-lg shadow-purple-900/20"
                            >
                                {isProcessing ? <LoadingSpinner size="sm" /> : <Play className="w-4 h-4" />}
                                Processar Código
                            </button>
                        </div>
                    </div>

                    {/* Preview Side */}
                    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-900/30 p-4 overflow-y-auto">
                        <div className="flex items-center gap-2 mb-4 text-slate-400 dark:text-slate-500 text-xs uppercase tracking-wider font-semibold">
                            <Box className="w-4 h-4" />
                            Pré-visualização da Estrutura
                        </div>

                        {preview ? (
                            <div className="space-y-4">
                                {preview.map((section, idx) => (
                                    <div key={idx} className="border border-slate-200 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-800/50 p-4 shadow-sm">
                                        <div className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">Seção {idx + 1}</div>
                                        <div className="space-y-2">
                                            {section.blocks.map((block, bIdx) => (
                                                <div key={bIdx} className="flex items-center gap-3 p-2 bg-slate-50 dark:bg-slate-900/50 rounded-[5px] border border-slate-100 dark:border-slate-700/50">
                                                    {block.type === 'text' && <Type className="w-4 h-4 text-blue-400 dark:text-blue-500" />}
                                                    {block.type === 'image' && <Image className="w-4 h-4 text-green-400 dark:text-green-500" />}
                                                    {block.type === 'button' && <Box className="w-4 h-4 text-orange-400 dark:text-orange-500" />}
                                                    {block.type === 'container' && <Box className="w-4 h-4 text-purple-400 dark:text-purple-500" />}
                                                    <span className="text-sm text-slate-600 dark:text-slate-300 truncate flex-1">
                                                        {block.type.toUpperCase()}
                                                        {block.content && ` - ${block.content.substring(0, 30)}...`}
                                                        {block.type === 'container' && ` (${block.children?.length || 0} items)`}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                                <Box className="w-12 h-12 mb-2 opacity-20" />
                                <p className="text-sm">Aguardando código...</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-slate-100 dark:border-slate-700 p-4 bg-white dark:bg-slate-800 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[5px] font-medium transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleConfirmImport}
                        disabled={!preview}
                        className="px-6 py-2 bg-green-600 text-white rounded-[5px] font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-green-600/20 transition-all"
                    >
                        <Box className="w-4 h-4" />
                        Confirmar Importação
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImportAIModal;
