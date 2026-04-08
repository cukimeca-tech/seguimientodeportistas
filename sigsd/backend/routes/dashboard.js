const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth } = require('../middleware/auth')

router.get('/', auth, (req, res) => {
  const db = getDB()
  const today = new Date().toISOString().split('T')[0]

  const totalAthletes = db.prepare("SELECT COUNT(*) as c FROM athletes WHERE status='active'").get().c
  const injured = db.prepare("SELECT COUNT(*) as c FROM athletes WHERE status='injured'").get().c
  const todaySessions = db.prepare("SELECT COUNT(*) as c FROM training_sessions WHERE session_date=?").get(today).c

  const matchStats = db.prepare(`
    SELECT COUNT(*) as total,
      SUM(CASE WHEN result='win' THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN result='draw' THEN 1 ELSE 0 END) as draws,
      SUM(CASE WHEN result='loss' THEN 1 ELSE 0 END) as losses
    FROM matches WHERE match_date >= date('now','-30 days')`).get()

  const wellnessToday = db.prepare(`
    SELECT AVG(sleep_hours) as sleep, AVG(fatigue) as fatigue,
      AVG(motivation) as motivation, AVG(stress) as stress
    FROM wellness WHERE log_date=?`).get(today)

  const alerts = db.prepare(`
    SELECT a.id, a.first_name, a.last_name, a.status,
      (SELECT AVG(rpe_post) FROM wellness WHERE athlete_id=a.id AND log_date >= date('now','-3 days')) as avg_rpe,
      (SELECT AVG(sleep_hours) FROM wellness WHERE athlete_id=a.id AND log_date >= date('now','-3 days')) as avg_sleep
    FROM athletes a
    WHERE a.status IN ('injured','active')
    GROUP BY a.id
    HAVING (avg_rpe > 8 OR avg_sleep < 5.5 OR a.status='injured')
    ORDER BY avg_rpe DESC LIMIT 5`).all()

  const recentSessions = db.prepare(`
    SELECT ts.*, u.name as trainer_name, d.name as discipline_name
    FROM training_sessions ts
    LEFT JOIN users u ON ts.trainer_id=u.id
    LEFT JOIN disciplines d ON ts.discipline_id=d.id
    ORDER BY ts.session_date DESC, ts.start_time DESC LIMIT 5`).all()

  res.json({ summary: { totalAthletes, injured, todaySessions, matchStats }, wellnessToday, alerts, recentSessions })
})

module.exports = router
