import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, Spinner } from '../components/ui'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const QUESTIONS = [
  { key: 'sleep_hours', label: '¿Cuántas horas dormiste?', icon: '😴', min: 3, max: 12, step: 0.5, unit: 'hs' },
  { key: 'fatigue', label: '¿Cómo está tu fatiga?', icon: '⚡', min: 1, max: 10, step: 1, unit: '/10' },
  { key: 'stress', label: '¿Cuánto estrés sentís?', icon: '😰', min: 1, max: 10, step: 1, unit: '/10' },
  { key: 'muscle_pain', label: '¿Tenés dolor muscular?', icon: '🤕', min: 1, max: 10, step: 1, unit: '/10' },
  { key: 'motivation', label: '¿Con qué motivación llegás?', icon: '🎯', min: 1, max: 10, step: 1, unit: '/10' },
]

const MOODS = [
  { value: 'great', emoji: '😄', label: 'Excelente' },
  { value: 'good', emoji: '🙂', label: 'Bien' },
  { value: 'neutral', emoji: '😐', label: 'Normal' },
  { value: 'tired', emoji: '😪', label: 'Cansado' },
  { value: 'bad', emoji: '😞', label: 'Mal' },
]

function barColor(key, value) {
  const max = key === 'sleep_hours' ? 12 : 10
  const pct = value / max
  const goodHigh = ['sleep_hours', 'motivation']
  if (goodHigh.includes(key)) return pct > 0.7 ? '#10b981' : pct > 0.4 ? '#f59e0b' : '#ef4444'
  return pct < 0.4 ? '#10b981' : pct < 0.7 ? '#f59e0b' : '#ef4444'
}

export default function Wellness() {
  const { user, athlete } = useAuth()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [athletes, setAthletes] = useState([])
  const [forAthlete, setForAthlete] = useState('')
  const [form, setForm] = useState({ sleep_hours: 7, fatigue: 3, stress: 3, muscle_pain: 2, motivation: 8, rpe_post: 6, mood: 'good', notes: '' })

  const isStaff = ['entrenador', 'admin', 'medico'].includes(user?.role)

  useEffect(() => {
    if (isStaff) api.get('/athletes').then(r => setAthletes(r.data))
  }, [])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const submit = async () => {
    setSaving(true)
    try {
      await api.post('/wellness', {
        ...form,
        athlete_id: forAthlete || athlete?.id || undefined,
        log_date: new Date().toISOString().split('T')[0],
      })
      toast.success('Wellness registrado')
      setDone(true)
      setTimeout(() => navigate(-1), 1400)
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-8">
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-xl font-bold">Wellness guardado</h2>
        <p className="text-slate-400 mt-2 text-sm">Tu estado de hoy quedó registrado</p>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Wellness diario" back />
      <div className="px-4 py-4 pb-8">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-3xl">🌅</span>
          <div>
            <p className="font-semibold">¿Cómo llegás hoy?</p>
            <p className="text-xs text-slate-400 capitalize">{new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
        </div>

        {isStaff && (
          <div className="mb-4">
            <label className="label">Registrar para deportista (opcional)</label>
            <select className="input" value={forAthlete} onChange={e => setForAthlete(e.target.value)}>
              <option value="">Mi propio registro</option>
              {athletes.map(a => <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>)}
            </select>
          </div>
        )}

        {/* Mood */}
        <div className="card p-4 mb-3">
          <p className="text-sm font-semibold mb-3">Estado de ánimo general</p>
          <div className="flex justify-between">
            {MOODS.map(m => (
              <button key={m.value} onClick={() => set('mood', m.value)}
                className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all active:scale-95 ${form.mood === m.value ? 'border-primary-400 bg-primary-50' : 'border-transparent'}`}>
                <span className="text-2xl">{m.emoji}</span>
                <span className="text-[10px] text-slate-500">{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="card divide-y divide-slate-50 mb-3">
          {QUESTIONS.map(q => {
            const color = barColor(q.key, form[q.key])
            const pct = ((form[q.key] - q.min) / (q.max - q.min)) * 100
            return (
              <div key={q.key} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span>{q.icon}</span>
                    <p className="text-sm">{q.label}</p>
                  </div>
                  <span className="font-bold text-sm" style={{ color }}>{form[q.key]}{q.unit}</span>
                </div>
                <input type="range" min={q.min} max={q.max} step={q.step} value={form[q.key]}
                  onChange={e => set(q.key, parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                  style={{ accentColor: color }} />
              </div>
            )
          })}

          <div className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2"><span>💪</span><p className="text-sm">RPE post-entrenamiento</p></div>
              <span className="font-bold text-sm text-primary-500">{form.rpe_post}/10</span>
            </div>
            <input type="range" min={1} max={10} step={1} value={form.rpe_post}
              onChange={e => set('rpe_post', parseInt(e.target.value))} className="w-full" style={{ accentColor: '#2e75b6' }} />
            <p className="text-xs text-center text-slate-400 mt-1">
              {['','Muy leve','Leve','Moderado','Algo duro','Duro','Duro','Muy duro','Muy duro','Extremo','Máximo'][form.rpe_post]}
            </p>
          </div>
        </div>

        <div className="card p-4 mb-4">
          <p className="text-sm font-semibold mb-2">💬 ¿Algo más que quieras agregar?</p>
          <textarea className="input h-20 resize-none text-sm" placeholder="Dolor específico, situación personal, etc."
            value={form.notes} onChange={e => set('notes', e.target.value)} />
        </div>

        <button className="btn-primary w-full py-3" onClick={submit} disabled={saving}>
          {saving ? <Spinner size={18} /> : 'Registrar estado de hoy'}
        </button>
      </div>
    </div>
  )
}
