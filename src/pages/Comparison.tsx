import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { COMPARE, ENERGY, LIFECYCLE } from '../data/comparison'
import { Disclaimer, Page, PageHeader } from '../components/ui'

export default function Comparison() {
  const [i, setI] = useState(0)
  const [m, setM] = useState(0)
  const row = COMPARE[i]
  return (
    <>
      <PageHeader eyebrow="Side by side" title="Hydrogen vs Conventional Fuel">Compare a kerosene-fuelled turbofan with a hydrogen combustion turbofan concept across twelve categories.</PageHeader>
      <Page>
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <ul className="glass flex gap-1 overflow-x-auto p-2 lg:flex-col lg:overflow-visible" aria-label="Comparison categories">
            {COMPARE.map((r, k) => (
              <li key={r.key}><button className="btn w-full !justify-start !whitespace-nowrap" aria-pressed={i === k} onClick={() => setI(k)}>{k + 1}. {r.key}</button></li>
            ))}
          </ul>
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2" aria-live="polite">
              <article className="glass p-5"><span className="chip chip-adapted">Conventional</span><h2 className="mt-2 text-lg font-bold text-white">Kerosene turbofan</h2><h3 className="eyebrow mt-3 !text-[10px]">{row.key}</h3><p className="mt-1 text-slate-200">{row.kerosene}</p></article>
              <article className="glass p-5 !border-cyan-400/50"><span className="chip chip-experimental">Concept</span><h2 className="mt-2 text-lg font-bold text-white">Hydrogen combustion turbofan</h2><h3 className="eyebrow mt-3 !text-[10px]">{row.key}</h3><p className="mt-1 text-slate-200">{row.hydrogen}</p></article>
            </div>
            <div className="glass p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-white">Energy content (approximate, commonly cited)</h3>
                <div className="flex gap-2">{ENERGY.map((e, k) => <button key={e.metric} className="btn !text-xs" aria-pressed={m === k} onClick={() => setM(k)}>{k === 0 ? 'Per kilogram' : 'Per litre'}</button>)}</div>
              </div>
              <div className="h-60" role="img" aria-label="Bar chart comparing energy content of kerosene and liquid hydrogen">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[ENERGY[m]]} margin={{ left: -10 }}>
                    <CartesianGrid stroke="#12263d" strokeDasharray="3 3" /><XAxis dataKey="metric" stroke="#94a3b8" tick={{ fontSize: 12 }} /><YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#0b1630', border: '1px solid #155e75' }} /><Legend />
                    <Bar dataKey="Kerosene" fill="#fb923c" radius={[6, 6, 0, 0]} /><Bar dataKey="Liquid hydrogen" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-2 text-xs text-slate-400">Hydrogen carries about 2.8× the energy per kilogram, but liquid hydrogen carries only about a quarter of the energy per litre, which is why tank volume dominates aircraft design.</p>
            </div>
          </div>
        </div>
        <section className="glass mt-6 p-5" aria-label="Lifecycle emissions">
          <h2 className="text-lg font-bold text-white">Is hydrogen aviation zero-emission?</h2>
          <p className="mt-1 text-sm text-slate-300">Not automatically. There is no CO₂ from the fuel at the point of combustion, but the overall climate benefit depends on how hydrogen is <strong>produced, stored, transported</strong> and <strong>used in the aircraft</strong>, including NOx and water-vapour effects.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">{LIFECYCLE.map((l) => <div key={l.name} className="rounded-xl border border-cyan-400/15 bg-slate-950/40 p-3"><h3 className="font-semibold text-cyan-200">{l.name}</h3><p className="text-sm text-slate-300">{l.text}</p></div>)}</div>
          <div className="mt-3"><Disclaimer>Colour names are common industry shorthand. Figures shown are rounded, approximate textbook values for explanation, not performance claims about any specific engine.</Disclaimer></div>
        </section>
      </Page>
    </>
  )
}
