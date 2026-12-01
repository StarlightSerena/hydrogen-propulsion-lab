import { X } from 'lucide-react'
import { PARTS } from '../data/components'
import type { PartId } from '../types/engine'
import { FlowDiagram, MaturityChip } from './ui'

export default function ComponentInfo({ id, onClose }: { id: PartId; onClose?: () => void }) {
  const p = PARTS[id]
  const rows: [string, string][] = [['Purpose', p.purpose], ['How it works', p.how], ['Materials & construction', p.materials], ['Importance in propulsion', p.importance]]
  return (
    <article className="glass p-4" aria-live="polite">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-white">{p.name}</h3>
          <div className="mt-1"><MaturityChip m={p.maturity} /></div>
        </div>
        {onClose && <button className="btn !p-1.5" onClick={onClose} aria-label="Close component panel"><X size={16} /></button>}
      </div>
      <dl className="mt-3 space-y-2.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k}><dt className="eyebrow !text-[10px]">{k}</dt><dd className="text-slate-200">{v}</dd></div>
        ))}
        <div>
          <dt className="eyebrow !text-[10px]">Engineering challenges</dt>
          <dd><ul className="list-inside list-disc text-slate-200">{p.challenges.map((c) => <li key={c}>{c}</li>)}</ul></dd>
        </div>
        <div><dt className="eyebrow !mb-1 !text-[10px]">Diagram</dt><dd><FlowDiagram items={p.diagram} /></dd></div>
      </dl>
    </article>
  )
}
