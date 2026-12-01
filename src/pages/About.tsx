import { Disclaimer, Page, PageHeader } from '../components/ui'

const STACK = [
  'React 18 + Vite + TypeScript (strict)',
  'Tailwind CSS 4',
  'Three.js (Procedural + GLTFLoader / GLTFExporter), React Three Fiber, Drei',
  'Framer Motion, GSAP, Recharts, Lucide React',
  'Optional FastAPI + Pydantic backend (with seamless browser fallback)',
]
const FEATURES = [
  'Procedural 3D turbofan + GLTF/GLB model loader, built-in sample .glb and .glb export',
  'Exterior, cutaway (clipping plane), exploded, component and flow views',
  'Instanced particle systems for air, hot gas, exhaust and hydrogen',
  'Eight-step propulsion walkthrough with play, pause, speed and labels',
  'Multi-station two-spool Brayton-cycle simulator (ISA atmosphere, variable cₚ, surge margin, TSFC)',
  'Digital-twin EWMA anomaly detector, comparison, roadmap, knowledge centre and 15-question quiz',
]

export default function About() {
  return (
    <>
      <PageHeader eyebrow="About" title="About the Project">Hydrogen Propulsion Lab is an educational aerospace visualisation that explains how a conceptual hydrogen-burning turbofan could work.</PageHeader>
      <Page>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="glass p-5"><h2 className="font-bold text-white">What this is, and is not</h2>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-slate-200">
              <li>A teaching model built on publicly understood gas-turbine principles.</li>
              <li>Inspired by publicly discussed hydrogen-propulsion research directions, including work by Pratt &amp; Whitney and RTX.</li>
              <li>Not a Pratt &amp; Whitney or RTX design, and not a certified or operational engine.</li>
              <li>Every simulation value is illustrative; none are real specifications or limits.</li>
            </ul></section>
          <section className="glass p-5"><h2 className="font-bold text-white">How accuracy is handled</h2>
            <p className="mt-2 text-sm text-slate-200">Each component is tagged as <span className="chip chip-established">established</span>, <span className="chip chip-adapted">adapted</span> or <span className="chip chip-experimental">experimental</span>. The roadmap labels each item as a research direction, a stated goal or a projection. Hydrogen is never presented as automatically zero-emission across its lifecycle.</p></section>
          <section className="glass p-5"><h2 className="font-bold text-white">Technology</h2><ul className="mt-2 list-inside list-disc text-sm text-slate-200">{STACK.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-3 text-sm text-slate-400">Runs completely in the browser with local fallback, or pairs with the FastAPI backend for server-side cycle solving, anomaly scoring, and GLTF model hosting.</p></section>
          <section className="glass p-5"><h2 className="font-bold text-white">Features</h2><ul className="mt-2 list-inside list-disc text-sm text-slate-200">{FEATURES.map((s) => <li key={s}>{s}</li>)}</ul></section>
        </div>
        <section className="glass mt-4 p-5"><h2 className="font-bold text-white">Run locally</h2>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-sm text-cyan-200">npm install{'\n'}npm run dev{'\n\n'}# Optional FastAPI backend{'\n'}backend\.venv\Scripts\python -m uvicorn main:app --app-dir backend --port 8000</pre></section>
        <div className="mt-4"><Disclaimer>For education only. Do not use any figure on this site for engineering, safety or certification decisions.</Disclaimer></div>
      </Page>
    </>
  )
}
