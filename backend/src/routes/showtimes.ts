import { Router } from 'express';
import { getDb } from '../db/database.js';

const router = Router();

router.get('/', async (req, res) => {
  const { movieId, branchId, date } = req.query;
  const db = getDb();

  const conditions: string[] = ["st.status = 'scheduled'"];
  const params: unknown[] = [];

  if (movieId) {
    params.push(Number(movieId));
    conditions.push(`st.movie_id = $${params.length}`);
  }
  if (branchId) {
    params.push(Number(branchId));
    conditions.push(`cb.id = $${params.length}`);
  }
  if (date) {
    params.push(String(date));
    conditions.push(`st.screening_date = $${params.length}`);
  }

  const sql = `
    SELECT
      st.id,
      st.movie_id,
      st.theater_id,
      st.screening_date,
      st.start_time,
      st.end_time,
      st.format,
      st.base_price_multiplier,
      st.status,
      m.title AS movie_title,
      m.ticket_price,
      t.name AS theater_name,
      t.theater_number,
      t.total_rows,
      t.seats_per_row,
      t.screen_width,
      cb.id AS branch_id,
      cb.name AS branch_name,
      cb.city AS branch_city,
      (SELECT COUNT(*) FROM seats s WHERE s.theater_id = t.id AND s.is_active = 1) AS total_seats,
      (SELECT COUNT(*) FROM reservation_seats rs WHERE rs.showtime_id = st.id AND rs.status IN ('held', 'reserved')) AS occupied_seats
    FROM showtimes st
    JOIN movies m ON m.id = st.movie_id
    JOIN theaters t ON t.id = st.theater_id
    JOIN cinema_branches cb ON cb.id = t.branch_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY st.screening_date ASC, st.start_time ASC, cb.id ASC
  `;

  const result = await db.query(sql, params);
  res.json(result.rows);
});

router.get('/:id', async (req, res) => {
  const db = getDb();
  const showtimeId = Number(req.params.id);

  const stRes = await db.query(
    `SELECT
      st.*,
      m.title AS movie_title,
      m.ticket_price,
      m.poster_url,
      m.backdrop_url,
      m.duration_minutes,
      m.genre,
      m.age_rating,
      t.name AS theater_name,
      t.theater_number,
      t.total_rows,
      t.seats_per_row,
      t.screen_width,
      cb.id AS branch_id,
      cb.name AS branch_name,
      cb.city AS branch_city,
      cb.address AS branch_address
    FROM showtimes st
    JOIN movies m ON m.id = st.movie_id
    JOIN theaters t ON t.id = st.theater_id
    JOIN cinema_branches cb ON cb.id = t.branch_id
    WHERE st.id = $1`,
    [showtimeId]
  );

  if (stRes.rows.length === 0) {
    res.status(404).json({ error: 'Showtime not found' });
    return;
  }

  res.json(stRes.rows[0]);
});

router.get('/:id/seats', async (req, res) => {
  const db = getDb();
  const showtimeId = Number(req.params.id);

  const stCheck = await db.query<{ theater_id: number; movie_id: number; ticket_price: number }>(
    `SELECT st.theater_id, st.movie_id, COALESCE(m.ticket_price, 250) AS ticket_price
     FROM showtimes st
     JOIN movies m ON m.id = st.movie_id
     WHERE st.id = $1`,
    [showtimeId]
  );
  if (stCheck.rows.length === 0) {
    res.status(404).json({ error: 'Showtime not found' });
    return;
  }
  const { theater_id: theaterId, ticket_price: movieTicketPrice } = stCheck.rows[0];

  const baseCatRes = await db.query<{ price: number }>(
    "SELECT price FROM seat_categories WHERE name = 'Standard' LIMIT 1"
  );
  const standardBasePrice = Number(baseCatRes.rows[0]?.price ?? 250);

  const seatsRes = await db.query<{
    id: number;
    seat_code: string;
    row_label: string;
    seat_number: number;
    pos_x: number;
    pos_y: number;
    pos_z: number;
    is_active: number | boolean;
    category_id: number;
    category_name: string;
    price: number;
    color_hex: string;
    reservation_status: string | null;
  }>(
    `SELECT
      s.id,
      s.seat_code,
      s.row_label,
      s.seat_number,
      s.pos_x,
      s.pos_y,
      s.pos_z,
      s.is_active,
      sc.id AS category_id,
      sc.name AS category_name,
      sc.price,
      sc.color_hex,
      rs.status AS reservation_status
    FROM seats s
    JOIN seat_categories sc ON sc.id = s.category_id
    LEFT JOIN reservation_seats rs
      ON rs.seat_id = s.id
      AND rs.showtime_id = $1
      AND rs.status IN ('held', 'reserved')
    WHERE s.theater_id = $2
    ORDER BY s.row_label ASC, s.seat_number ASC`,
    [showtimeId, theaterId]
  );

  const seats = seatsRes.rows.map((s) => ({
    ...s,
    price: Math.max(0, Math.round(Number(movieTicketPrice) + (Number(s.price) - standardBasePrice))),
    status: s.reservation_status === 'held'
      ? 'temporarily_reserved'
      : s.reservation_status === 'reserved'
        ? 'occupied'
        : 'available',
  }));

  res.json(seats);
});

export default router;
