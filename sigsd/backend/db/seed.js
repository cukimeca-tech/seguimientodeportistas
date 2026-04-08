const bcrypt = require('bcryptjs');

module.exports = function seed(db) {
  const hash = (p) => bcrypt.hashSync(p, 10);

  // ── Disciplines ────────────────────────────────────────
  const disciplines = [
    { name: 'Fútbol', icon: '⚽' },
    { name: 'Básquetbol', icon: '🏀' },
    { name: 'Vóley', icon: '🏐' },
    { name: 'Atletismo', icon: '🏃' },
    { name: 'Natación', icon: '🏊' },
  ];
  const insertDiscipline = db.prepare('INSERT INTO disciplines (name, icon) VALUES (?, ?)');
  disciplines.forEach(d => insertDiscipline.run(d.name, d.icon));

  // ── Categories ─────────────────────────────────────────
  const cats = [
    { name: 'Sub-15', discipline_id: 1, min_age: 13, max_age: 15 },
    { name: 'Sub-17', discipline_id: 1, min_age: 15, max_age: 17 },
    { name: 'Mayor', discipline_id: 1, min_age: 18, max_age: 99 },
    { name: 'Femenino A', discipline_id: 1, min_age: 16, max_age: 99 },
    { name: 'Primera', discipline_id: 2, min_age: 18, max_age: 99 },
    { name: 'Primera', discipline_id: 3, min_age: 18, max_age: 99 },
  ];
  const insertCat = db.prepare('INSERT INTO categories (name, discipline_id, min_age, max_age) VALUES (?, ?, ?, ?)');
  cats.forEach(c => insertCat.run(c.name, c.discipline_id, c.min_age, c.max_age));

  // ── Users ──────────────────────────────────────────────
  const users = [
    { name: 'Director Técnico', email: 'admin@club.com', password: hash('admin123'), role: 'admin' },
    { name: 'Prof. Carlos Ruiz', email: 'profe@club.com', password: hash('profe123'), role: 'entrenador' },
    { name: 'Dr. Ana García', email: 'medico@club.com', password: hash('medico123'), role: 'medico' },
    { name: 'Lic. Martín López', email: 'psico@club.com', password: hash('psico123'), role: 'psicologo' },
    { name: 'Gonzalo Fernández', email: 'gonzalo@club.com', password: hash('dep123'), role: 'deportista' },
    { name: 'Lucía Ramírez', email: 'lucia@club.com', password: hash('dep123'), role: 'deportista' },
    { name: 'Mateo Albornoz', email: 'mateo@club.com', password: hash('dep123'), role: 'deportista' },
    { name: 'Valentina Sosa', email: 'valentina@club.com', password: hash('dep123'), role: 'deportista' },
    { name: 'Rodrigo Méndez', email: 'rodrigo@club.com', password: hash('dep123'), role: 'deportista' },
    { name: 'Camila Torres', email: 'camila@club.com', password: hash('dep123'), role: 'deportista' },
  ];
  const insertUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
  users.forEach(u => insertUser.run(u.name, u.email, u.password, u.role));

  // ── Athletes ───────────────────────────────────────────
  const athletes = [
    { user_id: 5, first_name: 'Gonzalo', last_name: 'Fernández', dni: '40123456', birth_date: '2008-03-15', position: 'Delantero', category_id: 2, discipline_id: 1, status: 'active', blood_group: 'A+', emergency_name: 'María Fernández', emergency_phone: '351-555-0001', emergency_rel: 'Madre' },
    { user_id: 6, first_name: 'Lucía', last_name: 'Ramírez', dni: '41234567', birth_date: '2002-07-22', position: 'Mediocampista', category_id: 4, discipline_id: 1, status: 'active', blood_group: 'O+', emergency_name: 'Pedro Ramírez', emergency_phone: '351-555-0002', emergency_rel: 'Padre' },
    { user_id: 7, first_name: 'Mateo', last_name: 'Albornoz', dni: '42345678', birth_date: '2008-11-03', position: 'Defensor', category_id: 2, discipline_id: 1, status: 'active', blood_group: 'B+', emergency_name: 'Laura Albornoz', emergency_phone: '351-555-0003', emergency_rel: 'Madre' },
    { user_id: 8, first_name: 'Valentina', last_name: 'Sosa', dni: '40987654', birth_date: '2001-05-18', position: 'Arquera', category_id: 4, discipline_id: 1, status: 'active', blood_group: 'AB+', emergency_name: 'Carlos Sosa', emergency_phone: '351-555-0004', emergency_rel: 'Padre' },
    { user_id: 9, first_name: 'Rodrigo', last_name: 'Méndez', dni: '38765432', birth_date: '1998-09-30', position: 'Defensor', category_id: 3, discipline_id: 1, status: 'injured', blood_group: 'O-', emergency_name: 'Ana Méndez', emergency_phone: '351-555-0005', emergency_rel: 'Esposa' },
    { user_id: 10, first_name: 'Camila', last_name: 'Torres', dni: '44567890', birth_date: '2010-12-08', position: 'Delantera', category_id: 1, discipline_id: 1, status: 'active', blood_group: 'A-', emergency_name: 'Sofía Torres', emergency_phone: '351-555-0006', emergency_rel: 'Madre' },
  ];
  const insertAthlete = db.prepare(`INSERT INTO athletes (user_id, first_name, last_name, dni, birth_date, position, category_id, discipline_id, status, blood_group, emergency_name, emergency_phone, emergency_rel)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  athletes.forEach(a => insertAthlete.run(a.user_id, a.first_name, a.last_name, a.dni, a.birth_date, a.position, a.category_id, a.discipline_id, a.status, a.blood_group, a.emergency_name, a.emergency_phone, a.emergency_rel));

  // Assign trainer
  const insertAT = db.prepare('INSERT INTO athlete_trainer (athlete_id, trainer_id) VALUES (?, ?)');
  [1,2,3,4,5,6].forEach(aid => insertAT.run(aid, 2));

  // ── Exercises ──────────────────────────────────────────
  const exs = [
    ['Entrada en calor dinámica', 'Activación articular + trote suave', 'calentamiento', 1],
    ['Rondo 5v2', 'Posesión en espacio reducido con 2 defensores', 'técnico', 1],
    ['Velocidad 40m', 'Sprint máximo con recuperación total', 'físico', 1],
    ['Partido reducido 4v4', 'Juego en espacio reducido', 'táctico', 1],
    ['Finalización + arquero', 'Definición con oposición', 'técnico', 1],
    ['Vuelta a la calma + elongación', 'Trote suave + elongación estática', 'recuperación', 1],
    ['CMJ (Counter Movement Jump)', 'Test de salto vertical', 'evaluación', 1],
    ['Cooper 12 minutos', 'Test de resistencia aeróbica', 'evaluación', 1],
  ];
  const insertEx = db.prepare('INSERT INTO exercises (name, description, category, discipline_id, created_by) VALUES (?, ?, ?, ?, ?)');
  exs.forEach(e => insertEx.run(...e, 2));

  // ── Training Sessions (last 14 days) ──────────────────
  const today = new Date();
  const sessions = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue; // skip weekends sometimes
    const types = ['tecnico', 'fisico', 'tactico', 'integrado', 'recuperacion'];
    const intens = ['baja', 'media', 'alta', 'alta', 'media'];
    const ti = Math.floor(Math.random() * 3);
    sessions.push({
      title: ['Técnico-táctico', 'Físico preventivo', 'Táctica ofensiva', 'Integrado'][ti] + ' Sub-17',
      session_date: d.toISOString().split('T')[0],
      start_time: '16:00',
      duration_min: [75, 90, 80][Math.floor(Math.random() * 3)],
      type: types[ti],
      intensity: intens[ti],
      objectives: 'Trabajo grupal e individual según objetivos del microciclo.',
      trainer_id: 2,
      discipline_id: 1,
      category_id: 2,
      location: 'Cancha A',
      status: i > 0 ? 'completed' : 'planned',
    });
  }
  const insertSession = db.prepare(`INSERT INTO training_sessions (title, session_date, start_time, duration_min, type, intensity, objectives, trainer_id, discipline_id, category_id, location, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  sessions.forEach(s => insertSession.run(s.title, s.session_date, s.start_time, s.duration_min, s.type, s.intensity, s.objectives, s.trainer_id, s.discipline_id, s.category_id, s.location, s.status));

  // ── Attendance for completed sessions ─────────────────
  const completedSessions = db.prepare("SELECT id FROM training_sessions WHERE status='completed'").all();
  const statuses = ['present', 'present', 'present', 'present', 'late', 'absent'];
  const insertAtt = db.prepare('INSERT OR IGNORE INTO attendance (session_id, athlete_id, status) VALUES (?, ?, ?)');
  completedSessions.forEach(s => {
    [1,2,3,4,5,6].forEach(aid => {
      const st = statuses[Math.floor(Math.random() * statuses.length)];
      insertAtt.run(s.id, aid, st);
    });
  });

  // ── Matches ────────────────────────────────────────────
  const matches = [
    { match_date: '2026-03-15', rival: 'San Lorenzo FC', competition: 'Liga Municipal', goals_for: 4, goals_against: 0, result: 'win' },
    { match_date: '2026-03-22', rival: 'Unión del Este', competition: 'Copa Regional', goals_for: 0, goals_against: 2, result: 'loss' },
    { match_date: '2026-03-29', rival: 'Deportivo Sur', competition: 'Liga Municipal', goals_for: 1, goals_against: 1, result: 'draw' },
    { match_date: '2026-04-05', rival: 'Club Atlético Norte', competition: 'Liga Municipal', goals_for: 3, goals_against: 1, result: 'win' },
  ];
  const insertMatch = db.prepare(`INSERT INTO matches (match_date, rival, competition, goals_for, goals_against, result, trainer_id, discipline_id, category_id)
    VALUES (?, ?, ?, ?, ?, ?, 2, 1, 2)`);
  matches.forEach(m => insertMatch.run(m.match_date, m.rival, m.competition, m.goals_for, m.goals_against, m.result));

  // ── Match stats ────────────────────────────────────────
  const insertStat = db.prepare(`INSERT INTO match_stats (match_id, athlete_id, minutes, goals, assists, rating, km_run) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  [1,2,3,4].forEach(mid => {
    [1,2,3,4,5,6].forEach(aid => {
      insertStat.run(mid, aid, Math.floor(Math.random()*30)+60, Math.floor(Math.random()*2), Math.floor(Math.random()*2), +(Math.random()*3+5).toFixed(1), +(Math.random()*3+5).toFixed(1));
    });
  });

  // ── Wellness (last 10 days) ────────────────────────────
  const insertWellness = db.prepare(`INSERT OR IGNORE INTO wellness (athlete_id, log_date, sleep_hours, fatigue, stress, motivation, muscle_pain, rpe_post) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  [1,2,3,4,5,6].forEach(aid => {
    for (let i = 0; i < 10; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      // Rodrigo (5) and Mateo (3) have worse metrics
      const stressed = aid === 5 || aid === 3;
      insertWellness.run(
        aid, dateStr,
        stressed ? +(Math.random()*2+4).toFixed(1) : +(Math.random()*2+6).toFixed(1),
        stressed ? Math.floor(Math.random()*3)+7 : Math.floor(Math.random()*4)+2,
        stressed ? Math.floor(Math.random()*3)+6 : Math.floor(Math.random()*4)+1,
        stressed ? Math.floor(Math.random()*3)+3 : Math.floor(Math.random()*3)+7,
        stressed ? Math.floor(Math.random()*4)+5 : Math.floor(Math.random()*3)+1,
        stressed ? Math.floor(Math.random()*2)+8 : Math.floor(Math.random()*4)+3
      );
    }
  });

  // ── Injuries ───────────────────────────────────────────
  const insertInjury = db.prepare(`INSERT INTO injuries (athlete_id, injury_date, injury_type, body_zone, diagnosis, treatment, estimated_days, status, reported_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  insertInjury.run(5, '2026-04-01', 'Muscular', 'Isquiotibial derecho', 'Desgarro grado II isquiotibial derecho', 'Crioterapia, electroterapia, kinesiología diaria', 21, 'active', 3);
  insertInjury.run(1, '2025-10-12', 'Ligamentaria', 'Tobillo izquierdo', 'Esguince grado I', 'Vendaje funcional, reposo 10 días', 10, 'discharged', 3);

  // ── Physical metrics ───────────────────────────────────
  const insertPM = db.prepare(`INSERT INTO physical_metrics (athlete_id, test_date, metric_type, value, unit, recorded_by) VALUES (?, ?, ?, ?, ?, ?)`);
  [1,2,3,4,5,6].forEach(aid => {
    insertPM.run(aid, '2026-02-01', 'Peso', +(Math.random()*25+60).toFixed(1), 'kg', 3);
    insertPM.run(aid, '2026-02-01', 'Altura', +(Math.random()*25+165).toFixed(1), 'cm', 3);
    insertPM.run(aid, '2026-02-01', 'Cooper 12min', +(Math.random()*400+2400).toFixed(0), 'm', 3);
    insertPM.run(aid, '2026-03-01', 'Velocidad 40m', +(Math.random()*0.5+5).toFixed(2), 's', 3);
    insertPM.run(aid, '2026-03-01', 'CMJ', +(Math.random()*15+35).toFixed(1), 'cm', 3);
  });

  // ── Objectives ─────────────────────────────────────────
  const insertObj = db.prepare(`INSERT INTO objectives (athlete_id, title, obj_type, target_value, due_date, status, progress, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  insertObj.run(1, 'Velocidad 40m < 5.2s', 'Físico', '5.2s', '2026-06-30', 'active', 75, 2);
  insertObj.run(1, 'Asistencia > 90%', 'Asistencia', '90%', '2026-06-30', 'active', 88, 2);
  insertObj.run(1, 'Marcar 5 goles en Liga', 'Competitivo', '5 goles', '2026-06-30', 'active', 60, 2);
  insertObj.run(2, 'Mejorar % pases', 'Técnico', '85%', '2026-06-30', 'active', 90, 2);
  insertObj.run(3, 'Reducir RPE promedio < 7', 'Físico', '7', '2026-05-30', 'active', 30, 2);

  // ── Psych sessions ─────────────────────────────────────
  const insertPS = db.prepare(`INSERT INTO psych_sessions (athlete_id, psychologist_id, session_date, type, topics, wellbeing) VALUES (?, ?, ?, ?, ?, ?)`);
  insertPS.run(1, 4, '2026-03-31', 'individual', 'Ansiedad precompetitiva, motivación', 8);
  insertPS.run(2, 4, '2026-03-28', 'individual', 'Gestión de errores, concentración', 9);
  insertPS.run(3, 4, '2026-03-25', 'individual', 'Estrés, relación con compañeros', 5);
  insertPS.run(5, 4, '2026-04-02', 'individual', 'Adaptación post-lesión, ansiedad', 4);

  console.log('✅ Seed completado — Usuarios demo:');
  console.log('   admin@club.com     / admin123  (Director)');
  console.log('   profe@club.com     / profe123  (Entrenador)');
  console.log('   medico@club.com    / medico123 (Médico)');
  console.log('   gonzalo@club.com   / dep123    (Deportista)');
};
