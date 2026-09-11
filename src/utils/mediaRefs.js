export const durableMediaPath = (projectId, filePath) => {
    const value = String(filePath || '').replace(/^\/+/, '');
    return value.startsWith(`${projectId}/`) ? value : `${projectId}/${value}`;
};

export const isTemporaryPreviewUrl = (value) => /^https?:\/\/[^/]+\/storage\/v1\/object\/sign\//.test(String(value || ''));

export const validateMediaUploads = (files, acceptedMimeTypes) => {
    for (const file of files) {
        if (file.size > 26214400) throw new Error(`${file.name}: o limite é 25 MiB.`);
        if (acceptedMimeTypes?.length && !acceptedMimeTypes.includes(String(file.type || '').toLowerCase())) {
            throw new Error(`${file.name}: tipo não permitido.`);
        }
    }
};

const previews = new Map();

export const registerMediaPreview = (filePath, signedUrl) => {
    if (filePath && signedUrl) previews.set(filePath, signedUrl);
};

export const previewMediaUrl = (filePath) => previews.get(filePath) || filePath;

export const loadMediaPreviews = async (client, projectId, bucket = 'uploads') => {
    if (!projectId) return;
    const { data: media, error } = await client
        .from('media')
        .select('file_path')
        .eq('project_id', projectId);
    if (error) throw error;

    const paths = (media || []).map(({ file_path }) => file_path).filter(Boolean);
    if (!paths.length) return;
    const { data, error: storageError } = await client.storage.from(bucket).createSignedUrls(paths, 3600);
    if (storageError) throw storageError;
    (data || []).forEach((item, index) => registerMediaPreview(item.path || paths[index], item.signedUrl));
};
