import { Router } from 'express';
import { getDb } from '../db/database.js';
const router = Router();
router.get('/branches', async (_req, res) => {
    const db = getDb();
    const branches = await db.query('SELECT * FROM cinema_branches ORDER BY id ASC');
    const theaters = await db.query('SELECT * FROM theaters ORDER BY branch_id ASC, theater_number ASC');
    const mapped = branches.rows.map((b) => ({
        ...b,
        theaters: theaters.rows.filter((t) => t.branch_id === b.id),
    }));
    res.json(mapped);
});
router.get('/seat-categories', async (_req, res) => {
    const db = getDb();
    const cats = await db.query('SELECT * FROM seat_categories ORDER BY price ASC');
    res.json(cats.rows);
});
export default router;
