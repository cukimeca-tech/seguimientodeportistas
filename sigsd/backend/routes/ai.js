const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth } = require('../middleware/auth')

// POST /api/ai/chat — IA real via Anthropic API
router.post('/chat', auth, async (req, res) => {
  const { messages, athlete_id, mode } = req.body
  if (!messages?.length) return res.status(400).json({ error: 'Sin mensajes' })

  const db = getDB()
  const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY

  // Build context from real DB data
  let systemPrompt = ''

  if (mode === 'psych' || req.user.role === 'deportista') {
    const athlete = db.prepare(`
      SELECT a.*, c.name as category_name, d.name as discipline_name
      FROM athletes a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN disciplines d ON a.discipline_id=d.id
      WHERE a.user_id=?`).get(req.user.id)
    const wellnessLast = db.prepare(`SELECT * FROM wellness WHERE athlete_id=? ORDER BY log_date DESC LIMIT 3`).all(athlete?.id)
    const today = new Date().toISOString().split('T')[0]

    systemPrompt = `Sos un asistente de bienestar deportivo del Club. Tu rol es acompañar emocionalmente a los deportistas ENTRE sesiones con el psicólogo.

INFORMACIÓN DEL DEPORTISTA:
- Nombre: ${athlete ? `${athlete.first_name} ${athlete.last_name}` : req.user.name}
- Disciplina: ${athlete?.discipline_name || 'N/A'} · Categoría: ${athlete?.category_name || 'N/A'}
- Estado físico: ${athlete?.status === 'injured' ? 'EN BAJA POR LESIÓN' : 'Activo'}
${wellnessLast.length ? `- Wellness reciente: sueño ${wellnessLast[0].sleep_hours}hs, fatiga ${wellnessLast[0].fatigue}/10, motivación ${wellnessLast[0].motivation}/10` : ''}
- Fecha: ${today}

REGLAS IMPORTANTES:
1. NUNCA des diagnósticos clínicos ni reemplaces al psicólogo
2. Ante cualquier señal de crisis, deriva inmediatamente al psicólogo del club
3. Usá lenguaje cercano, empático y deportivo (tuteá)
4. Podés enseñar técnicas de respiración, mindfulness y visualización
5. Mantené las respuestas cortas (3-5 oraciones máximo)
6. Si mencionan autolesiones o pensamientos graves: "Esto es importante, por favor hablá con el psicólogo del club ahora. También podés llamar al Centro de Asistencia al Suicida: 135 (Argentina)"
7. Nunca mencionés que sos una IA si no te lo preguntan directamente`

  } else {
    // Coach/Admin/Medico mode — data analyst
    const athleteCount = db.prepare("SELECT COUNT(*) as c FROM athletes WHERE status='active'").get().c
    const injured = db.prepare("SELECT COUNT(*) as c FROM athletes WHERE status='injured'").get().c
    const alerts = db.prepare(`
      SELECT a.first_name, a.last_name, a.status,
        AVG(w.rpe_post) as avg_rpe, AVG(w.sleep_hours) as avg_sleep, AVG(w.fatigue) as avg_fatigue
      FROM athletes a LEFT JOIN wellness w ON a.id=w.athlete_id AND w.log_date >= date('now','-3 days')
      WHERE a.status IN ('active','injured') GROUP BY a.id
      HAVING (avg_rpe > 7.5 OR avg_sleep < 6 OR a.status='injured') LIMIT 8`).all()

    const wellnessToday = db.prepare(`
      SELECT AVG(sleep_hours) as sleep, AVG(fatigue) as fatigue, AVG(motivation) as motivation, AVG(stress) as stress
      FROM wellness WHERE log_date = date('now')`).get()

    const recentMatches = db.prepare(`
      SELECT rival, goals_for, goals_against, result, match_date FROM matches ORDER BY match_date DESC LIMIT 5`).all()

    const recentSessions = db.prepare(`
      SELECT title, session_date, intensity, type, status FROM training_sessions ORDER BY session_date DESC LIMIT 5`).all()

    const topAthletes = db.prepare(`
      SELECT a.first_name, a.last_name,
        COUNT(DISTINCT att.session_id) as sessions,
        SUM(CASE WHEN att.status='present' THEN 1 ELSE 0 END) as present
      FROM athletes a LEFT JOIN attendance att ON a.id=att.athlete_id
      GROUP BY a.id ORDER BY present DESC LIMIT 6`).all()

    systemPrompt = `Sos el asistente de análisis deportivo del Club. Tenés acceso a todos los datos del sistema.

ROL: Analista deportivo inteligente para el cuerpo técnico. Respondé de forma directa y accionable.

DATOS ACTUALES DEL SISTEMA (${new Date().toLocaleDateString('es-AR')}):
- Deportistas activos: ${athleteCount} | En baja: ${injured}
- Wellness hoy: sueño ${Number(wellnessToday?.sleep||0).toFixed(1)}hs, fatiga ${Number(wellnessToday?.fatigue||0).toFixed(1)}/10, motivación ${Number(wellnessToday?.motivation||0).toFixed(1)}/10

ALERTAS ACTIVAS:
${alerts.map(a => `- ${a.first_name} ${a.last_name}: ${a.status==='injured'?'LESIONADO':''} RPE ${Number(a.avg_rpe||0).toFixed(1)} sueño ${Number(a.avg_sleep||0).toFixed(1)}hs`).join('\n') || '- Sin alertas críticas'}

ÚLTIMOS PARTIDOS:
${recentMatches.map(m => `- vs ${m.rival} ${m.goals_for}-${m.goals_against} (${m.result==='win'?'Victoria':m.result==='loss'?'Derrota':'Empate'}) ${m.match_date}`).join('\n') || '- Sin partidos recientes'}

ÚLTIMAS SESIONES:
${recentSessions.map(s => `- ${s.title} (${s.session_date}, intensidad ${s.intensity}, ${s.status})`).join('\n') || '- Sin sesiones recientes'}

ASISTENCIA TOP:
${topAthletes.map(a => `- ${a.first_name} ${a.last_name}: ${a.sessions>0?Math.round(a.present/a.sessions*100):0}%`).join('\n') || '- Sin datos'}

REGLAS:
1. Respondé siempre en español rioplatense (tuteá)
2. Sé directo y accionable — recomendaciones concretas
3. Usá los datos reales del sistema en tus respuestas
4. Si no tenés datos suficientes para responder algo, decilo claramente
5. Respuestas concisas (máximo 150 palabras a menos que pidan un reporte largo)
6. Para reportes extensos, usá listas con bullets`
  }

  // If no API key, use smart fallback
  if (!ANTHROPIC_KEY) {
    return res.json({
      content: buildFallbackResponse(messages[messages.length - 1]?.content || '', req.user.role, db),
      fallback: true
    })
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        system: systemPrompt,
        messages: messages.slice(-10).map(m => ({
          role: m.role === 'ai' || m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content || m.text || ''
        }))
      })
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('Anthropic error:', err)
      return res.json({
        content: buildFallbackResponse(messages[messages.length - 1]?.content || '', req.user.role, db),
        fallback: true
      })
    }

    const data = await response.json()
    const text = data.content?.[0]?.text || 'No pude procesar la respuesta.'

    // Log chat for psych sessions
    if ((mode === 'psych' || req.user.role === 'deportista') && athlete_id) {
      db.prepare('INSERT INTO ai_chat_logs (athlete_id, role, content) VALUES (?, ?, ?)').run(athlete_id, 'user', messages[messages.length - 1]?.content || '')
      db.prepare('INSERT INTO ai_chat_logs (athlete_id, role, content) VALUES (?, ?, ?)').run(athlete_id, 'assistant', text)
    }

    res.json({ content: text })
  } catch (e) {
    console.error('AI fetch error:', e)
    res.json({
      content: buildFallbackResponse(messages[messages.length - 1]?.content || '', req.user.role, db),
      fallback: true
    })
  }
})

