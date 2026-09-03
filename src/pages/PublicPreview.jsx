import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import LiveRenderer from '../components/LiveRenderer';
import LoadingSpinner from '../components/LoadingSpinner';
import { normalizeBankName } from '../utils/urlUtils';
import { useMediaPreviews } from '../hooks/useMediaPreviews';

const PublicPreview = () => {
    const { projectId, pageSlug } = useParams();
    useMediaPreviews(projectId);
    const [sections, setSections] = useState([]);
    const [settings, setSettings] = useState(null); // Page Settings
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [pageId, setPageId] = useState(null);

    const [menus, setMenus] = useState([]);
    const [posts, setPosts] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [selectedBancos, setSelectedBancos] = useState([]);
    const [mediaMetadata, setMediaMetadata] = useState({});

    useEffect(() => {
        if (projectId) {
            fetchPageData();
            fetchContextData();
        }
    }, [projectId, pageSlug]);

    const fetchContextData = async () => {
        try {
            const [menusRes, postsRes, templatesRes, catsRes, projRes] = await Promise.all([
                api.from('menus').select('*').eq('project_id', projectId),
                api.from('posts').select('*').eq('project_id', projectId),
                api.from('templates').select('*').eq('project_id', projectId),
                api.from('categories').select('*').eq('project_id', projectId),
                api.from('projects').select('user_id').eq('id', projectId).single()
            ]);

            if (menusRes.data) setMenus(menusRes.data);
            
            // Map categories to posts manually to avoid join errors
            if (postsRes.data) {
                const mappedPosts = postsRes.data.filter(post => post.status === 'published' && (!post.published_at || new Date(post.published_at) <= new Date())).map(post => ({
                    ...post,
                    categories: catsRes.data?.find(c => c.id === post.category_id) || null
                }));
                setPosts(mappedPosts);
            }
            
            if (templatesRes.data) setTemplates(templatesRes.data);

            if (projRes.data?.user_id) {
                const { data: icData } = await api
                    .from('intermediario_credito_data')
                    .select('mutuantes_vinculacao')
                    .eq('user_id', projRes.data.user_id)
                    .single();
                if (icData?.mutuantes_vinculacao) {
                    setSelectedBancos(icData.mutuantes_vinculacao.map(normalizeBankName));
                }
            }

            // Fetch media metadata
            try {
                const bucket = 'uploads';
                const { data: metaData, error: metaError } = await api.storage
                    .from(bucket)
                    .download(`${projectId}/media_metadata.json`);
                
                if (!metaError && metaData) {
                    const text = await metaData.text();
                    setMediaMetadata(JSON.parse(text || '{}'));
                }
            } catch (err) {
                console.error("Error loading media metadata in preview:", err);
            }
        } catch (err) {
            console.error('Error fetching context data:', err);
        }
    };

    const fetchPageData = async () => {
        try {
            setLoading(true);

            // Determine target slug (default to 'index' if not provided)
            let targetSlug = pageSlug || 'index';

            // Remove .html extension if present (for previewing internal links that simulate static export)
            if (targetSlug.endsWith('.html')) {
                targetSlug = targetSlug.replace('.html', '');
            }

            // Fetch page by Slug + Project ID
            const { data, error } = await api
                .from('pages')
                .select('*')
                .eq('project_id', projectId)
                .eq('slug', targetSlug)
                .single();

            if (error) throw error;

            if (data) {
                setPageId(data.id);
                if (data.content && Array.isArray(data.content)) {
                    setSections(data.content);
                    setSettings(null);
                } else if (data.content && data.content.sections) {
                    setSections(data.content.sections);
                    setSettings(data.content.settings || null);
                } else {
                    setSections([]); // Empty page
                }
            }

        } catch (err) {
            console.error('Error fetching preview data:', err);
            setError('Página não encontrada ou erro ao carregar.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <LoadingSpinner />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white text-slate-800">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">Ooops!</h1>
                    <p className="text-slate-500">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <LiveRenderer
            sections={sections}
            settings={settings}
            projectId={projectId}
            pageId={pageId}
            menus={menus}
            posts={posts}
            templates={templates}
            selectedBancos={selectedBancos}
            mediaMetadata={mediaMetadata}
        />
    );
};

export default PublicPreview;
