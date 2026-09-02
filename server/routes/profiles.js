import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../auth.js';

const router = Router();

// GET /api/profiles/me
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM profiles WHERE id = ?', [req.user.id]);
        if (!rows.length) return res.status(404).json({ error: 'Perfil não encontrado' });
        const { password_hash, ...profile } = rows[0];
        res.json({ data: profile });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/profiles/me
router.patch('/me', authMiddleware, async (req, res) => {
    const fields = [];
    const values = [];
    const allowed = ['full_name', 'company_name', 'avatar_url'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(req.body[key]);
        }
    }

    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.user.id);

    try {
        await pool.query(`UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT * FROM profiles WHERE id = ?', [req.user.id]);
        const { password_hash, ...profile } = rows[0];
        res.json({ data: profile });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/profiles (admin only — list all)
router.get('/', authMiddleware, async (req, res) => {
    if (req.user.access_level !== 'admin' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acesso negado' });
    }
    try {
        const [rows] = await pool.query('SELECT id, email, full_name, company_name, access_level, plan_type, role, phone, created_at, updated_at FROM profiles ORDER BY created_at DESC');
        res.json({ data: rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/profiles/:id (admin)
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT id, email, full_name, company_name, access_level, plan_type, role, phone, created_at, updated_at FROM profiles WHERE id = ?', [req.params.id]);
        if (!rows.length) return res.status(404).json({ error: 'Perfil não encontrado' });
        res.json({ data: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PATCH /api/profiles/:id (admin)
router.patch('/:id', authMiddleware, async (req, res) => {
    if (req.user.access_level !== 'admin' && req.user.role !== 'admin' && req.user.id !== req.params.id) {
        return res.status(403).json({ error: 'Acesso negado' });
    }

    const fields = [];
    const values = [];
    const allowed = ['full_name', 'company_name', 'avatar_url', 'access_level', 'plan_type', 'role', 'phone'];

    for (const key of allowed) {
        if (req.body[key] !== undefined) {
            fields.push(`${key} = ?`);
            values.push(req.body[key]);
        }
    }

    if (!fields.length) return res.status(400).json({ error: 'Nenhum campo' });
    values.push(req.params.id);

    try {
        await pool.query(`UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`, values);
        const [rows] = await pool.query('SELECT id, email, full_name, company_name, access_level, plan_type, role, phone, created_at, updated_at FROM profiles WHERE id = ?', [req.params.id]);
        res.json({ data: rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/profiles/:id (admin)
router.delete('/:id', authMiddleware, async (req, res) => {
    if (req.user.access_level !== 'admin' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Acesso negado' });
    }
    try {
        await pool.query('DELETE FROM profiles WHERE id = ?', [req.params.id]);
        res.json({ message: 'Perfil excluído' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
