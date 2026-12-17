import { CinemaBranch, Movie, Reservation, Seat, SeatCategory, Showtime, StaffPermission, User } from '../types';

export const ALL_STAFF_PERMISSIONS: StaffPermission[] = [
  'analytics',
  'movies',
  'showtimes',
  'reservations',
  'cinemas',
];

function formatDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

const STORAGE_KEY = 'cinematic_demo_store_v1';

interface StoredUser extends User {
  password: string;
}

interface DemoStore {
  users: StoredUser[];
  movies: Movie[];
  branches: CinemaBranch[];
  seatCategories: SeatCategory[];
  showtimes: Showtime[];
  reservations: Reservation[];
  occupiedByShowtime: Record<number, string[]>; // showtimeId -> seat_code[]
}

function buildInitialStore(): DemoStore {
  const users: StoredUser[] = [
    {
      id: 1,
      fullName: 'Elena Vance (Admin)',
      email: 'admin@cinematic.ph',
      password: 'Admin123!',
      contactNumber: '+63 917 555 0100',
      role: 'admin',
      jobTitle: 'Lead Administrator',
      permissions: [...ALL_STAFF_PERMISSIONS],
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 3,
      fullName: 'Liam Santos',
      email: 'staff@cinematic.ph',
      password: 'Staff123!',
      contactNumber: '+63 917 555 0142',
      role: 'staff',
      jobTitle: 'Box Office & Schedule Staff',
      permissions: ['analytics', 'showtimes', 'reservations'],
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 2,
      fullName: 'Marco Reyes',
      email: 'customer@cinematic.ph',
      password: 'Customer123!',
      contactNumber: '+63 917 888 2026',
      role: 'customer',
      jobTitle: '',
      permissions: [],
      isActive: true,
      createdAt: new Date().toISOString(),
    },
  ];

  const seatCategories: SeatCategory[] = [
    { id: 1, name: 'Standard', price: 250, color_hex: '#64748B', description: 'Ergonomic stadium seating with crisp sightlines.' },
    { id: 2, name: 'Premium', price: 300, color_hex: '#38BDF8', description: 'Center-tier acoustic sweet spot with extra legroom.' },
    { id: 3, name: 'VIP', price: 400, color_hex: '#D6A84F', description: 'Luxury leather power-recliner seats with elevated view.' },
    { id: 4, name: 'Couple', price: 750, color_hex: '#EC4899', description: 'Intimate double-wide loveseat in the prime rear balcony.' },
  ];

  const movies: Movie[] = [
    {
      id: 1,
      title: 'Eclipse of Solaris',
      synopsis: 'When a rogue gravitational wave threatens to extinguish the outer colonies, Commander Aria Kael leads a one-way orbital mission inside a dying star to reignite humanity’s last beacon.',
      genre: 'Sci-Fi / Action',
      duration_minutes: 148,
      age_rating: 'PG-13',
      rating: 9.1,
      ticket_price: 320,
      release_date: formatDateOffset(-14),
      status: 'now_showing',
      is_featured: 1,
      director: 'Denis Moreau',
      cast_list: 'Rebecca Lin, Oscar Vance, Dev Patel, Lea Seydoux',
      poster_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=85',
      backdrop_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=85',
      trailer_url: 'https://www.youtube.com/embed/ScMzIvxBSi4',
    },
    {
      id: 2,
      title: 'Velvet Noir: Manila 1974',
      synopsis: 'A jazz trumpeter stumbles upon a gilded conspiracy in 1970s Manila after witnessing a midnight exchange behind Roxas Boulevard’s most exclusive supper club.',
      genre: 'Neo-Noir / Thriller',
      duration_minutes: 132,
      age_rating: 'R-16',
      rating: 8.8,
      ticket_price: 260,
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
      id: 3,
      title: 'The Crimson Conductor',
      synopsis: 'At the Vienna Philharmonic’s centennial gala, a prodigy cellist uncovers a coded score that turns every performance into a high-stakes espionage dead drop.',
      genre: 'Mystery / Drama',
      duration_minutes: 124,
      age_rating: 'PG-13',
      rating: 8.6,
      ticket_price: 280,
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
      id: 4,
      title: 'Apex Drift: Tokyo Midnight',
      synopsis: 'Underneath neon expressways, an underground street-racing syndicate battles an autonomous corporate enforcement unit in a single rain-soaked night.',
      genre: 'Action / Racing',
      duration_minutes: 118,
      age_rating: 'PG-13',
      rating: 8.4,
      ticket_price: 270,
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
      id: 5,
      title: 'Whispers of the Abyss',
      synopsis: 'A deep-sea cartography crew discovers a bioluminescent temple 11,000 meters beneath the Pacific—and something ancient that remembers the surface.',
      genre: 'Sci-Fi / Horror',
      duration_minutes: 115,
      age_rating: 'R-13',
      rating: 8.2,
      ticket_price: 250,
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
      id: 6,
      title: 'Starlight Conservatory',
      synopsis: 'Two rival astronomers in the Atacama Desert race to photograph a once-in-a-millennium comet, only to find their telescopes pointed at each other’s past.',
      genre: 'Romance / Drama',
      duration_minutes: 112,
      age_rating: 'PG',
      rating: 8.5,
      ticket_price: 250,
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
      id: 7,
      title: 'Chronicles of Aethelgard',
      synopsis: 'An exiled clockmaker’s apprentice must repair the World Pendulum before the northern kingdoms freeze in perpetual winter.',
      genre: 'Fantasy / Adventure',
      duration_minutes: 155,
      age_rating: 'PG',
      rating: 8.9,
      ticket_price: 300,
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
      id: 8,
      title: 'Protocol Zero: Manila',
      synopsis: 'When the national power grid is hijacked during a typhoon, an elite cyber-response unit has 90 minutes to trace the signal across Metro Manila.',
      genre: 'Action / Thriller',
      duration_minutes: 128,
      age_rating: 'R-13',
      rating: 8.7,
      ticket_price: 260,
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
      id: 9,
      title: 'Echoes of Kyoto',
      synopsis: 'A culinary historian restores a 200-year-old Kyoto tea house and discovers letters connecting her grandmother to a vanished wartime filmmaker.',
      genre: 'Drama',
      duration_minutes: 120,
      age_rating: 'PG',
      rating: 8.8,
      ticket_price: 250,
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

  const branches: CinemaBranch[] = [
    {
      id: 1,
      name: 'CINEMATIC BGC High Street',
      city: 'Taguig, Metro Manila',
      address: '9th Avenue, Bonifacio High Street Central, BGC',
      phone: '+63 2 8856 9100',
      amenities: 'IMAX with Laser, Dolby Atmos, VIP Recliner Lounge, Gourmet Bar',
      image_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85',
      theaters: [
        { id: 1, branch_id: 1, name: 'Theater 1 — IMAX Laser', theater_number: 1, format: 'IMAX', total_rows: 8, seats_per_row: 12, screen_width: 20 },
        { id: 2, branch_id: 1, name: 'Theater 2 — Dolby Atmos', theater_number: 2, format: '3D', total_rows: 8, seats_per_row: 12, screen_width: 16 },
      ],
    },
    {
      id: 2,
      name: 'CINEMATIC Greenbelt Flagship',
      city: 'Makati, Metro Manila',
      address: 'Level 4, Greenbelt 5, Ayala Center, Makati',
      phone: '+63 2 8729 4400',
      amenities: 'Director’s Club, Dolby Atmos, 3D RealD, Valet Lounge',
      image_url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1000&q=85',
      theaters: [
        { id: 3, branch_id: 2, name: 'Theater 1 — Director’s Hall', theater_number: 1, format: '2D', total_rows: 8, seats_per_row: 12, screen_width: 16 },
        { id: 4, branch_id: 2, name: 'Theater 2 — Atmos 3D', theater_number: 2, format: '3D', total_rows: 8, seats_per_row: 12, screen_width: 16 },
      ],
    },
    {
      id: 3,
      name: 'CINEMATIC Bayfront IMAX',
      city: 'Pasay, Metro Manila',
      address: 'Seaside Blvd, Entertainment City, Pasay',
      phone: '+63 2 8556 7788',
      amenities: 'Giant 24m IMAX Screen, 4DX Motion, Dolby Vision',
      image_url: 'https://images.unsplash.com/photo-1595769816263-9b910be24d5f?auto=format&fit=crop&w=1000&q=85',
      theaters: [
        { id: 5, branch_id: 3, name: 'Theater 1 — Bayfront IMAX', theater_number: 1, format: 'IMAX', total_rows: 8, seats_per_row: 12, screen_width: 22 },
      ],
    },
  ];

  const timeSlots = [
    { start: '10:30', end: '13:00' },
    { start: '13:15', end: '15:45' },
    { start: '16:00', end: '18:30' },
    { start: '19:30', end: '22:00' },
    { start: '21:45', end: '23:55' },
  ];

  const allTheaters = branches.flatMap((b) => b.theaters.map((t) => ({ ...t, branch: b })));
  const showtimes: Showtime[] = [];
  let stId = 1;
  for (let dayOffset = 0; dayOffset < 3; dayOffset++) {
    const dateStr = formatDateOffset(dayOffset);
    for (let tIdx = 0; tIdx < allTheaters.length; tIdx++) {
      const th = allTheaters[tIdx];
      for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
        const movie = movies[(tIdx + sIdx + dayOffset) % 6];
        const slot = timeSlots[sIdx];
        showtimes.push({
          id: stId++,
          movie_id: movie.id,
          theater_id: th.id,
          screening_date: dateStr,
          start_time: slot.start,
          end_time: slot.end,
          format: th.format,
          base_price_multiplier: th.format === 'IMAX' ? 1.2 : 1.0,
          status: 'scheduled',
          theater_name: th.name,
          theater_number: th.theater_number,
          total_rows: th.total_rows,
          seats_per_row: th.seats_per_row,
          screen_width: th.screen_width,
          branch_id: th.branch.id,
          branch_name: th.branch.name,
          branch_city: th.branch.city,
          branch_address: th.branch.address,
          movie_title: movie.title,
          ticket_price: movie.ticket_price,
          poster_url: movie.poster_url,
          backdrop_url: movie.backdrop_url,
          duration_minutes: movie.duration_minutes,
          genre: movie.genre,
          age_rating: movie.age_rating,
          total_seats: 96,
          occupied_seats: 3,
        });
      }
    }
  }

  const occupiedByShowtime: Record<number, string[]> = {
    1: ['C5', 'C6', 'C7', 'F4', 'F5'],
    2: ['D5', 'D6'],
  };

  const reservations: Reservation[] = [
    {
      id: 1,
      reference_code: 'CIN-849201',
      showtime_id: 1,
      customer_name: 'Marco Reyes',
      customer_email: 'customer@cinematic.ph',
      customer_phone: '+63 917 888 2026',
      subtotal: 900,
      booking_fee: 30,
      total_amount: 930,
      status: 'confirmed',
      qr_payload: JSON.stringify({ ref: 'CIN-849201', showtimeId: 1, seats: ['C5', 'C6', 'C7'] }),
      created_at: new Date().toISOString(),
      movie_title: showtimes[0].movie_title || 'Eclipse of Solaris',
      poster_url: showtimes[0].poster_url,
      screening_date: showtimes[0].screening_date,
      start_time: showtimes[0].start_time,
      format: showtimes[0].format,
      theater_name: showtimes[0].theater_name,
      branch_name: showtimes[0].branch_name,
      seats: [
        { seat_code: 'C5', category_name: 'Premium', price_paid: 300 },
        { seat_code: 'C6', category_name: 'Premium', price_paid: 300 },
        { seat_code: 'C7', category_name: 'Premium', price_paid: 300 },
      ],
    },
  ];

  return { users, movies, branches, seatCategories, showtimes, reservations, occupiedByShowtime };
}

function normalizeStore(store: DemoStore): DemoStore {
  store.movies = store.movies.map((m) => ({
    ...m,
    ticket_price: typeof m.ticket_price === 'number' ? m.ticket_price : 250,
  }));

  store.users = store.users.map((u) => ({
    ...u,
    jobTitle: u.jobTitle ?? (u.role === 'admin' ? 'Lead Administrator' : u.role === 'staff' ? 'Cinema Staff' : ''),
    permissions:
      u.role === 'admin'
        ? [...ALL_STAFF_PERMISSIONS]
        : Array.isArray(u.permissions)
          ? u.permissions
          : [],
    isActive: u.isActive ?? true,
  }));

  if (!store.users.some((u) => u.role === 'staff')) {
    store.users.push({
      id: 3,
      fullName: 'Liam Santos',
      email: 'staff@cinematic.ph',
      password: 'Staff123!',
      contactNumber: '+63 917 555 0142',
      role: 'staff',
      jobTitle: 'Box Office & Schedule Staff',
      permissions: ['analytics', 'showtimes', 'reservations'],
      isActive: true,
      createdAt: new Date().toISOString(),
    });
  }

  return store;
}

function getStore(): DemoStore {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      return normalizeStore(JSON.parse(raw) as DemoStore);
    } catch {
      // reset corrupt store
    }
  }
  const initial = buildInitialStore();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveStore(store: DemoStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error('Browser storage is full. Use smaller image files or image URLs instead.');
    }
    throw err;
  }
}

