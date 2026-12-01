import { useCallback, useEffect, useRef, useState } from 'react'
import { Box, Download, FileBox, Server, Upload } from 'lucide-react'
import EngineViewer from '../components/EngineViewer'
import EngineControls from '../components/EngineControls'
import ComponentInfo from '../components/ComponentInfo'
import { PageHeader, Page } from '../components/ui'
import { PARTS, PART_ORDER } from '../data/components'
import type { FlowConfig, GltfMetadata, GltfSource, PartId, ViewMode } from '../types/engine'
import { checkBackendHealth, listBackendModels, uploadBackendModel } from '../utils/api'

const BUILTIN_GLTF: GltfSource = {
  name: 'hydrogen-turbofan-concept.glb',
  url: '/models/hydrogen-turbofan-concept.glb',
  source: 'builtin',
}

export default function EngineExplorer() {
  const [mode, setMode] = useState<ViewMode>('exterior')
  const [selected, setSelected] = useState<PartId | null>(null)
  const [transparent, setTransparent] = useState(false)
  const [labels, setLabels] = useState(true)
  const [running, setRunning] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [reset, setReset] = useState(0)
  const [flow, setFlow] = useState<FlowConfig>({ air: true, hydrogen: true, combustion: true, exhaust: true })

  const [gltfSource, setGltfSource] = useState<GltfSource | null>(null)
  const [gltfMeta, setGltfMeta] = useState<GltfMetadata | null>(null)
  const [gltfErr, setGltfErr] = useState<string | null>(null)
  const [backendModels, setBackendModels] = useState<GltfSource[]>([])
  const [backendOnline, setBackendOnline] = useState(false)
  const [exportSignal, setExportSignal] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    checkBackendHealth().then((h) => {
      if (!active) return
      setBackendOnline(h.ok)
      if (h.ok) {
        listBackendModels().then((list) => active && setBackendModels(list)).catch(() => {})
      }
    })
    return () => {
      active = false
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  const changeMode = (m: ViewMode) => {
    setMode(m)
    if (m === 'component' && !selected) setSelected('combustor')
    if (m !== 'component') setReset((r) => r + 1)
  }

  const select = (id: PartId | null) => { setSelected(id) }
  const isolate = mode === 'component' && selected ? [selected] : null

  const loadLocalFile = async (file: File) => {
    setGltfErr(null)
    if (!/\.(glb|gltf)$/i.test(file.name)) {
      setGltfErr('Please choose a .glb or .gltf file.')
      return
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    const localUrl = URL.createObjectURL(file)
    objectUrlRef.current = localUrl
    setGltfMeta(null)
    setGltfSource({ name: file.name, url: localUrl, sizeBytes: file.size, source: 'local' })

    if (backendOnline) {
      try {
        const uploaded = await uploadBackendModel(file)
        setBackendModels((prev) => [...prev.filter((m) => m.name !== uploaded.name), uploaded])
      } catch {
        // Local blob playback still works even if backend upload fails
      }
    }
  }

  const handleExportedGlb = useCallback((blob: Blob) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'hydrogen-turbofan-procedural.glb'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [])

  return (
    <>
      <PageHeader eyebrow="Interactive 3D" title="3D Engine Explorer">
        Drag to rotate, scroll or pinch to zoom, right-drag (or arrow keys) to pan. Use the built-in procedural engine, export it to <code>.glb</code>, or load any <code>.glb</code>/<code>.gltf</code> model.
      </PageHeader>
      <Page>
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            <div className="grid-bg glass h-[58vh] min-h-[360px] overflow-hidden lg:h-[66vh]">
              <EngineViewer
                className="h-full w-full"
                mode={mode}
                selected={selected}
                onSelect={select}
                showLabels={labels && !isolate}
                xray={transparent}
                speed={speed}
                running={running}
                flow={flow}
                isolate={isolate}
                focus={isolate}
                resetSignal={reset}
                showGrid
                gltfSource={gltfSource}
                onGltfLoaded={setGltfMeta}
                onGltfError={setGltfErr}
                exportSignal={exportSignal}
                onExportedGlb={handleExportedGlb}
              />
            </div>

            <EngineControls
              mode={mode}
              setMode={changeMode}
              transparent={transparent}
              setTransparent={setTransparent}
              labels={labels}
              setLabels={setLabels}
              flow={flow}
              setFlow={setFlow}
              running={running}
              setRunning={setRunning}
              speed={speed}
              setSpeed={setSpeed}
              reset={() => setReset((r) => r + 1)}
            />

            {/* Model Source & GLTF Loader */}
            <section className="glass space-y-3 p-4" aria-label="3D model loader">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="eyebrow !text-[10px]">3D Geometry Source (Procedural / GLTF)</span>
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Server size={13} className={backendOnline ? 'text-emerald-400' : 'text-slate-500'} />
                  {backendOnline ? 'FastAPI model store connected' : 'Local browser GLTF loader'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn"
                  aria-pressed={gltfSource === null}
                  onClick={() => { setGltfSource(null); setGltfMeta(null); setGltfErr(null) }}
                >
                  <Box size={15} /> Procedural Engine
                </button>
                <button
                  type="button"
                  className="btn"
                  aria-pressed={gltfSource?.url === BUILTIN_GLTF.url}
                  onClick={() => { setGltfErr(null); setGltfMeta(null); setGltfSource(BUILTIN_GLTF) }}
                >
                  <FileBox size={15} /> Sample GLB
                </button>
                <button type="button" className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={15} /> Load .glb / .gltf
                </button>
                {gltfSource === null && (
                  <button type="button" className="btn ml-auto" onClick={() => setExportSignal((s) => s + 1)}>
                    <Download size={15} /> Export .glb
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  className="sr-only"
                  aria-label="Upload GLB or GLTF 3D model file"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void loadLocalFile(f)
                    e.target.value = ''
                  }}
                />
              </div>

              {backendModels.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400">Catalog:</span>
                  {backendModels.map((m) => (
                    <button
                      key={m.url}
                      type="button"
                      className="btn !px-2.5 !py-1 !text-xs"
                      aria-pressed={gltfSource?.url === m.url}
                      onClick={() => { setGltfErr(null); setGltfMeta(null); setGltfSource(m) }}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              )}

              {gltfErr && <p className="text-xs text-red-400" role="alert">{gltfErr}</p>}

              {gltfSource && gltfMeta && (
                <div className="rounded-lg border border-cyan-400/20 bg-slate-950/60 p-2.5 text-xs text-slate-300">
                  Loaded <strong className="text-cyan-300">{gltfSource.name}</strong> · {gltfMeta.meshCount} meshes · {gltfMeta.triangleCount.toLocaleString()} triangles · Mapped engine parts: {gltfMeta.mappedParts.length ? gltfMeta.mappedParts.join(', ') : 'none (generic model)'}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4" aria-label="Component details">
            {selected ? <ComponentInfo id={selected} onClose={() => setSelected(null)} /> : (
              <div className="glass p-4 text-sm text-slate-300">
                <h3 className="font-bold text-white">Select a component</h3>
                <p className="mt-1">Click any part of the engine, or choose one below, to read how it works.</p>
                {mode === 'component' && <p className="mt-2 text-cyan-300">Component mode isolates the selected part.</p>}
              </div>
            )}
            <div className="glass p-4">
              <h3 className="mb-2 text-sm font-bold text-white">All components</h3>
              <ul className="flex flex-wrap gap-1.5">
                {PART_ORDER.map((id) => (
                  <li key={id}><button type="button" className="btn !px-2.5 !py-1 !text-xs" aria-pressed={selected === id} onClick={() => setSelected(id)}>{PARTS[id].name}</button></li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Page>
    </>
  )
}
