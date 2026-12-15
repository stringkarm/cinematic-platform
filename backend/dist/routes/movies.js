import { Router } from 'express';
import { getDb } from '../db/database.js';
const router = Router();
router.get('/', async (req, res) => {
    const { status } = req.query;
    const db = getDb();
    let sql = 'SELECT * FROM movies';
    const params = [];
    if (status && typeof status === 'string') {
        sql += ' WHERE status = $1';
        params.push(status);
    }
    sql += ' ORDER BY is_featured DESC, rating DESC, id ASC';
    const result = await db.query(sql, params);
    res.json(result.rows);
});
router.get('/:id', async (req, res) => {
    const db = getDb();
    const movieRes = await db.query('SELECT * FROM movies WHERE id = $1', [Number(req.params.id)]);
    if (movieRes.rows.length === 0) {
        res.status(404).json({ error: 'Movie not found' });
        return;
    }
    const reviewsRes = await db.query('SELECT id, author_name, rating, comment, created_at FROM movie_reviews WHERE movie_id = $1 ORDER BY created_at DESC', [Number(req.params.id)]);
    res.json({ ...movieRes.rows[0], reviews: reviewsRes.rows });
});
export default router;