function generateTheaterSeats(showtimeId: number, store: DemoStore): Seat[] {
  const rowLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const occupied = store.occupiedByShowtime[showtimeId] || [];
  const catMap = Object.fromEntries(store.seatCategories.map((c) => [c.name, c]));
  const st = store.showtimes.find((s) => s.id === showtimeId);
  const movie = st ? store.movies.find((m) => m.id === st.movie_id) : undefined;
  const movieTicketPrice = Number(movie?.ticket_price ?? st?.ticket_price ?? 250);
  const standardBasePrice = Number(catMap['Standard']?.price ?? 250);

  const seats: Seat[] = [];
  let idCounter = 1;

  for (let r = 0; r < 8; r++) {
    const rowLabel = rowLetters[r];
    const posZ = -4.2 + r * 1.5;
    const posY = 0.45 + r * 0.45;

    for (let c = 1; c <= 12; c++) {
      const aisleOffset = c <= 6 ? -0.65 : 0.65;
      const posX = (c - 6.5) * 1.05 + aisleOffset;

      let catName = 'Standard';
      if (r >= 2 && r <= 4 && c >= 3 && c <= 10) catName = 'Premium';
      else if (r === 5 || r === 6) catName = 'VIP';
      else if (r === 7) catName = 'Couple';

      const cat = catMap[catName];
      const seatPrice = Math.max(0, Math.round(movieTicketPrice + (cat.price - standardBasePrice)));
      const seatCode = `${rowLabel}${c}`;
      seats.push({
        id: idCounter++,
        seat_code: seatCode,
        row_label: rowLabel,
        seat_number: c,
        pos_x: Number(posX.toFixed(3)),
        pos_y: Number(posY.toFixed(3)),
        pos_z: Number(posZ.toFixed(3)),
        is_active: 1,
        category_id: cat.id,
        category_name: cat.name,
        price: seatPrice,
        color_hex: cat.color_hex,
        status: occupied.includes(seatCode) ? 'occupied' : 'available',
      });
    }
  }
  return seats;
}

