import { Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import type { PartId, SceneProps } from '../types/engine'
import { PARTS } from '../data/components'
import { usePageVisible } from '../hooks/usePageVisible'
import { EngineCtx, type EngineCtxValue } from './EngineContext'
import EngineModel from './EngineModel'
import GltfEngineModel from './GltfEngineModel'
import { AirGasParticles, FlowArrows, HydrogenParticles } from './FlowParticles'

const ALL_FLOW = { air: true, hydrogen: true, combustion: true, exhaust: true }

interface Controls { target: THREE.Vector3; update: () => void; listenToKeyEvents?: (el: HTMLElement) => void }

/** Animated camera: frames the focused components, or the whole engine; also handles "reset camera". */
function CameraRig({ focus, resetSignal }: { focus?: PartId[] | null; resetSignal: number }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const controls = useThree((s) => s.controls) as unknown as Controls | null
  const key = (focus ?? []).join(',')
  const aspect = size.width / Math.max(1, size.height)

  useEffect(() => {
    if (!controls) return
    gl.domElement.tabIndex = 0
    controls.listenToKeyEvents?.(gl.domElement)
  }, [controls, gl])

  useEffect(() => {
    if (!controls) return
    const center = new THREE.Vector3(0, 0.8, 0)
    let dist = 12
    if (focus && focus.length) {
      const ps = focus.map((id) => PARTS[id])
      center.set(0, 0, 0)
      ps.forEach((p) => center.add(new THREE.Vector3(...p.center)))
      center.divideScalar(ps.length)
      const rad = Math.max(...ps.map((p) => center.distanceTo(new THREE.Vector3(...p.center)) + p.radius))
      dist = rad * 2.6 + 1.5
    }
    dist *= aspect < 0.9 ? 1.8 : aspect < 1.4 ? 1.25 : 1
    const pos = center.clone().addScaledVector(new THREE.Vector3(0.2, 0.28, 1).normalize(), dist)
    const tl = gsap.timeline({ onUpdate: () => controls.update() })
    tl.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: 1.1, ease: 'power2.inOut' }, 0)
      .to(controls.target, { x: center.x, y: center.y, z: center.z, duration: 1.1, ease: 'power2.inOut' }, 0)
    return () => { tl.kill() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, resetSignal, controls])
  return null
}

export default function EngineScene(p: SceneProps) {
  const visible = usePageVisible()
  const simple = useMemo(() => typeof window !== 'undefined' && window.innerWidth < 640, [])
  const [hovered, setHovered] = useState<PartId | null>(null)
  const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4), [])
  const mode = p.mode ?? 'exterior'
  clip.constant = mode === 'cutaway' ? 0 : 1e4
  const xray = !!p.xray || mode === 'exploded' || mode === 'flow'
  const flow = p.flow ?? ALL_FLOW

  const ctx: EngineCtxValue = {
    hovered, selected: p.selected ?? null, highlight: p.highlight ?? null, isolate: p.isolate ?? null,
    xray, explode: mode === 'exploded' ? 1 : 0, showLabels: !!p.showLabels, labelIds: p.labelIds ?? null,
    speed: p.speed ?? 1, running: p.running ?? true, interactive: p.interactive ?? true, status: p.status,
    onHover: setHovered, onSelect: (id) => p.onSelect?.(id), clip, simple,
  }

  return (
    <Canvas
      dpr={simple ? 1 : [1, 1.75]}
      camera={{ position: [3, 4, 14], fov: 40, near: 0.1, far: 100 }}
      gl={{ antialias: !simple, powerPreference: 'high-performance', alpha: true }}
      frameloop={visible ? 'always' : 'never'}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; gl.setClearColor(0x000000, 0) }}
      onPointerMissed={() => p.onSelect?.(null)}
      aria-label="Interactive 3D hydrogen turbofan engine"
    >
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 9, 7]} intensity={1.5} />
      <directionalLight position={[-7, 3, -5]} intensity={0.7} color="#7dd3fc" />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={2.5} position={[0, 5, 5]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} color="#38bdf8" />
        <Lightformer form="rect" intensity={1.2} position={[6, 0, -3]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} color="#fb923c" />
      </Environment>
      <EngineCtx.Provider value={ctx}>
        {p.gltfSource ? (
          <Suspense fallback={null}>
            <GltfEngineModel source={p.gltfSource} onLoaded={p.onGltfLoaded} onError={p.onGltfError} />
            {mode === 'flow' && (
              <>
                <AirGasParticles flow={flow} show />
                <HydrogenParticles show={flow.hydrogen} />
                <FlowArrows />
              </>
            )}
          </Suspense>
        ) : (
          <EngineModel
            flow={flow}
            arrows={mode === 'flow'}
            sensors={p.sensors}
            exportSignal={p.exportSignal}
            onExportedGlb={p.onExportedGlb}
          />
        )}
      </EngineCtx.Provider>
      {p.showGrid && <gridHelper args={[40, 40, '#0e7490', '#12263d']} position={[0, -3.2, 0]} />}
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={3} maxDistance={30} enableZoom={p.zoom ?? true} autoRotate={!!p.autoRotate} autoRotateSpeed={0.7} />
      <CameraRig focus={p.focus} resetSignal={p.resetSignal ?? 0} />
    </Canvas>
  )
}
