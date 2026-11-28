import express from 'express';
import db from '../db/db.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/documentos', requireAuth, async (req, res) => {
    try {
        const [rows] = await db.query(`
      SELECT d.id, d.doc_number, d.tipo, d.currency, d.total_usd, d.created_at, d.bcv_rate, c.name as cliente 
      FROM documents d 
      LEFT JOIN clients c ON d.cliente_id = c.id 
      ORDER BY d.created_at DESC LIMIT 200
    `);
        res.json({ ok: true, data: rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ ok: false, error: String(error) });
    }
});

router.post('/documentos', requireAuth, async (req, res) => {
    const body = req.body;
    const { tipo = 'CT', currency = 'USD', exchange_rate = 1.0, bcv_rate = null, items = [] } = body;
    const include_tax = (typeof body.include_tax === 'boolean') ? body.include_tax : true;
    const cliente_id = body.cliente_id === '' || body.cliente_id == null ? null : Number(body.cliente_id);

    let bcv_rate_to_store = bcv_rate == null ? null : bcv_rate;
    if ((currency || '').toUpperCase() === 'VES') {
        if (bcv_rate_to_store == null) bcv_rate_to_store = exchange_rate;
    } else {
        bcv_rate_to_store = null;
    }

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ ok: false, error: 'Items vacíos' });
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // get and increment counter atomically
        const [cRows] = await conn.query('SELECT value FROM counters WHERE name = ? FOR UPDATE', [tipo]);
        let next = 1;
        if (cRows.length === 0) {
            await conn.query('INSERT INTO counters (name, value) VALUES (?, ?)', [tipo, 1]);
            next = 1;
        } else {
            next = cRows[0].value + 1;
            await conn.query('UPDATE counters SET value = ? WHERE name = ?', [next, tipo]);
        }

        const year = new Date().getFullYear();
        const docNumber = `${tipo}-${year}-${String(next).padStart(6, '0')}`;

        // calculate totals
        let subtotal = 0;
        for (const it of items) {
            const q = Number(it.quantity || 0);
            const up = Number(it.unit_price_usd || 0);
            const disc = Number(it.discount || 0);
            subtotal += (q * up - disc);
        }

        let tax = 0;
        const cur = ((currency || '').toUpperCase());
        if (cur !== 'USD' && include_tax) {
            tax = +(subtotal * 0.16).toFixed(2);
        }
        const total = +(subtotal + tax).toFixed(2);

        const rateForBsf = (bcv_rate_to_store != null) ? Number(bcv_rate_to_store) : Number(exchange_rate || 1);
        const subtotal_bsf = +(subtotal * rateForBsf).toFixed(2);
        const tax_bsf = +(tax * rateForBsf).toFixed(2);
        const total_bsf = +(total * rateForBsf).toFixed(2);

        const [resDb] = await conn.query(
            `INSERT INTO documents 
      (doc_number, tipo, cliente_id, currency, exchange_rate, bcv_rate, subtotal_usd, tax_usd, total_usd, subtotal_bsf, tax_bsf, total_bsf) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [docNumber, tipo, cliente_id, currency, exchange_rate, bcv_rate_to_store, subtotal.toFixed(2), tax.toFixed(2), total.toFixed(2), subtotal_bsf, tax_bsf, total_bsf]
        );
        const docId = resDb.insertId;

        // insert items
        const dispatchItems = [];
        for (const it of items) {
            const q = Number(it.quantity || 0);
            const up = Number(it.unit_price_usd || 0);
            const disc = Number(it.discount || 0);
            const lineTotal = +(q * up - disc).toFixed(2);
            const unit_bsf = +(up * rateForBsf).toFixed(4);
            const total_bsf_line = +(lineTotal * rateForBsf).toFixed(2);

            const [resItem] = await conn.query(
                `INSERT INTO document_items 
         (document_id, product_id, description, quantity, unit_price_usd, discount, total_usd, unit_price_bsf, total_bsf) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [docId, it.product_id || null, it.description || null, q, up, disc, lineTotal, unit_bsf, total_bsf_line]
            );

            if (tipo === 'ND') {
                dispatchItems.push({
                    product_id: it.product_id || null,
                    description: it.description || null,
                    quantity: q
                });
            }
        }

        // Automatic Dispatch for ND
        if (tipo === 'ND') {
            const [resDisp] = await conn.query(
                'INSERT INTO dispatch_orders (document_id, number, status, created_at) VALUES (?, ?, ?, NOW())',
                [docId, docNumber, 'Pendiente']
            );
            const dispatchId = resDisp.insertId;

            for (const di of dispatchItems) {
                await conn.query(
                    'INSERT INTO dispatch_items (dispatch_order_id, product_id, description, total_qty, delivered_qty) VALUES (?, ?, ?, ?, ?)',
                    [dispatchId, di.product_id, di.description, di.quantity, 0]
                );
            }
        }

        await conn.commit();
        conn.release();
        res.json({
            ok: true,
            doc_number: docNumber,
            id: docId,
            subtotal_bsf,
            tax_bsf,
            total_bsf,
            bcv_rate: bcv_rate_to_store
        });
    } catch (err) {
        await conn.rollback();
        conn.release();
        console.error(err);
        res.status(500).json({ ok: false, error: String(err) });
    }
});

router.get('/documentos/:id', requireAuth, async (req, res) => {
    const { id } = req.params;
    try {
        const [docs] = await db.query(`
            SELECT d.*, c.name as cliente, c.rif_ci as cliente_rif, c.address as cliente_address, c.phone as cliente_phone
            FROM documents d 
            LEFT JOIN clients c ON d.cliente_id = c.id 
            WHERE d.id = ?
        `, [id]);

        if (docs.length === 0) {
            return res.status(404).json({ ok: false, error: 'Documento no encontrado' });
        }

        const doc = docs[0];

        const [items] = await db.query(`
            SELECT * FROM document_items WHERE document_id = ?
        `, [id]);

        doc.items = items;

        res.json({ ok: true, data: doc });
    } catch (error) {
        console.error(error);
        res.status(500).json({ ok: false, error: String(error) });
    }
});
// Delete Document (requires admin)
router.delete('/documentos/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        // Remove dispatch chain first (dispatch_orders references documents)
        await conn.query(
            `DELETE s FROM dispatch_item_sizes s
             JOIN dispatch_items di ON s.dispatch_item_id = di.id
             JOIN dispatch_orders dor ON di.dispatch_order_id = dor.id
             WHERE dor.document_id = ?`,
            [id]
        );
        await conn.query(
            `DELETE di FROM dispatch_items di
             JOIN dispatch_orders dor ON di.dispatch_order_id = dor.id
             WHERE dor.document_id = ?`,
            [id]
        );
        await conn.query('DELETE FROM dispatch_orders WHERE document_id = ?', [id]);
        await conn.query('DELETE FROM document_items WHERE document_id = ?', [id]);
        await conn.query('DELETE FROM documents WHERE id = ?', [id]);
        await conn.commit();
        conn.release();
        res.json({ ok: true });
    } catch (error) {
        await conn.rollback();
        conn.release();
        res.status(500).json({ ok: false, error: String(error) });
    }
});

export default router;
