import express from 'express';
import db from '../db/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = express.Router();

router.post('/login', async (req, res) => {
    try {
        const { usuario, password } = req.body;
        if (!usuario || !password) {
            return res.status(400).json({ ok: false, error: 'Faltan credenciales' });
        }

        const [rows] = await db.query('SELECT * FROM usuarios WHERE usuario = ?', [usuario]);
        if (rows.length === 0) {
            return res.status(401).json({ ok: false, error: 'Usuario no encontrado' });
        }

        const user = rows[0];
        const match = await bcrypt.compare(password, user.password);

        if (!match) {
            return res.status(401).json({ ok: false, error: 'Credenciales inválidas' });
        }

        // Usamos JWT para un frontend SPA SPA moderno, es más fácil que sesiones por DB.
        // También guardaremos compatibilidad con el sistema anterior si se requiere, pero JWT en localStorage es estándar.
        const token = jwt.sign(
            { id: user.id, usuario: user.usuario, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '12h' }
        );

        res.json({ ok: true, usuario: user.usuario, role: user.role, token });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ ok: false, error: 'Error interno del servidor' });
    }
});

export default router;
