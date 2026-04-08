const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth, requireRole } = require('../middleware/auth')

router.get('/injuries', auth, (req, res) => {
  const db = getDB()
  const { status } = req.query
  let sql = `SELECT i.*, a.first_name, a.last_name, u.name as reported_by_name
    FROM injuries i JOIN athletes a ON i.athlete_id=a.id
    LEFT JOIN users u ON i.reported_by=u.id WHERE 1=1`
  const params = []
  if (status) { sql += ' AND i.status=?'; params.push(status) }
  sql += ' ORDER BY i.injury_date DESC'
  res.json(db.prepare(sql).all(...params))
})

router.post('/injuries', auth, requireRole('admin', 'medico', 'entrenador'), (req, res) => {
  const db = getDB()
  const { athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days } = req.body
  const r = db.prepare(`INSERT INTO injuries
    (athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days, reported_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days, req.user.id)
  db.prepare("UPDATE athletes SET status='injured' WHERE id=?").run(athlete_id)
  res.status(201).json({ id: r.lastInsertRowid })
})

router.patch('/injuries/:id', auth, requireRole('admin', 'medico'), (req, res) => {
  const db = getDB()
  const { status, discharge_date, actual_days, treatment } = req.body
  db.prepare(`UPDATE injuries SET status=?, discharge_date=?, actual_days=?, treatment=? WHERE id=?`)
    .run(status, discharge_date, actual_days, treatment, req.params.id)
  if (status === 'discharged') {
    const inj = db.prepare('SELECT athlete_id FROM injuries WHERE id=?').get(req.params.id)
    if (inj) db.prepare("UPDATE athletes SET status='active' WHERE id=? AND status='injured'").run(inj.athlete_id)
  }
  res.json({ ok: true })
})

router.get('/metrics/:athleteId', auth, (req, res) => {
  const db = getDB()
  const { metric_type } = req.query
  let sql = 'SELECT * FROM physical_metrics WHERE athlete_id=?'
  const params = [req.params.athleteId]
  if (metric_type) { sql += ' AND metric_type=?'; params.push(metric_type) }
  sql += ' ORDER BY test_date'
  res.json(db.prepare(sql).all(...params))
})

router.post('/metrics', auth, requireRole('admin', 'medico', 'entrenador'), (req, res) => {
  const db = getDB()
  const { athlete_id, test_date, metric_type, value, unit, notes } = req.body
  const r = db.prepare(`INSERT INTO physical_metrics
    (athlete_id, test_date, metric_type, value, unit, notes, recorded_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(athlete_id, test_date || new Date().toISOString().split('T')[0], metric_type, value, unit, notes, req.user.id)
  res.status(201).json({ id: r.lastInsertRowid })
})

module.exports = router
