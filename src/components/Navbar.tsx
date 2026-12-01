import { useState } from 'react'
import { Atom, Menu, X } from 'lucide-react'

export const ROUTES = [
  { path: '/', label: 'Home' },
  { path: '/explorer', label: '3D Engine Explorer' },
  { path: '/how-it-works', label: 'How It Works' },
  { path: '/components', label: 'Engine Components' },
  { path: '/comparison', label: 'Hydrogen vs Conventional' },
  { path: '/simulator', label: 'Engineering Simulator' },
  { path: '/roadmap', label: 'Future Roadmap' },
  { path: '/digital-twin', label: 'Digital Twin' },
  { path: '/knowledge', label: 'Knowledge Centre' },
  { path: '/quiz', label: 'Quiz' },
  { path: '/about', label: 'About' },
]

export default function Navbar({ route }: { route: string }) {
  const [open, setOpen] = useState(false)
  return (
    <nav className="fixed inset-x-0 top-0 z-50 border-b border-cyan-400/15 bg-[#050b18]/85 backdrop-blur-md" aria-label="Main">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <a href="#/" className="flex items-center gap-2 font-extrabold tracking-wide text-white">
          <Atom className="text-cyan-400" size={22} /> HYDROGEN <span className="text-cyan-400">PROPULSION LAB</span>
        </a>
        <ul className="hidden items-center gap-0.5 xl:flex">
          {ROUTES.slice(1).map((r) => (
            <li key={r.path}>
              <a href={`#${r.path}`} aria-current={route === r.path ? 'page' : undefined}
                className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${route === r.path ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-300 hover:text-white'}`}>{r.label}</a>
            </li>
          ))}
        </ul>
        <button className="btn xl:hidden" aria-expanded={open} aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
      {open && (
        <ul className="grid gap-1 border-t border-cyan-400/15 bg-[#050b18] p-3 xl:hidden sm:grid-cols-2">
          {ROUTES.map((r) => (
            <li key={r.path}>
              <a href={`#${r.path}`} onClick={() => setOpen(false)} aria-current={route === r.path ? 'page' : undefined}
                className={`block rounded-lg px-3 py-2 text-sm font-semibold ${route === r.path ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-200'}`}>{r.label}</a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  )
}
