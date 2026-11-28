import express from 'express';
import db from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, name, rif_ci, phone, address FROM clients ORDER BY name ASC');
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: String(err) });
    }
});

router.post('/', requireAuth, async (req, res) => {
    let { name, rif_ci, phone, address } = req.body;
    if (!name) return res.status(400).json({ ok: false, error: 'Falta nombre' });

    // normalize to uppercase
    name = String(name || '').toUpperCase();
    rif_ci = rif_ci ? String(rif_ci).toUpperCase() : null;
    phone = phone ? String(phone).toUpperCase() : null;
    address = address ? String(address).toUpperCase() : null;

    try {
        const [result] = await db.query(
            'INSERT INTO clients (name, rif_ci, phone, address) VALUES (?, ?, ?, ?)',
            [name, rif_ci, phone, address]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: String(err) });
    }
});

router.put('/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    let { name, rif_ci, phone, address } = req.body;

    if (!name) return res.status(400).json({ ok: false, error: 'Falta nombre' });

    name = String(name || '').toUpperCase();
    rif_ci = rif_ci ? String(rif_ci).toUpperCase() : null;
    phone = phone ? String(phone).toUpperCase() : null;
    address = address ? String(address).toUpperCase() : null;

    try {
        await db.query(
            'UPDATE clients SET name = ?, rif_ci = ?, phone = ?, address = ? WHERE id = ?',
            [name, rif_ci, phone, address, id]
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: String(err) });
    }
});
router.delete('/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM clients WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (err) {
        if (err.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ ok: false, error: 'No se puede eliminar un cliente que tiene documentos asociados.' });
        }
        res.status(500).json({ ok: false, error: String(err) });
    }
});

export default router;
