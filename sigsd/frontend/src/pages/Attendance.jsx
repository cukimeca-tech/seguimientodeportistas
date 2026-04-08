import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, Avatar, LoadingScreen, Spinner } from '../components/ui'
import toast from 'react-hot-toast'
import { Save } from 'lucide-react'

const STATUS_CONFIG = {
  present:   { label: 'P', color: 'bg-emerald-500 text-white border-emerald-500' },
  late:      { label: 'T', color: 'bg-amber-400 text-white border-amber-400' },
  absent:    { label: 'A', color: 'bg-red-400 text-white border-red-400' },
  justified: { label: 'J', color: 'bg-blue-400 text-white border-blue-400' },
}

export default function Attendance() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get(`/sessions/${id}`),
      api.get(`/attendance/${id}`),
    ]).then(([s, att]) => {
      setSession(s.data)
      setRecords(att.data.map(r => ({
        athlete_id: r.id,
        first_name: r.first_name,
        last_name: r.last_name,
        position: r.position,
        status: r.status || 'absent',
      })))
    }).finally(() => setLoading(false))
  }, [id])

  const setStatus = (athleteId, status) => {
    setRecords(prev => prev.map(r => r.athlete_id === athleteId ? { ...r, status } : r))
  }

  const save = async () => {
    setSaving(true)
    try {
      await api.post('/attendance/bulk', { session_id: Number(id), records })
      toast.success(`Asistencia guardada — ${records.filter(r => r.status === 'present').length} presentes`)
      navigate(-1)
    } catch {
      toast.error('Error al guardar asistencia')
    } finally {
      setSaving(false)
    }
  }

  const markAll = (status) => setRecords(prev => prev.map(r => ({ ...r, status })))

  if (loading) return <LoadingScreen />

  const counts = records.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc }, {})

  return (
    <div>
      <PageHeader title="Asistencia" back
        action={
          <button className="btn-primary py-1.5 px-3 text-xs" onClick={save} disabled={saving}>
            {saving ? <Spinner size={14} /> : <><Save size={13} /> Guardar</>}
          </button>
        } />

      {/* Session info */}
      {session && (
        <div className="bg-primary-700 text-white px-4 py-3">
          <p className="font-semibold text-sm">{session.title}</p>
          <p className="text-primary-200 text-xs mt-0.5">{session.session_date} · {session.start_time} · {session.location}</p>
        </div>
      )}

      {/* Summary chips */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-slate-100 overflow-x-auto">
        <button className="badge-green cursor-pointer active:scale-95" onClick={() => markAll('present')}>
          P {counts.present || 0}
        </button>
        <button className="badge-yellow cursor-pointer active:scale-95" onClick={() => markAll('late')}>
          T {counts.late || 0}
        </button>
        <button className="badge-red cursor-pointer active:scale-95" onClick={() => markAll('absent')}>
          A {counts.absent || 0}
        </button>
        <span className="badge-blue ml-auto flex-shrink-0">
          {records.length} total
        </span>
      </div>
      <p className="text-xs text-slate-400 px-4 py-1">Tocá los botones de arriba para marcar todos · P=Presente T=Tarde A=Ausente J=Justificado</p>

      {/* Athletes list */}
      <div className="mx-4 mt-2 card overflow-hidden mb-6">
        {records.map(r => (
          <div key={r.athlete_id} className="flex items-center gap-3 px-4 py-3 border-b border-slate-50 last:border-0">
            <Avatar name={`${r.first_name} ${r.last_name}`} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{r.first_name} {r.last_name}</p>
              <p className="text-xs text-slate-400">{r.position}</p>
            </div>
            <div className="flex gap-1.5">
              {Object.entries(STATUS_CONFIG).map(([status, cfg]) => (
                <button key={status}
                  onClick={() => setStatus(r.athlete_id, status)}
                  className={`w-9 h-9 rounded-xl border-2 text-xs font-bold transition-all active:scale-90 ${r.status === status ? cfg.color : 'border-slate-200 text-slate-300 bg-white'}`}>
                  {cfg.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Fixed save button at bottom */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-full max-w-lg px-4">
        <button className="btn-primary w-full py-3 shadow-lg" onClick={save} disabled={saving}>
          {saving ? <Spinner size={18} /> : `Confirmar asistencia · ${records.filter(r=>r.status==='present').length} presentes`}
        </button>
      </div>
    </div>
  )
}
