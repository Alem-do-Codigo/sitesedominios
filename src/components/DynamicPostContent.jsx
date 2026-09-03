import React from 'react';
import { sanitizePanelHtml } from '../utils/sanitizePanelHtml';

const DynamicPostContent = ({ block, post }) => {
    const {
        textAlign = 'left',
        fontSize = '16px',
        color = '#475569',
        fontFamily = 'inherit',
        lineHeight = '1.6'
    } = block.styles || {};

    const content = post ? (typeof post.content === 'string' ? post.content : 'Conteúdo dinâmico...') : `
        <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
        <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
    `;

    return (
        <div
            className="prose prose-slate max-w-none"
            style={{ textAlign, fontSize, color, fontFamily, lineHeight }}
            dangerouslySetInnerHTML={{ __html: sanitizePanelHtml(content) }}
        />
    );
};

export default DynamicPostContent;
