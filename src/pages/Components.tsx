import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import EngineViewer from '../components/EngineViewer'
import ComponentInfo from '../components/ComponentInfo'
import { Page, PageHeader } from '../components/ui'
import { COMPONENT_GROUPS, PARTS } from '../data/components'
import type { PartId } from '../types/engine'

export default function Components() {
  const [i, setI] = useState(0)
  const [sub, setSub] = useState(0)
  const g = COMPONENT_GROUPS[i]
  const go = (n: number) => { setI((n + COMPONENT_GROUPS.length) % COMPONENT_GROUPS.length); setSub(0) }
  const partId: PartId = g.parts[Math.min(sub, g.parts.length - 1)]
  return (
    <>
      <PageHeader eyebrow="Component library" title="Engine Components">Choose a component to preview it in 3D and read how it works, what it is made of and what engineers still have to solve.</PageHeader>
      <Page>
        <div className="scroll-x mb-4 flex gap-2 pb-1" role="tablist" aria-label="Components">
          {COMPONENT_GROUPS.map((c, k) => (
            <button key={c.id} role="tab" aria-selected={i === k} className="btn !whitespace-nowrap" aria-pressed={i === k} onClick={() => go(k)}>{c.name}</button>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="space-y-3">
            <div className="grid-bg glass h-[48vh] min-h-[320px] overflow-hidden">
              <EngineViewer className="h-full w-full" isolate={g.parts} focus={g.parts} showLabels highlight={g.parts} selected={partId} interactive={false} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <button className="btn" onClick={() => go(i - 1)}><ChevronLeft size={16} />Previous</button>
              {g.parts.length > 1 && (
                <div className="flex gap-2">{g.parts.map((p, k) => <button key={p} className="btn !text-xs" aria-pressed={sub === k} onClick={() => setSub(k)}>{PARTS[p].name}</button>)}</div>
              )}
              <button className="btn" onClick={() => go(i + 1)}>Next<ChevronRight size={16} /></button>
            </div>
            <p className="text-sm text-slate-400">{g.blurb}. Showing: {g.name}{g.parts.length > 1 ? ' (all stages shown; details below follow the selected stage)' : ''}.</p>
          </div>
          <ComponentInfo id={partId} />
        </div>
      </Page>
    </>
  )
}
