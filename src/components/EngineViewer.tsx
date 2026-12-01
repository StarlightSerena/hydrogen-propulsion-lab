import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import type { PartId, SceneProps } from '../types/engine'
import { PARTS, PART_ORDER } from '../data/components'

const EngineScene = lazy(() => import('../three/EngineScene'))

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch { return false }
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  componentDidCatch(e: unknown) { console.error('3D viewer error:', e) }
  render() { return this.state.err ? this.props.fallback : this.props.children }
}

/** 2D schematic shown when WebGL is unavailable or the 3D scene fails. Parts remain selectable. */
function Fallback({ onSelect, selected, reason }: { onSelect?: (id: PartId | null) => void; selected?: PartId | null; reason: string }) {
  const axial = PART_ORDER.filter((id) => !['casing', 'fuelSystem', 'thermal', 'tank'].includes(id))
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center">
      <AlertTriangle className="text-amber-400" />
      <p className="max-w-md text-sm text-slate-300">{reason} Showing a simplified 2D schematic instead.</p>
      <svg viewBox="0 0 520 120" className="w-full max-w-xl" role="group" aria-label="Engine schematic">
        {axial.map((id, i) => (
          <g key={id} onClick={() => onSelect?.(id)} style={{ cursor: onSelect ? 'pointer' : 'default' }}>
            <rect x={10 + i * 63} y={30 + (i % 3) * 4} width={58} height={60 - (i % 3) * 8} rx={6}
              fill={PARTS[id].color} opacity={selected === id ? 1 : 0.7} stroke={selected === id ? '#22d3ee' : 'none'} strokeWidth={3} />
            <text x={39 + i * 63} y={108} fontSize={8} fill="#cbd5e1" textAnchor="middle">{PARTS[id].name.split(' ')[0]}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export default function EngineViewer({ className = '', ...props }: SceneProps & { className?: string }) {
  const [ok] = useState(webglAvailable)
  const fb = (reason: string) => <Fallback reason={reason} onSelect={props.onSelect} selected={props.selected} />
  return (
    <div className={`relative overflow-hidden ${className}`} role="group" aria-label="3D engine viewer. Drag to rotate, scroll to zoom, arrow keys to pan.">
      {!ok ? fb('WebGL is not available in this browser.') : (
        <Boundary fallback={fb('The 3D scene could not be rendered.')}>
          <Suspense fallback={<div className="flex h-full items-center justify-center gap-2 text-sm text-cyan-300"><Loader2 className="animate-spin" size={18} /> Loading 3D engine…</div>}>
            <EngineScene {...props} />
          </Suspense>
        </Boundary>
      )}
    </div>
  )
}
