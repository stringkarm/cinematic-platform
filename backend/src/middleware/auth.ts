import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/database.js';

export type UserRole = 'customer' | 'admin' | 'staff';

export const ALL_STAFF_PERMISSIONS = ['analytics', 'movies', 'showtimes', 'reservations', 'cinemas'] as const;

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET = process.env.JWT_SECRET || 'cinematic_super_secret_key_change_in_production';

export function parsePermissions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '7d' });
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const token = header.slice(7);
    try {
      req.user = jwt.verify(token, JWT_SECRET) as AuthUser;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, async () => {
    const db = getDb();
    const result = await db.query<{ role: string; is_active: number | boolean }>(
      'SELECT role, is_active FROM users WHERE id = $1',
      [req.user!.id]
    );
    const row = result.rows[0];
    const active = row && row.is_active !== false && Number(row.is_active) !== 0;
    if (!row || !active || row.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    next();
  });
}

export function requireStaffOrAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, async () => {
    const db = getDb();
    const result = await db.query<{ role: string; is_active: number | boolean }>(
      'SELECT role, is_active FROM users WHERE id = $1',
      [req.user!.id]
    );
    const row = result.rows[0];
    const active = row && row.is_active !== false && Number(row.is_active) !== 0;
    if (!row || !active || (row.role !== 'admin' && row.role !== 'staff')) {
      res.status(403).json({ error: 'Staff or Administrator privileges required' });
      return;
    }
    next();
  });
}

export function requirePermission(permission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    requireAuth(req, res, async () => {
      const db = getDb();
      const result = await db.query<{ role: string; permissions: string; is_active: number | boolean }>(
        'SELECT role, permissions, is_active FROM users WHERE id = $1',
        [req.user!.id]
      );
      const row = result.rows[0];
      const active = row && row.is_active !== false && Number(row.is_active) !== 0;
      if (!row || !active) {
        res.status(403).json({ error: 'Account is inactive or missing' });
        return;
      }
      if (row.role === 'admin') {
        next();
        return;
      }
      if (row.role === 'staff' && parsePermissions(row.permissions).includes(permission)) {
        next();
        return;
      }
      res.status(403).json({ error: `Permission "${permission}" is required` });
    });
  };
}
