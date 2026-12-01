import { ArrowRight, BookOpen, Cpu, Flame, GitCompare, Layers, LineChart, Rocket } from 'lucide-react'
import { motion } from 'framer-motion'
import EngineViewer from '../components/EngineViewer'
import { navigate } from '../hooks/useHashRoute'

const STATUS: [string, string][] = [
  ['Propulsion technology', 'Hydrogen combustion concept'], ['Fuel', 'Hydrogen'], ['Engine type', 'Gas turbine'],
  ['Visualization', 'Educational simulation'], ['Development stage', 'Conceptual'],
]
const CARDS = [
  { to: '/explorer', icon: Layers, title: '3D Engine Explorer', text: 'Rotate, cut away, explode and inspect every component.' },
  { to: '/how-it-works', icon: Flame, title: 'How It Works', text: 'Follow hydrogen from tank to thrust in eight steps.' },
  { to: '/comparison', icon: GitCompare, title: 'Hydrogen vs Kerosene', text: 'Compare twelve engineering categories honestly.' },
  { to: '/simulator', icon: LineChart, title: 'Engineering Simulator', text: 'Live illustrative charts you can steer.' },
  { to: '/roadmap', icon: Rocket, title: 'Future Roadmap', text: '2027–2050 research directions and open problems.' },
  { to: '/digital-twin', icon: Cpu, title: 'Digital Twin & AI', text: 'Sensor monitoring and anomaly detection demo.' },
  { to: '/knowledge', icon: BookOpen, title: 'Knowledge Centre', text: 'Guides, glossary and a 15-question quiz.' },
]

export default function Home() {
  return (
    <div>
      <section className="grid-bg grid-anim relative flex min-h-screen flex-col justify-center overflow-hidden pt-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,rgba(14,116,144,.28),transparent_60%)]" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_1.25fr]">
          <div className="z-10">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow">Explore the future of sustainable aircraft engines</motion.p>
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-3 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl xl:text-6xl">
              THE NEXT GENERATION OF <span className="bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent">AIRCRAFT PROPULSION</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="mt-4 max-w-xl text-lg text-slate-300">
              Discover how hydrogen-powered propulsion could transform the future of aviation.
            </motion.p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-primary" onClick={() => navigate('/explorer')}>Explore 3D Engine <ArrowRight size={16} /></button>
              <button className="btn" onClick={() => navigate('/how-it-works')}>How It Works</button>
              <button className="btn" onClick={() => navigate('/roadmap')}>Explore Technology</button>
            </div>
            <dl className="glass mt-8 max-w-md divide-y divide-cyan-400/10 text-sm" aria-label="Technical status">
              {STATUS.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2"><dt className="text-slate-400">{k}</dt><dd className="font-semibold text-cyan-200">{v}</dd></div>
              ))}
            </dl>
          </div>
          <div className="h-[46vh] min-h-[320px] lg:h-[70vh]">
            <EngineViewer className="h-full w-full" autoRotate zoom={false} showLabels labelIds={['fan', 'combustor', 'hpt', 'nozzle', 'tank']} />
          </div>
        </div>
        <p className="relative mx-auto mt-4 max-w-7xl px-4 text-xs text-slate-500 sm:px-6">Drag the engine to rotate it. Conceptual model for education only.</p>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-extrabold text-white">Explore the laboratory</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map(({ to, icon: Icon, title, text }) => (
            <a key={to} href={`#${to}`} className="glass group p-5 transition-all hover:-translate-y-1 hover:border-cyan-400">
              <Icon className="text-cyan-400" />
              <h3 className="mt-3 font-bold text-white">{title}</h3>
              <p className="mt-1 text-sm text-slate-300">{text}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-300">Open <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" /></span>
            </a>
          ))}
        </div>
        <p className="glass mt-10 p-5 text-sm text-slate-300">
          <strong className="text-white">A note on accuracy.</strong> This site uses publicly understood gas-turbine principles and clearly marks what is established
          engineering, what is adapted, and what is experimental or future. It is inspired by publicly discussed research directions in hydrogen propulsion, and is not a
          model of any manufacturer’s engine.
        </p>
      </section>
    </div>
  )
}
