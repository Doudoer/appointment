import express from 'express';
import db from '../db/db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
    try {
        const q = String(req.query.search || '').trim();
        const hasLimit = req.query.limit !== undefined;
        let limit = null;

        if (hasLimit) {
            const limitParam = parseInt(req.query.limit || '100', 10) || 100;
            limit = Math.max(1, Math.min(10000, limitParam));
        }

        let rows;
        if (q) {
            const any = `%${q}%`;
            const prefix = `${q}%`;
            const exact = q;
            let sql = `SELECT id, product_code, description, price_usd, stock FROM products WHERE product_code LIKE ? OR description LIKE ? ORDER BY (product_code = ?) DESC, (product_code LIKE ?) DESC, (description LIKE ?) DESC, id ASC`;
            const params = [any, any, exact, prefix, any];

            if (limit !== null) {
                sql += ' LIMIT ?';
                params.push(limit);
            }
            const [r] = await db.query(sql, params);
            rows = r;
        } else {
            if (limit !== null) {
                const [r] = await db.query('SELECT id, product_code, description, price_usd, stock FROM products ORDER BY id ASC LIMIT ?', [limit]);
                rows = r;
            } else {
                const [r] = await db.query('SELECT id, product_code, description, price_usd, stock FROM products ORDER BY id ASC');
                rows = r;
            }
        }
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: String(err) });
    }
});

router.post('/', requireAdmin, async (req, res) => {
    let { description, price_usd = 0, stock = 0 } = req.body;
    if (!description) return res.status(400).json({ ok: false, error: 'Faltan campos' });

    description = String(description || '').toUpperCase();

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [rows] = await conn.query('SELECT value FROM counters WHERE name = ? FOR UPDATE', ['product_code']);

        let next = 1;
        if (rows && rows.length > 0) {
            next = Number(rows[0].value) + 1;
            await conn.query('UPDATE counters SET value = ? WHERE name = ?', [next, 'product_code']);
        } else {
            next = 1;
            await conn.query('INSERT INTO counters (name, value) VALUES (?, ?)', ['product_code', next]);
        }

        const product_code = `P-${String(next).padStart(3, '0')}`;
        const [result] = await conn.query('INSERT INTO products (product_code, description, price_usd, stock) VALUES (?, ?, ?, ?)', [product_code, description, Number(price_usd), Number(stock)]);

        await conn.commit();
        conn.release();
        res.json({ ok: true, id: result.insertId, product_code });
    } catch (err) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ ok: false, error: String(err) });
    }
});

router.put('/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    let { description, price_usd, stock } = req.body;

    if (!description || price_usd === undefined) {
        return res.status(400).json({ ok: false, error: 'Faltan campos' });
    }

    description = String(description || '').toUpperCase();

    try {
        await db.query(
            'UPDATE products SET description = ?, price_usd = ?, stock = ? WHERE id = ?',
            [description, Number(price_usd), Number(stock), id]
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: String(err) });
    }
});
router.delete('/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM products WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (err) {
        if (err.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(400).json({ ok: false, error: 'No se puede eliminar un producto que está en documentos.' });
        }
        res.status(500).json({ ok: false, error: String(err) });
    }
});

export default router;
