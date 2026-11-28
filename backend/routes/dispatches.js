import express from 'express';
import db from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/dispatches
router.get('/dispatches', requireAuth, async (req, res) => {
    try {
        const { document_id } = req.query;
        let query = `
            SELECT do.*, d.doc_number, c.name as cliente 
            FROM dispatch_orders do
            LEFT JOIN documents d ON do.document_id = d.id
            LEFT JOIN clients c ON d.cliente_id = c.id
        `;
        let params = [];

        if (document_id) {
            query += ' WHERE do.document_id = ?';
            params.push(document_id);
        }
        query += ' ORDER BY do.created_at DESC';

        const [orders] = await db.query(query, params);

        for (const order of orders) {
            const [items] = await db.query(`
                SELECT di.*, p.product_code 
                FROM dispatch_items di 
                LEFT JOIN products p ON di.product_id = p.id 
                WHERE di.dispatch_order_id = ?
                ORDER BY di.id ASC
            `, [order.id]);

            // Attach the size breakdown so the UI can edit/reprint it
            const itemIds = items.map((it) => it.id);
            if (itemIds.length > 0) {
                const [sizes] = await db.query(
                    'SELECT dispatch_item_id, size, qty FROM dispatch_item_sizes WHERE dispatch_item_id IN (?) ORDER BY id ASC',
                    [itemIds]
                );
                const sizesByItem = new Map();
                for (const s of sizes) {
                    if (!sizesByItem.has(s.dispatch_item_id)) sizesByItem.set(s.dispatch_item_id, []);
                    sizesByItem.get(s.dispatch_item_id).push({ size: s.size, qty: Number(s.qty) });
                }
                for (const it of items) {
                    it.sizes = sizesByItem.get(it.id) || [];
                }
            } else {
                for (const it of items) it.sizes = [];
            }

            order.items = items;
        }

        res.json({ ok: true, data: orders });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, error: String(err) });
    }
});

// POST /api/dispatches (register/update size breakdown; stock may go negative by design)
router.post('/dispatches', requireAuth, async (req, res) => {
    const body = req.body;
    const { document_id, notes, items } = body || {};

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ ok: false, error: 'No items provided' });
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        let number = null;
        try {
            const [docs] = await conn.query('SELECT doc_number FROM documents WHERE id = ?', [document_id]);
            if (docs && docs.length && docs[0].doc_number) number = docs[0].doc_number;
        } catch (e) { number = null; }

        if (!number) number = 'DO-' + Date.now();

        const [existing] = await conn.query('SELECT id, notes FROM dispatch_orders WHERE document_id = ? LIMIT 1', [document_id]);
        let dispatchId;

        if (existing && existing.length) {
            dispatchId = existing[0].id;
            // Auto-created dispatches (from an ND document) have no notes and no
            // stock deduction yet, so stock is only reverted for dispatches that
            // were previously saved here.
            const stockWasDeducted = Boolean(existing[0].notes);

            // Never rewrite a dispatch that already has deliveries registered
            const [delivered] = await conn.query(
                'SELECT COALESCE(SUM(delivered_qty), 0) AS total FROM dispatch_items WHERE dispatch_order_id = ?',
                [dispatchId]
            );
            if (Number(delivered[0].total) > 0) {
                const error = new Error('No se puede modificar un despacho que ya tiene entregas registradas.');
                error.status = 400;
                throw error;
            }

            // Revert previous stock deduction before re-saving
            if (stockWasDeducted) {
                const [oldItems] = await conn.query('SELECT product_id, total_qty FROM dispatch_items WHERE dispatch_order_id = ?', [dispatchId]);
                for (const oldIt of oldItems) {
                    if (oldIt.product_id && oldIt.total_qty > 0) {
                        await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [oldIt.total_qty, oldIt.product_id]);
                    }
                }
            }

            await conn.query('UPDATE dispatch_orders SET notes = ? WHERE id = ?', [notes || '', dispatchId]);
            await conn.query(
                'DELETE s FROM dispatch_item_sizes s JOIN dispatch_items di ON s.dispatch_item_id = di.id WHERE di.dispatch_order_id = ?',
                [dispatchId]
            );
            await conn.query('DELETE FROM dispatch_items WHERE dispatch_order_id = ?', [dispatchId]);
        } else {
            const [resOrder] = await conn.query(
                'INSERT INTO dispatch_orders (document_id, number, notes, status, created_at) VALUES (?, ?, ?, ?, NOW())',
                [document_id || null, number, notes || null, 'Pendiente']
            );
            dispatchId = resOrder.insertId;
        }

        for (const it of items) {
            const productId = it.product_id || null;
            const desc = it.description || '';
            const totalQty = Number(it.total) || 0;

            const [resItem] = await conn.query(
                'INSERT INTO dispatch_items (dispatch_order_id, product_id, description, total_qty, delivered_qty) VALUES (?, ?, ?, ?, 0)',
                [dispatchId, productId, desc, totalQty]
            );
            const dispatchItemId = resItem.insertId;

            if (it.sizes && Array.isArray(it.sizes)) {
                for (const s of it.sizes) {
                    await conn.query('INSERT INTO dispatch_item_sizes (dispatch_item_id, size, qty) VALUES (?, ?, ?)', [dispatchItemId, s.size, s.qty]);
                }
            }

            if (productId) {
                await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [totalQty, productId]);
            }
        }

        await conn.commit();
        conn.release();
        res.json({ ok: true, dispatch_id: dispatchId, number });
    } catch (err) {
        await conn.rollback();
        conn.release();
        console.error(err);
        res.status(err.status || 500).json({ ok: false, error: err.message || String(err) });
    }
});

