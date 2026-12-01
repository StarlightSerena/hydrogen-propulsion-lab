import { useState } from 'react'
import { Search } from 'lucide-react'
import { FlowDiagram, Page, PageHeader } from '../components/ui'
import { GLOSSARY, TOPICS } from '../data/knowledge'

export default function Knowledge() {
  const [open, setOpen] = useState<string | null>(TOPICS[0].id)
  const [q, setQ] = useState('')
  const g = GLOSSARY.filter(([t, d]) => (t + d).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader eyebrow="Learn" title="Engineering Knowledge Centre">Short explanations with diagrams, plus a glossary of aerospace terminology.</PageHeader>
      <Page>
        <div className="grid gap-3 md:grid-cols-2">
          {TOPICS.map((t) => (
            <article key={t.id} className="glass overflow-hidden">
              <h2><button className="flex w-full items-center justify-between px-4 py-3 text-left font-bold text-white" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>{t.title}<span className="text-cyan-400">{open === t.id ? '−' : '+'}</span></button></h2>
              {open === t.id && (
                <div className="space-y-3 px-4 pb-4 text-sm text-slate-200">{t.text.map((p) => <p key={p}>{p}</p>)}<FlowDiagram items={t.diagram} /></div>
              )}
            </article>
          ))}
        </div>
        <section className="mt-10" aria-label="Glossary">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-extrabold text-white">Glossary</h2>
            <label className="glass flex items-center gap-2 px-3 py-2"><Search size={16} className="text-cyan-400" /><span className="sr-only">Search glossary</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms…" className="bg-transparent text-sm text-white outline-none placeholder:text-slate-500" /></label></div>
          <dl className="mt-4 grid gap-2 md:grid-cols-2">
            {g.map(([t, d]) => <div key={t} className="glass p-3"><dt className="font-bold text-cyan-300">{t}</dt><dd className="text-sm text-slate-300">{d}</dd></div>)}
            {g.length === 0 && <p className="text-slate-400">No matching terms.</p>}
          </dl>
        </section>
      </Page>
    </>
  )
}
