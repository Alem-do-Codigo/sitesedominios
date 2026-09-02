import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../db.js';
import { hashPassword, verifyPassword, generateToken, authMiddleware } from '../auth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { email, password, full_name, company_name, phone, role, plan_type } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    try {
        // Check if user exists
        const [existing] = await pool.query('SELECT id FROM profiles WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(409).json({ error: 'Este email já está cadastrado' });
        }

        const id = uuidv4();
        const password_hash = await hashPassword(password);

        await pool.query(
            'INSERT INTO profiles (id, email, password_hash, full_name, company_name, phone, role, plan_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [id, email, password_hash, full_name || null, company_name || null, phone || null, role || 'user', plan_type || 'individual']
        );

        const user = { id, email, full_name, company_name, phone, role: role || 'user', plan_type: plan_type || 'individual', access_level: 'client' };
        const token = generateToken(user);

        res.status(201).json({ user, token });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Erro ao criar conta' });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios' });
    }

    try {
        const [rows] = await pool.query('SELECT * FROM profiles WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        const profile = rows[0];
        const valid = await verifyPassword(password, profile.password_hash);
        if (!valid) {
            return res.status(401).json({ error: 'Credenciais inválidas' });
        }

        const { password_hash, ...user } = profile;
        const token = generateToken(user);

        res.json({ user, token });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Erro ao fazer login' });
    }
});

// GET /api/auth/session
router.get('/session', authMiddleware, async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM profiles WHERE id = ?', [req.user.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        const { password_hash, ...user } = rows[0];
        res.json({ user });
    } catch (err) {
        console.error('Session error:', err);
        res.status(500).json({ error: 'Erro ao verificar sessão' });
    }
});

// POST /api/auth/update-password
router.post('/update-password', authMiddleware, async (req, res) => {
    const { password } = req.body;
    if (!password) {
        return res.status(400).json({ error: 'Senha é obrigatória' });
    }

    try {
        const password_hash = await hashPassword(password);
        await pool.query('UPDATE profiles SET password_hash = ? WHERE id = ?', [password_hash, req.user.id]);
        res.json({ message: 'Senha atualizada com sucesso' });
    } catch (err) {
        console.error('Update password error:', err);
        res.status(500).json({ error: 'Erro ao atualizar senha' });
    }
});

// POST /api/auth/reset-password (public - sends reset token, for now just allows direct reset)
router.post('/reset-password', async (req, res) => {
    const { email } = req.body;
    // In a full implementation, you'd send an email with a reset link
    // For now, just acknowledge
    res.json({ message: 'Se o email existir, um link de redefinição será enviado.' });
});

export default router;
