const router = require('express').Router()
const { getDB } = require('../db/database')
const { auth } = require('../middleware/auth')

// In-memory notifications (replace with DB table or FCM in production)
const notifStore = new Map()

function getUserNotifs(userId) {
  return notifStore.get(userId) || []
}
function addNotif(userId, notif) {
  const existing = notifStore.get(userId) || []
  notifStore.set(userId, [{ id: Date.now(), read: false, created_at: new Date().toISOString(), ...notif }, ...existing].slice(0, 50))
}

// GET /api/notifications
router.get('/', auth, (req, res) => {
  res.json(getUserNotifs(req.user.id))
})

// PATCH /api/notifications/:id/read
router.patch('/:id/read', auth, (req, res) => {
  const notifs = getUserNotifs(req.user.id).map(n => n.id === Number(req.params.id) ? { ...n, read: true } : n)
  notifStore.set(req.user.id, notifs)
  res.json({ ok: true })
})

// POST /api/notifications/mark-all-read
router.post('/mark-all-read', auth, (req, res) => {
  const notifs = getUserNotifs(req.user.id).map(n => ({ ...n, read: true }))
  notifStore.set(req.user.id, notifs)
  res.json({ ok: true })
})

// Internal: seed some notifications on first call
router.use((req, res, next) => {
  if (req.user && getUserNotifs(req.user.id).length === 0) {
    const role = req.user.role
    if (role === 'entrenador' || role === 'admin') {
      addNotif(req.user.id, { title: 'Sesión de hoy', body: 'Técnico-táctico Sub-17 a las 16:00hs — 6 deportistas convocados', type: 'session' })
      addNotif(req.user.id, { title: 'Alerta de sobrecarga', body: 'Mateo Albornoz acumula RPE 9/10 en los últimos 3 días', type: 'alert' })
      addNotif(req.user.id, { title: 'Baja médica', body: 'Rodrigo Méndez en baja por desgarro isquiotibial — Día 6/21', type: 'injury' })
    }
    if (role === 'deportista') {
      addNotif(req.user.id, { title: 'Entrenamiento hoy', body: 'Técnico-táctico a las 16:00hs — Cancha A', type: 'session' })
      addNotif(req.user.id, { title: 'Completá tu wellness', body: 'Registrá tu estado de hoy antes del entrenamiento', type: 'wellness' })
    }
    if (role === 'medico') {
      addNotif(req.user.id, { title: 'Control pendiente', body: 'Rodrigo Méndez requiere revisión semanal de evolución', type: 'health' })
    }
  }
  next()
})

module.exports = router
module.exports.addNotif = addNotif