// GET /api/ai/insights — proactive insights for dashboard
router.get('/insights', auth, (req, res) => {
  const db = getDB()
  const insights = []

  // High RPE athletes
  const highRPE = db.prepare(`
    SELECT a.first_name, a.last_name, AVG(w.rpe_post) as avg_rpe, AVG(w.sleep_hours) as avg_sleep
    FROM athletes a JOIN wellness w ON a.id=w.athlete_id
    WHERE w.log_date >= date('now','-3 days') AND a.status='active'
    GROUP BY a.id HAVING avg_rpe > 7.5 OR avg_sleep < 5.5`).all()

  highRPE.forEach(a => {
    if (a.avg_rpe > 7.5) insights.push({
      type: 'warning', severity: a.avg_rpe > 9 ? 'high' : 'medium',
      title: 'Sobrecarga detectada',
      text: `${a.first_name} ${a.last_name} acumula RPE ${Number(a.avg_rpe).toFixed(1)}/10 en los últimos 3 días. Sugerir sesión de recuperación.`
    })
    if (a.avg_sleep < 5.5) insights.push({
      type: 'warning', severity: 'medium',
      title: 'Sueño insuficiente',
      text: `${a.first_name} ${a.last_name} duerme ${Number(a.avg_sleep).toFixed(1)}hs promedio. El descanso insuficiente aumenta riesgo de lesión.`
    })
  })

  // Injured athletes
  const injured = db.prepare(`
    SELECT a.first_name, a.last_name, i.injury_date, i.estimated_days, i.diagnosis
    FROM athletes a JOIN injuries i ON a.id=i.athlete_id
    WHERE i.status IN ('active','recovering')`).all()

  injured.forEach(a => {
    const daysSince = Math.floor((new Date() - new Date(a.injury_date)) / 86400000)
    insights.push({
      type: 'injury', severity: 'high',
      title: 'Deportista en baja',
      text: `${a.first_name} ${a.last_name} — ${a.diagnosis || 'Lesión activa'}. Día ${daysSince} de recuperación${a.estimated_days ? ` (estimado: ${a.estimated_days} días)` : ''}.`
    })
  })

  // Low attendance
  const lowAtt = db.prepare(`
    SELECT a.first_name, a.last_name,
      CAST(SUM(CASE WHEN att.status='present' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(att.id) * 100 as pct
    FROM athletes a JOIN attendance att ON a.id=att.athlete_id
    GROUP BY a.id HAVING pct < 70 AND COUNT(att.id) > 3`).all()

  lowAtt.forEach(a => insights.push({
    type: 'attendance', severity: 'low',
    title: 'Baja asistencia',
    text: `${a.first_name} ${a.last_name} tiene ${Math.round(a.pct)}% de asistencia. Puede afectar su desarrollo y cohesión grupal.`
  }))

  // Positive insights
  const topWellness = db.prepare(`
    SELECT a.first_name, a.last_name, AVG(w.motivation) as avg_mot
    FROM athletes a JOIN wellness w ON a.id=w.athlete_id
    WHERE w.log_date >= date('now','-7 days') AND a.status='active'
    GROUP BY a.id HAVING avg_mot > 8 ORDER BY avg_mot DESC LIMIT 2`).all()

  topWellness.forEach(a => insights.push({
    type: 'positive', severity: 'info',
    title: 'Alta motivación',
    text: `${a.first_name} ${a.last_name} promedia motivación ${Number(a.avg_mot).toFixed(1)}/10 esta semana. Momento ideal para nuevos desafíos técnicos.`
  }))

  res.json(insights.slice(0, 6))
})

