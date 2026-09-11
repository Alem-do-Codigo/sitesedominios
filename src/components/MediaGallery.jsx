import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { UploadCloud, Image as ImageIcon, X, Video } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';
import LoadingSpinner from './LoadingSpinner';
import { durableMediaPath, registerMediaPreview, validateMediaUploads } from '../utils/mediaRefs';

const MediaGallery = ({ 
    projectId, 
    onSelect, 
    selectMode = false, 
    initialFolder = 'site', 
    gridCols = 'grid-cols-2 md:grid-cols-4 lg:grid-cols-5',
    mediaMetadata: externalMetadata,
    onMetadataChange: externalSetMetadata,
    acceptedMimeTypes,
}) => {
    const [images, setImages] = useState([]);
    const [localMetadata, setLocalMetadata] = useState({});
    const [selectedImageDetails, setSelectedImageDetails] = useState(null);

    const mediaMetadata = externalMetadata || localMetadata;
    const setMediaMetadata = externalSetMetadata || setLocalMetadata;
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const currentFolder = initialFolder;
    const [confirmation, setConfirmation] = useState({ isOpen: false, fileName: null });
    const [deleting, setDeleting] = useState(false);
    const [visibleCount, setVisibleCount] = useState(20);
    const fileInputRef = useRef(null);
    const bucket = 'uploads';
    const isFetching = useRef(false);
    const lastFetchRef = useRef('');

    const fetchMetadata = React.useCallback(async () => {
        try {
            const { data, error } = await api.storage
                .from(bucket)
                .download(`${projectId}/media_metadata.json`);
            
            if (error) {
                if (error.message.includes('Object not found') || error.status === 404) {
                    setMediaMetadata({});
                } else {
                    throw error;
                }
            } else {
                const text = await data.text();
                setMediaMetadata(JSON.parse(text || '{}'));
            }
        } catch (err) {
            console.error('Error fetching media metadata:', err);
        }
    }, [bucket, projectId, setMediaMetadata]);

    const saveMetadata = async (updatedMetadata) => {
        try {
            const blob = new Blob([JSON.stringify(updatedMetadata, null, 2)], { type: 'application/json' });
            const filePath = `${projectId}/media_metadata.json`;
            
            const { error } = await api.storage
                .from(bucket)
                .upload(filePath, blob, { upsert: true });

            if (error) throw error;
            setMediaMetadata(updatedMetadata);
        } catch (err) {
            console.error('Error saving media metadata:', err);
            alert('Erro ao salvar metadados de SEO: ' + err.message);
        }
    };

    const handleSaveImageMetadata = async (fileName, fileData) => {
        const updated = {
            ...mediaMetadata,
            [fileName]: fileData
        };
        await saveMetadata(updated);
        setSelectedImageDetails(null);
    };

    useEffect(() => {
        if (projectId && !externalMetadata) {
            fetchMetadata();
        }
    }, [projectId, externalMetadata, fetchMetadata]);

    const fetchImages = React.useCallback(async (force = false) => {
        // Prevent duplicate calls for the same params
        const fetchKey = `${projectId}-${currentFolder}`;
        if (isFetching.current || (!force && images.length > 0 && lastFetchRef.current === fetchKey)) {
            return;
        }
        
        try {
            isFetching.current = true;
            setLoading(true);
            lastFetchRef.current = fetchKey;

            const { data, error } = await api
                .from('media')
                .select('id,name,file_path,mime_type,size,created_at')
                .eq('project_id', projectId)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const prefix = currentFolder ? `${projectId}/${currentFolder}/` : `${projectId}/`;
            const filteredData = (data || []).filter((item) => item.file_path.startsWith(prefix)
                && (!acceptedMimeTypes || acceptedMimeTypes.includes(String(item.mime_type || '').toLowerCase())));
            const withPreviews = await Promise.all(filteredData.map(async item => {
                const path = durableMediaPath(projectId, item.file_path);
                const { data: signed } = await api.storage.from(bucket).createSignedUrl(path, 3600);
                registerMediaPreview(path, signed?.signedUrl);
                return { ...item, file_path: path, metadata: { mimetype: item.mime_type }, previewUrl: signed?.signedUrl || '' };
            }));
            setImages(withPreviews);
        } catch (error) {
            console.error('Error fetching images:', error);
        } finally {
            setLoading(false);
            isFetching.current = false;
        }
    }, [projectId, currentFolder, bucket, images.length, acceptedMimeTypes]);

    useEffect(() => {
        if (projectId) {
            fetchImages();
        }
    }, [projectId, currentFolder, fetchImages]);

    const handleUpload = async (event) => {
        try {
            const files = Array.from(event.target.files || []);
            if (files.length === 0) return;

            setUploadError('');
            validateMediaUploads(files, acceptedMimeTypes);
            setUploading(true);
            const { data: authData, error: authError } = await api.auth.getUser();
            if (authError || !authData.user) throw authError || new Error('Sessão inválida.');

            for (const file of files) {
                // Generate unique name
                const fileExt = file.name.split('.').pop();
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
                const filePath = currentFolder ? `${projectId}/${currentFolder}/${fileName}` : `${projectId}/${fileName}`;

                console.log('Starting upload to bucket:', bucket, 'path:', filePath);

                // 1. Upload to Storage
                const { error: uploadError } = await api.storage
                    .from(bucket)
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                // 2. Register in Database (media table)
                const { error: dbError } = await api
                    .from('media')
                    .insert([{
                        project_id: projectId,
                        user_id: authData.user.id,
                        name: fileName,
                        file_path: filePath,
                        mime_type: file.type,
                        size: file.size
                    }]);

                if (dbError) {
                    const { error: cleanupError } = await api.storage.from(bucket).remove([filePath]);
                    if (cleanupError) console.error('Failed to remove unregistered upload:', cleanupError);
                    throw dbError;
                }
            }

            await fetchImages(true);
        } catch (error) {
            console.error('Detailed upload error:', error);
            setUploadError(error.error_description || error.message || 'Não foi possível fazer o upload.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDelete = (fileName) => {
        setConfirmation({ isOpen: true, fileName });
    };

    const executeDelete = async () => {
        const { fileName } = confirmation;
        if (!fileName) return;

        try {
            setDeleting(true);
            const fullPath = currentFolder ? `${projectId}/${currentFolder}/${fileName}` : `${projectId}/${fileName}`;
            console.log('Attempting to delete image:', fullPath);

            // Remove primeiro do manifesto da publicação; um órfão no Storage é seguro.
            const { error: dbError } = await api
                .from('media')
                .delete()
                .eq('name', fileName)
                .eq('project_id', projectId);

            if (dbError) throw dbError;

            const { error: storageError } = await api.storage.from(bucket).remove([fullPath]);
            if (storageError) console.warn('Media row removed but Storage cleanup failed:', storageError);

            // 3. Remove from metadata
            const updated = { ...mediaMetadata };
            delete updated[fileName];
            await saveMetadata(updated);

            setImages(images.filter(img => img.name !== fileName));
            setConfirmation({ isOpen: false, fileName: null });
            setSelectedImageDetails(null);
        } catch (error) {
            console.error('Delete error:', error);
            alert('Erro ao excluir imagem: ' + error.message);
        } finally {
            setDeleting(false);
        }
    };

    const getImageUrl = (fileName) => images.find(image => image.name === fileName)?.previewUrl || '';
    const videoOnly = acceptedMimeTypes?.every(type => type.startsWith('video/'));

    if (loading && !images.length) {
        return (
            <div className="flex justify-center p-12">
                <LoadingSpinner />
            </div>
        );
    }

    return (
        <div className="w-full">
            {uploadError && <p role="alert" className="mb-4 text-sm text-red-600">{uploadError}</p>}
            <header className="mb-6">
                <div className="flex justify-between items-center mb-4">
                    <div />

                    <div>
                        <input
                            type="file"
                            accept={acceptedMimeTypes?.join(',') || 'image/png, image/jpeg, image/jpg, image/gif, image/svg+xml, image/webp, video/*'}
                            onChange={handleUpload}
                            disabled={uploading}
                            className="hidden"
                            ref={fileInputRef}
                            multiple
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-all font-medium disabled:opacity-70 text-sm"
                        >
                            {uploading ? <LoadingSpinner size="sm" /> : <UploadCloud className="w-4 h-4" />}
                            {uploading ? 'A enviar...' : videoOnly ? 'Upload de vídeo' : 'Upload de imagem'}
                        </button>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {videoOnly ? 'MP4, WebM ou Ogg · Até 25 MiB por ficheiro.' : 'Até 25 MiB por ficheiro.'}
                        </p>
                    </div>
                </div>

            </header>

            {images.length === 0 ? (
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-[5px] p-12 text-center bg-slate-50 dark:bg-slate-900/50">
                    <div className="bg-white dark:bg-slate-800 p-4 rounded-full inline-flex mb-4 shadow-sm">
                        {videoOnly ? <Video className="w-8 h-8 text-slate-400 dark:text-slate-500" /> : <ImageIcon className="w-8 h-8 text-slate-400 dark:text-slate-500" />}
                    </div>
                    <h3 className="text-slate-700 dark:text-slate-300 font-medium mb-1">Pasta Vazia</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">Nenhum {videoOnly ? 'vídeo' : 'ficheiro'} nesta pasta.</p>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="text-blue-600 font-medium text-sm hover:underline"
                    >
                        Fazer upload agora
                    </button>
                </div>
            ) : (
                <div className={`grid ${gridCols} gap-4`}>
                    {images.slice(0, visibleCount).map((image) => {
                        const url = getImageUrl(image.name);
                        return (
                            <div key={image.id || image.name} className="group relative bg-white dark:bg-slate-800 rounded-[5px] border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm hover:shadow-md transition-all aspect-square">
                                {image.metadata?.mimetype?.startsWith('video/') || image.name.match(/\.(mp4|webm|ogg)$/i) ? (
                                    <div className="w-full h-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                                        <Video className="w-12 h-12 text-slate-400 dark:text-slate-500" />
                                    </div>
                                ) : (
                                    <img
                                        src={url}
                                        alt={image.name}
                                        className="w-full h-full object-cover"
                                    />
                                )}

                                {/* Overlay */}
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                    {selectMode ? (
                                        <button
                                            onClick={() => onSelect(image.file_path)}
                                            className="px-4 py-2 bg-[#1b98e0] text-white rounded-full text-sm font-medium hover:bg-[#1683c2] transform scale-95 group-hover:scale-100 transition-all"
                                        >
                                            Selecionar
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => {
                                                const meta = mediaMetadata[image.name] || {};
                                                setSelectedImageDetails({
                                                    name: image.name,
                                                    url,
                                                    file_path: image.file_path,
                                                    alt_text: meta.alt_text || '',
                                                    title: meta.title || image.name,
                                                    caption: meta.caption || '',
                                                    description: meta.description || ''
                                                });
                                            }}
                                            className="px-3 py-1.5 bg-white/20 backdrop-blur text-white rounded-full text-xs font-medium hover:bg-white/30"
                                        >
                                            Ver
                                        </button>
                                    )}

                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {images.length > visibleCount && (
                <div className="flex justify-center mt-6">
                    <button
                        onClick={() => setVisibleCount(v => v + 20)}
                        className="px-6 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-[5px] text-sm font-medium transition-colors"
                    >
                        Ver mais ({images.length - visibleCount} restantes)
                    </button>
                </div>
            )}

            <ConfirmationModal
                isOpen={confirmation.isOpen}
                onClose={() => setConfirmation({ isOpen: false, fileName: null })}
                onConfirm={executeDelete}
                title="Excluir Imagem"
                message={`Tem certeza que deseja excluir a imagem "${confirmation.fileName}"? Esta ação não pode ser desfeita.`}
                confirmText="Sim, Excluir"
                cancelText="Cancelar"
                type="danger"
                isLoading={deleting}
            />

            {selectedImageDetails && (
                <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-700">
                        {/* Header */}
                        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                            <h3 className="font-bold text-slate-800 dark:text-white text-lg">Detalhes do Anexo</h3>
                            <button 
                                onClick={() => setSelectedImageDetails(null)}
                                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        
                        {/* Content */}
                        <div className="flex-1 overflow-auto p-6 flex flex-col md:flex-row gap-6">
                            {/* Left side: Preview */}
                            <div className="flex-1 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900 rounded-[5px] p-4 min-h-[300px] max-h-[500px]">
                                {selectedImageDetails.name.match(/\.(mp4|webm|ogg)$/i) ? (
                                    <video 
                                        src={selectedImageDetails.url} 
                                        controls 
                                        className="max-w-full max-h-full object-contain rounded"
                                    />
                                ) : (
                                    <img 
                                        src={selectedImageDetails.url} 
                                        alt={selectedImageDetails.name} 
                                        className="max-w-full max-h-full object-contain rounded shadow-sm"
                                    />
                                )}
                                <div className="mt-3 text-xs text-slate-400 truncate max-w-full text-center">
                                    {selectedImageDetails.name}
                                </div>
                            </div>
                            
                            {/* Right side: SEO fields */}
                            <div className="w-full md:w-[400px] flex flex-col gap-4 text-left">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        Texto alternativo
                                    </label>
                                    <textarea
                                        value={selectedImageDetails.alt_text}
                                        onChange={(e) => setSelectedImageDetails({ ...selectedImageDetails, alt_text: e.target.value })}
                                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[60px]"
                                        placeholder="Descreva o propósito da imagem"
                                    />
                                    <p className="text-[11px] text-slate-400 mt-1">
                                        Deixe em branco caso a imagem seja meramente decorativa.
                                    </p>
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        Título
                                    </label>
                                    <input
                                        type="text"
                                        value={selectedImageDetails.title}
                                        onChange={(e) => setSelectedImageDetails({ ...selectedImageDetails, title: e.target.value })}
                                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        Legenda
                                    </label>
                                    <textarea
                                        value={selectedImageDetails.caption}
                                        onChange={(e) => setSelectedImageDetails({ ...selectedImageDetails, caption: e.target.value })}
                                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[60px]"
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        Descrição
                                    </label>
                                    <textarea
                                        value={selectedImageDetails.description}
                                        onChange={(e) => setSelectedImageDetails({ ...selectedImageDetails, description: e.target.value })}
                                        className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-[5px] bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[60px]"
                                    />
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                                        URL do ficheiro
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            readOnly
                                            value={selectedImageDetails.file_path}
                                            className="flex-1 px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-[5px] bg-slate-50 dark:bg-slate-800 text-slate-500 focus:outline-none truncate"
                                        />
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(selectedImageDetails.file_path);
                                                alert('URL copiada para a área de transferência!');
                                            }}
                                            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-[5px] text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors"
                                        >
                                            Copiar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        {/* Footer */}
                        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center">
                            <button
                                onClick={() => {
                                    handleDelete(selectedImageDetails.name);
                                }}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-[5px] text-sm font-medium transition-colors"
                            >
                                Excluir Imagem
                            </button>
                            
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setSelectedImageDetails(null)}
                                    className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={() => {
                                        handleSaveImageMetadata(selectedImageDetails.name, {
                                            alt_text: selectedImageDetails.alt_text,
                                            title: selectedImageDetails.title,
                                            caption: selectedImageDetails.caption,
                                            description: selectedImageDetails.description
                                        });
                                    }}
                                    className="px-4 py-2 bg-[#1b98e0] hover:bg-[#1683c2] text-white rounded-[5px] text-sm font-medium transition-colors shadow-sm"
                                >
                                    Salvar Alterações
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MediaGallery;
