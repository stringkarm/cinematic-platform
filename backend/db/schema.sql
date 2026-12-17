-- CINEMATIC - PostgreSQL Relational Schema
-- Prevents duplicate seat reservations per showtime via UNIQUE constraints & transactions.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  contact_number VARCHAR(40),
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
  job_title VARCHAR(120) NOT NULL DEFAULT '',
  permissions TEXT NOT NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movies (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  synopsis TEXT NOT NULL,
  genre VARCHAR(120) NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  age_rating VARCHAR(20) NOT NULL DEFAULT 'PG-13',
  rating NUMERIC(3, 1) NOT NULL DEFAULT 8.5,
  ticket_price NUMERIC(10, 2) NOT NULL DEFAULT 250.00,
  release_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'now_showing' CHECK (status IN ('now_showing', 'coming_soon', 'archived')),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  director VARCHAR(150) NOT NULL,
  cast_list TEXT NOT NULL,
  poster_url TEXT NOT NULL,
  backdrop_url TEXT NOT NULL,
  trailer_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cinema_branches (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  city VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  phone VARCHAR(40) NOT NULL,
  amenities TEXT NOT NULL DEFAULT 'Dolby Atmos, IMAX Laser, Recliner VIP',
  image_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS theaters (
  id SERIAL PRIMARY KEY,
  branch_id INTEGER NOT NULL REFERENCES cinema_branches(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  theater_number INTEGER NOT NULL,
  format VARCHAR(30) NOT NULL DEFAULT '2D' CHECK (format IN ('2D', '3D', 'IMAX', '4DX')),
  total_rows INTEGER NOT NULL DEFAULT 8,
  seats_per_row INTEGER NOT NULL DEFAULT 12,
  screen_width NUMERIC(6, 2) NOT NULL DEFAULT 18.0,
  UNIQUE (branch_id, theater_number)
);

CREATE TABLE IF NOT EXISTS seat_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  color_hex VARCHAR(16) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS seats (
  id SERIAL PRIMARY KEY,
  theater_id INTEGER NOT NULL REFERENCES theaters(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES seat_categories(id),
  row_label VARCHAR(4) NOT NULL,
  seat_number INTEGER NOT NULL,
  seat_code VARCHAR(10) NOT NULL,
  pos_x NUMERIC(8, 3) NOT NULL DEFAULT 0,
  pos_y NUMERIC(8, 3) NOT NULL DEFAULT 0,
  pos_z NUMERIC(8, 3) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (theater_id, seat_code)
);

CREATE TABLE IF NOT EXISTS showtimes (
  id SERIAL PRIMARY KEY,
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  theater_id INTEGER NOT NULL REFERENCES theaters(id) ON DELETE CASCADE,
  screening_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  format VARCHAR(30) NOT NULL DEFAULT '2D' CHECK (format IN ('2D', '3D', 'IMAX', '4DX')),
  base_price_multiplier NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservations (
  id SERIAL PRIMARY KEY,
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(40) NOT NULL,
  subtotal NUMERIC(10, 2) NOT NULL,
  booking_fee NUMERIC(10, 2) NOT NULL DEFAULT 30.00,
  total_amount NUMERIC(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  qr_payload TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservation_seats (
  id SERIAL PRIMARY KEY,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE CASCADE,
  seat_id INTEGER NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  price_paid NUMERIC(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'reserved' CHECK (status IN ('held', 'reserved', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial unique index: a seat can only be actively held or reserved once per showtime
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_showtime_seat
  ON reservation_seats (showtime_id, seat_id)
  WHERE status IN ('held', 'reserved');

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'card',
  transaction_ref VARCHAR(100) NOT NULL UNIQUE,
  status VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'refunded', 'failed')),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movie_reviews (
  id SERIAL PRIMARY KEY,
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  author_name VARCHAR(120) NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 10),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
