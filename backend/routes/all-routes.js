// ── MATCHES ───────────────────────────────────────────────────
const matchRouter = require('express').Router();
const { getDB } = require('../db/database');
const { auth, requireRole } = require('../middleware/auth');

matchRouter.get('/', auth, (req, res) => {
  const db = getDB();
  const { discipline_id, category_id } = req.query;
  let sql = `SELECT m.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name
    FROM matches m LEFT JOIN users u ON m.trainer_id=u.id
    LEFT JOIN disciplines d ON m.discipline_id=d.id
    LEFT JOIN categories c ON m.category_id=c.id WHERE 1=1`;
  const params = [];
  if (req.user.role==='entrenador') { sql+=' AND m.trainer_id=?'; params.push(req.user.id); }
  if (discipline_id) { sql+=' AND m.discipline_id=?'; params.push(discipline_id); }
  if (category_id) { sql+=' AND m.category_id=?'; params.push(category_id); }
  sql += ' ORDER BY m.match_date DESC';
  res.json(db.prepare(sql).all(...params));
});

matchRouter.get('/:id', auth, (req, res) => {
  const db = getDB();
  const match = db.prepare('SELECT * FROM matches WHERE id=?').get(req.params.id);
  if (!match) return res.status(404).json({ error: 'Partido no encontrado' });
  const stats = db.prepare(`SELECT ms.*, a.first_name, a.last_name, a.position
    FROM match_stats ms JOIN athletes a ON ms.athlete_id=a.id WHERE ms.match_id=?`).all(req.params.id);
  res.json({ ...match, stats });
});

matchRouter.post('/', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  const { match_date, rival, competition, location, is_home, goals_for, goals_against,
    result, notes, discipline_id, category_id, stats } = req.body;

  const r = db.prepare(`INSERT INTO matches (match_date, rival, competition, location, is_home, goals_for, goals_against, result, notes, trainer_id, discipline_id, category_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(match_date, rival, competition, location, is_home??1,
    goals_for??0, goals_against??0, result, notes, req.user.id, discipline_id, category_id);

  const matchId = r.lastInsertRowid;
  if (stats?.length) {
    const ins = db.prepare(`INSERT OR REPLACE INTO match_stats (match_id, athlete_id, minutes, goals, assists, yellow_cards, red_cards, rating, km_run, shots, shots_on_target, extra_stats, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    stats.forEach(s => ins.run(matchId, s.athlete_id, s.minutes??0, s.goals??0, s.assists??0,
      s.yellow_cards??0, s.red_cards??0, s.rating, s.km_run, s.shots??0, s.shots_on_target??0,
      s.extra_stats ? JSON.stringify(s.extra_stats) : null, s.notes));
  }
  res.status(201).json({ id: matchId });
});

