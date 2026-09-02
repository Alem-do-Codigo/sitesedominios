import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../auth.js';

const router = Router();

// GET /api/pages?project_id=xxx
router.get('/', authMiddleware, async (req, res) => {
    const { project_id } = req.query;
    if (!project_id) return res.status(400).json({ error: 'project_id é obrigatório' });
    try {
        const [rows] = await pool.query(
            'SELECT * FROM pages WHERE project_id = ? ORDER BY slug ASC',
            [project_id]
        );
        const parsed = rows.map(r => ({
            ...r,
            content: typeof r.content === 'string' ? JSON.parse(r.content || '[]') : r.content
        }));
        res.json({ data: parsed });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/pages/:id
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM pages WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Página não encontrada' });
        const row = rows[0];
        if (typeof row.content === 'string') {
            row.content = JSON.parse(row.content || '[]');
        }
        res.json({ data: row });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/pages
router.post('/', authMiddleware, async (req, res) => {
    const { project_id, title, slug, content } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO pages (id, project_id, title, slug, content) VALUES (?, ?, ?, ?, ?)',
            [id, project_id, title, slug, JSON.stringify(content || [])]
        );
        const [rows] = await pool.query('SELECT * FROM pages WHERE id = ?', [id]);
        const page = rows[0];
        if (page && typeof page.content === 'string') {
            page.content = JSON.parse(page.content || '[]');
        }
        res.status(201).json({ data: page });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Este slug já está em uso neste projeto', code: '23505' });
        }
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/pages/:id
router.patch('/:id', authMiddleware, async (req, res) => {
    const fields = [];
    const values = [];
    const allowed = ['title', 'slug', 'content'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(key === 'content' ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }

    if (fields.length === 0) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);

    try {
        await pool.query(`UPDATE pages SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM pages WHERE id = ?', [req.params.id]);
        const page = rows[0];
        if (page && typeof page.content === 'string') {
            page.content = JSON.parse(page.content || '[]');
        }
        res.json({ data: page });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Este slug já está em uso neste projeto', code: '23505' });
        }
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/pages/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM pages WHERE id = ?', [req.params.id]);
        res.json({ message: 'Página excluída' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
