import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { normalizeImageUrl } from '../utils/urlUtils';

const DynamicFeaturedImage = ({ block, post }) => {
    const {
        borderRadius = '0px',
        height = '400px',
        objectFit = 'cover'
    } = block.styles || {};

    const src = post?.thumbnail_url || null;

    if (!src && !post) {
        // Editor Placeholder
        return (
            <div
                className="w-full bg-slate-200 flex items-center justify-center text-slate-400"
                style={{ height, borderRadius }}
            >
                <div className="flex flex-col items-center gap-2">
                    <ImageIcon className="w-12 h-12" />
                    <span className="text-sm font-medium">Imagem Destacada</span>
                </div>
            </div>
        );
    }

    if (!src) return null; // Post without image

    return (
        <img
            src={normalizeImageUrl(src)}
            alt={post?.title || 'Featured Image'}
            className="w-full h-full block"
            style={{ height, borderRadius, objectFit }}
        />
    );
};

export default DynamicFeaturedImage;
