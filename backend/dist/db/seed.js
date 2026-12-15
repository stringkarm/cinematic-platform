import crypto from 'node:crypto';
import { getDb } from './database.js';
export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}
export function verifyPassword(password, stored) {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash)
        return false;
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}
function formatDateOffset(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
}
export async function seedDatabase() {
    const db = getDb();
    const existingUsers = await db.query('SELECT COUNT(*) as cnt FROM users');
    if (Number(existingUsers.rows[0]?.cnt ?? 0) > 0) {
        return;
    }
    // 1. Users
    const adminHash = hashPassword('Admin123!');
    const customerHash = hashPassword('Customer123!');
    await db.query(`INSERT INTO users (full_name, email, password_hash, contact_number, role)
     VALUES ($1, $2, $3, $4, $5)`, ['Elena Vance (Admin)', 'admin@cinematic.ph', adminHash, '+63 917 555 0100', 'admin']);
    const custRes = await db.query(`INSERT INTO users (full_name, email, password_hash, contact_number, role)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`, ['Marco Reyes', 'customer@cinematic.ph', customerHash, '+63 917 888 2026', 'customer']);
    const customerId = custRes.rows[0].id;
    // 2. Seat Categories
    const categories = [
        { name: 'Standard', price: 250, color: '#64748B', desc: 'Ergonomic stadium seating with crisp sightlines and dual armrests.' },
        { name: 'Premium', price: 300, color: '#38BDF8', desc: 'Center-tier acoustic sweet spot with extra legroom and plush headrests.' },
        { name: 'VIP', price: 400, color: '#D6A84F', desc: 'Luxury leather power-recliner seats with wide tables and elevated view.' },
        { name: 'Couple', price: 750, color: '#EC4899', desc: 'Intimate double-wide loveseat for two in the prime rear balcony.' },
    ];
    const categoryMap = {};
    for (const cat of categories) {
        const res = await db.query(`INSERT INTO seat_categories (name, price, color_hex, description)
       VALUES ($1, $2, $3, $4) RETURNING id`, [cat.name, cat.price, cat.color, cat.desc]);
        categoryMap[cat.name] = res.rows[0].id;
    }
    // 3. Movies (6 Now Showing + 3 Coming Soon)
    const moviesData = [
        {
            title: 'Eclipse of Solaris',
            synopsis: 'When a rogue gravitational wave threatens to extinguish the outer colonies, Commander Aria Kael leads a one-way orbital mission inside a dying star to reignite humanity’s last beacon.',
            genre: 'Sci-Fi / Action',
            duration_minutes: 148,
            age_rating: 'PG-13',
            rating: 9.1,
            release_date: formatDateOffset(-14),
            status: 'now_showing',
            is_featured: 1,
            director: 'Denis Moreau',
            cast_list: 'Rebecca Lin, Oscar Vance, Dev Patel, Lea Seydoux',
            poster_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1',
        },
        {
            title: 'Velvet Noir: Manila 1974',
            synopsis: 'A jazz trumpeter stumbles upon a gilded conspiracy in 1970s Manila after witnessing a midnight exchange behind Roxas Boulevard’s most exclusive supper club.',
            genre: 'Neo-Noir / Thriller',
            duration_minutes: 132,
            age_rating: 'R-16',
            rating: 8.8,
            release_date: formatDateOffset(-7),
            status: 'now_showing',
            is_featured: 0,
            director: 'Rafael Santos',
            cast_list: 'Piolo Pascual, Liza Soberano, John Arcilla',
            poster_url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/ScMzIvxBSi4',
        },
        {
            title: 'The Crimson Conductor',
            synopsis: 'At the Vienna Philharmonic’s centennial gala, a prodigy cellist uncovers a coded score that turns every performance into a high-stakes espionage dead drop.',
            genre: 'Mystery / Drama',
            duration_minutes: 124,
            age_rating: 'PG-13',
            rating: 8.6,
            release_date: formatDateOffset(-10),
            status: 'now_showing',
            is_featured: 0,
            director: 'Claire Beaumont',
            cast_list: 'Cate Blanchett, Daniel Brühl, Florence Pugh',
            poster_url: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
        },
        {
            title: 'Apex Drift: Tokyo Midnight',
            synopsis: 'Underneath neon expressways, an underground street-racing syndicate battles an autonomous corporate enforcement unit in a single rain-soaked night.',
            genre: 'Action / Racing',
            duration_minutes: 118,
            age_rating: 'PG-13',
            rating: 8.4,
            release_date: formatDateOffset(-5),
            status: 'now_showing',
            is_featured: 0,
            director: 'Kenji Takahashi',
            cast_list: 'Simu Liu, Mackenyu, Ana de Armas',
            poster_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
        },
        {
            title: 'Whispers of the Abyss',
            synopsis: 'A deep-sea cartography crew discovers a bioluminescent temple 11,000 meters beneath the Pacific—and something ancient that remembers the surface.',
            genre: 'Sci-Fi / Horror',
            duration_minutes: 115,
            age_rating: 'R-13',
            rating: 8.2,
            release_date: formatDateOffset(-3),
            status: 'now_showing',
            is_featured: 0,
            director: 'Ari Aster',
            cast_list: 'Lupita Nyong’o, Pedro Pascal, Willem Dafoe',
            poster_url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/ScMzIvxBSi4',
        },
        {
            title: 'Starlight Conservatory',
            synopsis: 'Two rival astronomers in the Atacama Desert race to photograph a once-in-a-millennium comet, only to find their telescopes pointed at each other’s past.',
            genre: 'Romance / Drama',
            duration_minutes: 112,
            age_rating: 'PG',
            rating: 8.5,
            release_date: formatDateOffset(-2),
            status: 'now_showing',
            is_featured: 0,
            director: 'Greta Gerwig',
            cast_list: 'Saoirse Ronan, Timothée Chalamet, Gemma Chan',
            poster_url: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
        },
        {
            title: 'Chronicles of Aethelgard',
            synopsis: 'An exiled clockmaker’s apprentice must repair the World Pendulum before the northern kingdoms freeze in perpetual winter.',
            genre: 'Fantasy / Adventure',
            duration_minutes: 155,
            age_rating: 'PG',
            rating: 8.9,
            release_date: formatDateOffset(14),
            status: 'coming_soon',
            is_featured: 0,
            director: 'Guillermo del Toro',
            cast_list: 'Anya Taylor-Joy, Andrew Garfield, Idris Elba',
            poster_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/ScMzIvxBSi4',
        },
        {
            title: 'Protocol Zero: Manila',
            synopsis: 'When the national power grid is hijacked during a typhoon, an elite cyber-response unit has 90 minutes to trace the signal across Metro Manila.',
            genre: 'Action / Thriller',
            duration_minutes: 128,
            age_rating: 'R-13',
            rating: 8.7,
            release_date: formatDateOffset(24),
            status: 'coming_soon',
            is_featured: 0,
            director: 'Erik Matti',
            cast_list: 'Anne Curtis, Jericho Rosales, Dingdong Dantes',
            poster_url: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
        },
        {
            title: 'Echoes of Kyoto',
            synopsis: 'A culinary historian restores a 200-year-old Kyoto tea house and discovers letters connecting her grandmother to a vanished wartime filmmaker.',
            genre: 'Drama',
            duration_minutes: 120,
            age_rating: 'PG',
            rating: 8.8,
            release_date: formatDateOffset(35),
            status: 'coming_soon',
            is_featured: 0,
            director: 'Hirokazu Kore-eda',
            cast_list: 'Sakura Ando, Ken Watanabe, Michelle Yeoh',
            poster_url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=85',
            backdrop_url: 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=1600&q=85',
            trailer_url: 'https://www.youtube.com/embed/ScMzIvxBSi4',
        },
    ];
    const movieIds = [];
    for (const m of moviesData) {
        const res = await db.query(`INSERT INTO movies (title, synopsis, genre, duration_minutes, age_rating, rating, release_date, status, is_featured, director, cast_list, poster_url, backdrop_url, trailer_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`, [
            m.title,
            m.synopsis,
            m.genre,
            m.duration_minutes,
            m.age_rating,
            m.rating,
            m.release_date,
            m.status,
            m.is_featured,
            m.director,
            m.cast_list,
            m.poster_url,
            m.backdrop_url,
            m.trailer_url,
        ]);
        movieIds.push(res.rows[0].id);
    }
    // 4. Cinema Branches
    const branches = [
        {
            name: 'CINEMATIC BGC High Street',
            city: 'Taguig, Metro Manila',
            address: '9th Avenue, Bonifacio High Street Central, BGC',
            phone: '+63 2 8856 9100',
            amenities: 'IMAX with Laser, Dolby Atmos, VIP Recliner Lounge, Gourmet Bar',
            image_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85',
        },
        {
            name: 'CINEMATIC Greenbelt Flagship',
            city: 'Makati, Metro Manila',
            address: 'Level 4, Greenbelt 5, Ayala Center, Makati',
            phone: '+63 2 8729 4400',
            amenities: 'Director’s Club, Dolby Atmos, 3D RealD, Valet Lounge',
            image_url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1000&q=85',
        },
        {
            name: 'CINEMATIC Bayfront IMAX',
            city: 'Pasay, Metro Manila',
            address: 'Seaside Blvd, Entertainment City, Pasay',
            phone: '+63 2 8556 7788',
            amenities: 'Giant 24m IMAX Screen, 4DX Motion, Dolby Vision',
            image_url: 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1000&q=85',
        },
    ];
    const branchIds = [];
    for (const b of branches) {
        const res = await db.query(`INSERT INTO cinema_branches (name, city, address, phone, amenities, image_url)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [b.name, b.city, b.address, b.phone, b.amenities, b.image_url]);
        branchIds.push(res.rows[0].id);
    }
    // 5. Theaters & Seats (Generate realistic 8x12 stadium-tiered seats with center aisle)
    const theaterConfigs = [
        { branchIdx: 0, name: 'Theater 1 — IMAX Laser', num: 1, format: 'IMAX', rows: 8, cols: 12, screenWidth: 20 },
        { branchIdx: 0, name: 'Theater 2 — Dolby Atmos', num: 2, format: '3D', rows: 8, cols: 12, screenWidth: 16 },
        { branchIdx: 1, name: 'Theater 1 — Director’s Hall', num: 1, format: '2D', rows: 8, cols: 12, screenWidth: 16 },
        { branchIdx: 1, name: 'Theater 2 — Atmos 3D', num: 2, format: '3D', rows: 8, cols: 12, screenWidth: 16 },
        { branchIdx: 2, name: 'Theater 1 — Bayfront IMAX', num: 1, format: 'IMAX', rows: 8, cols: 12, screenWidth: 22 },
    ];
    const theaterIds = [];
    const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    for (const tc of theaterConfigs) {
        const tRes = await db.query(`INSERT INTO theaters (branch_id, name, theater_number, format, total_rows, seats_per_row, screen_width)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [branchIds[tc.branchIdx], tc.name, tc.num, tc.format, tc.rows, tc.cols, tc.screenWidth]);
        const theaterId = tRes.rows[0].id;
        theaterIds.push(theaterId);
        // Build 3D coordinates for stadium seating:
        // Screen is at z = -10.5, center y = 4.2
        // Rows A..H go from z = -4.2 back to z = +6.3, rising in y from 0.45 to 3.60
        for (let r = 0; r < tc.rows; r++) {
            const rowLabel = rowLetters[r];
            const posZ = -4.2 + r * 1.5;
            const posY = 0.45 + r * 0.45;
            for (let c = 1; c <= tc.cols; c++) {
                // Center aisle gap between seat 6 and 7
                const half = tc.cols / 2;
                const aisleOffset = c <= half ? -0.65 : 0.65;
                const posX = (c - (tc.cols + 1) / 2) * 1.05 + aisleOffset;
                let catName = 'Standard';
                if (r >= 2 && r <= 4 && c >= 3 && c <= 10) {
                    catName = 'Premium';
                }
                else if (r === 5 || r === 6) {
                    catName = 'VIP';
                }
                else if (r === 7) {
                    catName = 'Couple';
                }
                const seatCode = `${rowLabel}${c}`;
                await db.query(`INSERT INTO seats (theater_id, category_id, row_label, seat_number, seat_code, pos_x, pos_y, pos_z, is_active)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1)`, [theaterId, categoryMap[catName], rowLabel, c, seatCode, Number(posX.toFixed(3)), Number(posY.toFixed(3)), Number(posZ.toFixed(3))]);
            }
        }
    }
    // 6. Showtimes for next 4 days across Now Showing movies
    const timeSlots = [
        { start: '10:30', end: '13:00' },
        { start: '13:15', end: '15:45' },
        { start: '16:00', end: '18:30' },
        { start: '19:30', end: '22:00' },
        { start: '21:45', end: '23:55' },
    ];
    const showtimeIds = [];
    for (let dayOffset = 0; dayOffset < 4; dayOffset++) {
        const dateStr = formatDateOffset(dayOffset);
        for (let tIdx = 0; tIdx < theaterIds.length; tIdx++) {
            const theaterId = theaterIds[tIdx];
            const format = theaterConfigs[tIdx].format;
            for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
                const movieId = movieIds[(tIdx + sIdx + dayOffset) % 6]; // Rotate among 6 now_showing movies
                const slot = timeSlots[sIdx];
                const sRes = await db.query(`INSERT INTO showtimes (movie_id, theater_id, screening_date, start_time, end_time, format, base_price_multiplier, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'scheduled') RETURNING id`, [movieId, theaterId, dateStr, slot.start, slot.end, format, format === 'IMAX' ? 1.2 : 1.0]);
                showtimeIds.push(sRes.rows[0].id);
            }
        }
    }
    // 7. Seed realistic occupied seats & sample reservations
    const sampleReservations = [
        {
            showtimeId: showtimeIds[0],
            seatCodes: ['C5', 'C6', 'C7'],
            status: 'confirmed',
            ref: 'CIN-849201',
        },
        {
            showtimeId: showtimeIds[0],
            seatCodes: ['F4', 'F5'],
            status: 'confirmed',
            ref: 'CIN-512094',
        },
        {
            showtimeId: showtimeIds[1],
            seatCodes: ['D5', 'D6'],
            status: 'confirmed',
            ref: 'CIN-773120',
        },
        {
            showtimeId: showtimeIds[2],
            seatCodes: ['B4', 'B5', 'B6', 'E7', 'E8'],
            status: 'completed',
            ref: 'CIN-331048',
        },
    ];
    for (const sr of sampleReservations) {
        const stInfo = await db.query('SELECT theater_id FROM showtimes WHERE id = $1', [sr.showtimeId]);
        const theaterId = stInfo.rows[0].theater_id;
        const seatRows = await db.query(`SELECT s.id, sc.price
       FROM seats s
       JOIN seat_categories sc ON sc.id = s.category_id
       WHERE s.theater_id = $1 AND s.seat_code IN (${sr.seatCodes.map((_, i) => `$${i + 2}`).join(',')})`, [theaterId, ...sr.seatCodes]);
        const subtotal = seatRows.rows.reduce((acc, r) => acc + Number(r.price), 0);
        const bookingFee = 30;
        const total = subtotal + bookingFee;
        const qrPayload = JSON.stringify({ ref: sr.ref, showtimeId: sr.showtimeId, seats: sr.seatCodes });
        const rRes = await db.query(`INSERT INTO reservations (reference_code, user_id, showtime_id, customer_name, customer_email, customer_phone, subtotal, booking_fee, total_amount, status, qr_payload)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`, [sr.ref, customerId, sr.showtimeId, 'Marco Reyes', 'customer@cinematic.ph', '+63 917 888 2026', subtotal, bookingFee, total, sr.status, qrPayload]);
        const resId = rRes.rows[0].id;
        for (const s of seatRows.rows) {
            await db.query(`INSERT INTO reservation_seats (reservation_id, showtime_id, seat_id, price_paid, status)
         VALUES ($1,$2,$3,$4,'reserved')`, [resId, sr.showtimeId, s.id, s.price]);
        }
        await db.query(`INSERT INTO payments (reservation_id, amount, payment_method, transaction_ref, status)
       VALUES ($1,$2,'card',$3,'paid')`, [resId, total, `PAY-${sr.ref}`]);
    }
    // 8. Movie Reviews
    await db.query(`INSERT INTO movie_reviews (movie_id, user_id, author_name, rating, comment)
     VALUES ($1,$2,$3,$4,$5)`, [movieIds[0], customerId, 'Marco Reyes', 10, 'Breathtaking IMAX visuals and sound design. Sitting in Row F was perfection!']);
    await db.query(`INSERT INTO movie_reviews (movie_id, user_id, author_name, rating, comment)
     VALUES ($1,$2,$3,$4,$5)`, [movieIds[1], customerId, 'Sofia Mendoza', 9, 'Rich atmosphere and an unforgettable jazz score.']);
}
