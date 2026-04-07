import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import { Avatar, Semaforo, StatCard, LoadingScreen } from '../components/ui'
import { Bell, LogOut, Plus, CheckSquare, Zap, AlertTriangle } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export default function Home() {
  const { user, athlete, logout } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [todaySessions, setTodaySessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/dashboard'),
      api.get('/sessions/today'),
    ]).then(([dash, sess]) => {
      setData(dash.data)
      setTodaySessions(sess.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingScreen />

  const today = format(new Date(), "EEEE d 'de' MMMM", { locale: es })
  const role = user?.role

  return (
    <div className="slide-up">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary-700 to-primary-900 text-white px-4 pt-10 pb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} size="md" color="bg-white/20 text-white" />
            <div>
              <p className="text-xs text-primary-200 capitalize">{today}</p>
              <p className="font-semibold">Hola, {user?.name?.split(' ')[0]}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="p-2 bg-white/10 rounded-xl"><Bell size={18} /></button>
            <button className="p-2 bg-white/10 rounded-xl" onClick={logout}><LogOut size={18} /></button>
          </div>
        </div>

        {/* Summary chips */}
        {data && (
          <div className="grid grid-cols-3 gap-2">
            {[
              ['Deportistas', data.summary.totalAthletes, '👥'],
              ['Hoy', todaySessions.length + ' sesiones', '📅'],
              ['Lesionados', data.summary.injured, '🩺'],
            ].map(([l, v, icon]) => (
              <div key={l} className="bg-white/10 rounded-xl p-2.5 text-center">
                <p className="text-lg">{icon}</p>
                <p className="text-sm font-bold mt-0.5">{v}</p>
                <p className="text-[10px] text-primary-200">{l}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* IA Alerts */}
      {data?.alerts?.length > 0 && (
        <div className="mx-4 mt-4 bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={14} className="text-amber-600" />
            <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Alertas IA</p>
          </div>
          {data.alerts.slice(0, 2).map(a => (
            <p key={a.id} className="text-sm text-amber-800 leading-relaxed">
              <span className="font-medium">{a.first_name} {a.last_name}</span>
              {a.status === 'injured' ? ' — en baja por lesión' : a.avg_rpe > 8 ? ` — RPE alto (${Number(a.avg_rpe).toFixed(1)})` : ` — sueño bajo (${Number(a.avg_sleep).toFixed(1)}hs)`}
            </p>
          ))}
        </div>
      )}

      {/* Today sessions */}
      {(role === 'entrenador' || role === 'admin') && (
        <>
          <p className="section-title">Sesiones de hoy</p>
          <div className="mx-4 mb-4">
            {todaySessions.length === 0 ? (
              <div className="card p-4 text-center text-sm text-slate-400">No hay sesiones programadas para hoy</div>
            ) : (
              <div className="card overflow-hidden">
                {todaySessions.map(s => (
                  <div key={s.id} className="list-item cursor-pointer" onClick={() => navigate(`/planning/${s.id}/attendance`)}>
                    <div className={`w-1 h-12 rounded-full flex-shrink-0 ${s.intensity === 'alta' || s.intensity === 'maxima' ? 'bg-red-400' : s.intensity === 'media' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{s.title}</p>
                      <p className="text-xs text-slate-400">{s.start_time} · {s.duration_min} min · {s.location || 'Sin cancha'}</p>
                    </div>
                    <button className="btn-primary py-1.5 px-3 text-xs flex items-center gap-1">
                      <CheckSquare size={13} /> Lista
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => navigate('/planning/new')} className="btn-secondary w-full mt-2 py-2.5">
              <Plus size={15} /> Nueva sesión
            </button>
          </div>
        </>
      )}

      {/* Match summary */}
      {data?.summary?.matchStats && (
        <>
          <p className="section-title">Últimos 30 días</p>
          <div className="grid grid-cols-4 gap-2 mx-4 mb-4">
            {[
              ['PJ', data.summary.matchStats.total],
              ['G', data.summary.matchStats.wins, 'text-emerald-600'],
              ['E', data.summary.matchStats.draws],
              ['P', data.summary.matchStats.losses, 'text-red-500'],
            ].map(([l, v, color = '']) => (
              <div key={l} className="card p-3 text-center">
                <p className={`text-xl font-bold ${color}`}>{v ?? 0}</p>
                <p className="text-xs text-slate-400">{l}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Wellness summary */}
      {data?.wellnessToday && (
        <>
          <p className="section-title">Wellness del plantel hoy</p>
          <div className="grid grid-cols-2 gap-2 mx-4 mb-4">
            {[
              ['Sueño', data.wellnessToday.sleep ? `${Number(data.wellnessToday.sleep).toFixed(1)}hs` : '—'],
              ['Motivación', data.wellnessToday.motivation ? `${Number(data.wellnessToday.motivation).toFixed(1)}/10` : '—'],
              ['Fatiga', data.wellnessToday.fatigue ? `${Number(data.wellnessToday.fatigue).toFixed(1)}/10` : '—'],
              ['Estrés', data.wellnessToday.stress ? `${Number(data.wellnessToday.stress).toFixed(1)}/10` : '—'],
            ].map(([l, v]) => (
              <StatCard key={l} label={l} value={v} />
            ))}
          </div>
        </>
      )}

      {/* Quick actions */}
      <p className="section-title">Acciones rápidas</p>
      <div className="grid grid-cols-2 gap-3 mx-4 mb-6">
        {[
          { label: 'Tomar asistencia', icon: '✅', to: '/planning' },
          { label: 'Cargar partido', icon: '⚽', to: '/matches/new' },
          { label: 'Wellness diario', icon: '💚', to: '/wellness' },
          { label: 'Ver equipo', icon: '👥', to: '/athletes' },
        ].map(({ label, icon, to }) => (
          <button key={label} onClick={() => navigate(to)}
            className="card p-4 flex items-center gap-3 text-left hover:shadow-md transition active:scale-95">
            <span className="text-2xl">{icon}</span>
            <span className="text-sm font-medium text-slate-700">{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
