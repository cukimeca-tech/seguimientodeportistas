const router = require('express').Router();
const { getDB } = require('../db/database');
const { auth, requireRole } = require('../middleware/auth');

// GET /api/sessions
router.get('/', auth, (req, res) => {
  const db = getDB();
  const { from, to, discipline_id, category_id, status } = req.query;

  let sql = `
    SELECT ts.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name,
      COUNT(DISTINCT a.id) as athlete_count,
      SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) as present_count
    FROM training_sessions ts
    LEFT JOIN users u ON ts.trainer_id = u.id
    LEFT JOIN disciplines d ON ts.discipline_id = d.id
    LEFT JOIN categories c ON ts.category_id = c.id
    LEFT JOIN attendance a ON ts.id = a.session_id
  `;
  const params = [];
  const conditions = [];

  if (req.user.role === 'entrenador') {
    conditions.push('ts.trainer_id = ?');
    params.push(req.user.id);
  }
  if (from) { conditions.push('ts.session_date >= ?'); params.push(from); }
  if (to) { conditions.push('ts.session_date <= ?'); params.push(to); }
  if (discipline_id) { conditions.push('ts.discipline_id = ?'); params.push(discipline_id); }
  if (category_id) { conditions.push('ts.category_id = ?'); params.push(category_id); }
  if (status) { conditions.push('ts.status = ?'); params.push(status); }

  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
  sql += ' GROUP BY ts.id ORDER BY ts.session_date DESC, ts.start_time DESC';

  res.json(db.prepare(sql).all(...params));
});

// GET /api/sessions/today
router.get('/today', auth, (req, res) => {
  const db = getDB();
  const today = new Date().toISOString().split('T')[0];
  const params = [today];
  let sql = `SELECT ts.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name
    FROM training_sessions ts
    LEFT JOIN users u ON ts.trainer_id = u.id
    LEFT JOIN disciplines d ON ts.discipline_id = d.id
    LEFT JOIN categories c ON ts.category_id = c.id
    WHERE ts.session_date = ?`;
  if (req.user.role === 'entrenador') { sql += ' AND ts.trainer_id = ?'; params.push(req.user.id); }
  sql += ' ORDER BY ts.start_time';
  res.json(db.prepare(sql).all(...params));
});

// GET /api/sessions/:id
router.get('/:id', auth, (req, res) => {
  const db = getDB();
  const session = db.prepare(`
    SELECT ts.*, u.name as trainer_name, d.name as discipline_name, c.name as category_name
    FROM training_sessions ts
    LEFT JOIN users u ON ts.trainer_id = u.id
    LEFT JOIN disciplines d ON ts.discipline_id = d.id
    LEFT JOIN categories c ON ts.category_id = c.id
    WHERE ts.id = ?
  `).get(req.params.id);
  if (!session) return res.status(404).json({ error: 'Sesión no encontrada' });

  const exercises = db.prepare(`
    SELECT se.*, e.name as exercise_name, e.category as exercise_category
    FROM session_exercises se
    LEFT JOIN exercises e ON se.exercise_id = e.id
    WHERE se.session_id = ? ORDER BY se.order_num
  `).all(req.params.id);

  const attendance = db.prepare(`
    SELECT att.*, a.first_name, a.last_name, a.position
    FROM attendance att
    JOIN athletes a ON att.athlete_id = a.id
    WHERE att.session_id = ?
  `).all(req.params.id);

  res.json({ ...session, exercises, attendance });
});

// POST /api/sessions
router.post('/', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  const { title, session_date, start_time, duration_min, type, intensity, objectives, notes,
    discipline_id, category_id, location, exercises, athlete_ids } = req.body;

  const r = db.prepare(`
    INSERT INTO training_sessions (title, session_date, start_time, duration_min, type, intensity,
      objectives, notes, trainer_id, discipline_id, category_id, location, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned')
  `).run(title, session_date, start_time, duration_min||90, type||'integrado', intensity||'media',
    objectives, notes, req.user.id, discipline_id, category_id, location);

  const sessionId = r.lastInsertRowid;

  // Insert exercises
  if (exercises?.length) {
    const insertEx = db.prepare(`INSERT INTO session_exercises
      (session_id, exercise_id, custom_name, sets, reps, duration, distance, rest_sec, notes, order_num)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    exercises.forEach((ex, i) => {
      insertEx.run(sessionId, ex.exercise_id||null, ex.custom_name||ex.name, ex.sets, ex.reps,
        ex.duration, ex.distance, ex.rest_sec, ex.notes, i);
    });
  }

  // Pre-populate attendance for invited athletes
  if (athlete_ids?.length) {
    const insertAtt = db.prepare('INSERT OR IGNORE INTO attendance (session_id, athlete_id, status) VALUES (?, ?, ?)');
    athlete_ids.forEach(aid => insertAtt.run(sessionId, aid, 'absent'));
  }

  res.status(201).json({ id: sessionId });
});

// PATCH /api/sessions/:id
router.patch('/:id', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  const allowed = ['title','session_date','start_time','duration_min','type','intensity','objectives','notes','location','status'];
  const fields = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: 'Sin campos' });
  db.prepare(`UPDATE training_sessions SET ${fields.map(f=>f+'=?').join(',')} WHERE id=?`)
    .run(...fields.map(f=>req.body[f]), req.params.id);
  res.json({ ok: true });
});

// POST /api/sessions/:id/complete — mark session as done
router.post('/:id/complete', auth, requireRole('admin','entrenador'), (req, res) => {
  const db = getDB();
  db.prepare("UPDATE training_sessions SET status='completed' WHERE id=?").run(req.params.id);
  // Mark exercises as completed if provided
  if (req.body.completed_exercises) {
    const upd = db.prepare('UPDATE session_exercises SET completed=? WHERE id=?');
    req.body.completed_exercises.forEach(({id, completed}) => upd.run(completed?1:0, id));
  }
  res.json({ ok: true });
});

// GET /api/sessions/exercises/library
router.get('/exercises/library', auth, (req, res) => {
  const db = getDB();
  const { discipline_id } = req.query;
  let sql = 'SELECT * FROM exercises WHERE 1=1';
  const params = [];
  if (discipline_id) { sql += ' AND discipline_id = ?'; params.push(discipline_id); }
  sql += ' ORDER BY name';
  res.json(db.prepare(sql).all(...params));
});

module.exports = router;
