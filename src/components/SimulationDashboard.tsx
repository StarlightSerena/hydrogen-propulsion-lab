import { Pause, Play, RotateCcw, Server } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useSimulation, type Sample } from '../hooks/useSimulation'
import type { Status } from '../types/engine'
import { FLIGHT_PRESETS, H2_STOICH_FAR } from '../utils/calculations'
import { Disclaimer } from './ui'

interface LineDef { key: keyof Sample; name: string; color: string; axis?: 'left' | 'right' }

function ChartCard({ title, data, lines, unit }: { title: string; data: Sample[]; lines: LineDef[]; unit: string }) {
  const dual = lines.some((l) => l.axis === 'right')
  return (
    <div className="glass p-3">
      <h3 className="mb-1 text-sm font-bold text-white">{title} <span className="font-normal text-slate-400">({unit})</span></h3>
      <div className="h-52" role="img" aria-label={`${title} live chart`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: dual ? 5 : 10, left: -8, bottom: 0 }}>
            <CartesianGrid stroke="#12263d" strokeDasharray="3 3" />
            <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
            <YAxis yAxisId="left" stroke="#64748b" tick={{ fontSize: 10 }} domain={['auto', 'auto']} tickFormatter={(v: number) => (Math.abs(v) >= 100 ? Math.round(v).toString() : v.toFixed(1))} />
            {dual && <YAxis yAxisId="right" orientation="right" stroke="#64748b" tick={{ fontSize: 10 }} domain={['auto', 'auto']} tickFormatter={(v: number) => v.toFixed(2)} />}
            <Tooltip contentStyle={{ background: '#0b1630', border: '1px solid #155e75', fontSize: 12 }} formatter={(v) => Number(v).toFixed(2)} />
            {lines.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
            {lines.map((l) => <Line key={l.key} yAxisId={l.axis ?? 'left'} type="monotone" dataKey={l.key} name={l.name} stroke={l.color} dot={false} strokeWidth={2} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

const dot: Record<Status, string> = { ok: 'bg-emerald-400', warn: 'bg-amber-400', alert: 'bg-red-500' }

function Slider({ label, value, min, max, step, onChange, hint }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; hint: string }) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between font-semibold text-slate-200"><span>{label}</span><span className="text-cyan-300">{hint}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export default function SimulationDashboard() {
  const s = useSimulation()
  const l = s.latest
  const statuses: { name: string; status: Status; note: string }[] = [
    { name: 'Fan / LPC', status: l.n1Pct > 100 ? 'warn' : 'ok', note: `N1 ${l.n1Pct.toFixed(1)}% · BPR ${l.bpr.toFixed(1)}` },
    { name: 'Compressor', status: l.surgeMargin < 10 ? 'alert' : l.surgeMargin < 15 || l.pr > 36 ? 'warn' : 'ok', note: l.surgeMargin < 15 ? `Low surge margin (${l.surgeMargin.toFixed(1)}%)` : `OPR ${l.pr.toFixed(1)} : 1 · SM ${l.surgeMargin.toFixed(1)}%` },
    { name: 'Combustor', status: s.inputs.phi < 0.15 ? 'warn' : l.t4 > 1920 ? 'alert' : l.t4 > 1750 ? 'warn' : 'ok', note: s.inputs.phi < 0.15 ? 'Lean: flame stability margin low' : l.t4 > 1750 ? 'High T4, rising thermal NOx' : 'Stable lean H₂ burn' },
    { name: 'Turbine', status: l.t5 > 1180 ? 'alert' : l.t5 > 1060 ? 'warn' : 'ok', note: `HPT exit ${l.t45.toFixed(0)} K · LPT exit ${l.t5.toFixed(0)} K` },
    { name: 'Thermal HX', status: l.h2TempK < 180 ? 'warn' : 'ok', note: `H₂ warmed to ${l.h2TempK.toFixed(0)} K (${l.hxPowerKw.toFixed(0)} kW)` },
    { name: 'Nozzle', status: 'ok', note: l.nozzleChoked ? 'Choked flow (NPR > crit)' : 'Unchoked subsonic' },
  ]
  const cards: [string, string, string][] = [
    ['Net thrust (total)', l.thrust.toFixed(1), `kN (byp ${l.bypassThrust.toFixed(1)})`],
    ['TSFC (H₂)', l.tsfc.toFixed(2), 'g/(kN·s)'],
    ['HP / LP spools', `${l.n2Pct.toFixed(0)} / ${l.n1Pct.toFixed(0)}`, '% (N2/N1)'],
    ['Overall PR (OPR)', l.pr.toFixed(1), `: 1 (P3 ${l.p3.toFixed(1)} bar)`],
    ['Combustor T4', l.t4.toFixed(0), 'K'],
    ['Turbine exit T5', l.t5.toFixed(0), 'K'],
    ['H₂ fuel / H₂O out', l.fuel.toFixed(2), `kg/s (${l.h2o.toFixed(1)} H₂O)`],
    ['Thermal / Prop eff.', `${l.etaThermal.toFixed(0)} / ${l.etaPropulsive.toFixed(0)}`, `% (overall ${l.etaOverall.toFixed(1)}%)`],
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Disclaimer>Multi-station two-spool Brayton cycle model (ISA atmosphere, variable cₚ(T), shaft work matching). Conceptual educational solver — NOT certified manufacturer data.</Disclaimer>
        <div className="glass flex items-center gap-2 px-3 py-2 text-xs">
          <Server size={14} className={s.backendOnline ? 'text-emerald-400' : 'text-amber-400'} />
          <span className="text-slate-300">Solver: <strong className="text-white">{s.solverTag}</strong></span>
          {s.backendOnline && (
            <button type="button" className="btn !px-2 !py-0.5 !text-[11px]" onClick={() => s.setSolverMode(s.solverMode === 'auto' ? 'local' : 'auto')}>
              {s.solverMode === 'auto' ? 'Switch to local' : 'Use FastAPI'}
            </button>
          )}
        </div>
      </div>

      {/* Flight Envelope Presets */}
      <div className="glass flex flex-wrap items-center gap-2 p-3">
        <span className="eyebrow !text-[10px]">Flight presets</span>
        {FLIGHT_PRESETS.map((p) => (
          <button key={p.id} type="button" className="btn !px-2.5 !py-1 !text-xs" onClick={() => s.setInputs(p.inputs)} title={p.description}>
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <div className="glass space-y-3.5 p-4">
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={() => s.setRunning(!s.running)}>{s.running ? <Pause size={15} /> : <Play size={15} />}{s.running ? 'Stop' : 'Start'}</button>
              <button type="button" className="btn" onClick={s.reset}><RotateCcw size={15} />Reset</button>
            </div>
            <div className="flex items-center gap-2"><span className="eyebrow !text-[10px]">Sim speed</span>
              {[0.5, 1, 2, 4].map((v) => <button key={v} type="button" className="btn !px-2.5 !py-1 !text-xs" aria-pressed={s.speed === v} onClick={() => s.setSpeed(v)}>{v}x</button>)}
            </div>
            <Slider label="Throttle" value={s.inputs.throttle} min={0} max={100} step={1} hint={`${s.inputs.throttle}%`} onChange={(v) => s.setInputs({ ...s.inputs, throttle: v })} />
            <Slider label="Airflow schedule (IGV)" value={s.inputs.airflow} min={0} max={100} step={1} hint={`${s.inputs.airflow}%`} onChange={(v) => s.setInputs({ ...s.inputs, airflow: v })} />
            <Slider label="Equivalence ratio φ" value={s.inputs.phi} min={0.1} max={0.6} step={0.01} hint={`φ = ${s.inputs.phi.toFixed(2)}`} onChange={(v) => s.setInputs({ ...s.inputs, phi: v })} />
            <Slider label="Altitude (ISA)" value={s.inputs.altitude} min={0} max={14000} step={500} hint={`${(s.inputs.altitude / 1000).toFixed(1)} km`} onChange={(v) => s.setInputs({ ...s.inputs, altitude: v })} />
            <Slider label="Flight Mach" value={s.inputs.mach} min={0} max={0.88} step={0.02} hint={`M ${s.inputs.mach.toFixed(2)}`} onChange={(v) => s.setInputs({ ...s.inputs, mach: v })} />
            <Slider label="ISA ΔT offset" value={s.inputs.isaOffset} min={-15} max={25} step={1} hint={`${s.inputs.isaOffset >= 0 ? '+' : ''}${s.inputs.isaOffset} K`} onChange={(v) => s.setInputs({ ...s.inputs, isaOffset: v })} />
            <p className="text-xs text-slate-400">Stoichiometric H₂–air ratio = {H2_STOICH_FAR} (LHV 120 MJ/kg). Exhaust heat exchanger warms cryogenic LH₂ from 20 K before injection.</p>
          </div>

          <div className="glass p-4">
            <h3 className="mb-2 text-sm font-bold text-white">Component &amp; cycle status</h3>
            <ul className="space-y-1.5 text-xs">
              {statuses.map((c) => (
                <li key={c.name} className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot[c.status]}`} aria-hidden />
                  <span className="w-24 shrink-0 font-semibold text-white">{c.name}</span>
                  <span className="text-slate-300">{c.note}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-400">
              Relative Zeldovich NOx index: <strong className="text-orange-300">{l.nox.toFixed(2)}</strong> · Core/Bypass flow: <strong className="text-cyan-300">{l.airflow.toFixed(1)} / {l.bypassAirflow.toFixed(0)} kg/s</strong>
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {cards.map(([k, v, u]) => (
              <div key={k} className="glass p-3"><div className="text-[11px] text-slate-400">{k}</div><div className="text-lg font-extrabold text-cyan-300">{v} <span className="text-[11px] font-semibold text-slate-400">{u}</span></div></div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Spool speeds & surge margin" unit="RPM · %" data={s.history} lines={[{ key: 'rpm', name: 'N2 HP RPM', color: '#22d3ee' }, { key: 'n1Rpm', name: 'N1 Fan RPM', color: '#60a5fa' }, { key: 'surgeMargin', name: 'Surge margin %', color: '#4ade80', axis: 'right' }]} />
            <ChartCard title="Cycle station temperatures" unit="K" data={s.history} lines={[{ key: 't3', name: 'T3 HPC exit', color: '#38bdf8' }, { key: 't4', name: 'T4 Combustor', color: '#fb923c' }, { key: 't45', name: 'T45 HPT exit', color: '#facc15' }, { key: 't5', name: 'T5 LPT exit', color: '#f87171' }]} />
            <ChartCard title="Core/Bypass thrust & TSFC" unit="kN · g/(kN·s)" data={s.history} lines={[{ key: 'thrust', name: 'Total thrust', color: '#4ade80' }, { key: 'bypassThrust', name: 'Bypass thrust', color: '#22d3ee' }, { key: 'tsfc', name: 'TSFC', color: '#a78bfa', axis: 'right' }]} />
            <div className="glass p-3">
              <h3 className="mb-1 text-sm font-bold text-white">Station Brayton profile <span className="font-normal text-slate-400">(T [K] &amp; P [bar] across stations 0 → 9)</span></h3>
              <div className="h-52" role="img" aria-label="Station temperature and pressure bar chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={l.stations} margin={{ top: 5, right: 5, left: -8, bottom: 0 }}>
                    <CartesianGrid stroke="#12263d" strokeDasharray="3 3" />
                    <XAxis dataKey="station" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="left" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="right" orientation="right" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ background: '#0b1630', border: '1px solid #155e75', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="tempK" name="Total Temp (K)" fill="#fb923c" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar yAxisId="right" dataKey="pressBar" name="Total Press (bar)" fill="#22d3ee" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="glass overflow-x-auto p-3">
            <h3 className="mb-2 text-sm font-bold text-white">Live station table</h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-cyan-400/20 text-slate-400">
                  <th className="py-1.5 pr-3">Station</th>
                  <th className="py-1.5 pr-3">Location</th>
                  <th className="py-1.5 pr-3">Total Temp (K)</th>
                  <th className="py-1.5">Total Pressure (bar)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-400/10 text-slate-200">
                {l.stations.map((st) => (
                  <tr key={st.station}>
                    <td className="py-1.5 pr-3 font-bold text-cyan-300">St. {st.station}</td>
                    <td className="py-1.5 pr-3">{st.name}</td>
                    <td className="py-1.5 pr-3">{st.tempK.toFixed(1)} K</td>
                    <td className="py-1.5">{st.pressBar.toFixed(3)} bar</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
