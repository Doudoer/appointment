import express from 'express';
import db from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/stats', requireAuth, async (req, res) => {
    try {
        // 1. Total Productos
        const [productosRows] = await db.query("SELECT COUNT(*) as total FROM products");
        const totalProductos = Number(productosRows[0].total || 0);

        // 2. Total Clientes
        const [clientesRows] = await db.query("SELECT COUNT(*) as total FROM clients");
        const totalClientes = Number(clientesRows[0].total || 0);

        // 3. Stats Cotizaciones (CT)
        const [ctStatsRows] = await db.query("SELECT COUNT(*) as count, SUM(total_usd) as total FROM documents WHERE tipo = 'CT'");
        const statsCotizaciones = {
            count: Number(ctStatsRows[0].count || 0),
            total: Number(ctStatsRows[0].total || 0)
        };

        // 4. Stats Notas de Entrega (ND)
        const [ndStatsRows] = await db.query("SELECT COUNT(*) as count, SUM(total_usd) as total FROM documents WHERE tipo = 'ND'");
        const statsNotasEntrega = {
            count: Number(ndStatsRows[0].count || 0),
            total: Number(ndStatsRows[0].total || 0)
        };

        // 5. Ventas del Mes Actual (Excluyendo CT)
        const [ventasMesActualRows] = await db.query(`
            SELECT SUM(total_usd) as total 
            FROM documents 
            WHERE tipo != 'CT' 
            AND MONTH(created_at) = MONTH(CURRENT_DATE()) 
            AND YEAR(created_at) = YEAR(CURRENT_DATE())
        `);
        const ventasMesActual = Number(ventasMesActualRows[0].total || 0);

        // 6. Ventas por Mes (Últimos 12 meses)
        const [ventasMensuales] = await db.query(`
            SELECT 
                DATE_FORMAT(created_at, '%m/%y') as month,
                SUM(total_usd) as total
            FROM documents 
            WHERE tipo != 'CT' 
            AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
            GROUP BY month
            ORDER BY MIN(created_at) ASC
        `);

        // 7. Top Compradores (Mes Actual)
        const [topCompradoresMes] = await db.query(`
            SELECT 
                c.name as name,
                SUM(d.total_usd) as value
            FROM documents d
            JOIN clients c ON d.cliente_id = c.id
            WHERE d.tipo != 'CT'
            AND MONTH(d.created_at) = MONTH(CURRENT_DATE()) 
            AND YEAR(d.created_at) = YEAR(CURRENT_DATE())
            GROUP BY c.id, c.name
            ORDER BY value DESC
            LIMIT 5
        `);

        // 9. Despachos Pendientes
        const [pendingDispatchRows] = await db.query("SELECT COUNT(*) as total FROM dispatch_orders WHERE status IN ('Pendiente', 'Entregado Parcial')");
        const pendingDispatches = Number(pendingDispatchRows[0].total || 0);

        // 10. Bajo Stock (Items con menos de 5 unidades)
        const [lowStockItemsRows] = await db.query("SELECT product_code, description, stock FROM products WHERE stock < 5 ORDER BY stock ASC LIMIT 10");
        const lowStockItems = lowStockItemsRows;

        res.json({
            ok: true,
            data: {
                summary: {
                    totalProductos,
                    totalClientes,
                    ventasMesActual,
                    statsCotizaciones,
                    statsNotasEntrega,
                    totalVentasND: statsNotasEntrega.total,
                    pendingDispatches
                },
                ventasMensuales,
                topCompradoresMes,
                lowStockItems
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ ok: false, error: String(error) });
    }
});

export default router;
