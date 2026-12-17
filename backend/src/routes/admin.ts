import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { hashPassword } from '../db/seed.js';
import {
  ALL_STAFF_PERMISSIONS,
  AuthRequest,
  parsePermissions,
  requireAdmin,
  requirePermission,
} from '../middleware/auth.js';

const router = Router();

// Analytics Overview
router.get('/analytics', requirePermission('analytics'), async (_req, res) => {
  const db = getDb();

  const totalRes = await db.query<{ cnt: number; revenue: number }>(
    `SELECT COUNT(*) AS cnt, COALESCE(SUM(total_amount), 0) AS revenue
     FROM reservations WHERE status IN ('confirmed', 'completed')`
  );
  const occupiedSeatsRes = await db.query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM reservation_seats WHERE status IN ('held', 'reserved')`
  );
  const totalShowtimeSeatsRes = await db.query<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt
     FROM showtimes st
     JOIN seats s ON s.theater_id = st.theater_id
     WHERE st.status = 'scheduled' AND s.is_active = 1`
  );

  const popularMovies = await db.query(
    `SELECT m.id, m.title, COUNT(r.id) AS bookings, COALESCE(SUM(r.total_amount), 0) AS revenue
     FROM movies m
     LEFT JOIN showtimes st ON st.movie_id = m.id
     LEFT JOIN reservations r ON r.showtime_id = st.id AND r.status IN ('confirmed', 'completed')
     GROUP BY m.id, m.title
     ORDER BY bookings DESC, revenue DESC
     LIMIT 5`
  );

  const popularSchedules = await db.query(
    `SELECT st.id, st.screening_date, st.start_time, st.format, m.title AS movie_title, cb.name AS branch_name, COUNT(r.id) AS bookings
     FROM showtimes st
     JOIN movies m ON m.id = st.movie_id
     JOIN theaters t ON t.id = st.theater_id
     JOIN cinema_branches cb ON cb.id = t.branch_id
     LEFT JOIN reservations r ON r.showtime_id = st.id AND r.status IN ('confirmed', 'completed')
     GROUP BY st.id, st.screening_date, st.start_time, st.format, m.title, cb.name
     ORDER BY bookings DESC
     LIMIT 6`
  );

  const totalCapacity = Number(totalShowtimeSeatsRes.rows[0]?.cnt ?? 0);
  const occupiedSeats = Number(occupiedSeatsRes.rows[0]?.cnt ?? 0);

  res.json({
    totalReservations: Number(totalRes.rows[0]?.cnt ?? 0),
    totalRevenue: Number(totalRes.rows[0]?.revenue ?? 0),
    occupiedSeats,
    availableSeats: Math.max(0, totalCapacity - occupiedSeats),
    popularMovies: popularMovies.rows,
    popularSchedules: popularSchedules.rows,
  });
});

// Movie CRUD
const movieSchema = z.object({
  title: z.string().min(1),
  synopsis: z.string().min(5),
  genre: z.string().min(2),
  duration_minutes: z.number().int().positive(),
  age_rating: z.string().min(1),
  rating: z.number().min(0).max(10),
  ticket_price: z.number().min(0).optional().default(250),
  release_date: z.string().min(4),
  status: z.enum(['now_showing', 'coming_soon', 'archived']),
  is_featured: z.union([z.boolean(), z.number()]).optional().default(false),
  director: z.string().min(2),
  cast_list: z.string().min(2),
  poster_url: z.string().min(5),
  backdrop_url: z.string().min(5),
  trailer_url: z.string().min(1),
});

