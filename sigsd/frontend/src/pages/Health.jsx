import { useState, useEffect } from 'react'
import api from '../lib/api'
import { PageHeader, Avatar, Semaforo, StatusBadge, LoadingScreen, StatCard } from '../components/ui'
import { Plus } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Health() {
  const [injuries, setInjuries] = useState([])
  const [athletes, setAthletes] = useState([])
  const [wellness, setWellness] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState(0)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/health/injuries'),
      api.get('/athletes'),
      api.get('/wellness/team-summary'),
    ]).then(([inj, ath, well]) => {
      setInjuries(inj.data)
      setAthletes(ath.data)
      setWellness(well.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingScreen />

  const active = injuries.filter(i => i.status === 'active')
  const recovering = injuries.filter(i => i.status === 'recovering')
  const TABS = ['Lesiones', 'Wellness', 'Semaforo']

  return (
    <div>
      <PageHeader title="Salud del plantel"
        action={<button className="btn-primary py-1.5 px-3 text-xs" onClick={() => setShowForm(true)}><Plus size={14}/> Lesion</button>}
      />

      <div className="grid grid-cols-3 gap-2 mx-4 my-4">
        <StatCard label="En baja" value={active.length} color="text-red-500"/>
        <StatCard label="Recuperando" value={recovering.length} color="text-amber-500"/>
        <StatCard label="Sin wellness" value={wellness.filter(w => !w.sleep_hours).length} color="text-slate-400"/>
      </div>

      <div className="flex border-b border-slate-100 bg-white">
        {TABS.map((t, i) => (
          <button key={t} onClick={() => setTab(i)}
            className={"flex-1 py-3 text-sm font-medium border-b-2 transition " + (tab === i ? "tab-active" : "tab-inactive")}>
            {t}
          </button>
        ))}
      </div>

      {tab === 0 && (
        <div className="pb-4">
          {injuries.length === 0
            ? <div className="text-center py-12 text-slate-400 text-sm">Sin lesiones registradas</div>
            : (
              <div className="mx-4 mt-4 card overflow-hidden">
                {injuries.map(inj => (
                  <div key={inj.id} className="px-4 py-3 border-b border-slate-50 last:border-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm">{inj.first_name} {inj.last_name}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{inj.diagnosis || inj.injury_type}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{inj.body_zone} - Desde {inj.injury_date}</p>
                        {inj.treatment && <p className="text-xs text-slate-500 mt-1 italic">{inj.treatment}</p>}
                      </div>
                      <span className={"badge text-[10px] " + (inj.status === 'active' ? 'badge-red' : inj.status === 'recovering' ? 'badge-yellow' : 'badge-green')}>
                        {inj.status === 'active' ? 'Baja' : inj.status === 'recovering' ? 'Recuperando' : 'Alta'}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-2">
                      {inj.status === 'active' && (
                        <button className="btn-secondary py-1 px-2 text-xs" onClick={async () => {
                          await api.patch("/health/injuries/" + inj.id, { status: 'recovering' })
                          setInjuries(prev => prev.map(i => i.id === inj.id ? {...i, status:'recovering'} : i))
                          toast.success('Estado actualizado')
                        }}>
                          Marcar en recuperacion
                        </button>
                      )}
                      {inj.status === 'recovering' && (
                        <button className="btn-secondary py-1 px-2 text-xs" onClick={async () => {
                          const today = new Date().toISOString().split('T')[0]
                          await api.patch("/health/injuries/" + inj.id, { status: 'discharged', discharge_date: today })
                          setInjuries(prev => prev.map(i => i.id === inj.id ? {...i, status:'discharged'} : i))
                          toast.success('Alta medica registrada')
                        }}>
                          Dar alta medica
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      )}

      {tab === 1 && (
        <div className="pb-4">
          <p className="section-title">Wellness del equipo hoy</p>
          <div className="mx-4 card overflow-hidden">
            {wellness.length === 0
              ? <p className="p-4 text-sm text-slate-400 text-center">Sin datos de wellness para hoy</p>
              : wellness.map(w => (
                <div key={w.id} className="flex items-center gap-3 px-4 py-3 border-b border-slate-50 last:border-0">
                  <Avatar name={(w.first_name || '') + ' ' + (w.last_name || '')} size="sm"/>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{w.first_name} {w.last_name}</p>
                    {w.sleep_hours
                      ? <p className="text-xs text-slate-400">Sueno {w.sleep_hours}hs - Fatiga {w.fatigue}/10 - Motivacion {w.motivation}/10</p>
                      : <p className="text-xs text-amber-500">Sin datos de hoy</p>}
                  </div>
                  {w.sleep_hours && (
                    <div className={"w-2 h-2 rounded-full " + (w.fatigue > 7 || w.stress > 7 || w.sleep_hours < 5 ? 'bg-red-400' : w.fatigue > 5 || w.sleep_hours < 6 ? 'bg-amber-400' : 'bg-emerald-400')}/>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {tab === 2 && (
        <div className="pb-4">
          <p className="section-title">Disponibilidad del plantel</p>
          <div className="mx-4 card overflow-hidden">
            {athletes.map(a => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3 border-b border-slate-50 last:border-0">
                <Semaforo status={a.status}/>
                <Avatar name={(a.first_name||'') + ' ' + (a.last_name||'')} size="sm"/>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{a.first_name} {a.last_name}</p>
                  <p className="text-xs text-slate-400">{a.position} - {a.category_name}</p>
                </div>
                <StatusBadge status={a.status}/>
              </div>
            ))}
          </div>
        </div>
      )}

      {showForm && (
        <InjuryFormModal athletes={athletes} onClose={() => setShowForm(false)}
          onSaved={(inj) => { setInjuries(prev => [inj, ...prev]); setShowForm(false) }}/>
      )}
    </div>
  )
}

function InjuryFormModal({ athletes, onClose, onSaved }) {
  const [form, setForm] = useState({
    athlete_id: '', injury_date: new Date().toISOString().split('T')[0],
    injury_type: 'Muscular', body_zone: '', diagnosis: '', treatment: '', estimated_days: 7
  })
  const [saving, setSaving] = useState(false)
  const f = k => e => setForm(p => ({...p, [k]: e.target.value}))

  const submit = async () => {
    if (!form.athlete_id || !form.diagnosis) return toast.error('Completa los campos obligatorios')
    setSaving(true)
    try {
      const { data } = await api.post('/health/injuries', form)
      toast.success('Lesion registrada')
      onSaved({...form, id: data.id})
    } catch { toast.error('Error al guardar') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
      <div className="bg-white rounded-t-3xl w-full max-h-[85vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-4 py-4 border-b border-slate-100 flex justify-between items-center">
          <p className="font-semibold">Registrar lesion</p>
          <button onClick={onClose} className="text-2xl text-slate-400 leading-none">x</button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="label">Deportista *</label>
            <select className="input" value={form.athlete_id} onChange={f('athlete_id')}>
              <option value="">Selecciona...</option>
              {athletes.map(a => <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Fecha</label><input className="input" type="date" value={form.injury_date} onChange={f('injury_date')}/></div>
            <div><label className="label">Tipo</label>
              <select className="input" value={form.injury_type} onChange={f('injury_type')}>
                {['Muscular','Ligamentaria','Osea','Tendinosa','Articular','Contusion','Otro'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div><label className="label">Zona del cuerpo</label><input className="input" placeholder="Ej: Isquiotibial derecho" value={form.body_zone} onChange={f('body_zone')}/></div>
          <div><label className="label">Diagnostico *</label><input className="input" placeholder="Diagnostico medico" value={form.diagnosis} onChange={f('diagnosis')}/></div>
          <div><label className="label">Tratamiento</label><textarea className="input h-16 resize-none" placeholder="Tratamiento indicado" value={form.treatment} onChange={f('treatment')}/></div>
          <div><label className="label">Dias estimados de baja</label><input className="input" type="number" value={form.estimated_days} onChange={f('estimated_days')}/></div>
          <button className="btn-primary w-full py-3" onClick={submit} disabled={saving}>
            {saving ? 'Guardando...' : 'Registrar lesion'}
          </button>
        </div>
      </div>
    </div>
  )
}
