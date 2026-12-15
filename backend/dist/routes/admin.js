import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { requireAdmin } from '../middleware/auth.js';
const router = Router();
router.use(requireAdmin);
// Analytics Overview
router.get('/analytics', async (_req, res) => {
    const db = getDb();
    const totalRes = await db.query(`SELECT COUNT(*) AS cnt, COALESCE(SUM(total_amount), 0) AS revenue
     FROM reservations WHERE status IN ('confirmed', 'completed')`);
    const occupiedSeatsRes = await db.query(`SELECT COUNT(*) AS cnt FROM reservation_seats WHERE status IN ('held', 'reserved')`);
    const totalShowtimeSeatsRes = await db.query(`SELECT COUNT(*) AS cnt
     FROM showtimes st
     JOIN seats s ON s.theater_id = st.theater_id
     WHERE st.status = 'scheduled' AND s.is_active = 1`);
    const popularMovies = await db.query(`SELECT m.id, m.title, COUNT(r.id) AS bookings, COALESCE(SUM(r.total_amount), 0) AS revenue
     FROM movies m
     LEFT JOIN showtimes st ON st.movie_id = m.id
     LEFT JOIN reservations r ON r.showtime_id = st.id AND r.status IN ('confirmed', 'completed')
     GROUP BY m.id, m.title
     ORDER BY bookings DESC, revenue DESC
     LIMIT 5`);
    const popularSchedules = await db.query(`SELECT st.id, st.screening_date, st.start_time, st.format, m.title AS movie_title, cb.name AS branch_name, COUNT(r.id) AS bookings
     FROM showtimes st
     JOIN movies m ON m.id = st.movie_id
     JOIN theaters t ON t.id = st.theater_id
     JOIN cinema_branches cb ON cb.id = t.branch_id
     LEFT JOIN reservations r ON r.showtime_id = st.id AND r.status IN ('confirmed', 'completed')
     GROUP BY st.id, st.screening_date, st.start_time, st.format, m.title, cb.name
     ORDER BY bookings DESC
     LIMIT 6`);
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
    release_date: z.string().min(4),
    status: z.enum(['now_showing', 'coming_soon', 'archived']),
    is_featured: z.boolean().optional().default(false),
    director: z.string().min(2),
    cast_list: z.string().min(2),
    poster_url: z.string().url(),
    backdrop_url: z.string().url(),
    trailer_url: z.string().url(),
});
router.post('/movies', async (req, res) => {
    const parsed = movieSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: 'Invalid movie data', details: parsed.error.flatten() });
        return;
    }
    const m = parsed.data;
    const db = getDb();
    const result = await db.query(`INSERT INTO movies (title, synopsis, genre, duration_minutes, age_rating, rating, release_date, status, is_featured, director, cast_list, poster_url, backdrop_url, trailer_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`, [
        m.title,
        m.synopsis,
        m.genre,
        m.duration_minutes,
        m.age_rating,
        m.rating,
        m.release_date,
        m.status,
        m.is_featured ? 1 : 0,
        m.director,
        m.cast_list,
        m.poster_url,
        m.backdrop_url,
        m.trailer_url,
    ]);
    res.status(201).json(result.rows[0]);
});
router.put('/movies/:id', async (req, res) => {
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
    const current = existing.rows[0];
    const merged = { ...current, ...parsed.data };
    const result = await db.query(`UPDATE movies SET title=$1, synopsis=$2, genre=$3, duration_minutes=$4, age_rating=$5, rating=$6, release_date=$7, status=$8, is_featured=$9, director=$10, cast_list=$11, poster_url=$12, backdrop_url=$13, trailer_url=$14
     WHERE id=$15 RETURNING *`, [
        merged.title,
        merged.synopsis,
        merged.genre,
        merged.duration_minutes,
        merged.age_rating,
        merged.rating,
        merged.release_date,
        merged.status,
        merged.is_featured ? 1 : 0,
        merged.director,
        merged.cast_list,
        merged.poster_url,
        merged.backdrop_url,
        merged.trailer_url,
        id,
    ]);
    res.json(result.rows[0]);
});
router.delete('/movies/:id', async (req, res) => {
    const db = getDb();
    await db.query('DELETE FROM movies WHERE id = $1', [Number(req.params.id)]);
    res.json({ success: true });
});
// Seat Category Pricing Update
router.put('/seat-categories/:id', async (req, res) => {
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
router.post('/showtimes', async (req, res) => {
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
    // Prevent overlapping screenings in the same theater on the same date
    const overlap = await db.query(`SELECT id, start_time, end_time FROM showtimes
     WHERE theater_id = $1 AND screening_date = $2 AND status = 'scheduled'
     AND NOT (end_time <= $3 OR start_time >= $4)`, [theater_id, screening_date, start_time, end_time]);
    if (overlap.rows.length > 0) {
        res.status(409).json({
            error: 'Showtime overlaps with an existing screening in this theater.',
            conflicts: overlap.rows,
        });
        return;
    }
    const created = await db.query(`INSERT INTO showtimes (movie_id, theater_id, screening_date, start_time, end_time, format, status)
     VALUES ($1,$2,$3,$4,$5,$6,'scheduled') RETURNING *`, [movie_id, theater_id, screening_date, start_time, end_time, format]);
    res.status(201).json(created.rows[0]);
});
// All Reservations for Admin
router.get('/reservations', async (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim();
    const params = [];
    let filter = '';
    if (q) {
        params.push(`%${q}%`);
        filter = `WHERE r.reference_code LIKE $1 OR LOWER(r.customer_name) LIKE LOWER($1) OR LOWER(r.customer_email) LIKE LOWER($1)`;
    }
    const rowsRes = await db.query(`SELECT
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
    LIMIT 100`, params);
    const enriched = await Promise.all(rowsRes.rows.map(async (r) => {
        const seats = await db.query(`SELECT s.seat_code, sc.name AS category_name
         FROM reservation_seats rs
         JOIN seats s ON s.id = rs.seat_id
         JOIN seat_categories sc ON sc.id = s.category_id
         WHERE rs.reservation_id = $1`, [r.id]);
        return { ...r, seats: seats.rows };
    }));
    res.json(enriched);
});
export default router;