router.post('/movies', requirePermission('movies'), async (req, res) => {
  const parsed = movieSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid movie data', details: parsed.error.flatten() });
    return;
  }
  const m = parsed.data;
  const db = getDb();
  const featuredFlag = db.isPostgres ? Boolean(m.is_featured) : (m.is_featured ? 1 : 0);

  const result = await db.query(
    `INSERT INTO movies (title, synopsis, genre, duration_minutes, age_rating, rating, ticket_price, release_date, status, is_featured, director, cast_list, poster_url, backdrop_url, trailer_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
    [
      m.title,
      m.synopsis,
      m.genre,
      m.duration_minutes,
      m.age_rating,
      m.rating,
      m.ticket_price,
      m.release_date,
      m.status,
      featuredFlag,
      m.director,
      m.cast_list,
      m.poster_url,
      m.backdrop_url,
      m.trailer_url,
    ]
  );
  res.status(201).json(result.rows[0]);
});

router.put('/movies/:id', requirePermission('movies'), async (req, res) => {
  const parsed = movieSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update data', details: parsed.error.flatten() });
    return;
  }
  const db = getDb();
  const id = Number(req.params.id);
  const existing = await db.query('SELECT * FROM movies WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    res.status(404).json({ error: 'Movie not found' });
    return;
  }
  const current = existing.rows[0] as Record<string, unknown>;
  const merged = { ...current, ...parsed.data };
  const featuredFlag = db.isPostgres ? Boolean(merged.is_featured) : (merged.is_featured ? 1 : 0);

  const result = await db.query(
    `UPDATE movies SET title=$1, synopsis=$2, genre=$3, duration_minutes=$4, age_rating=$5, rating=$6, ticket_price=$7, release_date=$8, status=$9, is_featured=$10, director=$11, cast_list=$12, poster_url=$13, backdrop_url=$14, trailer_url=$15
     WHERE id=$16 RETURNING *`,
    [
      merged.title,
      merged.synopsis,
      merged.genre,
      merged.duration_minutes,
      merged.age_rating,
      merged.rating,
      Number(merged.ticket_price ?? 250),
      merged.release_date,
      merged.status,
      featuredFlag,
      merged.director,
      merged.cast_list,
      merged.poster_url,
      merged.backdrop_url,
      merged.trailer_url,
      id,
    ]
  );
  res.json(result.rows[0]);
});

router.delete('/movies/:id', requirePermission('movies'), async (req, res) => {
  const db = getDb();
  await db.query('DELETE FROM movies WHERE id = $1', [Number(req.params.id)]);
  res.json({ success: true });
});

// Seat Category Pricing Update
router.put('/seat-categories/:id', requirePermission('cinemas'), async (req, res) => {
  const price = Number(req.body.price);
  if (Number.isNaN(price) || price < 0) {
    res.status(400).json({ error: 'Valid price required' });
    return;
  }
  const db = getDb();
  const updated = await db.query('UPDATE seat_categories SET price = $1 WHERE id = $2 RETURNING *', [
    price,
    Number(req.params.id),
  ]);
  res.json(updated.rows[0]);
});

// Showtime Creation with overlap prevention
const showtimeSchema = z.object({
  movie_id: z.number().int().positive(),
  theater_id: z.number().int().positive(),
  screening_date: z.string().min(8),
  start_time: z.string().min(4),
  end_time: z.string().min(4),
  format: z.enum(['2D', '3D', 'IMAX', '4DX']),
});

router.post('/showtimes', requirePermission('showtimes'), async (req, res) => {
  const parsed = showtimeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid showtime data', details: parsed.error.flatten() });
    return;
  }
  const { movie_id, theater_id, screening_date, start_time, end_time, format } = parsed.data;
  if (start_time >= end_time) {
    res.status(400).json({ error: 'End time must be after start time' });
    return;
  }

  const db = getDb();
  const overlap = await db.query(
    `SELECT id, start_time, end_time FROM showtimes
     WHERE theater_id = $1 AND screening_date = $2 AND status = 'scheduled'
     AND NOT (end_time <= $3 OR start_time >= $4)`,
    [theater_id, screening_date, start_time, end_time]
  );

  if (overlap.rows.length > 0) {
    res.status(409).json({
      error: 'Showtime overlaps with an existing screening in this theater.',
      conflicts: overlap.rows,
    });
    return;
  }

  const created = await db.query(
    `INSERT INTO showtimes (movie_id, theater_id, screening_date, start_time, end_time, format, status)
     VALUES ($1,$2,$3,$4,$5,$6,'scheduled') RETURNING *`,
    [movie_id, theater_id, screening_date, start_time, end_time, format]
  );
  res.status(201).json(created.rows[0]);
});

router.delete('/showtimes/:id', requirePermission('showtimes'), async (req, res) => {
  const db = getDb();
  await db.query('DELETE FROM showtimes WHERE id = $1', [Number(req.params.id)]);
  res.json({ success: true });
});

// All Reservations for Admin / Staff
router.get('/reservations', requirePermission('reservations'), async (req, res) => {
  const db = getDb();
  const q = String(req.query.q || '').trim();
  const params: unknown[] = [];
  let filter = '';
  if (q) {
    params.push(`%${q}%`);
    filter = `WHERE r.reference_code LIKE $1 OR LOWER(r.customer_name) LIKE LOWER($1) OR LOWER(r.customer_email) LIKE LOWER($1)`;
  }

  const rowsRes = await db.query(
    `SELECT
      r.*,
      m.title AS movie_title,
      st.screening_date,
      st.start_time,
      st.format,
      t.name AS theater_name,
      cb.name AS branch_name
    FROM reservations r
    JOIN showtimes st ON st.id = r.showtime_id
    JOIN movies m ON m.id = st.movie_id
    JOIN theaters t ON t.id = st.theater_id
    JOIN cinema_branches cb ON cb.id = t.branch_id
    ${filter}
    ORDER BY r.created_at DESC
    LIMIT 100`,
    params
  );

  const enriched = await Promise.all(
    rowsRes.rows.map(async (r: Record<string, unknown>) => {
      const seats = await db.query(
        `SELECT s.seat_code, sc.name AS category_name
         FROM reservation_seats rs
         JOIN seats s ON s.id = rs.seat_id
         JOIN seat_categories sc ON sc.id = s.category_id
         WHERE rs.reservation_id = $1`,
        [r.id]
      );
      return { ...r, seats: seats.rows };
    })
  );

  res.json(enriched);
});

// Team Management (Multiple Administrators & Editable Staff Administrative Access)
const permissionEnum = z.enum(ALL_STAFF_PERMISSIONS);

const createTeamMemberSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  contactNumber: z.string().optional().default(''),
  role: z.enum(['admin', 'staff']),
  jobTitle: z.string().optional().default(''),
  permissions: z.array(permissionEnum).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

const updateTeamMemberSchema = z.object({
  fullName: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().optional(),
  contactNumber: z.string().optional(),
  role: z.enum(['admin', 'staff']).optional(),
  jobTitle: z.string().optional(),
  permissions: z.array(permissionEnum).optional(),
  isActive: z.boolean().optional(),
});

interface TeamRow {
  id: number;
  full_name: string;
  email: string;
  contact_number: string | null;
  role: 'admin' | 'staff';
  job_title: string | null;
  permissions: string;
  is_active: number | boolean;
  created_at: string;
}

function mapTeamRow(row: TeamRow) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    contactNumber: row.contact_number || '',
    role: row.role,
    jobTitle: row.job_title || (row.role === 'admin' ? 'Administrator' : 'Cinema Staff'),
    permissions: row.role === 'admin' ? [...ALL_STAFF_PERMISSIONS] : parsePermissions(row.permissions),
    isActive: row.is_active !== false && Number(row.is_active) !== 0,
    createdAt: row.created_at,
  };
}

router.get('/team', requireAdmin, async (_req, res) => {
  const db = getDb();
  const result = await db.query<TeamRow>(
    `SELECT id, full_name, email, contact_number, role, job_title, permissions, is_active, created_at
     FROM users
     WHERE role IN ('admin', 'staff')
     ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, id ASC`
  );
  res.json(result.rows.map(mapTeamRow));
});

router.post('/team', requireAdmin, async (req, res) => {
  const parsed = createTeamMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid team member details', details: parsed.error.flatten() });
    return;
  }
  const d = parsed.data;
  const db = getDb();
  const emailLower = d.email.toLowerCase();

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [emailLower]);
  if (existing.rows.length > 0) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const permsJson = JSON.stringify(d.role === 'admin' ? [...ALL_STAFF_PERMISSIONS] : d.permissions);
  const activeFlag = db.isPostgres ? d.isActive : (d.isActive ? 1 : 0);
  const passwordHash = hashPassword(d.password);
  const jobTitle = d.jobTitle || (d.role === 'admin' ? 'Administrator' : 'Cinema Staff');

  const created = await db.query<TeamRow>(
    `INSERT INTO users (full_name, email, password_hash, contact_number, role, job_title, permissions, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, full_name, email, contact_number, role, job_title, permissions, is_active, created_at`,
    [d.fullName, emailLower, passwordHash, d.contactNumber, d.role, jobTitle, permsJson, activeFlag]
  );

  res.status(201).json(mapTeamRow(created.rows[0]));
});

router.put('/team/:id', requireAdmin, async (req, res) => {
  const parsed = updateTeamMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid team update payload', details: parsed.error.flatten() });
    return;
  }
  const id = Number(req.params.id);
  const db = getDb();
  const existingRes = await db.query<TeamRow & { password_hash: string }>(
    'SELECT * FROM users WHERE id = $1 AND role IN (\'admin\', \'staff\')',
    [id]
  );
  if (existingRes.rows.length === 0) {
    res.status(404).json({ error: 'Team member not found' });
    return;
  }

  const current = existingRes.rows[0];
  const d = parsed.data;
  const nextRole = d.role ?? current.role;
  const currentActive = current.is_active !== false && Number(current.is_active) !== 0;
  const nextActive = d.isActive ?? currentActive;

  // Guard: never remove/demote/deactivate the last active administrator
  if (current.role === 'admin' && currentActive && (nextRole !== 'admin' || !nextActive)) {
    const adminsRes = await db.query<{ cnt: number }>(
      db.isPostgres
        ? `SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_active = TRUE`
        : `SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_active = 1`
    );
    if (Number(adminsRes.rows[0]?.cnt ?? 0) <= 1) {
      res.status(400).json({ error: 'At least one active Administrator account must remain.' });
      return;
    }
  }

  const nextEmail = (d.email ?? current.email).toLowerCase();
  if (nextEmail !== current.email.toLowerCase()) {
    const emailConflict = await db.query('SELECT id FROM users WHERE email = $1 AND id != $2', [nextEmail, id]);
    if (emailConflict.rows.length > 0) {
      res.status(409).json({ error: 'Another account already uses this email.' });
      return;
    }
  }

  let nextPasswordHash = current.password_hash;
  if (d.password && d.password.trim().length > 0) {
    if (d.password.trim().length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    nextPasswordHash = hashPassword(d.password.trim());
  }

  const nextPerms =
    nextRole === 'admin'
      ? [...ALL_STAFF_PERMISSIONS]
      : (d.permissions ?? parsePermissions(current.permissions));
  const nextActiveDb = db.isPostgres ? nextActive : (nextActive ? 1 : 0);

  const updated = await db.query<TeamRow>(
    `UPDATE users
     SET full_name=$1, email=$2, password_hash=$3, contact_number=$4, role=$5, job_title=$6, permissions=$7, is_active=$8
     WHERE id=$9
     RETURNING id, full_name, email, contact_number, role, job_title, permissions, is_active, created_at`,
    [
      d.fullName ?? current.full_name,
      nextEmail,
      nextPasswordHash,
      d.contactNumber ?? (current.contact_number || ''),
      nextRole,
      d.jobTitle ?? (current.job_title || ''),
      JSON.stringify(nextPerms),
      nextActiveDb,
      id,
    ]
  );

  res.json(mapTeamRow(updated.rows[0]));
});

router.delete('/team/:id', requireAdmin, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  if (req.user?.id === id) {
    res.status(400).json({ error: 'You cannot delete your own active session account.' });
    return;
  }

  const db = getDb();
  const target = await db.query<{ role: string; is_active: number | boolean }>(
    "SELECT role, is_active FROM users WHERE id = $1 AND role IN ('admin', 'staff')",
    [id]
  );
  if (target.rows.length === 0) {
    res.status(404).json({ error: 'Team member not found' });
    return;
  }

  const row = target.rows[0];
  const rowActive = row.is_active !== false && Number(row.is_active) !== 0;
  if (row.role === 'admin' && rowActive) {
    const adminsRes = await db.query<{ cnt: number }>(
      db.isPostgres
        ? `SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_active = TRUE`
        : `SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_active = 1`
    );
    if (Number(adminsRes.rows[0]?.cnt ?? 0) <= 1) {
      res.status(400).json({ error: 'Cannot remove the last active Administrator.' });
      return;
    }
  }

  await db.query('DELETE FROM users WHERE id = $1', [id]);
  res.json({ success: true });
});

export default router;
