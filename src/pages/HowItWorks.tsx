import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Tag, AlertTriangle, ArrowLeft, ArrowRight } from 'lucide-react'
import EngineViewer from '../components/EngineViewer'
import { Page, PageHeader } from '../components/ui'
import { SEQUENCE, STEPS } from '../data/steps'
import { useEngineAnimation } from '../hooks/useEngineAnimation'

function Visual({ kind }: { kind: 'tank' | 'combustion' | 'newton' }) {
  if (kind === 'tank') {
    const rows = [['Storage state', 'Liquid hydrogen'], ['Boiling point (1 atm)', '≈ −253 °C'], ['Insulation', 'Vacuum + multilayer'], ['Monitoring', 'Temperature & pressure sensors'], ['Pressure control', 'Vent / recirculate boil-off']]
    return (
      <div className="glass p-3 text-sm"><h4 className="eyebrow !text-[10px]">Tank monitor (descriptive)</h4>
        <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1">{rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-400">{k}</dt><dd className="font-semibold text-cyan-200">{v}</dd></div>)}</dl></div>
    )
  }
  if (kind === 'combustion') {
    return (
      <div className="glass p-3 text-sm"><h4 className="eyebrow !text-[10px]">Combustion zone</h4>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded bg-sky-500/20 px-2 py-1 text-sky-200">H₂ injection</span><span>+</span>
          <span className="rounded bg-cyan-500/20 px-2 py-1 text-cyan-100">Compressed air</span><span>→</span>
          <span className="rounded bg-orange-500/25 px-2 py-1 text-orange-200">Flame</span><span>→</span>
          <span className="rounded bg-red-500/25 px-2 py-1 text-red-200">Hot gas</span>
        </div></div>
    )
  }
  return (
    <div className="glass p-3 text-sm"><h4 className="eyebrow !text-[10px]">Newton’s third law</h4>
      <div className="mt-2 space-y-2 text-xs font-semibold">
        <div className="flex items-center gap-2 text-orange-300"><ArrowLeft size={18} /> Action: exhaust gases move backwards</div>
        <div className="flex items-center gap-2 text-cyan-300"><ArrowRight size={18} /> Reaction: aircraft is pushed forwards</div>
      </div></div>
  )
}

export default function HowItWorks() {
  const a = useEngineAnimation(STEPS.length)
  const [labels, setLabels] = useState(true)
  const step = STEPS[a.step]
  const sub = a.step === STEPS.length - 1 ? SEQUENCE[Math.min(SEQUENCE.length - 1, Math.floor(a.progress * SEQUENCE.length))] : null
  const highlight = sub ? sub.parts : step.parts
  const running = !a.started || a.playing

  return (
    <>
      <PageHeader eyebrow="Step-by-step simulation" title="How Hydrogen Propulsion Works">
        Press <strong>Play</strong> to watch the full sequence from hydrogen storage to thrust, or step through each stage yourself.
      </PageHeader>
      <Page>
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <div className="grid-bg glass h-[50vh] min-h-[340px] overflow-hidden lg:h-[60vh]">
              <EngineViewer className="h-full w-full" xray highlight={highlight.length ? highlight : null} flow={step.flow} focus={step.focus}
                showLabels={labels} labelIds={highlight.length ? highlight : undefined} speed={a.speed} running={running} interactive={false} />
            </div>
            <div className="glass space-y-3 p-3">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(((a.step + a.progress) / STEPS.length) * 100)} aria-label="Sequence progress">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{ width: `${((a.step + a.progress) / STEPS.length) * 100}%` }} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button className="btn" onClick={a.prev} disabled={a.step === 0} aria-label="Previous stage"><ChevronLeft size={16} /></button>
                {a.playing ? <button className="btn btn-primary" onClick={a.pause}><Pause size={15} />Pause</button> : <button className="btn btn-primary" onClick={a.play}><Play size={15} />Play</button>}
                <button className="btn" onClick={a.restart}><RotateCcw size={15} />Restart</button>
                <button className="btn" onClick={a.next} disabled={a.step === STEPS.length - 1} aria-label="Next stage"><ChevronRight size={16} /></button>
                <span className="mx-1 text-slate-600">|</span>
                {[0.5, 1, 2].map((s) => <button key={s} className="btn !px-2.5 !py-1 !text-xs" aria-pressed={a.speed === s} onClick={() => a.setSpeed(s)}>{s}x</button>)}
                <button className="btn ml-auto" aria-pressed={labels} onClick={() => setLabels(!labels)}><Tag size={15} />Labels</button>
              </div>
              <ol className="scroll-x flex gap-1.5 pb-1" aria-label="Stages">
                {STEPS.map((s, i) => (
                  <li key={s.id}><button className="btn !whitespace-nowrap !px-2.5 !py-1 !text-xs" aria-pressed={a.step === i} aria-current={a.step === i ? 'step' : undefined} onClick={() => a.goTo(i)}>{s.id}. {s.short}</button></li>
                ))}
              </ol>
            </div>
          </div>
          <article className="glass space-y-3 p-5" aria-live="polite">
            <p className="eyebrow">Step {step.id} of {STEPS.length}</p>
            <h2 className="text-2xl font-extrabold text-white">{step.title}</h2>
            {step.body.map((t) => <p key={t} className="text-slate-200">{t}</p>)}
            {sub && <p className="rounded-xl border border-cyan-400/40 bg-cyan-400/10 p-3 text-sm"><strong className="text-cyan-300">{sub.label}: </strong>{sub.text}</p>}
            {step.equation && <div className="rounded-xl bg-slate-950/70 p-4 text-center text-xl font-bold tracking-wide text-orange-300">{step.equation}</div>}
            {step.callout && <div className="flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100"><AlertTriangle className="mt-0.5 shrink-0 text-amber-400" size={18} />{step.callout.text}</div>}
            {step.visual && <Visual kind={step.visual} />}
            <ul className="flex flex-wrap gap-1.5">{step.facts.map((f) => <li key={f} className="rounded-full border border-cyan-400/25 bg-cyan-400/5 px-2.5 py-1 text-xs text-cyan-100">{f}</li>)}</ul>
          </article>
        </div>
      </Page>
    </>
  )
}
