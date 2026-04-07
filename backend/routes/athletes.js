const router = require('express').Router();
const { getDB } = require('../db/database');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/athletes — list (filtered by trainer if role=entrenador)
router.get('/', auth, (req, res) => {
  const db = getDB();
  const { discipline_id, category_id, status, search } = req.query;

  let sql = `
    SELECT a.*, c.name as category_name, d.name as discipline_name, d.icon as discipline_icon,
      u.name as user_name,
      (SELECT status FROM injuries WHERE athlete_id=a.id AND status='active' LIMIT 1) as injury_status,
      (SELECT log_date FROM wellness WHERE athlete_id=a.id ORDER BY log_date DESC LIMIT 1) as last_wellness,
      (SELECT motivation FROM wellness WHERE athlete_id=a.id ORDER BY log_date DESC LIMIT 1) as last_motivation,
      (SELECT sleep_hours FROM wellness WHERE athlete_id=a.id ORDER BY log_date DESC LIMIT 1) as last_sleep
    FROM athletes a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN disciplines d ON a.discipline_id = d.id
    LEFT JOIN users u ON a.user_id = u.id
  `;
  const params = [];

  // Trainers only see their own athletes
  if (req.user.role === 'entrenador') {
    sql += ` INNER JOIN athlete_trainer at2 ON a.id = at2.athlete_id AND at2.trainer_id = ?`;
    params.push(req.user.id);
  }
  // Athlete can only see themselves
  if (req.user.role === 'deportista') {
    sql += ` WHERE a.user_id = ?`;
    params.push(req.user.id);
  } else {
    const conditions = [];
    if (discipline_id) { conditions.push('a.discipline_id = ?'); params.push(discipline_id); }
    if (category_id) { conditions.push('a.category_id = ?'); params.push(category_id); }
    if (status) { conditions.push('a.status = ?'); params.push(status); }
    if (search) { conditions.push("(a.first_name || ' ' || a.last_name LIKE ?)"); params.push(`%${search}%`); }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  }

  sql += ' ORDER BY a.last_name, a.first_name';
  const athletes = db.prepare(sql).all(...params);
  res.json(athletes);
});

// GET /api/athletes/:id
router.get('/:id', auth, (req, res) => {
  const db = getDB();
  const athlete = db.prepare(`
    SELECT a.*, c.name as category_name, d.name as discipline_name
    FROM athletes a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN disciplines d ON a.discipline_id = d.id
    WHERE a.id = ?
  `).get(req.params.id);
  if (!athlete) return res.status(404).json({ error: 'Deportista no encontrado' });
  res.json(athlete);
});

// POST /api/athletes
router.post('/', auth, requireRole('admin', 'entrenador'), (req, res) => {
  const db = getDB();
  const { first_name, last_name, dni, birth_date, position, category_id, discipline_id,
    blood_group, allergies, emergency_name, emergency_phone, emergency_rel, insurance, license_num } = req.body;

  if (!first_name || !last_name) return res.status(400).json({ error: 'Nombre y apellido requeridos' });

  const r = db.prepare(`
    INSERT INTO athletes (first_name, last_name, dni, birth_date, position, category_id, discipline_id,
      blood_group, allergies, emergency_name, emergency_phone, emergency_rel, insurance, license_num)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(first_name, last_name, dni, birth_date, position, category_id, discipline_id,
    blood_group, allergies, emergency_name, emergency_phone, emergency_rel, insurance, license_num);

  // Auto-assign to this trainer
  if (req.user.role === 'entrenador') {
    db.prepare('INSERT OR IGNORE INTO athlete_trainer (athlete_id, trainer_id) VALUES (?, ?)').run(r.lastInsertRowid, req.user.id);
  }

  res.status(201).json({ id: r.lastInsertRowid });
});

// PATCH /api/athletes/:id
router.patch('/:id', auth, requireRole('admin', 'entrenador', 'medico'), (req, res) => {
  const db = getDB();
  const allowed = ['first_name','last_name','dni','birth_date','position','category_id','discipline_id',
    'blood_group','allergies','emergency_name','emergency_phone','emergency_rel','insurance','license_num','status','photo'];
  const fields = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: 'Sin campos para actualizar' });
  const sql = `UPDATE athletes SET ${fields.map(f=>f+'=?').join(',')} WHERE id=?`;
  db.prepare(sql).run(...fields.map(f=>req.body[f]), req.params.id);
  res.json({ ok: true });
});

// GET /api/athletes/:id/stats — aggregate stats
router.get('/:id/stats', auth, (req, res) => {
  const db = getDB();
  const id = req.params.id;

  const attendance = db.prepare(`
    SELECT
      COUNT(*) as total_sessions,
      SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present,
      SUM(CASE WHEN status='absent' THEN 1 ELSE 0 END) as absent,
      SUM(CASE WHEN status='late' THEN 1 ELSE 0 END) as late
    FROM attendance WHERE athlete_id = ?
  `).get(id);

  const matchStats = db.prepare(`
    SELECT COUNT(*) as matches, SUM(goals) as goals, SUM(assists) as assists,
      AVG(minutes) as avg_minutes, AVG(rating) as avg_rating, AVG(km_run) as avg_km
    FROM match_stats WHERE athlete_id = ?
  `).get(id);

  const wellnessAvg = db.prepare(`
    SELECT AVG(sleep_hours) as sleep, AVG(fatigue) as fatigue,
      AVG(stress) as stress, AVG(motivation) as motivation, AVG(rpe_post) as rpe
    FROM wellness WHERE athlete_id = ? AND log_date >= date('now', '-30 days')
  `).get(id);

  const injuries = db.prepare(`SELECT COUNT(*) as count FROM injuries WHERE athlete_id = ?`).get(id);

  const attPct = attendance.total_sessions > 0
    ? Math.round((attendance.present / attendance.total_sessions) * 100) : 0;

  res.json({ attendance: { ...attendance, pct: attPct }, matchStats, wellnessAvg, injuries });
});

// GET /api/athletes/:id/timeline — recent activity
router.get('/:id/timeline', auth, (req, res) => {
  const db = getDB();
  const id = req.params.id;
  const sessions = db.prepare(`
    SELECT ts.session_date as date, ts.title, att.status as att_status, 'session' as type
    FROM training_sessions ts
    JOIN attendance att ON ts.id = att.session_id
    WHERE att.athlete_id = ? ORDER BY ts.session_date DESC LIMIT 10
  `).all(id);

  const matches = db.prepare(`
    SELECT m.match_date as date, m.rival as title, m.result, 'match' as type,
      ms.goals, ms.assists, ms.minutes
    FROM matches m JOIN match_stats ms ON m.id = ms.match_id
    WHERE ms.athlete_id = ? ORDER BY m.match_date DESC LIMIT 5
  `).all(id);

  const combined = [...sessions, ...matches].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 15);
  res.json(combined);
});

module.exports = router;