// GET /api/ai/weekly-report — auto-generated weekly report text
router.get('/weekly-report', auth, (req, res) => {
  const db = getDB()

  const sessionsWeek = db.prepare(`SELECT COUNT(*) as c FROM training_sessions WHERE session_date >= date('now','-7 days') AND status='completed'`).get().c
  const matchesWeek = db.prepare(`SELECT COUNT(*) as c, SUM(CASE WHEN result='win' THEN 1 ELSE 0 END) as wins FROM matches WHERE match_date >= date('now','-7 days')`).get()
  const avgWellness = db.prepare(`SELECT AVG(motivation) as mot, AVG(fatigue) as fat, AVG(sleep_hours) as sleep FROM wellness WHERE log_date >= date('now','-7 days')`).get()
  const injured = db.prepare(`SELECT COUNT(*) as c FROM injuries WHERE status IN ('active','recovering')`).get().c

  res.json({
    period: `${new Date(Date.now()-7*86400000).toLocaleDateString('es-AR')} — ${new Date().toLocaleDateString('es-AR')}`,
    sessions: sessionsWeek,
    matches: matchesWeek,
    wellness: avgWellness,
    injured,
    summary: `Semana con ${sessionsWeek} sesiones completadas. ${matchesWeek.c > 0 ? `${matchesWeek.wins}/${matchesWeek.c} victorias en competencia.` : 'Sin partidos esta semana.'} Wellness del plantel: motivación ${Number(avgWellness?.mot||0).toFixed(1)}/10, fatiga ${Number(avgWellness?.fat||0).toFixed(1)}/10. ${injured > 0 ? `${injured} deportista(s) en proceso de recuperación.` : 'Plantel sin bajas.'}`
  })
})

function buildFallbackResponse(msg, role, db) {
  const m = msg.toLowerCase()
  if (role === 'deportista') {
    if (m.includes('nervios') || m.includes('ansioso')) return 'Es completamente normal sentir nervios. Probá esta técnica: inhala 4 segundos, retenés 7, exhalás 8. Repetilo 3 veces. Esos nervios son energía que podés usar a tu favor.'
    if (m.includes('cansado') || m.includes('agotado')) return 'Escucho que estás cansado. Tomate 5 minutos para respirar antes del entrenamiento. Si el cansancio es muy intenso, no dudes en comentárselo al profe o al médico del club.'
    if (m.includes('motivacion') || m.includes('ganas')) return 'La motivación sube y baja en todos los atletas, incluso en los profesionales. Lo más importante es el hábito. Pensá en por qué empezaste a practicar este deporte.'
    return 'Gracias por compartir cómo te sentís. Estoy acá para acompañarte entre sesiones. Si necesitás apoyo más profundo, el psicólogo del club está disponible para vos.'
  }
  // Coach fallback
  if (m.includes('asistencia')) return 'Para ver la asistencia detallada, revisá la sección Equipo → perfil de cada deportista → pestaña Entrenamientos.'
  if (m.includes('lesion') || m.includes('baja')) return 'Los deportistas en baja están marcados en rojo en el semáforo del plantel. Podés ver el detalle en la sección Salud.'
  if (m.includes('plan') || m.includes('sesion')) return 'Para planificar la próxima sesión, usá el botón + en la sección Planificación. Podés elegir el tipo de sesión, intensidad y agregar ejercicios de la biblioteca.'
  return 'Para un análisis detallado, configurá tu clave de API de IA en las variables de entorno del servidor (ANTHROPIC_API_KEY). Mientras tanto, podés consultar los datos directamente en cada sección del sistema.'
}

module.exports = router
