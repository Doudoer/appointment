import express from 'express';
import https from 'node:https';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function fetchJson(url) {
    return new Promise((resolve, reject) => {
        https.get(url, res => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try { const j = JSON.parse(data); resolve(j); } catch (err) { reject(err); }
            });
        }).on('error', err => reject(err));
    });
}

router.get('/', requireAuth, async (req, res) => {
    const url = 'https://exchange.vcoud.com/coins/latest?type=bolivar';
    try {
        const j = await fetchJson(url);
        let price = null;

        if (j == null) price = null;
        else if (typeof j.price === 'number' || typeof j.price === 'string') price = Number(j.price);
        else if (Array.isArray(j.data) && j.data.length > 0 && (j.data[0].price !== undefined)) price = Number(j.data[0].price);
        else if (j.data && (j.data.price !== undefined)) price = Number(j.data.price);
        else if (Array.isArray(j) && j.length > 0 && j[0].price !== undefined) price = Number(j[0].price);

        res.json({ ok: true, price: isNaN(price) ? null : price, raw: j });
    } catch (err) {
        res.status(500).json({ ok: false, error: String(err) });
    }
});

export default router;
