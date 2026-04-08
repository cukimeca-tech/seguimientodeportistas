const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth } = require('../middleware/auth')

router.get('/week', auth, (req, res) => {
  const db = getDB()
  const { from, to, discipline_id, category_id } = req.query
  let sql = `SELECT ts.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name
    FROM training_sessions ts
    LEFT JOIN users u ON ts.trainer_id=u.id
    LEFT JOIN disciplines d ON ts.discipline_id=d.id
    LEFT JOIN categories c ON ts.category_id=c.id WHERE 1=1`
  const params = []
  if (req.user.role === 'entrenador') { sql += ' AND ts.trainer_id=?'; params.push(req.user.id) }
  if (from) { sql += ' AND ts.session_date>=?'; params.push(from) }
  if (to) { sql += ' AND ts.session_date<=?'; params.push(to) }
  if (discipline_id) { sql += ' AND ts.discipline_id=?'; params.push(discipline_id) }
  if (category_id) { sql += ' AND ts.category_id=?'; params.push(category_id) }
  sql += ' ORDER BY ts.session_date, ts.start_time'
  res.json(db.prepare(sql).all(...params))
})

module.exports = router
