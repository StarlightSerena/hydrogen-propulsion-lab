import { useEffect, useRef, useState } from 'react'
import { Brain, Pause, Play, RotateCcw, Server, Wrench } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import EngineViewer from '../components/EngineViewer'
import { Disclaimer, Page, PageHeader } from '../components/ui'
import type { PartId, Sensor, Status } from '../types/engine'
import { analyzeTwinBackend, checkBackendHealth } from '../utils/api'

type Scn = 'normal' | 'temp' | 'vibration' | 'fuel'
type Key = 'temp' | 'vib' | 'press' | 'flow'
interface Pt { t: number; temp: number; vib: number; press: number; flow: number; score: number }
interface Log { t: number; text: string; status: Status }

const BASE: Record<Key, { mu: number; sd: number; label: string; unit: string; part: PartId; dp: number }> = {
  temp: { mu: 880, sd: 6, label: 'Turbine temperature', unit: '°C', part: 'hpt', dp: 0 },
  vib: { mu: 2.0, sd: 0.12, label: 'Vibration', unit: 'mm/s', part: 'lpt', dp: 2 },
  press: { mu: 24, sd: 0.25, label: 'Fuel pressure', unit: 'bar', part: 'fuelSystem', dp: 1 },
  flow: { mu: 1.2, sd: 0.02, label: 'Fuel consumption', unit: 'kg/s', part: 'injectors', dp: 2 },
}
const KEYS = Object.keys(BASE) as Key[]
const st = (e: number): Status => (e > 7 ? 'alert' : e > 3.5 ? 'warn' : 'ok')
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4

const SCENARIOS: { id: Scn; label: string }[] = [
  { id: 'normal', label: 'Normal operation' }, { id: 'temp', label: 'Temperature warning' },
  { id: 'vibration', label: 'Abnormal vibration' }, { id: 'fuel', label: 'Fuel system warning' },
]
const ADVICE: Record<Key, string> = {
  temp: 'Inspect hot-section cooling passages and combustor liner; schedule a borescope inspection and review fuel-air mixing at the injectors.',
  vib: 'Check rotor balance, bearings and blade condition on the low-pressure spool; review recent vibration trend before next flight.',
  press: 'Inspect fuel pump, valves and line connections for restriction or leakage; verify tank outlet pressure and hydrogen leak sensors.',
  flow: 'Compare metered fuel flow against commanded flow; inspect metering unit and injector flow distribution.',
}

