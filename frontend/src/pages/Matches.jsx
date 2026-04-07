// ── MATCHES LIST ──────────────────────────────────────────────
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../lib/api'
import { PageHeader, Avatar, FormGroup, Spinner, LoadingScreen, EmptyState, StatCard } from '../components/ui'
import { Plus, Target } from 'lucide-react'
import toast from 'react-hot-toast'

export function Matches() {
  const navigate = useNavigate()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/matches').then(r => setMatches(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingScreen />

  const wins = matches.filter(m => m.result === 'win').length
  const draws = matches.filter(m => m.result === 'draw').length
  const losses = matches.filter(m => m.result === 'loss').length

  const resColors = { win: 'bg-emerald-100 text-emerald-700', loss: 'bg-red-100 text-red-700', draw: 'bg-slate-100 text-slate-600' }
  const resLabels = { win: 'V', loss: 'D', draw: 'E' }

  return (
    <div>
      <PageHeader title="Partidos"
        action={<button className="btn-primary py-1.5 px-3 text-xs" onClick={() => navigate('/matches/new')}><Plus size={14} /> Cargar</button>} />

      <div className="grid grid-cols-4 gap-2 mx-4 my-4">
        {[['PJ', matches.length], ['G', wins, 'text-emerald-600'], ['E', draws], ['P', losses, 'text-red-500']].map(([l, v, c='']) => (
          <div key={l} className="card p-3 text-center"><p className={`text-2xl font-bold ${c}`}>{v}</p><p className="text-xs text-slate-400">{l}</p></div>
        ))}
      </div>

      {matches.length === 0 ? (
        <EmptyState icon={Target} title="Sin partidos registrados"
          action={<button className="btn-primary" onClick={() => navigate('/matches/new')}><Plus size={14} /> Cargar resultado</button>} />
      ) : (
        <div className="mx-4 card overflow-hidden">
          {matches.map(m => (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3 border-b border-slate-50 last:border-0 cursor-pointer active:bg-slate-50" onClick={() => navigate(`/matches/${m.id}/edit`)}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${resColors[m.result]}`}>
                {resLabels[m.result]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">vs. {m.rival}</p>
                <p className="text-xs text-slate-400">{m.match_date} · {m.competition}</p>
                {m.category_name && <p className="text-xs text-slate-400">{m.category_name}</p>}
              </div>
              <p className="text-xl font-bold text-slate-700 flex-shrink-0">{m.goals_for}-{m.goals_against}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── MATCH FORM ────────────────────────────────────────────────
export function MatchForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id
  const [loading, setLoading] = useState(false)
  const [athletes, setAthletes] = useState([])
  const [form, setForm] = useState({
    match_date: new Date().toISOString().split('T')[0],
    rival: '', competition: 'Liga Municipal', location: '', is_home: 1,
    goals_for: 0, goals_against: 0, result: 'win', notes: '',
    discipline_id: 1, category_id: 2, stats: []
  })

  useEffect(() => {
    api.get('/athletes').then(r => {
      setAthletes(r.data)
      setForm(f => ({
        ...f,
        stats: r.data.map(a => ({ athlete_id: a.id, name: `${a.first_name} ${a.last_name}`, position: a.position, minutes: 90, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0, rating: 7, km_run: 6 }))
      }))
    })
    if (isEdit) {
      api.get(`/matches/${id}`).then(r => {
        const m = r.data
        setForm(prev => ({ ...prev, match_date: m.match_date, rival: m.rival, competition: m.competition,
          location: m.location || '', is_home: m.is_home, goals_for: m.goals_for, goals_against: m.goals_against,
          result: m.result, notes: m.notes || '',
          stats: prev.stats.map(s => {
            const found = m.stats?.find(ms => ms.athlete_id === s.athlete_id)
            return found ? { ...s, ...found } : s
          })
        }))
      })
    }
  }, [id])

  const f = field => e => setForm(p => ({ ...p, [field]: e.target.value }))
  const updateStat = (athleteId, field, value) => setForm(p => ({
    ...p, stats: p.stats.map(s => s.athlete_id === athleteId ? { ...s, [field]: value } : s)
  }))

  const autoResult = () => {
    const gf = Number(form.goals_for), ga = Number(form.goals_against)
    return gf > ga ? 'win' : gf < ga ? 'loss' : 'draw'
  }

  const submit = async () => {
    if (!form.rival) return toast.error('Ingresá el rival')
    setLoading(true)
    try {
      const payload = { ...form, result: autoResult() }
      if (isEdit) { await api.patch(`/matches/${id}`, payload) }
      else { await api.post('/matches', payload) }
      toast.success('Partido guardado')
      navigate('/matches')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title={isEdit ? 'Editar partido' : 'Cargar partido'} back />
      <div className="px-4 py-4 pb-24">

        <div className="card p-4 mb-4">
          <FormGroup label="Rival"><input className="input" value={form.rival} onChange={f('rival')} placeholder="Nombre del equipo rival" /></FormGroup>
          <div className="grid grid-cols-2 gap-3">
            <FormGroup label="Fecha"><input className="input" type="date" value={form.match_date} onChange={f('match_date')} /></FormGroup>
            <FormGroup label="Competencia">
              <select className="input" value={form.competition} onChange={f('competition')}>
                {['Liga Municipal','Copa Regional','Amistoso','Torneo'].map(c => <option key={c}>{c}</option>)}
              </select>
            </FormGroup>
          </div>
          <FormGroup label="Lugar"><input className="input" value={form.location} onChange={f('location')} placeholder="Estadio / Cancha" /></FormGroup>

          {/* Score */}
          <div className="bg-slate-50 rounded-2xl p-4 mt-2">
            <p className="text-xs text-slate-400 text-center mb-3 font-medium uppercase tracking-wide">Resultado</p>
            <div className="flex items-center justify-center gap-4">
              <div className="text-center">
                <p className="text-xs text-slate-400 mb-1">Nosotros</p>
                <input type="number" min="0" value={form.goals_for} onChange={f('goals_for')}
                  className="w-16 h-16 text-3xl font-bold text-center border-2 border-slate-200 rounded-2xl" />
              </div>
              <span className="text-2xl text-slate-300 font-light">—</span>
              <div className="text-center">
                <p className="text-xs text-slate-400 mb-1">Rival</p>
                <input type="number" min="0" value={form.goals_against} onChange={f('goals_against')}
                  className="w-16 h-16 text-3xl font-bold text-center border-2 border-slate-200 rounded-2xl" />
              </div>
            </div>
            <p className="text-center mt-3 text-sm font-medium">
              {autoResult() === 'win' ? '🏆 Victoria' : autoResult() === 'loss' ? '😔 Derrota' : '🤝 Empate'}
            </p>
          </div>
        </div>

        {/* Individual stats */}
        <div className="card p-4 mb-4">
          <p className="font-semibold text-sm mb-3">Métricas individuales</p>
          {form.stats.map(s => (
            <div key={s.athlete_id} className="bg-slate-50 rounded-xl p-3 mb-3">
              <div className="flex items-center gap-2 mb-2">
                <Avatar name={s.name} size="sm" />
                <div><p className="text-sm font-medium">{s.name}</p><p className="text-xs text-slate-400">{s.position}</p></div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[['Min', 'minutes', 'number'], ['Goles', 'goals', 'number'], ['Asist.', 'assists', 'number']].map(([l, field, type]) => (
                  <div key={field}>
                    <label className="label">{l}</label>
                    <input className="input py-1.5 px-2 text-sm" type={type} value={s[field]}
                      onChange={e => updateStat(s.athlete_id, field, e.target.value)} />
                  </div>
                ))}
                {[['Km rec.', 'km_run', '0.0'], ['Rating', 'rating', '0.0'], ['Amarillas', 'yellow_cards', '0']].map(([l, field, step]) => (
                  <div key={field}>
                    <label className="label">{l}</label>
                    <input className="input py-1.5 px-2 text-sm" type="number" step={step} value={s[field]}
                      onChange={e => updateStat(s.athlete_id, field, e.target.value)} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <FormGroup label="Observaciones tácticas">
          <textarea className="input h-24 resize-none" value={form.notes} onChange={f('notes')} placeholder="Notas del partido..." />
        </FormGroup>

        <button className="btn-primary w-full py-3" onClick={submit} disabled={loading}>
          {loading ? <Spinner size={18} /> : 'Guardar partido'}
        </button>
      </div>
    </div>
  )
}

export default Matches
