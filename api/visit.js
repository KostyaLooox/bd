import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST" });
  }

  const { name, phone, people, tour } = req.body;

  try {
    // 1. создаём посетителя
    const visitor = await pool.query(
      `INSERT INTO visitors (name, phone, people_count)
       VALUES ($1, $2, $3) RETURNING id`,
      [name, phone, people]
    );

    const visitorId = visitor.rows[0].id;

    // 2. получаем id экскурсии
    const tourRes = await pool.query(
      `SELECT id FROM tours WHERE name = $1`,
      [tour]
    );

    if (!tourRes.rows.length) {
      return res.status(400).json({ error: "Tour not found" });
    }

    const tourId = tourRes.rows[0].id;

    // 3. создаём посещение
    await pool.query(
      `INSERT INTO visits (tour_id, visitor_id, people_count)
       VALUES ($1, $2, $3)`,
      [tourId, visitorId, people]
    );

    res.status(200).json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}