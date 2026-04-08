const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth, requireRole } = require('../middleware/auth')

// GET /api/reports/athlete/:id — full athlete report as JSON (for PDF generation on client)
router.get('/athlete/:id', auth, (req, res) => {
  const db = getDB()
  const id = req.params.id

  const athlete = db.prepare(`
    SELECT a.*, c.name as category_name, d.name as discipline_name
    FROM athletes a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN disciplines d ON a.discipline_id=d.id
    WHERE a.id=?`).get(id)
  if (!athlete) return res.status(404).json({ error: 'No encontrado' })

  const attStats = db.prepare(`
    SELECT COUNT(*) as total, SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present,
      SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) as absent
    FROM attendance WHERE athlete_id=?`).get(id)

  const matchStats = db.prepare(`
    SELECT COUNT(*) as matches, SUM(goals) as goals, SUM(assists) as assists, AVG(rating) as rating, AVG(km_run) as km
    FROM match_stats WHERE athlete_id=?`).get(id)

  const wellnessAvg = db.prepare(`
    SELECT AVG(sleep_hours) as sleep, AVG(fatigue) as fatigue, AVG(motivation) as motivation, AVG(stress) as stress
    FROM wellness WHERE athlete_id=? AND log_date >= date('now','-30 days')`).get(id)

  const injuries = db.prepare(`SELECT * FROM injuries WHERE athlete_id=? ORDER BY injury_date DESC`).all(id)

  const objectives = db.prepare(`SELECT * FROM objectives WHERE athlete_id=? ORDER BY created_at DESC`).all(id)

  const recentSessions = db.prepare(`
    SELECT ts.session_date, ts.title, ts.intensity, ts.type, att.status as att_status
    FROM training_sessions ts JOIN attendance att ON ts.id=att.session_id
    WHERE att.athlete_id=? ORDER BY ts.session_date DESC LIMIT 10`).all(id)

  const recentMatches = db.prepare(`
    SELECT m.match_date, m.rival, m.result, m.goals_for, m.goals_against,
      ms.goals, ms.assists, ms.minutes, ms.rating
    FROM matches m JOIN match_stats ms ON m.id=ms.match_id
    WHERE ms.athlete_id=? ORDER BY m.match_date DESC LIMIT 8`).all(id)

  const wellnessTrend = db.prepare(`
    SELECT log_date, sleep_hours, fatigue, motivation, stress, rpe_post
    FROM wellness WHERE athlete_id=? ORDER BY log_date DESC LIMIT 14`).all(id).reverse()

  const attPct = attStats.total > 0 ? Math.round((attStats.present / attStats.total) * 100) : 0

  res.json({
    generated_at: new Date().toISOString(),
    athlete, attStats: { ...attStats, pct: attPct },
    matchStats, wellnessAvg, injuries, objectives,
    recentSessions, recentMatches, wellnessTrend
  })
})

// GET /api/reports/team — team summary report
router.get('/team', auth, requireRole('admin', 'entrenador', 'medico'), (req, res) => {
  const db = getDB()

  const athletes = db.prepare(`
    SELECT a.*, c.name as category_name, d.name as discipline_name,
      (SELECT CAST(SUM(CASE WHEN att.status='present' THEN 1 ELSE 0 END) AS FLOAT)/COUNT(att.id)*100
       FROM attendance att WHERE att.athlete_id=a.id) as att_pct,
      (SELECT status FROM injuries WHERE athlete_id=a.id AND status='active' LIMIT 1) as active_injury
    FROM athletes a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN disciplines d ON a.discipline_id=d.id
    WHERE a.status != 'inactive' ORDER BY a.last_name`).all()

  const matchSummary = db.prepare(`
    SELECT COUNT(*) as total, SUM(CASE WHEN result='win' THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN result='draw' THEN 1 ELSE 0 END) as draws,
      SUM(CASE WHEN result='loss' THEN 1 ELSE 0 END) as losses,
      SUM(goals_for) as gf, SUM(goals_against) as ga
    FROM matches WHERE match_date >= date('now','-90 days')`).get()

  const sessionSummary = db.prepare(`
    SELECT COUNT(*) as total, type, intensity,
      AVG(duration_min) as avg_duration
    FROM training_sessions WHERE session_date >= date('now','-30 days') AND status='completed'
    GROUP BY type ORDER BY total DESC`).all()

  const wellnessSummary = db.prepare(`
    SELECT AVG(sleep_hours) as sleep, AVG(fatigue) as fatigue,
      AVG(motivation) as motivation, AVG(stress) as stress, AVG(rpe_post) as rpe
    FROM wellness WHERE log_date >= date('now','-30 days')`).get()

  res.json({
    generated_at: new Date().toISOString(),
    athletes, matchSummary, sessionSummary, wellnessSummary
  })
})

module.exports = router
