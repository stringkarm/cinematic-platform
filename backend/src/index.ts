import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/auth.js';
import movieRoutes from './routes/movies.js';
import cinemaRoutes from './routes/cinemas.js';
import showtimeRoutes from './routes/showtimes.js';
import reservationRoutes from './routes/reservations.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cinematic-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/cinemas', cinemaRoutes);
app.use('/api/showtimes', showtimeRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/admin', adminRoutes);

async function bootstrap() {
  const db = getDb();
  await db.init();
  await seedDatabase();

  app.listen(PORT, () => {
    console.log(`CINEMATIC API running on http://localhost:${PORT} (${db.isPostgres ? 'PostgreSQL' : 'Local SQLite'})`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start CINEMATIC API:', err);
  process.exit(1);
});
