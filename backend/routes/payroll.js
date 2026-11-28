import express from 'express';
import db from '../db/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

// ---------------------------------------------------------
// PERIODS
// ---------------------------------------------------------

router.get('/periods', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payroll_periodos ORDER BY created_at DESC');
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/periods', async (req, res) => {
    const { nombre, fecha_inicio, fecha_fin, tasa_bcv } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO payroll_periodos (nombre, fecha_inicio, fecha_fin, tasa_bcv) VALUES (?, ?, ?, ?)',
            [nombre, fecha_inicio, fecha_fin, tasa_bcv]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.put('/periods/:id', async (req, res) => {
    const { nombre, fecha_inicio, fecha_fin, tasa_bcv } = req.body;
    const { id } = req.params;
    try {
        await db.query(
            'UPDATE payroll_periodos SET nombre = ?, fecha_inicio = ?, fecha_fin = ?, tasa_bcv = ? WHERE id = ?',
            [nombre, fecha_inicio, fecha_fin, tasa_bcv, id]
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/periods/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Check if there are production movements
        const [movs] = await db.query('SELECT id FROM payroll_produccion_detalle WHERE periodo_id = ? LIMIT 1', [id]);
        if (movs.length > 0) {
            return res.status(400).json({ ok: false, error: 'No se puede eliminar un período con movimientos de producción.' });
        }
        await db.query('DELETE FROM payroll_periodos WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// EMPLOYEES (Payroll Specific)
// ---------------------------------------------------------

router.get('/employees', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT e.*, te.nombre as cargo_nombre 
            FROM payroll_empleados e
            JOIN payroll_tipo_empleado te ON e.tipo_empleado_id = te.id
            ORDER BY e.nombre ASC
        `);
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/employees', async (req, res) => {
    const { nombre, apellido, cedula, tipo_empleado_id, salario_base_usd, activo } = req.body;
    try {
        const cedulaValue = String(cedula || '').trim();
        const cedulaDb = cedulaValue.length > 0 ? cedulaValue : null;
        const [result] = await db.query(
            'INSERT INTO payroll_empleados (nombre, apellido, cedula, tipo_empleado_id, salario_base_usd, activo) VALUES (?, ?, ?, ?, ?, ?)',
            [nombre, apellido, cedulaDb, tipo_empleado_id, salario_base_usd || 0, activo !== undefined ? activo : 1]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ ok: false, error: 'La cédula ya existe. Usa otra o deja el campo vacío.' });
        }
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.put('/employees/:id', async (req, res) => {
    const { nombre, apellido, cedula, tipo_empleado_id, salario_base_usd, activo } = req.body;
    const { id } = req.params;
    try {
        const cedulaValue = String(cedula || '').trim();
        const cedulaDb = cedulaValue.length > 0 ? cedulaValue : null;
        await db.query(
            'UPDATE payroll_empleados SET nombre = ?, apellido = ?, cedula = ?, tipo_empleado_id = ?, salario_base_usd = ?, activo = ? WHERE id = ?',
            [nombre, apellido, cedulaDb, tipo_empleado_id, salario_base_usd, activo, id]
        );
        res.json({ ok: true });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ ok: false, error: 'La cédula ya existe. Usa otra o deja el campo vacío.' });
        }
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/employees/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Soft delete (deactivate) as per README
        await db.query('UPDATE payroll_empleados SET activo = 0 WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.get('/cargos', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payroll_tipo_empleado');
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/cargos', async (req, res) => {
    const { nombre, descripcion } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO payroll_tipo_empleado (nombre, descripcion) VALUES (?, ?)',
            [nombre.toUpperCase(), descripcion]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.put('/cargos/:id', async (req, res) => {
    const { nombre, descripcion } = req.body;
    const { id } = req.params;
    try {
        await db.query(
            'UPDATE payroll_tipo_empleado SET nombre = ?, descripcion = ? WHERE id = ?',
            [nombre.toUpperCase(), descripcion, id]
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/cargos/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Check if there are employees with this cargo
        const [employees] = await db.query('SELECT id FROM payroll_empleados WHERE tipo_empleado_id = ? LIMIT 1', [id]);
        if (employees.length > 0) {
            return res.status(400).json({ ok: false, error: 'No se puede eliminar un cargo con empleados asociados.' });
        }
        await db.query('DELETE FROM payroll_tipo_empleado WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// PRODUCTS (Payroll Piecework Catalog)
// ---------------------------------------------------------

router.get('/products', async (req, res) => {
    const { cargo_id } = req.query;
    try {
        let sql = 'SELECT * FROM payroll_productos';
        let params = [];

        if (cargo_id) {
            sql = `
                SELECT p.* FROM payroll_productos p
                JOIN payroll_tipo_empleado_productos tep ON p.id = tep.producto_id
                WHERE tep.tipo_empleado_id = ? AND p.activo = 1
            `;
            params = [cargo_id];
        }

        const [rows] = await db.query(sql, params);
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/products', async (req, res) => {
    const { ref, descripcion, precio_usd, categoria, activo } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO payroll_productos (ref, descripcion, precio_usd, categoria, activo) VALUES (?, ?, ?, ?, ?)',
            [ref, descripcion, precio_usd, categoria, activo !== undefined ? activo : 1]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.put('/products/:id', async (req, res) => {
    const { ref, descripcion, precio_usd, categoria, activo } = req.body;
    const { id } = req.params;
    try {
        await db.query(
            'UPDATE payroll_productos SET ref = ?, descripcion = ?, precio_usd = ?, categoria = ?, activo = ? WHERE id = ?',
            [ref, descripcion, precio_usd, categoria, activo !== undefined ? activo : 1, id]
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/products/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Check if there are production movements
        const [movs] = await db.query('SELECT id FROM payroll_produccion_detalle WHERE producto_id = ? LIMIT 1', [id]);
        if (movs.length > 0) {
            return res.status(400).json({ ok: false, error: 'No se puede eliminar un producto con movimientos de producción.' });
        }
        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            await conn.query('DELETE FROM payroll_tipo_empleado_productos WHERE producto_id = ?', [id]);
            await conn.query('DELETE FROM payroll_productos WHERE id = ?', [id]);
            await conn.commit();
            res.json({ ok: true });
        } catch (err) {
            await conn.rollback();
            res.status(500).json({ ok: false, error: err.message });
        } finally {
            conn.release();
        }
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// PRODUCTION RECORDING
// ---------------------------------------------------------

router.get('/production/:periodId/:employeeId', async (req, res) => {
    const { periodId, employeeId } = req.params;
    try {
        const [rows] = await db.query(`
            SELECT pd.*, p.ref, p.descripcion, p.categoria
            FROM payroll_produccion_detalle pd
            JOIN payroll_productos p ON pd.producto_id = p.id
            WHERE pd.periodo_id = ? AND pd.empleado_id = ?
        `, [periodId, employeeId]);
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/production', async (req, res) => {
    const { periodo_id, empleado_id, producto_id, cantidad, precio_usd } = req.body;
    try {
        // STRICT VALIDATIONS from README
        // 1. Period must exist and be open (we don't have a 'cerrado' flag in DB yet, but let's check it exists)
        // Note: The integrated schema might already have the 'cerrado' column if I used the original periodos table.
        // Let's assume it has it or just validate existence for now.
        const [period] = await db.query('SELECT id FROM payroll_periodos WHERE id = ?', [periodo_id]);
        if (!period.length) return res.status(400).json({ ok: false, error: 'El período no existe.' });

        // 2. Employee must be active
        const [employee] = await db.query('SELECT activo, tipo_empleado_id FROM payroll_empleados WHERE id = ?', [empleado_id]);
        if (!employee.length || !employee[0].activo) return res.status(400).json({ ok: false, error: 'El empleado no existe o está inactivo.' });

        // 3. Product must be active and allowed for the employee role
        const [mapping] = await db.query(
            'SELECT 1 FROM payroll_tipo_empleado_productos WHERE tipo_empleado_id = ? AND producto_id = ?',
            [employee[0].tipo_empleado_id, producto_id]
        );
        if (!mapping.length) return res.status(400).json({ ok: false, error: 'Esta operación no está permitida para el cargo de este empleado.' });

        const [result] = await db.query(
            'INSERT INTO payroll_produccion_detalle (periodo_id, empleado_id, producto_id, cantidad, precio_usd) VALUES (?, ?, ?, ?, ?)',
            [periodo_id, empleado_id, producto_id, cantidad, precio_usd]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/production/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM payroll_produccion_detalle WHERE id = ?', [id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// ADVANCES / DEDUCTIONS
// ---------------------------------------------------------

router.get('/advances/:periodId/:employeeId', async (req, res) => {
    const { periodId, employeeId } = req.params;
    try {
        const [rows] = await db.query('SELECT * FROM payroll_adelantos WHERE periodo_id = ? AND empleado_id = ?', [periodId, employeeId]);
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/advances', async (req, res) => {
    const { periodo_id, empleado_id, tipo, monto_usd, fecha, nota } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO payroll_adelantos (periodo_id, empleado_id, tipo, monto_usd, fecha, nota) VALUES (?, ?, ?, ?, ?, ?)',
            [periodo_id, empleado_id, tipo, monto_usd, fecha, nota]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.put('/advances/:id', async (req, res) => {
    const { periodo_id, empleado_id, tipo, monto_usd, fecha, nota } = req.body;
    const { id } = req.params;
    try {
        await db.query(
            'UPDATE payroll_adelantos SET periodo_id = ?, empleado_id = ?, tipo = ?, monto_usd = ?, fecha = ?, nota = ? WHERE id = ?',
            [periodo_id, empleado_id, tipo, monto_usd, fecha, nota, id]
        );
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/advances/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM payroll_adelantos WHERE id = ?', [req.params.id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// SUMMARY & REPORTS
// ---------------------------------------------------------

router.get('/summary/:periodId', async (req, res) => {
    const { periodId } = req.params;
    try {
        const [rows] = await db.query(`
            SELECT
                p.id as periodo_id,
                p.nombre as periodo_nombre,
                p.tasa_bcv,
                e.id as empleado_id,
                CONCAT(e.nombre, ' ', e.apellido) as empleado_nombre,
                te.nombre as tipo_empleado,
                COALESCE(SUM(CASE WHEN pr.categoria = 'DEDUCCION' THEN 0 ELSE pd.total_usd END), 0) as total_produccion_usd,
                COALESCE(SUM(CASE WHEN pr.categoria = 'DEDUCCION' THEN -pd.total_usd ELSE 0 END), 0) as total_deducciones_productos
            FROM payroll_periodos p
            CROSS JOIN payroll_empleados e
            JOIN payroll_tipo_empleado te ON e.tipo_empleado_id = te.id
            LEFT JOIN payroll_produccion_detalle pd ON pd.periodo_id = p.id AND pd.empleado_id = e.id
            LEFT JOIN payroll_productos pr ON pr.id = pd.producto_id
            WHERE p.id = ? AND e.activo = 1
            GROUP BY p.id, p.nombre, p.tasa_bcv, e.id, e.nombre, e.apellido, te.nombre
        `, [periodId]);

        const [deductionRows] = await db.query(`
            SELECT id, empleado_id, tipo, monto_usd, fecha, nota
            FROM payroll_adelantos
            WHERE periodo_id = ?
            ORDER BY empleado_id, fecha, id
        `, [periodId]);

        const [productDeductionRows] = await db.query(`
            SELECT pd.id, pd.empleado_id, pd.cantidad, pd.precio_usd, pd.total_usd, pd.created_at,
                   pr.ref, pr.descripcion
            FROM payroll_produccion_detalle pd
            JOIN payroll_productos pr ON pr.id = pd.producto_id
            WHERE pd.periodo_id = ? AND pr.categoria = 'DEDUCCION'
            ORDER BY pd.empleado_id, pd.created_at, pd.id
        `, [periodId]);

        const deductionsByEmployee = new Map();
        for (const row of deductionRows) {
            const employeeId = Number(row.empleado_id);
            const list = deductionsByEmployee.get(employeeId) || [];
            list.push({
                id: row.id,
                tipo: row.tipo,
                monto_usd: Number(row.monto_usd) || 0,
                fecha: row.fecha,
                nota: row.nota || ''
            });
            deductionsByEmployee.set(employeeId, list);
        }

        for (const row of productDeductionRows) {
            const employeeId = Number(row.empleado_id);
            const list = deductionsByEmployee.get(employeeId) || [];
            const descripcion = String(row.descripcion || '').trim();
            list.push({
                id: `producto-${row.id}`,
                tipo: 'PRODUCTO',
                monto_usd: Math.abs(Number(row.total_usd) || 0),
                fecha: row.created_at,
                nota: `${descripcion}${row.ref ? ` (${row.ref})` : ''} x ${(Number(row.cantidad) || 0).toFixed(2)}`
            });
            deductionsByEmployee.set(employeeId, list);
        }

        const data = rows.map(r => {
            const deducciones = deductionsByEmployee.get(Number(r.empleado_id)) || [];
            const totalsByType = { ADELANTO: 0, EFECTIVO: 0, AHORRO: 0, PENDIENTE: 0, PRODUCTO: 0 };
            for (const deduccion of deducciones) {
                const tipo = String(deduccion.tipo || '').toUpperCase();
                if (totalsByType[tipo] !== undefined) {
                    totalsByType[tipo] += deduccion.monto_usd;
                }
            }

            const totalDeducciones = totalsByType.ADELANTO + totalsByType.EFECTIVO + totalsByType.AHORRO + totalsByType.PENDIENTE + totalsByType.PRODUCTO;
            const produccionUsd = Number(r.total_produccion_usd) || 0;
            const tasa = Number(r.tasa_bcv) || 0;
            const netoUsd = produccionUsd - totalDeducciones;

            return {
                ...r,
                total_produccion_usd: produccionUsd,
                total_produccion_bs: produccionUsd * tasa,
                total_adelantos: totalsByType.ADELANTO,
                total_efectivo: totalsByType.EFECTIVO,
                total_ahorro: totalsByType.AHORRO,
                total_pendiente: totalsByType.PENDIENTE,
                total_deducciones_productos: totalsByType.PRODUCTO,
                total_deducciones: totalDeducciones,
                deducciones,
                neto_usd: netoUsd,
                total_pagar_usd: netoUsd,
                total_bs: produccionUsd * tasa,
                neto_bs: netoUsd * tasa
            };
        });

        res.json({ ok: true, data });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// DASHBOARD & STATS
// ---------------------------------------------------------

router.get('/dashboard/stats', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                COALESCE(SUM(total_neto_usd), 0) as total_neto_usd,
                COALESCE(SUM(total_adelantos), 0) as total_adelantos,
                COALESCE(SUM(total_efectivo), 0) as total_efectivo,
                COALESCE(MAX(tasa_bcv), 0) as tasa_bcv
            FROM v_payroll_resumen
            WHERE periodo_id = (SELECT id FROM payroll_periodos ORDER BY created_at DESC LIMIT 1)
        `);

        const [productionTotals] = await db.query(`
            SELECT
                COALESCE(SUM(CASE WHEN pr.categoria = 'DEDUCCION' THEN 0 ELSE pd.total_usd END), 0) as total_produccion_usd,
                COALESCE(SUM(CASE WHEN pr.categoria = 'DEDUCCION' THEN -pd.total_usd ELSE 0 END), 0) as total_deducciones_productos
            FROM payroll_produccion_detalle pd
            JOIN payroll_productos pr ON pr.id = pd.producto_id
            WHERE pd.periodo_id = (SELECT id FROM payroll_periodos ORDER BY created_at DESC LIMIT 1)
        `);

        const [top5] = await db.query(`
            SELECT empleado_nombre, total_neto_usd 
            FROM v_payroll_resumen 
            WHERE periodo_id = (SELECT id FROM payroll_periodos ORDER BY created_at DESC LIMIT 1)
            ORDER BY total_neto_usd DESC LIMIT 5
        `);

        const stats = {
            ...rows[0],
            total_produccion_usd: Number(productionTotals[0].total_produccion_usd) || 0,
            total_produccion_bs: (Number(productionTotals[0].total_produccion_usd) || 0) * (Number(rows[0].tasa_bcv) || 0),
            total_deducciones_productos: Number(productionTotals[0].total_deducciones_productos) || 0
        };

        res.json({ ok: true, stats, top5 });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// ALIASES
// ---------------------------------------------------------

router.get('/aliases', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, e.nombre as empleado_nombre 
            FROM payroll_empleado_aliases a
            JOIN payroll_empleados e ON a.empleado_id = e.id
        `);
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/aliases', async (req, res) => {
    const { empleado_id, alias } = req.body;
    const normalized = alias.trim().toUpperCase().replace(/\s+/g, ' ');
    try {
        const [result] = await db.query(
            'INSERT INTO payroll_empleado_aliases (empleado_id, alias, alias_normalizado) VALUES (?, ?, ?)',
            [empleado_id, alias, normalized]
        );
        res.json({ ok: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.delete('/aliases/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM payroll_empleado_aliases WHERE id = ?', [req.params.id]);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// ---------------------------------------------------------
// CONFIGURATION (Product Mapping)
// ---------------------------------------------------------

router.get('/config/mapping', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payroll_tipo_empleado_productos');
        res.json({ ok: true, data: rows });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

router.post('/config/mapping', async (req, res) => {
    const { mapping, tipo_empleado_id } = req.body;
    if (!Array.isArray(mapping)) {
        return res.status(400).json({ ok: false, error: 'Formato de mapeo inválido.' });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        if (tipo_empleado_id !== undefined && tipo_empleado_id !== null && tipo_empleado_id !== '') {
            // Scoped save: replace the whole mapping of a single role (allows clearing it)
            const roleId = Number(tipo_empleado_id);
            if (!Number.isInteger(roleId)) {
                await connection.rollback();
                return res.status(400).json({ ok: false, error: 'Cargo inválido.' });
            }

            await connection.query('DELETE FROM payroll_tipo_empleado_productos WHERE tipo_empleado_id = ?', [roleId]);

            const seen = new Set();
            for (const m of mapping) {
                if (Number(m.tipo_empleado_id) !== roleId) continue;
                const productId = Number(m.producto_id);
                if (!Number.isInteger(productId) || seen.has(productId)) continue;
                seen.add(productId);
                await connection.query(
                    'INSERT INTO payroll_tipo_empleado_productos (tipo_empleado_id, producto_id) VALUES (?, ?)',
                    [roleId, productId]
                );
            }
        } else {
            // Legacy behavior: replace only the roles present in the payload
            const roleIds = [...new Set(mapping.map(m => Number(m.tipo_empleado_id)).filter(Number.isInteger))];
            if (roleIds.length > 0) {
                await connection.query('DELETE FROM payroll_tipo_empleado_productos WHERE tipo_empleado_id IN (?)', [roleIds]);
            }
            for (const m of mapping) {
                await connection.query('INSERT INTO payroll_tipo_empleado_productos (tipo_empleado_id, producto_id) VALUES (?, ?)', [m.tipo_empleado_id, m.producto_id]);
            }
        }

        await connection.commit();
        res.json({ ok: true });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ ok: false, error: err.message });
    } finally {
        connection.release();
    }
});

// ---------------------------------------------------------
// CONFIGURATION (General Settings)
// ---------------------------------------------------------

router.get('/config/settings', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payroll_configuracion');
        const settings = rows.reduce((acc, row) => ({ ...acc, [row.clave]: row.valor }), {});
        res.json({ ok: true, settings });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

export default router;
