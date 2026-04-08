import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, IntensityBadge, StatusBadge, LoadingScreen, EmptyState } from '../components/ui'
import { Plus, Calendar, CheckSquare } from 'lucide-react'
import { format, startOfWeek, addDays, addWeeks, subWeeks } from 'date-fns'
import { es } from 'date-fns/locale'

const TYPE_COLORS = {
  tecnico: 'bg-blue-400', fisico: 'bg-emerald-400', tactico: 'bg-violet-400',
  integrado: 'bg-amber-400', recuperacion: 'bg-slate-300', evaluacion: 'bg-rose-400'
}
const TYPE_LABELS = {
  tecnico: 'Técnico', fisico: 'Físico', tactico: 'Táctico',
  integrado: 'Integrado', recuperacion: 'Recuperación', evaluacion: 'Evaluación'
}

export default function Planning() {
  const navigate = useNavigate()
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewMode, setViewMode] = useState('week') // week | list

  const weekEnd = addDays(weekStart, 6)

  useEffect(() => {
    setLoading(true)
    api.get('/planning/week', {
      params: {
        from: format(weekStart, 'yyyy-MM-dd'),
        to: format(weekEnd, 'yyyy-MM-dd'),
      }
    }).then(r => setSessions(r.data)).finally(() => setLoading(false))
  }, [weekStart])

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  const sessionsForDay = (date) =>
    sessions.filter(s => s.session_date === format(date, 'yyyy-MM-dd'))

  return (
    <div>
      <PageHeader title="Planificación"
        action={
          <button className="btn-primary py-1.5 px-3 text-xs" onClick={() => navigate('/planning/new')}>
            <Plus size={14} /> Nueva
          </button>
        } />

      {/* Week navigator */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-slate-100">
        <button className="btn-ghost p-2 text-lg" onClick={() => setWeekStart(subWeeks(weekStart, 1))}>‹</button>
        <p className="text-sm font-medium capitalize">
          {format(weekStart, "d MMM", { locale: es })} – {format(weekEnd, "d MMM yyyy", { locale: es })}
        </p>
        <button className="btn-ghost p-2 text-lg" onClick={() => setWeekStart(addWeeks(weekStart, 1))}>›</button>
      </div>

      {loading ? <LoadingScreen /> : (
        <div className="pb-4">
          {weekDays.map(day => {
            const daySessions = sessionsForDay(day)
            const isToday = format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
            return (
              <div key={day.toISOString()} className="mb-1">
                <div className={`flex items-center gap-2 px-4 py-2 ${isToday ? 'bg-primary-50' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${isToday ? 'bg-primary-700 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {format(day, 'd')}
                  </div>
                  <p className={`text-xs font-semibold uppercase tracking-wide ${isToday ? 'text-primary-700' : 'text-slate-400'}`}>
                    {format(day, 'EEEE', { locale: es })}
                  </p>
                  {isToday && <span className="badge-blue text-[10px]">Hoy</span>}
                </div>

                {daySessions.length === 0 ? (
                  <div className="mx-4 mb-1">
                    <div className="h-0.5 bg-slate-100 rounded" />
                  </div>
                ) : (
                  daySessions.map(s => (
                    <div key={s.id} className="mx-4 mb-2 bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm active:scale-98 transition">
                      <div className="flex">
                        <div className={`w-1 ${TYPE_COLORS[s.type] || 'bg-slate-300'}`} />
                        <div className="flex-1 p-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm truncate">{s.title}</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {s.start_time} · {s.duration_min} min · {s.category_name}
                              </p>
                              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                                <IntensityBadge intensity={s.intensity} />
                                <span className="badge-gray text-[10px]">{TYPE_LABELS[s.type] || s.type}</span>
                                <StatusBadge status={s.status} />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col border-l border-slate-100">
                          <button onClick={() => navigate(`/planning/${s.id}/attendance`)}
                            className="flex-1 flex flex-col items-center justify-center px-3 gap-1 hover:bg-primary-50 transition">
                            <CheckSquare size={16} className="text-primary-500" />
                            <span className="text-[10px] text-slate-500">Lista</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )
          })}

          {sessions.length === 0 && (
            <EmptyState icon={Calendar} title="Sin sesiones esta semana"
              subtitle="Planificá las sesiones de entrenamiento"
              action={<button className="btn-primary" onClick={() => navigate('/planning/new')}><Plus size={14} /> Crear sesión</button>} />
          )}
        </div>
      )}
    </div>
  )
}
