import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'cinematic_super_secret_key_change_in_production';
export function signToken(user) {
    return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}
export function optionalAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
        const token = header.slice(7);
        try {
            req.user = jwt.verify(token, JWT_SECRET);
        }
        catch {
            // ignore invalid optional token
        }
    }
    next();
}
export function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Authentication required' });
        return;
    }
    try {
        req.user = jwt.verify(header.slice(7), JWT_SECRET);
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}
export function requireAdmin(req, res, next) {
    requireAuth(req, res, () => {
        if (req.user?.role !== 'admin') {
            res.status(403).json({ error: 'Admin privileges required' });
            return;
        }
        next();
    });
}
