import { lazy, Suspense, type ComponentType } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { useHashRoute } from './hooks/useHashRoute'

const pages: Record<string, ComponentType> = {
  '/': lazy(() => import('./pages/Home')),
  '/explorer': lazy(() => import('./pages/EngineExplorer')),
  '/how-it-works': lazy(() => import('./pages/HowItWorks')),
  '/components': lazy(() => import('./pages/Components')),
  '/comparison': lazy(() => import('./pages/Comparison')),
  '/simulator': lazy(() => import('./pages/Simulator')),
  '/roadmap': lazy(() => import('./pages/Roadmap')),
  '/digital-twin': lazy(() => import('./pages/DigitalTwin')),
  '/knowledge': lazy(() => import('./pages/Knowledge')),
  '/quiz': lazy(() => import('./pages/Quiz')),
  '/about': lazy(() => import('./pages/About')),
}

export default function App() {
  const route = useHashRoute()
  const Page = pages[route] ?? pages['/']
  return (
    <div className="flex min-h-screen flex-col bg-[#050b18]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:rounded focus:bg-cyan-500 focus:px-3 focus:py-2 focus:text-black">Skip to content</a>
      <Navbar route={route in pages ? route : '/'} />
      <main id="main" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={route} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            <Suspense fallback={<div className="flex h-[60vh] items-center justify-center gap-2 text-cyan-300"><Loader2 className="animate-spin" />Loading…</div>}>
              <Page />
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  )
}
