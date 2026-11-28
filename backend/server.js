import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { exec } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import authRoutes from './routes/auth.js';
import documentosRoutes from './routes/documentos.js';
import dispatchesRoutes from './routes/dispatches.js';
import bcvRoutes from './routes/bcv.js';
import clientesRoutes from './routes/clientes.js';
import productosRoutes from './routes/productos.js';
import statsRoutes from './routes/stats.js';
import backupRoutes from './routes/backup.js';
import payrollRoutes from './routes/payroll.js';
import db from './db/db.js';


// ------------------------------------
// Path resolution
// ------------------------------------
// process.pkg is defined when running inside a pkg executable
// process.execPath = full path to the running .exe
// process.cwd()   = current working directory (when run via node in dev)
const BASE_DIR = process.pkg
    ? path.dirname(process.execPath)
    : process.cwd();

const DIST_DIR = path.join(BASE_DIR, 'dist');
const LOG_FILE = path.join(BASE_DIR, 'server.log');

// ------------------------------------
// Write to log file + console
// ------------------------------------
const log = (msg) => {
    const line = `[${new Date().toISOString()}] ${msg}`;
    console.log(line);
    try { fs.appendFileSync(LOG_FILE, line + '\n'); } catch (_) { }
};

// Catch uncaught errors so they go to the log before process exits
process.on('uncaughtException', (err) => {
    log(`UNCAUGHT ERROR: ${err.message}`);
    log(err.stack || '');
    process.exit(1);
});
process.on('unhandledRejection', (reason) => {
    log(`UNHANDLED REJECTION: ${reason}`);
    process.exit(1);
});

// ------------------------------------
// Load .env from exe directory (not cwd)
// ------------------------------------
dotenv.config({ path: path.join(BASE_DIR, '.env') });

// ------------------------------------
// JWT secret
// Production must provide it (e.g. docker-compose env).
// Development generates an ephemeral one (tokens reset on restart).
// ------------------------------------
if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
        console.error('FATAL: JWT_SECRET is not set. Refusing to start in production.');
        process.exit(1);
    }
    process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
    log('JWT_SECRET generated for this session. Tokens will reset after restart.');
}

log(`BASE_DIR: ${BASE_DIR}`);
log(`DIST_DIR: ${DIST_DIR}`);
log(`DB: ${process.env.DB_HOST}/${process.env.DB_NAME}`);

const app = express();
const PORT = process.env.PORT || 3000;
app.disable('x-powered-by');

// ------------------------------------
// Middleware
// ------------------------------------
const corsOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

if (corsOrigins.length > 0) {
    app.use(cors({ origin: corsOrigins }));
} else if (process.env.NODE_ENV !== 'production') {
    // Dev convenience (Vite on another port); production is same-origin
    app.use(cors());
}
app.use(express.json({ limit: '1mb' }));

// Health check (used by Docker)
app.get('/api/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({ ok: true, status: 'up' });
    } catch (err) {
        res.status(503).json({ ok: false, status: 'db-unreachable', error: err.message });
    }
});

// Serve React frontend static build
if (!fs.existsSync(DIST_DIR)) {
    log(`WARNING: dist/ folder not found at ${DIST_DIR}`);
} else {
    log(`Serving static files from: ${DIST_DIR}`);
    app.use(express.static(DIST_DIR, { maxAge: '1h', index: false }));
}

// ------------------------------------
// API Routes
// ------------------------------------
app.use('/api', authRoutes);
app.use('/api', documentosRoutes);
app.use('/api', dispatchesRoutes);
app.use('/api/bcv', bcvRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api', statsRoutes);
app.use('/api/system', backupRoutes);
app.use('/api/payroll', payrollRoutes);

// Unknown API route (do not fall through to the SPA)
app.use('/api', (req, res) => {
    res.status(404).json({ ok: false, error: 'Ruta no encontrada' });
});

// SPA fallback for React Router
app.get('*', (req, res) => {
    const indexPath = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
        res.set('Cache-Control', 'no-cache');
        res.sendFile(indexPath);
    } else {
        res.status(404).send('Frontend not found. Make sure dist/ folder is next to the executable.');
    }
});

// ------------------------------------
// Start server
// ------------------------------------
app.listen(PORT, () => {
    log(`Server running on http://localhost:${PORT}`);

    // Auto-open browser only when running as packaged exe
    if (process.pkg) {
        const url = `http://localhost:${PORT}`;
        log(`Opening browser at ${url}`);
        exec(`start "" "${url}"`);
    }
});