export default function DigitalTwin() {
  const [scn, setScn] = useState<Scn>('normal')
  const [running, setRunning] = useState(true)
  const [data, setData] = useState<Pt[]>([])
  const [log, setLog] = useState<Log[]>([{ t: 0, text: 'Monitoring started: baseline normal.', status: 'ok' }])
  const [ew, setEw] = useState<Record<Key, number>>({ temp: 0, vib: 0, press: 0, flow: 0 })
  const [rul, setRul] = useState<number>(2500)
  const [backendOnline, setBackendOnline] = useState(false)
  const scnRef = useRef<Scn>('normal')
  const tick = useRef(0)
  const fault = useRef(0)
  const ewRef = useRef<Record<Key, number>>({ temp: 0, vib: 0, press: 0, flow: 0 })
  const last = useRef<Record<Key, Status>>({ temp: 'ok', vib: 'ok', press: 'ok', flow: 'ok' })

  useEffect(() => {
    checkBackendHealth().then((h) => setBackendOnline(h.ok))
  }, [])

  const choose = (s: Scn) => { scnRef.current = s; fault.current = 0; setScn(s); setLog((l) => [...l.slice(-7), { t: tick.current, text: `Scenario: ${SCENARIOS.find((x) => x.id === s)?.label}`, status: 'ok' }]) }
  const reset = () => {
    scnRef.current = 'normal'; fault.current = 0; tick.current = 0; setScn('normal')
    ewRef.current = { temp: 0, vib: 0, press: 0, flow: 0 }; last.current = { temp: 'ok', vib: 'ok', press: 'ok', flow: 'ok' }
    setEw(ewRef.current); setRul(2500); setData([]); setLog([{ t: 0, text: 'Reset: baseline normal.', status: 'ok' }])
  }

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(async () => {
      if (document.hidden) return
      tick.current += 1
      const s = scnRef.current
      if (s !== 'normal') fault.current += 1
      const f = fault.current
      const v: Record<Key, number> = {
        temp: BASE.temp.mu + gauss() * BASE.temp.sd + (s === 'temp' ? Math.min(f * 4, 90) : 0),
        vib: BASE.vib.mu + gauss() * BASE.vib.sd + (s === 'vibration' ? Math.min(f * 0.12, 3) + (Math.random() < 0.3 ? 0.5 : 0) : 0),
        press: BASE.press.mu + gauss() * BASE.press.sd - (s === 'fuel' ? Math.min(f * 0.35, 6) : 0),
        flow: BASE.flow.mu + gauss() * BASE.flow.sd - (s === 'fuel' ? Math.min(f * 0.012, 0.25) : 0) + (s === 'fuel' ? Math.sin(f) * 0.04 * Math.min(f / 5, 1) : 0),
      }
      let next: Record<Key, number>
      let score: number
      let estRul: number

      if (backendOnline) {
        try {
          const res = await analyzeTwinBackend({ ...v, ew: ewRef.current })
          next = {
            temp: res.ew.temp ?? 0,
            vib: res.ew.vib ?? 0,
            press: res.ew.press ?? 0,
            flow: res.ew.flow ?? 0,
          }
          score = res.score
          estRul = res.estimated_rul_cycles
        } catch {
          setBackendOnline(false)
          next = { ...ewRef.current }
          for (const k of KEYS) next[k] = 0.5 * next[k] + 0.5 * Math.abs((v[k] - BASE[k].mu) / BASE[k].sd)
          score = Math.max(...KEYS.map((k) => next[k]))
          estRul = Math.max(12, Math.round(2500 - score * 210))
        }
      } else {
        next = { ...ewRef.current }
        for (const k of KEYS) next[k] = 0.5 * next[k] + 0.5 * Math.abs((v[k] - BASE[k].mu) / BASE[k].sd)
        score = Math.max(...KEYS.map((k) => next[k]))
        estRul = Math.max(12, Math.round(2500 - score * 210))
      }

      const msgs: Log[] = []
      for (const k of KEYS) {
        const status = st(next[k])
        if (status !== last.current[k]) {
          msgs.push({ t: tick.current, text: `${BASE[k].label}: ${status === 'ok' ? 'back to normal' : status === 'warn' ? 'warning, drifting from baseline' : 'ALERT, strongly abnormal'}`, status })
          last.current[k] = status
        }
      }
      ewRef.current = next
      setEw(next)
      setRul(estRul)
      setData((d) => [...d.slice(-49), { t: tick.current, ...v, score }])
      if (msgs.length) setLog((l) => [...l.slice(-7), ...msgs])
    }, 600)
    return () => window.clearInterval(id)
  }, [running, backendOnline])

  const latest = data[data.length - 1]
  const statuses = Object.fromEntries(KEYS.map((k) => [k, st(ew[k])])) as Record<Key, Status>
  const partStatus: Partial<Record<PartId, Status>> = Object.fromEntries(KEYS.map((k) => [BASE[k].part, statuses[k]]))
  const sensors: Sensor[] = KEYS.map((k) => ({ id: BASE[k].part, label: BASE[k].label.split(' ')[0] === 'Turbine' ? 'Temp' : BASE[k].label.split(' ')[0], value: latest ? `${latest[k].toFixed(BASE[k].dp)} ${BASE[k].unit}` : '…', status: statuses[k] }))
  const score = latest?.score ?? 0
  const worst = KEYS.reduce((a, k) => (ew[k] > ew[a] ? k : a), 'temp' as Key)
  const overall: Status = st(score)
  const col = { ok: 'text-emerald-300', warn: 'text-amber-300', alert: 'text-red-400' }[overall]

  return (
    <>
      <PageHeader eyebrow="Digital twin concept" title="Digital Twin & AI Predictive Maintenance">A virtual engine mirrors simulated sensor data. An EWMA anomaly detector compares live readings with a learned baseline and recommends maintenance.</PageHeader>
      <Page>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Disclaimer>Educational demonstration with synthetic data and a statistical EWMA detector. It does not predict real engine failures.</Disclaimer>
          <span className="glass flex items-center gap-2 px-3 py-2 text-xs text-slate-300">
            <Server size={14} className={backendOnline ? 'text-emerald-400' : 'text-amber-400'} />
            Detector: <strong className="text-white">{backendOnline ? 'FastAPI (/api/twin/analyze)' : 'Local EWMA'}</strong>
          </span>
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            <div className="grid-bg glass h-[46vh] min-h-[320px] overflow-hidden">
              <EngineViewer className="h-full w-full" xray status={partStatus} sensors={sensors} focus={null} speed={1} />
            </div>
            <div className="glass flex flex-wrap gap-2 p-3">
              {SCENARIOS.map((s) => <button type="button" key={s.id} className="btn" aria-pressed={scn === s.id} onClick={() => choose(s.id)}>{s.label}</button>)}
              <button type="button" className="btn ml-auto" onClick={() => setRunning(!running)}>{running ? <Pause size={15} /> : <Play size={15} />}{running ? 'Pause' : 'Run'}</button>
              <button type="button" className="btn" onClick={reset}><RotateCcw size={15} />Reset</button>
            </div>
          </div>
          <div className="space-y-3">
            <div className="glass p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-white"><Brain className="text-cyan-400" size={18} />AI anomaly score</div>
                <span className="text-xs text-slate-400">Est. RUL: <strong className="text-cyan-300">{rul} cycles</strong></span>
              </div>
              <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full transition-all ${overall === 'ok' ? 'bg-emerald-400' : overall === 'warn' ? 'bg-amber-400' : 'bg-red-500'}`} style={{ width: `${Math.min(100, (score / 10) * 100)}%` }} /></div>
              <p className={`mt-1 text-sm font-semibold ${col}`}>{overall === 'ok' ? 'Normal operation' : overall === 'warn' ? 'Warning: abnormal pattern detected' : 'Alert: significant anomaly'} (score {score.toFixed(1)})</p>
            </div>
            <div className="glass p-4" aria-live="polite">
              <div className="flex items-center gap-2 font-bold text-white"><Wrench className="text-cyan-400" size={18} />Maintenance recommendation</div>
              <p className="mt-2 text-sm text-slate-200">{overall === 'ok' ? 'No action required. All sensors are within their learned normal range.' : `${BASE[worst].label}: ${ADVICE[worst]}`}</p>
            </div>
            <div className="glass p-4"><h3 className="mb-1 text-sm font-bold text-white">Event log</h3>
              <ul className="space-y-1 text-xs">{log.slice().reverse().map((l, i) => <li key={i} className={l.status === 'ok' ? 'text-slate-300' : l.status === 'warn' ? 'text-amber-300' : 'text-red-400'}>[t={l.t}] {l.text}</li>)}</ul></div>
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {KEYS.map((k) => (
            <div key={k} className="glass p-3">
              <h3 className="text-sm font-bold text-white">{BASE[k].label} <span className="font-normal text-slate-400">({BASE[k].unit})</span> <span className={`ml-2 text-xs ${statuses[k] === 'ok' ? 'text-emerald-300' : statuses[k] === 'warn' ? 'text-amber-300' : 'text-red-400'}`}>{statuses[k].toUpperCase()}</span></h3>
              <div className="h-40" role="img" aria-label={`${BASE[k].label} chart`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid stroke="#12263d" strokeDasharray="3 3" /><XAxis dataKey="t" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 10 }} domain={[BASE[k].mu - BASE[k].sd * 12, BASE[k].mu + BASE[k].sd * 20]} allowDataOverflow tickFormatter={(x: number) => x.toFixed(BASE[k].dp)} />
                    <ReferenceLine y={BASE[k].mu} stroke="#22d3ee" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey={k} stroke={statuses[k] === 'ok' ? '#4ade80' : statuses[k] === 'warn' ? '#fbbf24' : '#f87171'} dot={false} strokeWidth={2} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </Page>
    </>
  )
}
