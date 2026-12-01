import Timeline from '../components/Timeline'
import { Disclaimer, Page, PageHeader } from '../components/ui'
import { UNSOLVED } from '../data/roadmap'

export default function Roadmap() {
  return (
    <>
      <PageHeader eyebrow="2027 → 2050" title="Future of Aerospace">An interactive timeline of publicly discussed research directions. Each card is labelled as a research direction, a stated goal or a projection; none is a confirmed commercial product.</PageHeader>
      <Page>
        <Timeline />
        <div className="mt-4"><Disclaimer>No hydrogen-combustion aircraft engine is in commercial service today. Dates are indicative and could change with technical, regulatory and economic developments.</Disclaimer></div>
        <section className="mt-10" aria-label="What engineers still need to solve">
          <h2 className="text-2xl font-extrabold tracking-tight text-white">WHAT ENGINEERS STILL NEED TO SOLVE</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {UNSOLVED.map((u, k) => (
              <article key={u.title} className="glass p-4"><span className="text-xs font-bold text-cyan-400">{String(k + 1).padStart(2, '0')}</span><h3 className="font-bold text-white">{u.title}</h3><p className="mt-1 text-sm text-slate-300">{u.text}</p></article>
            ))}
          </div>
        </section>
      </Page>
    </>
  )
}
