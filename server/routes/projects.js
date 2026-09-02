import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../auth.js';

const router = Router();

// GET /api/projects — List user's projects
router.get('/', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );
        const parsed = rows.map(r => ({
            ...r,
            content: typeof r.content === 'string' ? JSON.parse(r.content || '[]') : r.content
        }));
        res.json({ data: parsed });
    } catch (err) {
        console.error('List projects error:', err);
        res.status(500).json({ error: err.message });
    }
});

// GET /api/projects/:id — Get single project
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM projects WHERE id = ? AND user_id = ?',
            [req.params.id, req.user.id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Projeto não encontrado' });
        const row = rows[0];
        if (typeof row.content === 'string') {
            row.content = JSON.parse(row.content || '[]');
        }
        res.json({ data: row });
    } catch (err) {
        console.error('Get project error:', err);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/projects — Create project
router.post('/', authMiddleware, async (req, res) => {
    const { title, description, content, is_published, slug, type } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO projects (id, user_id, title, description, content, is_published, slug, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [id, req.user.id, title, description || null, JSON.stringify(content || []), is_published || false, slug || null, type || 'landing_page']
        );
        const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
        res.status(201).json({ data: rows[0] });
    } catch (err) {
        console.error('Create project error:', err);
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/projects/:id — Update project
router.patch('/:id', authMiddleware, async (req, res) => {
    console.log('--- DEBUG PATCH PROJECT ---');
    console.log('Method:', req.method);
    console.log('URL:', req.url);
    console.log('Body Keys:', Object.keys(req.body || {}));
    console.log('Body Content:', JSON.stringify(req.body));
    
    let data = req.body;
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch (e) {
            console.error('Failed to parse body string:', e);
        }
    }

    const fields = [];
    const values = [];
    const allowed = [
        'title', 'description', 'content', 'is_published', 'slug', 'type',
        'domain',
        'db_host', 'db_user', 'db_password', 'db_name', 'db_port', 'favicon',
        'thumbnail_url'
    ];

    for (const key of allowed) {
        if (data[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(key === 'content' ? JSON.stringify(data[key]) : data[key]);
        }
    }

    if (fields.length === 0) {
        return res.status(400).json({ 
            error: 'Nenhum campo para atualizar', 
            details: 'O corpo da requisição não contém campos permitidos ou não foi processado como JSON.',
            receivedKeys: Object.keys(data || {}),
            bodyType: typeof data
        });
    }

    values.push(req.params.id, req.user.id);

    try {
        const [result] = await pool.query(
            `UPDATE projects SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`,
            values
        );
        console.log('Update Result:', result.affectedRows, 'rows updated for ID:', req.params.id);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Projeto não encontrado ou permissão negada' });
        }

        const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) {
        console.error('Update project error:', err);
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/projects/:id — Delete project
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM projects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
        res.json({ message: 'Projeto excluído' });
    } catch (err) {
        console.error('Delete project error:', err);
        res.status(500).json({ error: err.message });
    }
});

export default router;