export async function handleMockApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const store = getStore();
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(String(options.body)) : {};
  const [cleanPath, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');

  // AUTH
  if (cleanPath === '/auth/login' && method === 'POST') {
    const found = store.users.find(
      (u) => u.email.toLowerCase() === String(body.email || '').toLowerCase() && u.password === body.password
    );
    if (!found) throw new Error('Invalid email or password');
    if (found.isActive === false) {
      throw new Error('This account is currently inactive. Contact an administrator.');
    }
    const { password: _, ...safeUser } = found;
    return {
      token: `demo-token-${found.id}`,
      user: {
        ...safeUser,
        jobTitle: safeUser.jobTitle || '',
        permissions: safeUser.role === 'admin' ? [...ALL_STAFF_PERMISSIONS] : safeUser.permissions || [],
        isActive: safeUser.isActive !== false,
      },
    } as T;
  }

  if (cleanPath === '/auth/register' && method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists');
    }
    const newUser: StoredUser = {
      id: Date.now(),
      fullName: body.fullName,
      email,
      password: body.password,
      contactNumber: body.contactNumber || '',
      role: 'customer',
      jobTitle: '',
      permissions: [],
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);
    const { password: _, ...safeUser } = newUser;
    return { token: `demo-token-${newUser.id}`, user: safeUser } as T;
  }

  if (cleanPath === '/auth/me' && method === 'GET') {
    const storedUserRaw = localStorage.getItem('cinematic_user');
    const activeUser: User | null = storedUserRaw ? JSON.parse(storedUserRaw) : null;
    if (!activeUser) throw new Error('Authentication required');
    const found = store.users.find((u) => u.id === activeUser.id);
    if (!found) throw new Error('User not found');
    const { password: _, ...safeUser } = found;
    return safeUser as T;
  }

  // MOVIES
  if (cleanPath === '/movies' && method === 'GET') {
    const status = params.get('status');
    const list = status ? store.movies.filter((m) => m.status === status) : store.movies;
    return list as T;
  }
  const movieMatch = cleanPath.match(/^\/movies\/(\d+)$/);
  if (movieMatch && method === 'GET') {
    const movie = store.movies.find((m) => m.id === Number(movieMatch[1]));
    if (!movie) throw new Error('Movie not found');
    return { ...movie, reviews: [] } as T;
  }

  // CINEMAS
  if (cleanPath === '/cinemas/branches') return store.branches as T;
  if (cleanPath === '/cinemas/seat-categories') return store.seatCategories as T;

  // SHOWTIMES
  if (cleanPath === '/showtimes' && method === 'GET') {
    const movieId = params.get('movieId');
    let list = store.showtimes;
    if (movieId) list = list.filter((s) => s.movie_id === Number(movieId));
    return list as T;
  }
  const stSeatsMatch = cleanPath.match(/^\/showtimes\/(\d+)\/seats$/);
  if (stSeatsMatch && method === 'GET') {
    return generateTheaterSeats(Number(stSeatsMatch[1]), store) as T;
  }
  const stDetailMatch = cleanPath.match(/^\/showtimes\/(\d+)$/);
  if (stDetailMatch && method === 'GET') {
    const st = store.showtimes.find((s) => s.id === Number(stDetailMatch[1]));
    if (!st) throw new Error('Showtime not found');
    return st as T;
  }

  // RESERVATIONS
  if (cleanPath === '/reservations' && method === 'POST') {
    const st = store.showtimes.find((s) => s.id === Number(body.showtimeId));
    if (!st) throw new Error('Showtime not found');
    const seats = generateTheaterSeats(st.id, store);
    const chosen = seats.filter((s) => (body.seatIds as number[]).includes(s.id));
    if (chosen.some((s) => s.status !== 'available')) {
      throw new Error('One or more selected seats are already reserved.');
    }
    const subtotal = chosen.reduce((sum, s) => sum + s.price, 0);
    const bookingFee = 30;
    const totalAmount = subtotal + bookingFee;
    const ref = `CIN-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
    const qrPayload = JSON.stringify({ ref, showtimeId: st.id, seats: chosen.map((s) => s.seat_code), totalAmount });

    store.occupiedByShowtime[st.id] = [
      ...(store.occupiedByShowtime[st.id] || []),
      ...chosen.map((s) => s.seat_code),
    ];

    const newRes: Reservation = {
      id: Date.now(),
      reference_code: ref,
      showtime_id: st.id,
      customer_name: body.customerName,
      customer_email: body.customerEmail,
      customer_phone: body.customerPhone,
      subtotal,
      booking_fee: bookingFee,
      total_amount: totalAmount,
      status: 'confirmed',
      qr_payload: qrPayload,
      created_at: new Date().toISOString(),
      movie_title: st.movie_title || 'Movie',
      poster_url: st.poster_url,
      screening_date: st.screening_date,
      start_time: st.start_time,
      format: st.format,
      theater_name: st.theater_name,
      branch_name: st.branch_name,
      seats: chosen.map((s) => ({
        seat_code: s.seat_code,
        category_name: s.category_name,
        price_paid: s.price,
      })),
    };
    store.reservations.unshift(newRes);
    saveStore(store);

    return {
      id: newRes.id,
      referenceCode: ref,
      subtotal,
      bookingFee,
      totalAmount,
      qrPayload,
      seats: chosen,
    } as T;
  }

  if (cleanPath === '/reservations' && method === 'GET') {
    const email = params.get('email');
    const storedUserRaw = localStorage.getItem('cinematic_user');
    const activeUser: User | null = storedUserRaw ? JSON.parse(storedUserRaw) : null;
    const targetEmail = activeUser?.email || email;
    if (!targetEmail) return [] as T;
    return store.reservations.filter((r) => r.customer_email.toLowerCase() === targetEmail.toLowerCase()) as T;
  }

  const refMatch = cleanPath.match(/^\/reservations\/ref\/(.+)$/);
  if (refMatch) {
    const found = store.reservations.find(
      (r) => r.reference_code.toUpperCase() === decodeURIComponent(refMatch[1]).toUpperCase()
    );
    if (!found) throw new Error('Reservation reference not found');
    return found as T;
  }

  const cancelMatch = cleanPath.match(/^\/reservations\/(\d+)\/cancel$/);
  if (cancelMatch && method === 'PATCH') {
    const r = store.reservations.find((item) => item.id === Number(cancelMatch[1]));
    if (!r) throw new Error('Reservation not found');
    r.status = 'cancelled';
    const codes = r.seats.map((s) => s.seat_code);
    store.occupiedByShowtime[r.showtime_id] = (store.occupiedByShowtime[r.showtime_id] || []).filter(
      (c) => !codes.includes(c)
    );
    saveStore(store);
    return { success: true } as T;
  }

  // ADMIN
  if (cleanPath === '/admin/analytics') {
    const activeRes = store.reservations.filter((r) => r.status !== 'cancelled');
    const occupied = Object.values(store.occupiedByShowtime).reduce((s, arr) => s + arr.length, 0);
    return {
      totalReservations: activeRes.length,
      totalRevenue: activeRes.reduce((s, r) => s + r.total_amount, 0),
      occupiedSeats: occupied,
      availableSeats: store.showtimes.length * 96 - occupied,
      popularMovies: store.movies.slice(0, 5).map((m) => ({
        id: m.id,
        title: m.title,
        bookings: activeRes.filter((r) => r.movie_title === m.title).length,
        revenue: activeRes
          .filter((r) => r.movie_title === m.title)
          .reduce((s, r) => s + r.total_amount, 0),
      })),
      popularSchedules: store.showtimes.slice(0, 5).map((st) => ({
        id: st.id,
        screening_date: st.screening_date,
        start_time: st.start_time,
        format: st.format,
        movie_title: st.movie_title || '',
        branch_name: st.branch_name,
        bookings: activeRes.filter((r) => r.showtime_id === st.id).length,
      })),
    } as T;
  }

  if (cleanPath === '/admin/reservations') {
    const q = (params.get('q') || '').toLowerCase();
    return store.reservations.filter(
      (r) =>
        !q ||
        r.reference_code.toLowerCase().includes(q) ||
        r.customer_name.toLowerCase().includes(q) ||
        r.customer_email.toLowerCase().includes(q)
    ) as T;
  }

  if (cleanPath === '/admin/movies' && method === 'POST') {
    const isFeatured = Boolean(body.is_featured);
    if (isFeatured) {
      store.movies.forEach((mv) => {
        mv.is_featured = 0;
      });
    }
    const m: Movie = {
      ...body,
      id: Date.now(),
      ticket_price: Number(body.ticket_price ?? 250),
      is_featured: isFeatured ? 1 : 0,
    };
    store.movies.unshift(m);
    saveStore(store);
    return m as T;
  }

  const updateMovieMatch = cleanPath.match(/^\/admin\/movies\/(\d+)$/);
  if (updateMovieMatch && method === 'PUT') {
    const id = Number(updateMovieMatch[1]);
    const idx = store.movies.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Movie not found');
    const isFeatured = body.is_featured !== undefined ? Boolean(body.is_featured) : Boolean(store.movies[idx].is_featured);
    if (isFeatured && body.is_featured !== undefined) {
      store.movies.forEach((mv) => {
        if (mv.id !== id) mv.is_featured = 0;
      });
    }
    const updated: Movie = {
      ...store.movies[idx],
      ...body,
      id,
      ticket_price: body.ticket_price !== undefined ? Number(body.ticket_price) : Number(store.movies[idx].ticket_price ?? 250),
      is_featured: isFeatured ? 1 : 0,
    };
    store.movies[idx] = updated;
    store.showtimes = store.showtimes.map((st) =>
      st.movie_id === id
        ? {
            ...st,
            movie_title: updated.title,
            poster_url: updated.poster_url,
            backdrop_url: updated.backdrop_url,
            duration_minutes: updated.duration_minutes,
            genre: updated.genre,
            age_rating: updated.age_rating,
            ticket_price: updated.ticket_price,
          }
        : st
    );
    saveStore(store);
    return updated as T;
  }

  const delMovieMatch = cleanPath.match(/^\/admin\/movies\/(\d+)$/);
  if (delMovieMatch && method === 'DELETE') {
    const id = Number(delMovieMatch[1]);
    store.movies = store.movies.filter((m) => m.id !== id);
    store.showtimes = store.showtimes.filter((st) => st.movie_id !== id);
    saveStore(store);
    return { success: true } as T;
  }

  if (cleanPath === '/admin/showtimes' && method === 'POST') {
    const { movie_id, theater_id, screening_date, start_time, end_time, format } = body;
    if (start_time >= end_time) {
      throw new Error('End time must be after start time');
    }
    const hasOverlap = store.showtimes.some(
      (st) =>
        st.theater_id === Number(theater_id) &&
        st.screening_date === screening_date &&
        st.status === 'scheduled' &&
        !(st.end_time <= start_time || st.start_time >= end_time)
    );
    if (hasOverlap) {
      throw new Error('Showtime overlaps with an existing screening in this theater.');
    }
    const movie = store.movies.find((m) => m.id === Number(movie_id));
    let foundBranch: CinemaBranch | undefined;
    let foundTheater: CinemaBranch['theaters'][number] | undefined;
    for (const b of store.branches) {
      const t = b.theaters.find((th) => th.id === Number(theater_id));
      if (t) {
        foundBranch = b;
        foundTheater = t;
        break;
      }
    }
    if (!movie || !foundBranch || !foundTheater) {
      throw new Error('Invalid movie or theater selected.');
    }
    const created: Showtime = {
      id: Date.now(),
      movie_id: movie.id,
      theater_id: foundTheater.id,
      screening_date,
      start_time,
      end_time,
      format,
      base_price_multiplier: format === 'IMAX' ? 1.2 : 1.0,
      status: 'scheduled',
      theater_name: foundTheater.name,
      theater_number: foundTheater.theater_number,
      total_rows: foundTheater.total_rows,
      seats_per_row: foundTheater.seats_per_row,
      screen_width: foundTheater.screen_width,
      branch_id: foundBranch.id,
      branch_name: foundBranch.name,
      branch_city: foundBranch.city,
      branch_address: foundBranch.address,
      movie_title: movie.title,
      ticket_price: movie.ticket_price ?? 250,
      poster_url: movie.poster_url,
      backdrop_url: movie.backdrop_url,
      duration_minutes: movie.duration_minutes,
      genre: movie.genre,
      age_rating: movie.age_rating,
      total_seats: 96,
      occupied_seats: 0,
    };
    store.showtimes.push(created);
    saveStore(store);
    return created as T;
  }

  const delShowtimeMatch = cleanPath.match(/^\/admin\/showtimes\/(\d+)$/);
  if (delShowtimeMatch && method === 'DELETE') {
    const id = Number(delShowtimeMatch[1]);
    store.showtimes = store.showtimes.filter((st) => st.id !== id);
    saveStore(store);
    return { success: true } as T;
  }

  const catMatch = cleanPath.match(/^\/admin\/seat-categories\/(\d+)$/);
  if (catMatch && method === 'PUT') {
    const cat = store.seatCategories.find((c) => c.id === Number(catMatch[1]));
    if (cat) {
      cat.price = Number(body.price);
      saveStore(store);
    }
    return cat as T;
  }

  // TEAM (Administrators & Staff)
  if (cleanPath === '/admin/team' && method === 'GET') {
    const list = store.users
      .filter((u) => u.role === 'admin' || u.role === 'staff')
      .sort((a, b) => (a.role === b.role ? a.id - b.id : a.role === 'admin' ? -1 : 1))
      .map(({ password: _, ...safe }) => safe);
    return list as T;
  }

  if (cleanPath === '/admin/team' && method === 'POST') {
    const emailLower = String(body.email || '').trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === emailLower)) {
      throw new Error('An account with this email already exists');
    }
    const role = body.role === 'admin' ? 'admin' : 'staff';
    const newMember: StoredUser = {
      id: Date.now(),
      fullName: String(body.fullName || '').trim(),
      email: emailLower,
      password: String(body.password || 'Staff123!'),
      contactNumber: String(body.contactNumber || ''),
      role,
      jobTitle: String(body.jobTitle || (role === 'admin' ? 'Administrator' : 'Cinema Staff')),
      permissions: role === 'admin' ? [...ALL_STAFF_PERMISSIONS] : (body.permissions || []),
      isActive: body.isActive !== false,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newMember);
    saveStore(store);
    const { password: _, ...safe } = newMember;
    return safe as T;
  }

  const teamMatch = cleanPath.match(/^\/admin\/team\/(\d+)$/);
  if (teamMatch && method === 'PUT') {
    const id = Number(teamMatch[1]);
    const idx = store.users.findIndex((u) => u.id === id && (u.role === 'admin' || u.role === 'staff'));
    if (idx === -1) throw new Error('Team member not found');
    const current = store.users[idx];
    const nextRole = (body.role ?? current.role) as 'admin' | 'staff';
    const nextActive = body.isActive ?? (current.isActive !== false);

    if (current.role === 'admin' && current.isActive !== false && (nextRole !== 'admin' || !nextActive)) {
      const activeAdmins = store.users.filter((u) => u.role === 'admin' && u.isActive !== false);
      if (activeAdmins.length <= 1) {
        throw new Error('At least one active Administrator account must remain.');
      }
    }

    const nextEmail = String(body.email ?? current.email).trim().toLowerCase();
    if (store.users.some((u) => u.id !== id && u.email.toLowerCase() === nextEmail)) {
      throw new Error('Another account already uses this email.');
    }

    const updated: StoredUser = {
      ...current,
      fullName: body.fullName !== undefined ? String(body.fullName).trim() : current.fullName,
      email: nextEmail,
      password: body.password && String(body.password).trim().length >= 6 ? String(body.password).trim() : current.password,
      contactNumber: body.contactNumber !== undefined ? String(body.contactNumber) : current.contactNumber,
      role: nextRole,
      jobTitle: body.jobTitle !== undefined ? String(body.jobTitle) : current.jobTitle,
      permissions:
        nextRole === 'admin'
          ? [...ALL_STAFF_PERMISSIONS]
          : body.permissions !== undefined
            ? body.permissions
            : current.permissions || [],
      isActive: nextActive,
    };
    store.users[idx] = updated;
    saveStore(store);
    const { password: _, ...safe } = updated;
    return safe as T;
  }

  if (teamMatch && method === 'DELETE') {
    const id = Number(teamMatch[1]);
    const storedUserRaw = localStorage.getItem('cinematic_user');
    const activeUser: User | null = storedUserRaw ? JSON.parse(storedUserRaw) : null;
    if (activeUser?.id === id) {
      throw new Error('You cannot delete your own active session account.');
    }
    const target = store.users.find((u) => u.id === id && (u.role === 'admin' || u.role === 'staff'));
    if (!target) throw new Error('Team member not found');
    if (target.role === 'admin' && target.isActive !== false) {
      const activeAdmins = store.users.filter((u) => u.role === 'admin' && u.isActive !== false);
      if (activeAdmins.length <= 1) {
        throw new Error('Cannot remove the last active Administrator.');
      }
    }
    store.users = store.users.filter((u) => u.id !== id);
    saveStore(store);
    return { success: true } as T;
  }

  throw new Error(`Endpoint ${cleanPath} not available`);
}
