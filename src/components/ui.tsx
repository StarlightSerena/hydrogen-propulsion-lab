import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Maturity } from '../types/engine'

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="mx-auto max-w-7xl px-4 pb-6 pt-24 sm:px-6">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-3xl text-slate-300">{children}</div>}
    </header>
  )
}

export const Page = ({ children }: { children: ReactNode }) => <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">{children}</div>

export function MaturityChip({ m }: { m: Maturity }) {
  const label = m === 'established' ? 'Established principle' : m === 'adapted' ? 'Adapted technology' : 'Experimental / future'
  return <span className={`chip chip-${m}`}>{label}</span>
}

/** Simple horizontal flow diagram built from a list of labels. */
export function FlowDiagram({ items, accent = '#22d3ee' }: { items: string[]; accent?: string }) {
  return (
    <ol className="flex flex-wrap items-center gap-1.5" aria-label="Process diagram">
      {items.map((it, i) => (
        <li key={it + i} className="flex items-center gap-1.5">
          <span className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold text-slate-100" style={{ borderColor: accent + '66', background: accent + '14' }}>{it}</span>
          {i < items.length - 1 && <ChevronRight size={14} style={{ color: accent }} aria-hidden />}
        </li>
      ))}
    </ol>
  )
}

export function Disclaimer({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">{children}</p>
}
