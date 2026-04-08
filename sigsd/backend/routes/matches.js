const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth, requireRole } = require('../middleware/auth')

router.get('/', auth, (req, res) => {
  const db = getDB()
  const { discipline_id, category_id } = req.query
  let sql = `SELECT m.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name
    FROM matches m LEFT JOIN users u ON m.trainer_id=u.id
    LEFT JOIN disciplines d ON m.discipline_id=d.id
    LEFT JOIN categories c ON m.category_id=c.id WHERE 1=1`
  const params = []
  if (req.user.role === 'entrenador') { sql += ' AND m.trainer_id=?'; params.push(req.user.id) }
  if (discipline_id) { sql += ' AND m.discipline_id=?'; params.push(discipline_id) }
  if (category_id) { sql += ' AND m.category_id=?'; params.push(category_id) }
  sql += ' ORDER BY m.match_date DESC'
  res.json(db.prepare(sql).all(...params))
})

router.get('/:id', auth, (req, res) => {
  const db = getDB()
  const match = db.prepare('SELECT * FROM matches WHERE id=?').get(req.params.id)
  if (!match) return res.status(404).json({ error: 'Partido no encontrado' })
  const stats = db.prepare(`SELECT ms.*, a.first_name, a.last_name, a.position
    FROM match_stats ms JOIN athletes a ON ms.athlete_id=a.id WHERE ms.match_id=?`).all(req.params.id)
  res.json({ ...match, stats })
})

router.post('/', auth, requireRole('admin', 'entrenador'), (req, res) => {
  const db = getDB()
  const { match_date, rival, competition, location, is_home, goals_for, goals_against,
    result, notes, discipline_id, category_id, stats } = req.body
  const r = db.prepare(`INSERT INTO matches (match_date, rival, competition, location, is_home,
    goals_for, goals_against, result, notes, trainer_id, discipline_id, category_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    match_date, rival, competition, location, is_home ?? 1,
    goals_for ?? 0, goals_against ?? 0, result, notes,
    req.user.id, discipline_id, category_id)
  const matchId = r.lastInsertRowid
  if (stats?.length) {
    const ins = db.prepare(`INSERT OR REPLACE INTO match_stats
      (match_id, athlete_id, minutes, goals, assists, yellow_cards, red_cards, rating, km_run, shots, shots_on_target, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    stats.forEach(s => ins.run(matchId, s.athlete_id, s.minutes ?? 0, s.goals ?? 0,
      s.assists ?? 0, s.yellow_cards ?? 0, s.red_cards ?? 0,
      s.rating, s.km_run, s.shots ?? 0, s.shots_on_target ?? 0, s.notes))
  }
  res.status(201).json({ id: matchId })
})

router.patch('/:id', auth, requireRole('admin', 'entrenador'), (req, res) => {
  const db = getDB()
  const { stats, ...matchData } = req.body
  const allowed = ['match_date','rival','competition','location','is_home','goals_for','goals_against','result','notes']
  const fields = Object.keys(matchData).filter(k => allowed.includes(k))
  if (fields.length) {
    db.prepare(`UPDATE matches SET ${fields.map(f => f + '=?').join(',')} WHERE id=?`)
      .run(...fields.map(f => matchData[f]), req.params.id)
  }
  if (stats?.length) {
    const upd = db.prepare(`INSERT OR REPLACE INTO match_stats
      (match_id, athlete_id, minutes, goals, assists, yellow_cards, red_cards, rating, km_run, shots, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    stats.forEach(s => upd.run(req.params.id, s.athlete_id,
      s.minutes ?? 0, s.goals ?? 0, s.assists ?? 0,
      s.yellow_cards ?? 0, s.red_cards ?? 0,
      s.rating, s.km_run, s.shots ?? 0, s.notes))
  }
  res.json({ ok: true })
})

module.exports = router
