import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { authMiddleware } from '../auth.js';

const router = Router();

// GET /api/menus?project_id=xxx
router.get('/', authMiddleware, async (req, res) => {
    const { project_id } = req.query;
    if (!project_id) return res.status(400).json({ error: 'project_id é obrigatório' });
    try {
        const [rows] = await pool.query('SELECT * FROM menus WHERE project_id = ? ORDER BY created_at ASC', [project_id]);
        const parsed = rows.map(r => ({
            ...r,
            locations: typeof r.locations === 'string' ? JSON.parse(r.locations || '[]') : r.locations,
            structure: typeof r.structure === 'string' ? JSON.parse(r.structure || '[]') : r.structure
        }));
        res.json({ data: parsed });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/menus
router.post('/', authMiddleware, async (req, res) => {
    const { project_id, title, locations, structure } = req.body;
    const id = uuidv4();
    try {
        await pool.query(
            'INSERT INTO menus (id, project_id, title, locations, structure) VALUES (?, ?, ?, ?, ?)',
            [id, project_id, title, JSON.stringify(locations || []), JSON.stringify(structure || [])]
        );
        const [rows] = await pool.query('SELECT * FROM menus WHERE id = ?', [id]);
        const menu = rows[0];
        if (menu) {
            menu.locations = typeof menu.locations === 'string' ? JSON.parse(menu.locations || '[]') : menu.locations;
            menu.structure = typeof menu.structure === 'string' ? JSON.parse(menu.structure || '[]') : menu.structure;
        }
        res.status(201).json({ data: menu });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/menus/:id
router.patch('/:id', authMiddleware, async (req, res) => {
    const fields = [];
    const values = [];
    const allowed = ['title', 'locations', 'structure'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push((key === 'locations' || key === 'structure') ? JSON.stringify(req.body[key]) : req.body[key]);
        }
    }

    if (fields.length === 0) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);

    try {
        await pool.query(`UPDATE menus SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM menus WHERE id = ?', [req.params.id]);
        const menu = rows[0];
        if (menu) {
            menu.locations = typeof menu.locations === 'string' ? JSON.parse(menu.locations || '[]') : menu.locations;
            menu.structure = typeof menu.structure === 'string' ? JSON.parse(menu.structure || '[]') : menu.structure;
        }
        res.json({ data: menu });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/menus/:id
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM menus WHERE id = ?', [req.params.id]);
        res.json({ message: 'Menu excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
