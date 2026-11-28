import express from 'express';
import db from '../db/db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/backup', requireAdmin, async (req, res) => {
    console.log('--- Iniciando respaldo de base de datos ---');
    try {
        // Get all tables
        const [tables] = await db.query('SHOW TABLES');

        if (!tables || tables.length === 0) {
            console.log('No se encontraron tablas en la base de datos.');
            return res.status(200).send('-- No tables found in database');
        }

        const dbNameKey = Object.keys(tables[0])[0];
        const tableNames = tables.map(t => t[dbNameKey]);
        console.log(`Tablas detectadas: ${tableNames.join(', ')}`);

        let sqlDump = `-- Backup generated on ${new Date().toISOString()}\n\n`;
        sqlDump += `SET FOREIGN_KEY_CHECKS = 0;\n\n`;

        for (const tableName of tableNames) {
            console.log(`Procesando tabla: ${tableName}...`);
            // Get create table statement
            const [createTable] = await db.query(`SHOW CREATE TABLE \`${tableName}\``);
            sqlDump += `-- Structure for table ${tableName}\n`;
            sqlDump += `DROP TABLE IF EXISTS \`${tableName}\`;\n`;
            sqlDump += createTable[0]['Create Table'] + ';\n\n';

            // Get data
            const [rows] = await db.query(`SELECT * FROM \`${tableName}\``);
            if (rows.length > 0) {
                console.log(`Exportando ${rows.length} filas de ${tableName}...`);
                sqlDump += `-- Data for table ${tableName}\n`;
                sqlDump += `INSERT INTO \`${tableName}\` VALUES \n`;
                const values = rows.map(row => {
                    const rowValues = Object.values(row).map(val => {
                        if (val === null) return 'NULL';
                        if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
                        if (val instanceof Date) return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
                        if (typeof val === 'object') return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
                        return val;
                    });
                    return `(${rowValues.join(', ')})`;
                });
                sqlDump += values.join(',\n') + ';\n\n';
            }
        }

        sqlDump += `SET FOREIGN_KEY_CHECKS = 1;\n`;
        console.log('--- Respaldo generado con éxito ---');

        res.setHeader('Content-Type', 'application/sql');
        res.setHeader('Content-Disposition', `attachment; filename=backup_${new Date().getTime()}.sql`);
        res.send(sqlDump);

    } catch (error) {
        console.error('CRITICAL: Error during database backup:', error);
        res.status(500).json({ ok: false, error: 'Error interno al generar el backup: ' + String(error) });
    }
});

export default router;
