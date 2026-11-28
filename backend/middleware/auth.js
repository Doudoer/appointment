import jwt from 'jsonwebtoken';

const extractToken = (req) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    return authHeader.split(' ')[1];
};

export const requireAuth = (req, res, next) => {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ ok: false, error: 'No autenticado' });
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        return res.status(401).json({ ok: false, error: 'Token inválido' });
    }
};

export const requireAdmin = (req, res, next) => {
    requireAuth(req, res, () => {
        if (req.user?.role !== 'admin') {
            return res.status(403).json({ ok: false, error: 'No autorizado' });
        }
        next();
    });
};