// PUT /api/dispatches/:id/delivery
router.put('/dispatches/:id/delivery', requireAuth, async (req, res) => {
    const { id } = req.params;
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ ok: false, error: 'Items required' });
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        for (const it of items) {
            const qty = Number(it.delivered_qty);
            if (!Number.isFinite(qty) || qty <= 0) {
                const error = new Error('Cada entrega debe tener una cantidad mayor a 0.');
                error.status = 400;
                throw error;
            }

            const [rows] = await conn.query(
                'SELECT total_qty, delivered_qty FROM dispatch_items WHERE id = ? AND dispatch_order_id = ? FOR UPDATE',
                [it.item_id, id]
            );
            if (rows.length === 0) {
                const error = new Error('El ítem no pertenece a esta orden de despacho.');
                error.status = 400;
                throw error;
            }

            const remaining = Number(rows[0].total_qty) - Number(rows[0].delivered_qty);
            if (qty > remaining) {
                const error = new Error(`La cantidad a entregar (${qty}) excede lo pendiente (${remaining}).`);
                error.status = 400;
                throw error;
            }

            await conn.query(
                'UPDATE dispatch_items SET delivered_qty = delivered_qty + ? WHERE id = ?',
                [qty, it.item_id]
            );
        }

        const [allItems] = await conn.query(
            'SELECT total_qty, delivered_qty FROM dispatch_items WHERE dispatch_order_id = ?',
            [id]
        );
        let allDelivered = allItems.length > 0;
        let anyDelivered = false;
        for (const row of allItems) {
            if (Number(row.delivered_qty) < Number(row.total_qty)) allDelivered = false;
            if (Number(row.delivered_qty) > 0) anyDelivered = true;
        }

        let status = 'Pendiente';
        if (allDelivered) status = 'Entregado';
        else if (anyDelivered) status = 'Entregado Parcial';

        await conn.query('UPDATE dispatch_orders SET status = ? WHERE id = ?', [status, id]);

        await conn.commit();
        conn.release();
        res.json({ ok: true, status });
    } catch (err) {
        await conn.rollback();
        conn.release();
        console.error(err);
        res.status(err.status || 500).json({ ok: false, error: err.message || String(err) });
    }
});

export default router;