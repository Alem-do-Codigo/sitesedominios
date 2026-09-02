import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware, optionalAuth } from '../auth.js';

const router = Router();

// ===== FORMS =====

// GET /api/forms
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM forms WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
        res.json({ data: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/forms/:id (public if published)
router.get('/:id', optionalAuth, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM forms WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Formulário não encontrado' });

        const form = rows[0];
        // If not the owner, only allow viewing published forms
        if (!req.user || req.user.id !== form.user_id) {
            if (!form.is_published) return res.status(404).json({ error: 'Formulário não encontrado' });
        }
        res.json({ data: form });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/forms
router.post('/', authMiddleware, async (req, res) => {
    const { title, description, schema, settings, is_published } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO forms (id, user_id, title, description, `schema`, settings, is_published) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [id, req.user.id, title || 'Untitled Form', description || null, JSON.stringify(schema || []), JSON.stringify(settings || {}), is_published || false]
        );
        const [rows] = await pool.query('SELECT * FROM forms WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/forms/:id
router.patch('/:id', authMiddleware, async (req, res) => {
    const fields = [];
    const values = [];
    const allowed = ['title', 'description', 'schema', 'settings', 'is_published'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            const col = key === 'schema' ? '`schema`' : key;
            fields.push(`${col} = ?`);
            values.push((key === 'schema' || key === 'settings') ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }

    if (fields.length === 0) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id, req.user.id);

    try {
        await pool.query(`UPDATE forms SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM forms WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/forms/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM forms WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        res.json({ message: 'Formulário excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ===== SUBMISSIONS =====

// GET /api/forms/:formId/submissions
router.get('/:formId/submissions', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT s.* FROM submissions s JOIN forms f ON s.form_id = f.id WHERE s.form_id = ? AND f.user_id = ? ORDER BY s.created_at DESC',
            [req.params.formId, req.user.id]
        );
        res.json({ data: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/forms/:formId/submissions (public)
router.post('/:formId/submissions', async (req, res) => {
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO submissions (id, form_id, data) VALUES (?, ?, ?)',
            [id, req.params.formId, JSON.stringify(req.body.data || {})]
        );
        res.status(201).json({ data: { id } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/submissions/:id (mark viewed)
router.patch('/submissions/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('UPDATE submissions SET viewed_at = NOW() WHERE id = ?', [req.params.id]);
        res.json({ message: 'ok' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/submissions/:id
router.delete('/submissions/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM submissions WHERE id = ?', [req.params.id]);
        res.json({ message: 'Envio excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
