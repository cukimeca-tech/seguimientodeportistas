const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth, requireRole } = require('../middleware/auth')

router.get('/', auth, (req, res) => {
  const db = getDB()
  const { athlete_id } = req.query
  const params = []
  let sql = `SELECT o.*, u.name as owner_name FROM objectives o LEFT JOIN users u ON o.owner_id=u.id WHERE 1=1`
  if (athlete_id) { sql += ' AND o.athlete_id=?'; params.push(athlete_id) }
  else if (req.user.role === 'deportista') {
    const a = db.prepare('SELECT id FROM athletes WHERE user_id=?').get(req.user.id)
    if (a) { sql += ' AND o.athlete_id=?'; params.push(a.id) }
  }
  sql += ' ORDER BY o.created_at DESC'
  res.json(db.prepare(sql).all(...params))
})

router.post('/', auth, requireRole('admin', 'entrenador', 'medico'), (req, res) => {
  const db = getDB()
  const { athlete_id, title, description, obj_type, metric, target_value, due_date } = req.body
  const r = db.prepare(`INSERT INTO objectives
    (athlete_id, title, description, obj_type, metric, target_value, due_date, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(athlete_id, title, description, obj_type, metric, target_value, due_date, req.user.id)
  res.status(201).json({ id: r.lastInsertRowid })
})

router.patch('/:id', auth, (req, res) => {
  const db = getDB()
  const { progress, status } = req.body
  db.prepare('UPDATE objectives SET progress=?, status=? WHERE id=?').run(progress, status, req.params.id)
  res.json({ ok: true })
})

module.exports = router
