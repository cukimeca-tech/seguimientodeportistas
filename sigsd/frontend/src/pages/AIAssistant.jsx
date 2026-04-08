import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../lib/api'
import { PageHeader, Spinner } from '../components/ui'
import { Send, Zap, TrendingUp, AlertTriangle, CheckCircle, Info } from 'lucide-react'

const QUICK_COACH = [
  'Quién tiene peor wellness esta semana?',
  'Plan óptimo para mañana',
  'Estado de los lesionados',
  'Resumen del rendimiento del mes',
]
const QUICK_ATHLETE = [
  'Estoy nervioso antes del partido',
  'Me siento muy cansado hoy',
  'Necesito motivación para entrenar',
  'Quiero un ejercicio de relajación',
]

const INSIGHT_ICONS = {
  warning: AlertTriangle,
  injury: AlertTriangle,
  positive: CheckCircle,
  attendance: Info,
}
const INSIGHT_COLORS = {
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  injury: 'bg-red-50 border-red-200 text-red-800',
  positive: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  attendance: 'bg-blue-50 border-blue-200 text-blue-800',
}

export default function AIAssistant() {
  const { user, athlete } = useAuth()
  const isAthlete = user?.role === 'deportista'
  const [msgs, setMsgs] = useState([{
    role: 'ai',
    text: isAthlete
      ? 'Hola! Soy tu asistente de bienestar. Estoy acá para acompañarte entre sesiones con el psicólogo. Contame cómo te sentís hoy.'
      : 'Hola! Soy el asistente IA del club. Tengo acceso a todos los datos del sistema — asistencia, wellness, lesiones, rendimiento. ¿Qué querés consultar?'
  }])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [insights, setInsights] = useState([])
  const [weeklyReport, setWeeklyReport] = useState(null)
  const [tab, setTab] = useState('chat')
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, typing])

  useEffect(() => {
    if (!isAthlete) {
      api.get('/ai/insights').then(r => setInsights(r.data)).catch(() => {})
      api.get('/ai/weekly-report').then(r => setWeeklyReport(r.data)).catch(() => {})
    }
  }, [])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg || typing) return
    setInput('')
    const newMsgs = [...msgs, { role: 'user', text: msg }]
    setMsgs(newMsgs)
    setTyping(true)

    try {
      const { data } = await api.post('/ai/chat', {
        messages: newMsgs.map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text })),
        athlete_id: athlete?.id,
        mode: isAthlete ? 'psych' : 'coach',
      })
      setMsgs(p => [...p, { role: 'ai', text: data.content }])
    } catch (e) {
      setMsgs(p => [...p, { role: 'ai', text: 'Hubo un error de conexión. Revisá que el servidor esté funcionando.' }])
    } finally {
      setTyping(false)
    }
  }

  const quickReplies = msgs.length <= 1 ? (isAthlete ? QUICK_ATHLETE : QUICK_COACH) : []

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 64px)' }}>
      <PageHeader title={isAthlete ? 'Asistente de bienestar' : 'Asistente IA'} />

      {/* Mode tabs for coaches */}
      {!isAthlete && (
        <div className="flex border-b border-slate-100 bg-white">
          {[['chat', 'Chat IA'], ['insights', 'Insights'], ['report', 'Reporte']].map(([t, l]) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-xs font-medium border-b-2 transition ${tab === t ? 'tab-active' : 'tab-inactive'}`}>
              {l}
            </button>
          ))}
        </div>
      )}

      {/* Disclaimer */}
      <div className={`px-4 py-1.5 text-xs text-center ${isAthlete ? 'bg-amber-50 text-amber-700' : 'bg-primary-50 text-primary-700'}`}>
        {isAthlete
          ? 'Apoyo emocional entre sesiones. No reemplaza al psicólogo del club.'
          : 'IA con acceso a datos reales del sistema. Verificá antes de tomar decisiones.'}
      </div>

      {/* INSIGHTS TAB */}
      {tab === 'insights' && !isAthlete && (
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 pb-6">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Alertas y recomendaciones activas</p>
          {insights.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">Cargando insights...</div>
          ) : insights.map((ins, i) => {
            const Icon = INSIGHT_ICONS[ins.type] || Info
            return (
              <div key={i} className={`border rounded-2xl p-4 ${INSIGHT_COLORS[ins.type] || 'bg-slate-50 border-slate-200'}`}>
                <div className="flex items-start gap-3">
                  <Icon size={16} className="flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">{ins.title}</p>
                    <p className="text-sm mt-0.5 leading-relaxed">{ins.text}</p>
                  </div>
                </div>
              </div>
            )
          })}
          <button onClick={() => { setTab('chat'); send('Explícame en detalle las alertas activas y qué acciones recomenás') }}
            className="btn-primary w-full py-3">
            Analizar con IA →
          </button>
        </div>
      )}

      {/* WEEKLY REPORT TAB */}
      {tab === 'report' && !isAthlete && (
        <div className="flex-1 overflow-y-auto px-4 py-4 pb-6">
          {!weeklyReport ? (
            <div className="text-center py-12"><Spinner /></div>
          ) : (
            <>
              <div className="card p-4 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp size={16} className="text-primary-500" />
                  <p className="font-semibold text-sm">Resumen semanal</p>
                </div>
                <p className="text-xs text-slate-400 mb-3">{weeklyReport.period}</p>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    ['Sesiones completadas', weeklyReport.sessions],
                    ['Partidos jugados', weeklyReport.matches?.c || 0],
                    ['Victorias', weeklyReport.matches?.wins || 0],
                    ['Deportistas en baja', weeklyReport.injured],
                  ].map(([l, v]) => (
                    <div key={l} className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xl font-bold">{v}</p>
                      <p className="text-xs text-slate-400">{l}</p>
                    </div>
                  ))}
                </div>
                {weeklyReport.wellness && (
                  <>
                    <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Wellness promedio</p>
                    {[
                      ['Sueño', `${Number(weeklyReport.wellness.sleep||0).toFixed(1)} hs`],
                      ['Fatiga', `${Number(weeklyReport.wellness.fatigue||0).toFixed(1)}/10`],
                      ['Motivación', `${Number(weeklyReport.wellness.motivation||0).toFixed(1)}/10`],
                    ].map(([l, v]) => (
                      <div key={l} className="flex justify-between py-1.5 border-b border-slate-100 last:border-0">
                        <span className="text-sm text-slate-500">{l}</span>
                        <span className="text-sm font-semibold">{v}</span>
                      </div>
                    ))}
                  </>
                )}
              </div>
              <div className="bg-primary-50 border border-primary-100 rounded-2xl p-4 mb-4">
                <p className="text-xs font-semibold text-primary-700 mb-2 flex items-center gap-1"><Zap size={12}/> Resumen generado por IA</p>
                <p className="text-sm text-primary-800 leading-relaxed">{weeklyReport.summary}</p>
              </div>
              <button onClick={() => { setTab('chat'); send('Generá un reporte completo de la semana con recomendaciones para la próxima semana') }}
                className="btn-primary w-full py-3">
                Ampliar con IA →
              </button>
            </>
          )}
        </div>
      )}

      {/* CHAT TAB */}
      {(tab === 'chat' || isAthlete) && (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ paddingBottom: '130px' }}>
            {msgs.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'ai' && (
                  <div className="w-8 h-8 rounded-full bg-primary-700 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-0.5">IA</div>
                )}
                <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary-700 text-white rounded-br-sm'
                    : 'bg-white border border-slate-100 text-slate-800 shadow-sm rounded-bl-sm'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary-700 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">IA</div>
                <div className="bg-white border border-slate-100 rounded-2xl px-4 py-3 shadow-sm flex gap-1.5 items-center">
                  {[0,1,2].map(i => (
                    <div key={i} className="w-2 h-2 bg-slate-300 rounded-full"
                      style={{ animation: `bounce 1s ease-in-out ${i*0.2}s infinite` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick replies */}
          {quickReplies.length > 0 && (
            <div className="fixed max-w-lg mx-auto left-0 right-0 px-4 pb-2" style={{ bottom: '130px' }}>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {quickReplies.map(q => (
                  <button key={q} onClick={() => send(q)}
                    className="flex-shrink-0 text-xs px-3 py-2 bg-white border border-slate-200 rounded-full text-slate-600 hover:border-primary-300 hover:bg-primary-50 transition whitespace-nowrap shadow-sm">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input bar */}
          <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-lg px-4 py-3 bg-white/95 backdrop-blur border-t border-slate-100">
            <div className="flex gap-2 items-center">
              <input
                className="input flex-1 py-2.5"
                placeholder={isAthlete ? 'Cómo te sentís hoy...' : 'Consultá al asistente IA...'}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !typing && send()}
              />
              <button onClick={() => send()} disabled={!input.trim() || typing}
                className="w-11 h-11 bg-primary-700 rounded-xl flex items-center justify-center text-white disabled:opacity-40 active:scale-95 transition flex-shrink-0">
                {typing ? <Spinner size={16} /> : <Send size={16} />}
              </button>
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  )
}
