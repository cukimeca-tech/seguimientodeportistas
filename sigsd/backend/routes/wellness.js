const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth, requireRole } = require('../middleware/auth')

router.get('/', auth, (req, res) => {
  const db = getDB()
  const { athlete_id, days = 14 } = req.query
  const aid = athlete_id || (req.user.role === 'deportista' ? req.user.id : null)
  if (!aid) return res.status(400).json({ error: 'athlete_id requerido' })
  const rows = db.prepare(
    `SELECT * FROM wellness WHERE athlete_id=? AND log_date>=date('now','-'||?||' days') ORDER BY log_date`
  ).all(aid, days)
  res.json(rows)
})

router.post('/', auth, (req, res) => {
  const db = getDB()
  const { athlete_id, log_date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post, mood, notes } = req.body
  const aid = athlete_id || req.user.id
  const date = log_date || new Date().toISOString().split('T')[0]
  db.prepare(`INSERT OR REPLACE INTO wellness
    (athlete_id, log_date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post, mood, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(aid, date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post, mood, notes)
  res.status(201).json({ ok: true })
})

router.get('/team-summary', auth, requireRole('admin', 'entrenador', 'medico'), (req, res) => {
  const db = getDB()
  const today = new Date().toISOString().split('T')[0]
  const rows = db.prepare(`
    SELECT a.id, a.first_name, a.last_name,
      w.sleep_hours, w.fatigue, w.stress, w.motivation, w.muscle_pain, w.rpe_post
    FROM athletes a
    LEFT JOIN wellness w ON a.id=w.athlete_id AND w.log_date=?
    WHERE a.status='active' ORDER BY a.last_name`
  ).all(today)
  res.json(rows)
})

module.exports = router
