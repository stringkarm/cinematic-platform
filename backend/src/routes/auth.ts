import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { hashPassword, verifyPassword } from '../db/seed.js';
import { AuthRequest, requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  contactNumber: z.string().optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
    return;
  }
  const { fullName, email, password, contactNumber } = parsed.data;
  const db = getDb();

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length > 0) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const passwordHash = hashPassword(password);
  const created = await db.query<{ id: number; full_name: string; email: string; role: 'customer' | 'admin'; contact_number: string }>(
    `INSERT INTO users (full_name, email, password_hash, contact_number, role)
     VALUES ($1, $2, $3, $4, 'customer')
     RETURNING id, full_name, email, role, contact_number`,
    [fullName, email.toLowerCase(), passwordHash, contactNumber]
  );

  const row = created.rows[0];
  const user = { id: row.id, email: row.email, fullName: row.full_name, role: row.role };
  const token = signToken(user);
  res.status(201).json({ token, user: { ...user, contactNumber: row.contact_number } });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const { email, password } = parsed.data;
  const db = getDb();

  const result = await db.query<{
    id: number;
    full_name: string;
    email: string;
    password_hash: string;
    role: 'customer' | 'admin';
    contact_number: string;
  }>('SELECT id, full_name, email, password_hash, role, contact_number FROM users WHERE email = $1', [email.toLowerCase()]);

  const row = result.rows[0];
  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const user = { id: row.id, email: row.email, fullName: row.full_name, role: row.role };
  const token = signToken(user);
  res.json({ token, user: { ...user, contactNumber: row.contact_number } });
});

router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  const db = getDb();
  const result = await db.query<{
    id: number;
    full_name: string;
    email: string;
    role: 'customer' | 'admin';
    contact_number: string;
  }>('SELECT id, full_name, email, role, contact_number FROM users WHERE id = $1', [req.user!.id]);

  if (result.rows.length === 0) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const row = result.rows[0];
  res.json({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    contactNumber: row.contact_number,
  });
});

export default router;