matchRouter.patch('/:id', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  const { stats, ...matchData } = req.body;
  const allowed = ['match_date','rival','competition','location','is_home','goals_for','goals_against','result','notes'];
  const fields = Object.keys(matchData).filter(k=>allowed.includes(k));
  if (fields.length) db.prepare(`UPDATE matches SET ${fields.map(f=>f+'=?').join(',')} WHERE id=?`).run(...fields.map(f=>matchData[f]), req.params.id);
  if (stats?.length) {
    const upd = db.prepare(`INSERT OR REPLACE INTO match_stats (match_id, athlete_id, minutes, goals, assists, yellow_cards, red_cards, rating, km_run, shots, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    stats.forEach(s => upd.run(req.params.id, s.athlete_id, s.minutes??0, s.goals??0, s.assists??0, s.yellow_cards??0, s.red_cards??0, s.rating, s.km_run, s.shots??0, s.notes));
  }
  res.json({ ok: true });
});

module.exports.matchRouter = matchRouter;

// ── WELLNESS ──────────────────────────────────────────────────
const wellnessRouter = require('express').Router();

wellnessRouter.get('/', auth, (req, res) => {
  const db = getDB();
  const { athlete_id, days=14 } = req.query;
  const aid = athlete_id || (req.user.role==='deportista' ? req.user.id : null);
  if (!aid) return res.status(400).json({ error: 'athlete_id requerido' });
  const rows = db.prepare(`SELECT * FROM wellness WHERE athlete_id=? AND log_date>=date('now','-'||?||' days') ORDER BY log_date`).all(aid, days);
  res.json(rows);
});

wellnessRouter.post('/', auth, (req, res) => {
  const db = getDB();
  const { athlete_id, log_date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post, mood, notes } = req.body;
  const aid = athlete_id || req.user.id;
  const date = log_date || new Date().toISOString().split('T')[0];
  db.prepare(`INSERT OR REPLACE INTO wellness (athlete_id, log_date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post, mood, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(aid, date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post, mood, notes);
  res.status(201).json({ ok: true });
});

wellnessRouter.get('/team-summary', auth, requireRole('admin','entrenador','medico'), (req, res) => {
  const db = getDB();
  const today = new Date().toISOString().split('T')[0];
  const rows = db.prepare(`
    SELECT a.id, a.first_name, a.last_name, w.sleep_hours, w.fatigue, w.stress, w.motivation, w.muscle_pain, w.rpe_post
    FROM athletes a LEFT JOIN wellness w ON a.id=w.athlete_id AND w.log_date=?
    WHERE a.status='active' ORDER BY a.last_name
  `).all(today);
  res.json(rows);
});

module.exports.wellnessRouter = wellnessRouter;

// ── HEALTH ────────────────────────────────────────────────────
const healthRouter = require('express').Router();

healthRouter.get('/injuries', auth, (req, res) => {
  const db = getDB();
  const { status } = req.query;
  let sql = `SELECT i.*, a.first_name, a.last_name, u.name as reported_by_name FROM injuries i
    JOIN athletes a ON i.athlete_id=a.id LEFT JOIN users u ON i.reported_by=u.id WHERE 1=1`;
  const params = [];
  if (status) { sql+=' AND i.status=?'; params.push(status); }
  sql += ' ORDER BY i.injury_date DESC';
  res.json(db.prepare(sql).all(...params));
});

healthRouter.post('/injuries', auth, requireRole('admin','medico','entrenador'), (req, res) => {
  const db = getDB();
  const { athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days } = req.body;
  const r = db.prepare(`INSERT INTO injuries (athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days, reported_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days, req.user.id);
  db.prepare("UPDATE athletes SET status='injured' WHERE id=?").run(athlete_id);
  res.status(201).json({ id: r.lastInsertRowid });
});

healthRouter.patch('/injuries/:id', auth, requireRole('admin','medico'), (req, res) => {
  const db = getDB();
  const { status, discharge_date, actual_days, treatment } = req.body;
  db.prepare('UPDATE injuries SET status=?, discharge_date=?, actual_days=?, treatment=? WHERE id=?')
    .run(status, discharge_date, actual_days, treatment, req.params.id);
  if (status==='discharged') {
    const inj = db.prepare('SELECT athlete_id FROM injuries WHERE id=?').get(req.params.id);
    db.prepare("UPDATE athletes SET status='active' WHERE id=? AND status='injured'").run(inj?.athlete_id);
  }
  res.json({ ok: true });
});

healthRouter.get('/metrics/:athleteId', auth, (req, res) => {
  const db = getDB();
  const { metric_type } = req.query;
  let sql = 'SELECT * FROM physical_metrics WHERE athlete_id=?';
  const params = [req.params.athleteId];
  if (metric_type) { sql+=' AND metric_type=?'; params.push(metric_type); }
  sql += ' ORDER BY test_date';
  res.json(db.prepare(sql).all(...params));
});

healthRouter.post('/metrics', auth, requireRole('admin','medico','entrenador'), (req, res) => {
  const db = getDB();
  const { athlete_id, test_date, metric_type, value, unit, notes } = req.body;
  const r = db.prepare('INSERT INTO physical_metrics (athlete_id, test_date, metric_type, value, unit, notes, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(athlete_id, test_date||new Date().toISOString().split('T')[0], metric_type, value, unit, notes, req.user.id);
  res.status(201).json({ id: r.lastInsertRowid });
});

module.exports.healthRouter = healthRouter;

// ── OBJECTIVES ────────────────────────────────────────────────
const objectivesRouter = require('express').Router();

objectivesRouter.get('/', auth, (req, res) => {
  const db = getDB();
  const { athlete_id } = req.query;
  const params = [];
  let sql = `SELECT o.*, u.name as owner_name FROM objectives o LEFT JOIN users u ON o.owner_id=u.id WHERE 1=1`;
  if (athlete_id) { sql+=' AND o.athlete_id=?'; params.push(athlete_id); }
  else if (req.user.role==='deportista') {
    const a = db.prepare('SELECT id FROM athletes WHERE user_id=?').get(req.user.id);
    if (a) { sql+=' AND o.athlete_id=?'; params.push(a.id); }
  }
  sql += ' ORDER BY o.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

objectivesRouter.post('/', auth, requireRole('admin','entrenador','medico'), (req, res) => {
  const db = getDB();
  const { athlete_id, title, description, obj_type, metric, target_value, due_date } = req.body;
  const r = db.prepare('INSERT INTO objectives (athlete_id, title, description, obj_type, metric, target_value, due_date, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(athlete_id, title, description, obj_type, metric, target_value, due_date, req.user.id);
  res.status(201).json({ id: r.lastInsertRowid });
});

objectivesRouter.patch('/:id', auth, (req, res) => {
  const db = getDB();
  const { progress, status } = req.body;
  db.prepare('UPDATE objectives SET progress=?, status=? WHERE id=?').run(progress, status, req.params.id);
  res.json({ ok: true });
});

module.exports.objectivesRouter = objectivesRouter;

// ── PLANNING ──────────────────────────────────────────────────
const planningRouter = require('express').Router();

planningRouter.get('/week', auth, (req, res) => {
  const db = getDB();
  const { from, to, discipline_id, category_id } = req.query;
  let sql = `SELECT ts.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name
    FROM training_sessions ts LEFT JOIN users u ON ts.trainer_id=u.id
    LEFT JOIN disciplines d ON ts.discipline_id=d.id
    LEFT JOIN categories c ON ts.category_id=c.id WHERE 1=1`;
  const params = [];
  if (req.user.role==='entrenador') { sql+=' AND ts.trainer_id=?'; params.push(req.user.id); }
  if (from) { sql+=' AND ts.session_date>=?'; params.push(from); }
  if (to) { sql+=' AND ts.session_date<=?'; params.push(to); }
  if (discipline_id) { sql+=' AND ts.discipline_id=?'; params.push(discipline_id); }
  if (category_id) { sql+=' AND ts.category_id=?'; params.push(category_id); }
  sql += ' ORDER BY ts.session_date, ts.start_time';
  res.json(db.prepare(sql).all(...params));
});

module.exports.planningRouter = planningRouter;

// ── DASHBOARD ─────────────────────────────────────────────────
const dashboardRouter = require('express').Router();

dashboardRouter.get('/', auth, (req, res) => {
  const db = getDB();

  const totalAthletes = db.prepare("SELECT COUNT(*) as c FROM athletes WHERE status='active'").get().c;
  const injured = db.prepare("SELECT COUNT(*) as c FROM athletes WHERE status='injured'").get().c;

  const today = new Date().toISOString().split('T')[0];
  const todaySessions = db.prepare("SELECT COUNT(*) as c FROM training_sessions WHERE session_date=?").get(today).c;

  const matchStats = db.prepare(`
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN result='win' THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN result='draw' THEN 1 ELSE 0 END) as draws,
      SUM(CASE WHEN result='loss' THEN 1 ELSE 0 END) as losses
    FROM matches WHERE match_date >= date('now', '-30 days')
  `).get();

  const wellnessToday = db.prepare(`
    SELECT AVG(sleep_hours) as sleep, AVG(fatigue) as fatigue, AVG(motivation) as motivation, AVG(stress) as stress
    FROM wellness WHERE log_date = ?
  `).get(today);

  const alerts = db.prepare(`
    SELECT a.id, a.first_name, a.last_name, a.status,
      (SELECT AVG(rpe_post) FROM wellness WHERE athlete_id=a.id AND log_date >= date('now','-3 days')) as avg_rpe,
      (SELECT AVG(sleep_hours) FROM wellness WHERE athlete_id=a.id AND log_date >= date('now','-3 days')) as avg_sleep
    FROM athletes a WHERE a.status IN ('injured','active')
    HAVING (avg_rpe > 8 OR avg_sleep < 5.5 OR a.status='injured')
    ORDER BY avg_rpe DESC LIMIT 5
  `).all();

  const recentSessions = db.prepare(`
    SELECT ts.*, u.name as trainer_name, d.name as discipline_name
    FROM training_sessions ts LEFT JOIN users u ON ts.trainer_id=u.id
    LEFT JOIN disciplines d ON ts.discipline_id=d.id
    ORDER BY ts.session_date DESC, ts.start_time DESC LIMIT 5
  `).all();

  res.json({
    summary: { totalAthletes, injured, todaySessions, matchStats },
    wellnessToday,
    alerts,
    recentSessions,
  });
});

module.exports.dashboardRouter = dashboardRouter;
