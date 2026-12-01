import { Box, Eye, Layers, Maximize2, Move3d, Pause, Play, RotateCcw, Tag, Wind } from 'lucide-react'
import type { FlowConfig, ViewMode } from '../types/engine'

interface Props {
  mode: ViewMode; setMode: (m: ViewMode) => void
  transparent: boolean; setTransparent: (b: boolean) => void
  labels: boolean; setLabels: (b: boolean) => void
  flow: FlowConfig; setFlow: (f: FlowConfig) => void
  running: boolean; setRunning: (b: boolean) => void
  speed: number; setSpeed: (n: number) => void
  reset: () => void
}

const MODES: { id: ViewMode; label: string; icon: typeof Box }[] = [
  { id: 'exterior', label: 'Exterior', icon: Box },
  { id: 'cutaway', label: 'Cutaway', icon: Layers },
  { id: 'exploded', label: 'Exploded', icon: Move3d },
  { id: 'component', label: 'Component', icon: Maximize2 },
  { id: 'flow', label: 'Flow', icon: Wind },
]

export default function EngineControls(p: Props) {
  const flowKeys: [keyof FlowConfig, string][] = [['air', 'Airflow'], ['hydrogen', 'Hydrogen'], ['combustion', 'Combustion'], ['exhaust', 'Exhaust']]
  return (
    <div className="glass space-y-3 p-4">
      <div role="group" aria-label="View mode" className="flex flex-wrap gap-2">
        {MODES.map(({ id, label, icon: Icon }) => (
          <button key={id} className="btn" aria-pressed={p.mode === id} onClick={() => p.setMode(id)}><Icon size={15} />{label}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn" aria-pressed={p.transparent} onClick={() => p.setTransparent(!p.transparent)}><Eye size={15} />Transparent casing</button>
        <button className="btn" aria-pressed={p.labels} onClick={() => p.setLabels(!p.labels)}><Tag size={15} />Labels</button>
        <button className="btn" aria-pressed={p.running} onClick={() => p.setRunning(!p.running)}>{p.running ? <Pause size={15} /> : <Play size={15} />}{p.running ? 'Pause' : 'Run'}</button>
        <button className="btn" onClick={p.reset}><RotateCcw size={15} />Reset camera</button>
      </div>
      <div role="group" aria-label="Flow visualisation" className="flex flex-wrap items-center gap-2">
        <span className="eyebrow !text-[10px]">Flows</span>
        {flowKeys.map(([k, l]) => (
          <button key={k} className="btn !px-2.5 !py-1 !text-xs" aria-pressed={p.flow[k]} onClick={() => p.setFlow({ ...p.flow, [k]: !p.flow[k] })}>{l}</button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <span className="eyebrow !text-[10px]">Speed</span>
        {[0.5, 1, 2].map((s) => <button key={s} className="btn !px-2.5 !py-1 !text-xs" aria-pressed={p.speed === s} onClick={() => p.setSpeed(s)}>{s}x</button>)}
      </div>
    </div>
  )
}
