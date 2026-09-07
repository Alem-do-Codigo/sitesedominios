export const buildBlogPostPayload = (post, projectId) => {
    const payload = {
        ...post,
        project_id: projectId,
        published_at: post.published_at ? new Date(post.published_at).toISOString() : null,
        category_id: post.category_id || null,
    };

    if (!payload.slug) {
        payload.slug = payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    }

    return payload;
};
