import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { AuthRequest, optionalAuth } from '../middleware/auth.js';

const router = Router();

const createReservationSchema = z.object({
  showtimeId: z.number().int().positive(),
  seatIds: z.array(z.number().int().positive()).min(1, 'Select at least one seat'),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(7),
  paymentMethod: z.enum(['card', 'gcash', 'maya', 'cash']).optional().default('card'),
});

router.post('/', optionalAuth, async (req: AuthRequest, res) => {
  const parsed = createReservationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reservation payload', details: parsed.error.flatten() });
    return;
  }

  const { showtimeId, seatIds, customerName, customerEmail, customerPhone, paymentMethod } = parsed.data;
  const uniqueSeatIds = Array.from(new Set(seatIds));
  const db = getDb();

  try {
    const reservation = await db.transaction(async (tx) => {
      const stRes = await tx.query<{ id: number; theater_id: number; status: string; ticket_price: number }>(
        `SELECT st.id, st.theater_id, st.status, COALESCE(m.ticket_price, 250) AS ticket_price
         FROM showtimes st
         JOIN movies m ON m.id = st.movie_id
         WHERE st.id = $1`,
        [showtimeId]
      );
      if (stRes.rows.length === 0) {
        throw { status: 404, message: 'Showtime not found' };
      }
      if (stRes.rows[0].status !== 'scheduled') {
        throw { status: 400, message: 'This showtime is no longer available for booking' };
      }

      const theaterId = stRes.rows[0].theater_id;
      const movieTicketPrice = Number(stRes.rows[0].ticket_price ?? 250);
      const baseCatRes = await tx.query<{ price: number }>(
        "SELECT price FROM seat_categories WHERE name = 'Standard' LIMIT 1"
      );
      const standardBasePrice = Number(baseCatRes.rows[0]?.price ?? 250);

      // Verify seats belong to this theater and fetch prices
      const placeholders = uniqueSeatIds.map((_, i) => `$${i + 2}`).join(',');
      const seatsRes = await tx.query<{
        id: number;
        seat_code: string;
        category_name: string;
        price: number;
      }>(
        `SELECT s.id, s.seat_code, sc.name AS category_name, sc.price
         FROM seats s
         JOIN seat_categories sc ON sc.id = s.category_id
         WHERE s.theater_id = $1 AND s.id IN (${placeholders}) AND s.is_active = 1`,
        [theaterId, ...uniqueSeatIds]
      );

      if (seatsRes.rows.length !== uniqueSeatIds.length) {
        throw { status: 400, message: 'One or more selected seats are invalid for this theater' };
      }

      // Check for already occupied seats
      const occupiedRes = await tx.query<{ seat_id: number }>(
        `SELECT seat_id FROM reservation_seats
         WHERE showtime_id = $1 AND seat_id IN (${uniqueSeatIds.map((_, i) => `$${i + 2}`).join(',')})
         AND status IN ('held', 'reserved')`,
        [showtimeId, ...uniqueSeatIds]
      );

      if (occupiedRes.rows.length > 0) {
        throw { status: 409, message: 'One or more selected seats have already been reserved. Please choose other seats.' };
      }

      const pricedSeats = seatsRes.rows.map((s) => ({
        ...s,
        price: Math.max(0, Math.round(movieTicketPrice + (Number(s.price) - standardBasePrice))),
      }));

      const subtotal = pricedSeats.reduce((sum, s) => sum + Number(s.price), 0);
      const bookingFee = 30;
      const totalAmount = subtotal + bookingFee;
      const referenceCode = `CIN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const qrPayload = JSON.stringify({
        ref: referenceCode,
        showtimeId,
        seats: seatsRes.rows.map((s) => s.seat_code),
        totalAmount,
      });

      const createdRes = await tx.query<{ id: number }>(
        `INSERT INTO reservations
          (reference_code, user_id, showtime_id, customer_name, customer_email, customer_phone, subtotal, booking_fee, total_amount, status, qr_payload)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'confirmed',$10)
         RETURNING id`,
        [
          referenceCode,
          req.user?.id ?? null,
          showtimeId,
          customerName,
          customerEmail,
          customerPhone,
          subtotal,
          bookingFee,
          totalAmount,
          qrPayload,
        ]
      );

      const reservationId = createdRes.rows[0].id;

      for (const s of pricedSeats) {
        await tx.query(
          `INSERT INTO reservation_seats (reservation_id, showtime_id, seat_id, price_paid, status)
           VALUES ($1,$2,$3,$4,'reserved')`,
          [reservationId, showtimeId, s.id, s.price]
        );
      }

      await tx.query(
        `INSERT INTO payments (reservation_id, amount, payment_method, transaction_ref, status)
         VALUES ($1,$2,$3,$4,'paid')`,
        [reservationId, totalAmount, paymentMethod, `PAY-${referenceCode}`]
      );

      return {
        id: reservationId,
        referenceCode,
        subtotal,
        bookingFee,
        totalAmount,
        qrPayload,
        seats: pricedSeats,
      };
    });

    res.status(201).json(reservation);
  } catch (err: unknown) {
    const customErr = err as { status?: number; message?: string; code?: string };
    if (customErr.status) {
      res.status(customErr.status).json({ error: customErr.message });
      return;
    }
    // Catch unique constraint violation in Postgres (23505) or SQLite (SQLITE_CONSTRAINT)
    if (customErr.code === '23505' || String(customErr.message).includes('UNIQUE')) {
      res.status(409).json({ error: 'Selected seat was just booked by another customer.' });
      return;
    }
    console.error('Reservation error:', err);
    res.status(500).json({ error: 'Failed to confirm reservation' });
  }
});

router.get('/', optionalAuth, async (req: AuthRequest, res) => {
  const db = getDb();
  const { email } = req.query;

  let whereClause = '';
  const params: unknown[] = [];

  if (req.user) {
    whereClause = 'WHERE (r.user_id = $1 OR LOWER(r.customer_email) = LOWER($2))';
    params.push(req.user.id, req.user.email);
  } else if (email && typeof email === 'string') {
    whereClause = 'WHERE LOWER(r.customer_email) = LOWER($1)';
    params.push(email);
  } else {
    // Return empty list if unauthenticated and no email provided
    res.json([]);
    return;
  }

  const rowsRes = await db.query(
    `SELECT
      r.*,
      m.title AS movie_title,
      m.poster_url,
      m.genre,
      m.duration_minutes,
      st.screening_date,
      st.start_time,
      st.format,
      t.name AS theater_name,
      t.theater_number,
      cb.name AS branch_name,
      cb.city AS branch_city
    FROM reservations r
    JOIN showtimes st ON st.id = r.showtime_id
    JOIN movies m ON m.id = st.movie_id
    JOIN theaters t ON t.id = st.theater_id
    JOIN cinema_branches cb ON cb.id = t.branch_id
    ${whereClause}
    ORDER BY r.created_at DESC`,
    params
  );

  const enriched = await Promise.all(
    rowsRes.rows.map(async (r: Record<string, unknown>) => {
      const seatRows = await db.query(
        `SELECT s.seat_code, s.row_label, s.seat_number, sc.name AS category_name, rs.price_paid
         FROM reservation_seats rs
         JOIN seats s ON s.id = rs.seat_id
         JOIN seat_categories sc ON sc.id = s.category_id
         WHERE rs.reservation_id = $1
         ORDER BY s.row_label ASC, s.seat_number ASC`,
        [r.id]
      );
      return { ...r, seats: seatRows.rows };
    })
  );

  res.json(enriched);
});

router.get('/ref/:code', async (req, res) => {
  const db = getDb();
  const rowsRes = await db.query(
    `SELECT
      r.*,
      m.title AS movie_title,
      m.poster_url,
      m.genre,
      m.duration_minutes,
      st.screening_date,
      st.start_time,
      st.format,
      t.name AS theater_name,
      t.theater_number,
      cb.name AS branch_name,
      cb.city AS branch_city,
      cb.address AS branch_address
    FROM reservations r
    JOIN showtimes st ON st.id = r.showtime_id
    JOIN movies m ON m.id = st.movie_id
    JOIN theaters t ON t.id = st.theater_id
    JOIN cinema_branches cb ON cb.id = t.branch_id
    WHERE UPPER(r.reference_code) = UPPER($1)`,
    [req.params.code]
  );

  if (rowsRes.rows.length === 0) {
    res.status(404).json({ error: 'Reservation reference not found' });
    return;
  }

  const r = rowsRes.rows[0] as Record<string, unknown>;
  const seatRows = await db.query(
    `SELECT s.seat_code, s.row_label, s.seat_number, sc.name AS category_name, rs.price_paid
     FROM reservation_seats rs
     JOIN seats s ON s.id = rs.seat_id
     JOIN seat_categories sc ON sc.id = s.category_id
     WHERE rs.reservation_id = $1
     ORDER BY s.row_label ASC, s.seat_number ASC`,
    [r.id]
  );

  res.json({ ...r, seats: seatRows.rows });
});

router.patch('/:id/cancel', optionalAuth, async (req: AuthRequest, res) => {
  const db = getDb();
  const reservationId = Number(req.params.id);

  await db.transaction(async (tx) => {
    const existing = await tx.query<{ id: number; status: string }>(
      'SELECT id, status FROM reservations WHERE id = $1',
      [reservationId]
    );
    if (existing.rows.length === 0) {
      throw { status: 404, message: 'Reservation not found' };
    }
    if (existing.rows[0].status === 'cancelled') {
      throw { status: 400, message: 'Reservation is already cancelled' };
    }

    await tx.query("UPDATE reservations SET status = 'cancelled' WHERE id = $1", [reservationId]);
    await tx.query("UPDATE reservation_seats SET status = 'cancelled' WHERE reservation_id = $1", [reservationId]);
    await tx.query("UPDATE payments SET status = 'refunded' WHERE reservation_id = $1", [reservationId]);
  });

  res.json({ success: true, message: 'Reservation cancelled and seats released' });
});

export default router;
