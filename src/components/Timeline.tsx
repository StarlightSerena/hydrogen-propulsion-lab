import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ERAS, KIND_LABEL, type Kind } from '../data/roadmap'
import { FlowDiagram } from './ui'

const KIND_COLOR: Record<Kind, string> = { research: '#38bdf8', goal: '#fbbf24', projection: '#c084fc' }

export default function Timeline() {
  const [i, setI] = useState(0)
  const era = ERAS[i]
  return (
    <section aria-label="Technology timeline">
      <div className="scroll-x -mx-1 flex gap-3 px-1 pb-3" role="tablist" aria-label="Eras">
        {ERAS.map((e, idx) => (
          <button key={e.id} role="tab" aria-selected={i === idx} onClick={() => setI(idx)}
            className={`glass min-w-[200px] flex-1 p-4 text-left transition-all ${i === idx ? '!border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,.25)]' : 'opacity-70 hover:opacity-100'}`}>
            <div className="text-2xl font-extrabold text-cyan-300">{e.years}</div>
            <div className="text-sm font-semibold text-white">{e.title}</div>
          </button>
        ))}
      </div>
      <div className="relative my-2 h-1 rounded-full bg-slate-800" aria-hidden>
        <motion.div className="h-1 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" animate={{ width: `${((i + 1) / ERAS.length) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={era.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} role="tabpanel">
          <p className="mb-3 mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3 text-sm text-slate-200"><strong className="text-cyan-300">Current status: </strong>{era.status}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {era.milestones.map((m, k) => (
              <motion.article key={m.title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.07 }} className="glass p-4">
                <span className="chip" style={{ color: KIND_COLOR[m.kind], borderColor: KIND_COLOR[m.kind] + '77' }}>{KIND_LABEL[m.kind]}</span>
                <h3 className="mt-2 font-bold text-white">{m.title}</h3>
                <p className="mb-3 mt-1 text-sm text-slate-300">{m.text}</p>
                <FlowDiagram items={m.diagram} accent={KIND_COLOR[m.kind]} />
              </motion.article>
            ))}
          </div>
          <div className="glass mt-4 p-4">
            <h3 className="font-bold text-amber-300">Development challenges in this period</h3>
            <ul className="mt-2 list-inside list-disc text-sm text-slate-200">{era.challenges.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  )
}
