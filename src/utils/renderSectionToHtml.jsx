import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import SectionRenderer from '../components/SectionRenderer';
import { PublishModeContext } from '../context/PublishModeContext';

/**
 * Renders a single section to static HTML using the same React component
 * as the visual editor — guaranteeing pixel-perfect fidelity.
 *
 * Uses createRoot + flushSync on a detached container instead of
 * react-dom/server renderToStaticMarkup, to avoid interference with the
 * client React tree (which caused the editor to remount after publish).
 */
export const renderSectionToHtml = (section, context = {}) => {
    if (!section?.type) return '';
    const container = document.createElement('div');
    let html = '';
    try {
        const root = createRoot(container);
        flushSync(() => {
            root.render(
                <PublishModeContext.Provider value={true}>
                    <SectionRenderer
                        id={section.id}
                        type={section.type}
                        data={section.data}
                        style={section.style}
                        context={{
                            ...context,
                            previewMode: 'desktop',
                        }}
                        // No onClick → no editor-specific CSS (selection outlines, hover hints)
                    />
                </PublishModeContext.Provider>
            );
        });
        html = container.innerHTML;
        root.unmount();
    } catch (err) {
        console.error(`[renderSectionToHtml] section "${section.id}" (${section.type}):`, err);
        html = `<!-- render error in section ${section.id}: ${String(err.message).replace(/</g, '&lt;').replace(/>/g, '&gt;')} -->`;
    }
    return html;
};
