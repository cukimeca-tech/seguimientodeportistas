import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, Avatar, Semaforo, StatusBadge, ProgressBar, LoadingScreen, StatCard, SectionCard } from '../components/ui'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

const TABS = ['General', 'Entrenam.', 'Partidos', 'Salud', 'Psicología']

export default function AthleteDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [athlete, setAthlete] = useState(null)
  const [stats, setStats] = useState(null)
  const [tab, setTab] = useState(0)
  const [loading, setLoading] = useState(true)
  const [wellness, setWellness] = useState([])
  const [objectives, setObjectives] = useState([])
  const [injuries, setInjuries] = useState([])
  const [matches, setMatches] = useState([])
  const [sessions, setSessions] = useState([])
  const [psychSessions, setPsychSessions] = useState([])

  useEffect(() => {
    Promise.all([
      api.get(`/athletes/${id}`),
      api.get(`/athletes/${id}/stats`),
    ]).then(([a, s]) => {
      setAthlete(a.data)
      setStats(s.data)
    }).finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (tab === 0) {
      api.get('/wellness', { params: { athlete_id: id, days: 14 } }).then(r => setWellness(r.data))
      api.get('/objectives', { params: { athlete_id: id } }).then(r => setObjectives(r.data))
    }
    if (tab === 2) api.get('/matches').then(r => setMatches(r.data))
    if (tab === 3) {
      api.get('/health/injuries', { params: { athlete_id: id } }).then(r => setInjuries(r.data.filter(i => i.athlete_id === Number(id))))
    }
    if (tab === 1) api.get('/sessions', { params: { status: 'completed' } }).then(r => setSessions(r.data.slice(0, 8)))
  }, [tab, id])

  if (loading || !athlete) return <LoadingScreen />

  const fullName = `${athlete.first_name} ${athlete.last_name}`

  return (
    <div>
      <PageHeader title={fullName} back />

      {/* Hero */}
      <div className="bg-gradient-to-br from-primary-700 to-primary-900 text-white px-4 pt-4 pb-6">
        <div className="flex items-center gap-4">
          <Avatar name={fullName} size="lg" color="bg-white/20 text-white" />
          <div>
            <h2 className="text-xl font-bold">{fullName}</h2>
            <p className="text-primary-200 text-sm">{athlete.position} · {athlete.category_name}</p>
            <div className="flex items-center gap-2 mt-2">
              <StatusBadge status={athlete.status} />
              <span className="text-xs text-primary-200">{athlete.discipline_name}</span>
            </div>
          </div>
        </div>
        {stats && (
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[
              ['Asist.', `${stats.attendance.pct}%`],
              ['Partidos', stats.matchStats.matches],
              ['Goles', stats.matchStats.goals || 0],
              ['Lesiones', stats.injuries.count],
            ].map(([l, v]) => (
              <div key={l} className="bg-white/10 rounded-xl p-2 text-center">
                <p className="text-base font-bold">{v}</p>
                <p className="text-[10px] text-primary-200">{l}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-slate-100 bg-white scrollbar-hide">
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)}
            className={`flex-shrink-0 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${tab === i ? 'tab-active' : 'tab-inactive'}`}>
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="slide-up">
        {tab === 0 && <TabGeneral athlete={athlete} stats={stats} wellness={wellness} objectives={objectives} />}
        {tab === 1 && <TabEntrenamiento sessions={sessions} stats={stats} />}
        {tab === 2 && <TabPartidos matches={matches} athleteId={id} />}
        {tab === 3 && <TabSalud athlete={athlete} injuries={injuries} stats={stats} />}
        {tab === 4 && <TabPsicologia psychSessions={psychSessions} athleteId={id} />}
      </div>
    </div>
  )
}

function TabGeneral({ athlete, stats, wellness, objectives }) {
  const wellnessChartData = wellness.map(w => ({
    date: w.log_date.slice(5),
    motivacion: w.motivation,
    sueño: w.sleep_hours,
    fatiga: w.fatigue,
  }))

  return (
    <div className="pb-4">
      <p className="section-title">Bienestar (últimos 14 días)</p>
      {wellness.length > 0 ? (
        <div className="mx-4 card p-4 mb-4">
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={wellnessChartData}>
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} width={20} />
              <Tooltip />
              <Line type="monotone" dataKey="motivacion" stroke="#2e75b6" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="sueño" stroke="#10b981" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="fatiga" stroke="#f59e0b" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex gap-4 justify-center mt-2">
            {[['#2e75b6','Motivación'], ['#10b981','Sueño'], ['#f59e0b','Fatiga']].map(([c,l]) => (
              <div key={l} className="flex items-center gap-1">
                <div className="w-3 h-0.5 rounded" style={{ background: c }} />
                <span className="text-[10px] text-slate-500">{l}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-4 card p-4 mb-4 text-center text-sm text-slate-400">Sin datos de wellness aún</div>
      )}

      {stats && (
        <>
          <p className="section-title">Estadísticas de asistencia</p>
          <div className="grid grid-cols-2 gap-2 mx-4 mb-4">
            <StatCard label="Porcentaje" value={`${stats.attendance.pct}%`} />
            <StatCard label="Sesiones totales" value={stats.attendance.total_sessions || 0} />
          </div>
        </>
      )}

      {objectives.length > 0 && (
        <SectionCard title="Objetivos activos">
          {objectives.filter(o => o.status === 'active').map(o => (
            <div key={o.id} className="px-4 py-3 border-b border-slate-50 last:border-0">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-sm font-medium">{o.title}</p>
                <span className="badge-blue text-[10px]">{o.obj_type}</span>
              </div>
              <ProgressBar value={o.progress} max={100} />
              <p className="text-xs text-slate-400 mt-1 text-right">{o.progress}% · Meta: {o.target_value}</p>
            </div>
          ))}
        </SectionCard>
      )}

      <p className="section-title">Ficha de contacto</p>
      <SectionCard>
        {[
          ['Emergencia', athlete.emergency_name],
          ['Teléfono', athlete.emergency_phone],
          ['Vínculo', athlete.emergency_rel],
          ['Grupo sanguíneo', athlete.blood_group],
          ['Obra social', athlete.insurance],
        ].filter(([,v]) => v).map(([l, v]) => (
          <div key={l} className="list-item">
            <span className="text-xs text-slate-400 w-28 flex-shrink-0">{l}</span>
            <span className="text-sm">{v}</span>
          </div>
        ))}
      </SectionCard>
    </div>
  )
}

function TabEntrenamiento({ sessions, stats }) {
  const intColors = { baja: 'bg-emerald-400', media: 'bg-amber-400', alta: 'bg-red-400', maxima: 'bg-red-600' }
  return (
    <div className="pb-4">
      {stats?.attendance && (
        <>
          <p className="section-title">Asistencia</p>
          <div className="grid grid-cols-3 gap-2 mx-4 mb-4">
            <StatCard label="Presentes" value={stats.attendance.present || 0} color="text-emerald-600" />
            <StatCard label="Ausentes" value={stats.attendance.absent || 0} color="text-red-500" />
            <StatCard label="Tarde" value={stats.attendance.late || 0} color="text-amber-500" />
          </div>
        </>
      )}
      <SectionCard title="Últimas sesiones">
        {sessions.length === 0 ? (
          <p className="p-4 text-sm text-slate-400 text-center">Sin sesiones registradas</p>
        ) : sessions.map(s => (
          <div key={s.id} className="list-item">
            <div className={`w-1 h-10 rounded-full flex-shrink-0 ${intColors[s.intensity] || 'bg-slate-300'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{s.title}</p>
              <p className="text-xs text-slate-400">{s.session_date} · {s.duration_min} min</p>
            </div>
            <span className={`text-[10px] font-medium ${intColors[s.intensity] ? 'text-slate-600' : 'text-slate-400'}`}>
              {s.intensity}
            </span>
          </div>
        ))}
      </SectionCard>
    </div>
  )
}

function TabPartidos({ matches, athleteId }) {
  const resultColors = { win: 'bg-emerald-100 text-emerald-700', loss: 'bg-red-100 text-red-700', draw: 'bg-slate-100 text-slate-600' }
  const resultLabels = { win: 'V', loss: 'D', draw: 'E' }
  return (
    <div className="pb-4">
      <SectionCard title="Historial de partidos">
        {matches.length === 0 ? (
          <p className="p-4 text-sm text-slate-400 text-center">Sin partidos registrados</p>
        ) : matches.map(m => (
          <div key={m.id} className="list-item">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${resultColors[m.result]}`}>
              {resultLabels[m.result]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">vs. {m.rival}</p>
              <p className="text-xs text-slate-400">{m.match_date} · {m.competition}</p>
            </div>
            <p className="text-lg font-bold text-slate-700">{m.goals_for}-{m.goals_against}</p>
          </div>
        ))}
      </SectionCard>
    </div>
  )
}

function TabSalud({ athlete, injuries, stats }) {
  return (
    <div className="pb-4">
      <p className="section-title">Estado actual</p>
      <div className="mx-4 card p-4 flex items-center gap-3 mb-4">
        <Semaforo status={athlete.status} />
        <p className="text-sm font-medium">
          {athlete.status === 'active' ? 'Apto para entrenar y competir' :
           athlete.status === 'injured' ? 'Baja médica activa' : 'Estado condicionado'}
        </p>
      </div>

      {stats?.wellnessAvg && (
        <>
          <p className="section-title">Promedio wellness (30 días)</p>
          <div className="grid grid-cols-2 gap-2 mx-4 mb-4">
            {[
              ['Sueño', `${Number(stats.wellnessAvg.sleep || 0).toFixed(1)}hs`],
              ['Fatiga', `${Number(stats.wellnessAvg.fatigue || 0).toFixed(1)}/10`],
              ['Estrés', `${Number(stats.wellnessAvg.stress || 0).toFixed(1)}/10`],
              ['RPE', `${Number(stats.wellnessAvg.rpe || 0).toFixed(1)}/10`],
            ].map(([l, v]) => <StatCard key={l} label={l} value={v} />)}
          </div>
        </>
      )}

      <SectionCard title="Historial de lesiones">
        {injuries.length === 0 ? (
          <p className="p-4 text-sm text-slate-400 text-center">Sin lesiones registradas</p>
        ) : injuries.map(i => (
          <div key={i.id} className="px-4 py-3 border-b border-slate-50 last:border-0">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium">{i.diagnosis || i.injury_type}</p>
                <p className="text-xs text-slate-400 mt-0.5">{i.body_zone} · {i.injury_date}</p>
                {i.treatment && <p className="text-xs text-slate-500 mt-1">{i.treatment}</p>}
              </div>
              <StatusBadge status={i.status === 'active' ? 'injured' : i.status === 'discharged' ? 'active' : 'suspended'} />
            </div>
          </div>
        ))}
      </SectionCard>

      <p className="section-title">Alergias y datos médicos</p>
      <SectionCard>
        {[['Grupo sanguíneo', athlete.blood_group], ['Alergias', athlete.allergies]].filter(([,v])=>v).map(([l,v]) => (
          <div key={l} className="list-item">
            <span className="text-xs text-slate-400 w-32">{l}</span>
            <span className="text-sm">{v}</span>
          </div>
        ))}
        {!athlete.blood_group && !athlete.allergies && (
          <p className="p-4 text-sm text-slate-400 text-center">Sin datos médicos registrados</p>
        )}
      </SectionCard>
    </div>
  )
}

function TabPsicologia() {
  return (
    <div className="pb-4">
      <div className="mx-4 mt-4 bg-amber-50 border border-amber-200 rounded-2xl p-4">
        <p className="text-xs text-amber-700 leading-relaxed">
          El contenido de las sesiones psicológicas es confidencial. Solo el psicólogo asignado y la dirección del club tienen acceso al detalle.
        </p>
      </div>
      <p className="section-title">Historial de sesiones</p>
      <SectionCard>
        {[
          ['31 Mar 2026', 'Individual', 8, 'Ansiedad precompetitiva, motivación'],
          ['17 Mar 2026', 'Individual', 7, 'Gestión de errores'],
          ['03 Mar 2026', 'Grupal', 6, 'Cohesión grupal'],
        ].map(([date, type, wb, topics]) => (
          <div key={date} className="list-item">
            <div>
              <p className="text-sm font-medium">{date} · {type}</p>
              <p className="text-xs text-slate-400 mt-0.5">{topics}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-sm font-bold">{wb}/10</p>
              <p className="text-xs text-slate-400">bienestar</p>
            </div>
          </div>
        ))}
      </SectionCard>
    </div>
  )
}
