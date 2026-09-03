import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Calendar, User, ChevronRight, Loader } from 'lucide-react';
import { normalizeImageUrl } from '../utils/urlUtils';

const PostGrid = ({ block, projectId, viewMode = 'desktop' }) => {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);

    const {
        columns = 3,
        showImage = true,
        showCategory = false,
        showExcerpt = true,
        showDate = true,
        buttonText = 'Ler mais',
        limit = 6
    } = block.content || {};

    const styles = (viewMode === 'mobile' && block.mobileStyles) ? { ...block.styles, ...block.mobileStyles } : (block.styles || {});

    // Destructure styling props with defaults
    const {
        gridColumnGap = '24px',
        gridRowGap = '24px',
        gridTextAlign = 'left',

        cardBgColor = '#ffffff',
        // cardBgColorHover, 
        cardPaddingTop = '24px', cardPaddingRight = '24px', cardPaddingBottom = '24px', cardPaddingLeft = '24px',
        cardBorderWidth = '1px', cardBorderColor = '#e2e8f0', cardBorderStyle = 'solid', cardBorderRadius = '12px',
        cardShadow = 'none',

        imageRadius = '0px',
        imageMb = '0px',

        titleFontFamily, titleFontSize, titleFontWeight, titleLineHeight, titleTransform, titleLetterSpacing, titleColor = '#1e293b', titleMb = '12px',

        excerptFontFamily, excerptFontSize, excerptFontWeight, excerptLineHeight, excerptLetterSpacing, excerptColor = '#475569', excerptMb = '16px',

        metaFontSize, metaFontWeight, metaColor = '#64748b', metaMb = '8px',

        btnFontSize, btnFontWeight, btnColor = '#2563EB'
    } = styles;

    useEffect(() => {
        if (projectId) fetchPosts();
    }, [projectId]);

    const fetchPosts = async () => {
        const { data, error } = await api
            .from('posts')
            .select(`
                *,
                categories ( name, color, slug )
            `)
            .eq('project_id', projectId)
            .eq('status', 'published')
            .order('created_at', { ascending: false })
            .limit(limit);

        if (!error && data) {
            const now = Date.now();
            setPosts(data.filter(post => !post.published_at || new Date(post.published_at).getTime() <= now));
        }
        setLoading(false);
    };

    if (loading) return <div className="p-8 text-center text-slate-400">Carregando posts...</div>;

    if (posts.length === 0) {
        return (
            <div className="p-8 border border-dashed text-center text-slate-400 rounded-lg bg-slate-50">
                <span>Nenhum post publicado encontrado.</span>
            </div>
        );
    }

    return (
        <div
            className="grid"
            style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                columnGap: gridColumnGap,
                rowGap: gridRowGap
            }}
        >
            {posts.map(post => (
                <div
                    key={post.id}
                    className="group flex flex-col h-full overflow-hidden transition-all duration-300 relative"
                    style={{
                        backgroundColor: cardBgColor,
                        paddingTop: cardPaddingTop,
                        paddingRight: cardPaddingRight,
                        paddingBottom: cardPaddingBottom,
                        paddingLeft: cardPaddingLeft,
                        borderWidth: cardBorderWidth,
                        borderColor: cardBorderColor,
                        borderStyle: cardBorderStyle,
                        borderRadius: cardBorderRadius,
                        boxShadow: cardShadow,
                        textAlign: gridTextAlign
                    }}
                >
                    {showImage && (
                        <div
                            className="overflow-hidden relative bg-slate-100"
                            style={{
                                marginBottom: imageMb,
                                borderRadius: imageRadius,
                                height: 'auto',
                                aspectRatio: '16/9'
                            }}
                        >
                            {post.thumbnail_url ? (
                                <img src={normalizeImageUrl(post.thumbnail_url)} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                    <ImageIcon className="w-8 h-8" />
                                </div>
                            )}

                            {/* Category Badge Over Image */}
                            {showCategory && post.categories && (
                                <span
                                    className="absolute top-4 left-4 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full text-white shadow-sm z-10"
                                    style={{ backgroundColor: post.categories.color }}
                                >
                                    {post.categories.name}
                                </span>
                            )}
                        </div>
                    )}

                    <div className="flex-1 flex flex-col">

                        {showDate && (
                            <div
                                style={{
                                    fontSize: metaFontSize,
                                    fontWeight: metaFontWeight,
                                    color: metaColor,
                                    marginBottom: metaMb
                                }}
                            >
                                {new Date(post.published_at || post.created_at).toLocaleDateString()}
                            </div>
                        )}

                        <h3
                            className="group-hover:text-blue-600 transition-colors"
                            style={{
                                fontFamily: titleFontFamily,
                                fontSize: titleFontSize,
                                fontWeight: titleFontWeight,
                                lineHeight: titleLineHeight,
                                textTransform: titleTransform,
                                letterSpacing: titleLetterSpacing,
                                color: titleColor,
                                marginBottom: titleMb,
                                marginTop: 0
                            }}
                        >
                            {post.title}
                        </h3>

                        {showExcerpt && post.excerpt && (
                            <p
                                className="line-clamp-3"
                                style={{
                                    fontFamily: excerptFontFamily,
                                    fontSize: excerptFontSize,
                                    fontWeight: excerptFontWeight,
                                    lineHeight: excerptLineHeight,
                                    letterSpacing: excerptLetterSpacing,
                                    color: excerptColor,
                                    marginBottom: excerptMb
                                }}
                            >
                                {post.excerpt}
                            </p>
                        )}

                        <div className="mt-auto">
                            <a
                                href={`/${post.slug}`}
                                className="inline-flex items-center gap-2 transition-all hover:gap-3"
                                style={{
                                    fontSize: btnFontSize,
                                    fontWeight: btnFontWeight,
                                    color: btnColor
                                }}
                            >
                                {buttonText} <ArrowRight className="w-4 h-4" />
                            </a>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default PostGrid;
