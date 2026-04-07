import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, FormGroup, Spinner } from '../components/ui'
import toast from 'react-hot-toast'
import { Plus, Trash2 } from 'lucide-react'
import { format } from 'date-fns'

export default function SessionForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id
  const [loading, setLoading] = useState(false)
  const [athletes, setAthletes] = useState([])
  const [library, setLibrary] = useState([])
  const [showLibrary, setShowLibrary] = useState(false)

  const [form, setForm] = useState({
    title: '', session_date: format(new Date(), 'yyyy-MM-dd'), start_time: '16:00',
    duration_min: 90, type: 'integrado', intensity: 'media', objectives: '', notes: '',
    location: 'Cancha A', exercises: [], athlete_ids: [],
  })

  useEffect(() => {
    api.get('/athletes').then(r => {
      setAthletes(r.data)
      setForm(f => ({ ...f, athlete_ids: r.data.map(a => a.id) }))
    })
    api.get('/sessions/exercises/library').then(r => setLibrary(r.data))
    if (isEdit) {
      api.get(`/sessions/${id}`).then(r => {
        const s = r.data
        setForm({ title: s.title, session_date: s.session_date, start_time: s.start_time || '16:00',
          duration_min: s.duration_min, type: s.type, intensity: s.intensity,
          objectives: s.objectives || '', notes: s.notes || '', location: s.location || '',
          exercises: s.exercises || [], athlete_ids: (s.attendance || []).map(a => a.athlete_id) })
      })
    }
  }, [id])

  const f = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))

  const addExercise = (ex) => {
    setForm(prev => ({ ...prev, exercises: [...prev.exercises, { exercise_id: ex.id, custom_name: ex.name, sets: 3, reps: '10', duration: '', rest_sec: 60, notes: '' }] }))
    setShowLibrary(false)
  }

  const removeExercise = (i) => setForm(prev => ({ ...prev, exercises: prev.exercises.filter((_, idx) => idx !== i) }))

  const toggleAthlete = (id) => {
    setForm(prev => ({
      ...prev,
      athlete_ids: prev.athlete_ids.includes(id) ? prev.athlete_ids.filter(x => x !== id) : [...prev.athlete_ids, id]
    }))
  }

  const submit = async () => {
    if (!form.title || !form.session_date) return toast.error('Completá título y fecha')
    setLoading(true)
    try {
      if (isEdit) {
        await api.patch(`/sessions/${id}`, form)
        toast.success('Sesión actualizada')
      } else {
        await api.post('/sessions', form)
        toast.success('Sesión creada')
      }
      navigate('/planning')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title={isEdit ? 'Editar sesión' : 'Nueva sesión'} back />
      <div className="px-4 py-4 pb-8">

        <div className="card p-4 mb-4">
          <FormGroup label="Título de la sesión">
            <input className="input" value={form.title} onChange={f('title')} placeholder="Ej: Técnico-táctico Sub-17" />
          </FormGroup>
          <div className="grid grid-cols-2 gap-3">
            <FormGroup label="Fecha">
              <input className="input" type="date" value={form.session_date} onChange={f('session_date')} />
            </FormGroup>
            <FormGroup label="Hora inicio">
              <input className="input" type="time" value={form.start_time} onChange={f('start_time')} />
            </FormGroup>
            <FormGroup label="Duración (min)">
              <input className="input" type="number" value={form.duration_min} onChange={f('duration_min')} />
            </FormGroup>
            <FormGroup label="Lugar">
              <input className="input" value={form.location} onChange={f('location')} placeholder="Cancha A" />
            </FormGroup>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormGroup label="Tipo">
              <select className="input" value={form.type} onChange={f('type')}>
                {[['tecnico','Técnico'],['fisico','Físico'],['tactico','Táctico'],['integrado','Integrado'],['recuperacion','Recuperación'],['evaluacion','Evaluación']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </FormGroup>
            <FormGroup label="Intensidad">
              <select className="input" value={form.intensity} onChange={f('intensity')}>
                {[['baja','Baja'],['media','Media'],['alta','Alta'],['maxima','Máxima']].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </FormGroup>
          </div>
          <FormGroup label="Objetivos">
            <textarea className="input h-20 resize-none" value={form.objectives} onChange={f('objectives')} placeholder="Objetivos de la sesión..." />
          </FormGroup>
        </div>

        {/* Exercises */}
        <div className="card p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <p className="font-semibold text-sm">Ejercicios ({form.exercises.length})</p>
            <button className="btn-secondary py-1 px-2 text-xs" onClick={() => setShowLibrary(true)}>
              <Plus size={12} /> Agregar
            </button>
          </div>
          {form.exercises.length === 0 && <p className="text-sm text-slate-400 text-center py-2">Sin ejercicios. Agregá desde la biblioteca.</p>}
          {form.exercises.map((ex, i) => (
            <div key={i} className="border border-slate-100 rounded-xl p-3 mb-2">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-sm">{ex.custom_name}</p>
                <button onClick={() => removeExercise(i)}><Trash2 size={14} className="text-red-400" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="label">Series</label>
                  <input className="input py-1 px-2 text-xs" type="number" value={ex.sets}
                    onChange={e => setForm(prev => ({ ...prev, exercises: prev.exercises.map((x,idx) => idx===i?{...x,sets:e.target.value}:x) }))} />
                </div>
                <div>
                  <label className="label">Reps/Tiempo</label>
                  <input className="input py-1 px-2 text-xs" value={ex.reps}
                    onChange={e => setForm(prev => ({ ...prev, exercises: prev.exercises.map((x,idx) => idx===i?{...x,reps:e.target.value}:x) }))} />
                </div>
                <div>
                  <label className="label">Desc. (s)</label>
                  <input className="input py-1 px-2 text-xs" type="number" value={ex.rest_sec}
                    onChange={e => setForm(prev => ({ ...prev, exercises: prev.exercises.map((x,idx) => idx===i?{...x,rest_sec:e.target.value}:x) }))} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Athletes */}
        <div className="card p-4 mb-4">
          <p className="font-semibold text-sm mb-3">Deportistas convocados ({form.athlete_ids.length}/{athletes.length})</p>
          {athletes.map(a => (
            <div key={a.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0 cursor-pointer" onClick={() => toggleAthlete(a.id)}>
              <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition ${form.athlete_ids.includes(a.id) ? 'bg-primary-700 border-primary-700' : 'border-slate-300'}`}>
                {form.athlete_ids.includes(a.id) && <svg width="10" height="8" viewBox="0 0 10 8"><path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round"/></svg>}
              </div>
              <p className="text-sm">{a.first_name} {a.last_name}</p>
              <span className="text-xs text-slate-400 ml-auto">{a.position}</span>
            </div>
          ))}
        </div>

        <button className="btn-primary w-full py-3" onClick={submit} disabled={loading}>
          {loading ? <Spinner size={18} /> : (isEdit ? 'Guardar cambios' : 'Crear sesión')}
        </button>
      </div>

      {/* Library modal */}
      {showLibrary && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-white rounded-t-3xl w-full max-h-[70vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-4 py-4 border-b border-slate-100 flex justify-between items-center">
              <p className="font-semibold">Biblioteca de ejercicios</p>
              <button onClick={() => setShowLibrary(false)} className="text-slate-400 text-xl">×</button>
            </div>
            {library.map(ex => (
              <div key={ex.id} className="flex items-center justify-between px-4 py-3 border-b border-slate-50" onClick={() => addExercise(ex)}>
                <div>
                  <p className="text-sm font-medium">{ex.name}</p>
                  <p className="text-xs text-slate-400">{ex.category} · {ex.description}</p>
                </div>
                <button className="btn-primary py-1 px-3 text-xs">+ Usar</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
