import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../auth.js';

const router = Router();

// GET /api/templates?project_id=xxx&type=header
router.get('/', authMiddleware, async (req, res) => {
    const { project_id, type } = req.query;
    if (!project_id) return res.status(400).json({ error: 'project_id é obrigatório' });

    let sql = 'SELECT * FROM templates WHERE project_id = ?';
    const params = [project_id];

    if (type) {
        sql += ' AND type = ?';
        params.push(type);
    }

    sql += ' ORDER BY created_at DESC';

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

// GET /api/templates/:id
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM templates WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Template não encontrada' });
        const row = rows[0];
        if (typeof row.content === 'string') {
            row.content = JSON.parse(row.content || '[]');
        }
        res.json({ data: row });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/templates
router.post('/', authMiddleware, async (req, res) => {
    const { project_id, title, type, content } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO templates (id, project_id, title, type, content, conditions) VALUES (?, ?, ?, ?, ?, ?)',
            [id, project_id, title, type, JSON.stringify(content || []), JSON.stringify([])]
        );
        const [rows] = await pool.query('SELECT * FROM templates WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/templates/:id
router.patch('/:id', authMiddleware, async (req, res) => {
    const fields = [];
    const values = [];
    const allowed = ['title', 'type', 'content', 'conditions'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push((key === 'content' || key === 'conditions') ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }

    if (fields.length === 0) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);

    try {
        await pool.query(`UPDATE templates SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM templates WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/templates/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM templates WHERE id = ?', [req.params.id]);
        res.json({ message: 'Template excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
