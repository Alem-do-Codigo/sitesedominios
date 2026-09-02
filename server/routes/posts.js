import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware, optionalAuth } from '../auth.js';

const router = Router();

// GET /api/posts?project_id=xxx&status=published&limit=3
router.get('/', optionalAuth, async (req, res) => {
    const { project_id, status, limit, order_by, ascending } = req.query;
    if (!project_id) return res.status(400).json({ error: 'project_id é obrigatório' });

    let sql = 'SELECT * FROM posts WHERE project_id = ?';
    const params = [project_id];

    if (status) {
        sql += ' AND status = ?';
        params.push(status);
    }

    const orderField = order_by || 'created_at';
    const orderDir = ascending === 'true' ? 'ASC' : 'DESC';
    sql += ` ORDER BY ${orderField} ${orderDir}`;

    if (limit) {
        sql += ' LIMIT ?';
        params.push(parseInt(limit));
    }

    try {
        const [rows] = await pool.query(sql, params);
        const parsed = rows.map(r => ({
            ...r,
            content: typeof r.content === 'string' ? JSON.parse(r.content || '[]') : r.content
        }));
        res.json({ data: parsed });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/posts/:id
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Post não encontrado' });
        const row = rows[0];
        if (typeof row.content === 'string') {
            row.content = JSON.parse(row.content || '[]');
        }
        res.json({ data: row });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/posts
router.post('/', authMiddleware, async (req, res) => {
    const { project_id, title, slug, excerpt, thumbnail_url, featured_image, content, published_at, status } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO posts (id, project_id, title, slug, excerpt, thumbnail_url, featured_image, content, published_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [id, project_id, title, slug, excerpt || null, thumbnail_url || null, featured_image || null, JSON.stringify(content || []), published_at || null, status || 'draft']
        );
        const [rows] = await pool.query('SELECT * FROM posts WHERE id = ?', [id]);
        const post = rows[0];
        if (post && typeof post.content === 'string') {
            post.content = JSON.parse(post.content || '[]');
        }
        res.status(201).json({ data: post });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/posts/:id
router.patch('/:id', authMiddleware, async (req, res) => {
    const fields = [];
    const values = [];
    const allowed = ['title', 'slug', 'excerpt', 'thumbnail_url', 'featured_image', 'content', 'published_at', 'status'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(key === 'content' ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }

    if (fields.length === 0) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);

    try {
        await pool.query(`UPDATE posts SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM posts WHERE id = ?', [req.params.id]);
        const post = rows[0];
        if (post && typeof post.content === 'string') {
            post.content = JSON.parse(post.content || '[]');
        }
        res.json({ data: post });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/posts/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM posts WHERE id = ?', [req.params.id]);
        res.json({ message: 'Post excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
