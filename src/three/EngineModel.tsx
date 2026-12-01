import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import type { FlowConfig, PartId, Sensor } from '../types/engine'
import { PARTS, PART_ORDER } from '../data/components'
import { useEngine } from './EngineContext'
import { AirGasParticles, FlowArrows, HydrogenParticles } from './FlowParticles'
import { COMBUSTOR_SHELL, CORE_COWL, FUEL_CURVE, HELIX, INTAKE, NACELLE, NOZZLE } from './geometry'

/** Exploded-view offsets [x, y] per component (scaled by the explode factor). */
const OFFSETS: Record<PartId, [number, number]> = {
  intake: [-2.6, 0], fan: [-2, 0], lpc: [-1.4, 0], hpc: [-0.7, 0], injectors: [0, 0.8], combustor: [0.6, 0],
  hpt: [1.4, 0], lpt: [2.1, 0], nozzle: [3, 0], casing: [0, 0], fuelSystem: [-0.2, 0.6], thermal: [3.4, -0.7], tank: [0, 1.4],
}

const SEG = (simple: boolean) => (simple ? 28 : 56)

function Part({ id, children, pickable = true }: { id: PartId; children: ReactNode; pickable?: boolean }) {
  const c = useEngine()
  const g = useRef<THREE.Group>(null)
  const visible = !c.isolate || c.isolate.includes(id)
  useFrame((_, dt) => {
    const o = g.current
    if (!o) return
    const k = 1 - Math.exp(-dt * 5)
    const [ox, oy] = OFFSETS[id]
    o.position.x += (ox * c.explode - o.position.x) * k
    o.position.y += (oy * c.explode - o.position.y) * k
  })
  const info = PARTS[id]
  const idx = PART_ORDER.indexOf(id)
  const showLabel = visible && c.showLabels && (!c.labelIds || c.labelIds.includes(id))
  const act = c.interactive && pickable && visible
  const ly = info.center[1] > 1 ? info.center[1] + 1.1 : Math.min(info.radius, 1.6) + 0.2 + (idx % 2) * 0.5
  return (
    <group
      ref={g}
      name={id}
      visible={visible}
      onPointerOver={act ? (e) => { e.stopPropagation(); c.onHover(id); document.body.style.cursor = 'pointer' } : undefined}
      onPointerOut={act ? () => { c.onHover(null); document.body.style.cursor = '' } : undefined}
      onClick={act ? (e) => { e.stopPropagation(); c.onSelect(id) } : undefined}
    >
      {children}
      {showLabel && (
        <Html position={[info.center[0], ly, 0]} center distanceFactor={10} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className="part-label">{info.name}</div>
        </Html>
      )}
    </group>
  )
}

interface MatProps { id: PartId; color: string; metalness?: number; roughness?: number; opacity?: number; emissive?: string; clip?: boolean; double?: boolean }
function Mat({ id, color, metalness = 0.75, roughness = 0.32, opacity = 1, emissive, clip = false, double = false }: MatProps) {
  const c = useEngine()
  const hov = c.hovered === id
  const sel = c.selected === id
  const hl = !!c.highlight && c.highlight.includes(id)
  const dim = !!c.highlight && !hl
  const st = c.status?.[id]
  let em = emissive ?? '#000000'
  let ei = emissive ? 0.35 : 0
  if (hl) { em = '#0ea5e9'; ei = 0.45 }
  if (sel) { em = '#38bdf8'; ei = 0.5 }
  if (hov) { em = '#22d3ee'; ei = 0.7 }
  if (st === 'warn') { em = '#f59e0b'; ei = 0.7 }
  if (st === 'alert') { em = '#ef4444'; ei = 0.9 }
  const op = dim ? Math.min(opacity, 0.16) : opacity
  return (
    <meshStandardMaterial
      color={color} metalness={metalness} roughness={roughness} emissive={em} emissiveIntensity={ei}
      transparent={op < 1} opacity={op} depthWrite={op >= 1}
      side={double ? THREE.DoubleSide : THREE.FrontSide}
      clippingPlanes={clip ? [c.clip] : undefined}
    />
  )
}

function Lathe({ pts, children }: { pts: [number, number][]; children: ReactNode }) {
  const c = useEngine()
  const seg = SEG(c.simple)
  const geo = useMemo(() => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), [pts, seg])
  return <mesh geometry={geo} rotation={[0, 0, -Math.PI / 2]}>{children}</mesh>
}

interface RowProps { x: number; n: number; r0: number; r1: number; chord: number; thick?: number; pitch?: number; rate: number; id: PartId; color: string }
function BladeRow({ x, n, r0, r1, chord, thick = 0.035, pitch = 0.7, rate, id, color }: RowProps) {
  const c = useEngine()
  const inst = useRef<THREE.InstancedMesh>(null)
  const grp = useRef<THREE.Group>(null)
  const count = c.simple ? Math.ceil(n * 0.6) : n
  useLayoutEffect(() => {
    const m = inst.current
    if (!m) return
    const d = new THREE.Object3D()
    const rm = (r0 + r1) / 2
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      d.position.set(0, rm * Math.cos(a), rm * Math.sin(a))
      d.rotation.set(a, pitch, 0)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [count, r0, r1, pitch])
  useFrame((_, dt) => { if (grp.current && c.running) grp.current.rotation.x += Math.min(dt, 0.05) * rate * c.speed })
  return (
    <group position={[x, 0, 0]} ref={grp} name={`${id}_rotor`}>
      <instancedMesh ref={inst} args={[undefined, undefined, count]}>
        <boxGeometry args={[chord, r1 - r0, thick]} />
        <Mat id={id} color={color} />
      </instancedMesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[r0 + 0.02, r0 + 0.02, chord * 0.9, 28]} />
        <Mat id={id} color="#475569" metalness={0.9} />
      </mesh>
    </group>
  )
}

function Flame({ active, hot }: { active: boolean; hot: boolean }) {
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  const h = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)
  const c = useEngine()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (c.running ? c.speed : 0)
    const fl = 0.88 + 0.08 * Math.sin(t * 14) + 0.04 * Math.sin(t * 31.7)
    const on = active ? 1 : 0
    const set = (m: THREE.Mesh | null, o: number, sy: number) => {
      if (!m) return
      ;(m.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp((m.material as THREE.MeshBasicMaterial).opacity, o * on * fl, 0.15)
      m.scale.set(1, sy * (0.97 + 0.06 * Math.sin(t * 9)), sy * (0.97 + 0.06 * Math.cos(t * 11)))
    }
    set(a.current, 0.5, 1)
    set(b.current, 0.7, 1)
    set(h.current, hot ? 0.2 : 0, 1)
    if (light.current) light.current.intensity = THREE.MathUtils.lerp(light.current.intensity, 4 * on * fl, 0.15)
  })
  const mat = (color: string) => <meshBasicMaterial color={color} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  return (
    <group>
      <mesh ref={a} position={[0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={() => null}>
        <cylinderGeometry args={[0.6, 0.34, 1.4, 24, 1, true]} />{mat('#ff5a00')}
      </mesh>
      <mesh ref={b} position={[0.8, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={() => null}>
        <cylinderGeometry args={[0.36, 0.14, 1.0, 20, 1, true]} />{mat('#ffd24a')}
      </mesh>
      <mesh ref={h} position={[2.55, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={() => null}>
        <cylinderGeometry args={[0.62, 0.56, 1.9, 24, 1, true]} />{mat('#ff3d00')}
      </mesh>
      <pointLight ref={light} position={[0.9, 0, 0]} color="#ff7a1a" intensity={0} distance={6} />
    </group>
  )
}

const FIN_X = [-0.1, 0, 0.1]

export default function EngineModel({
  flow,
  arrows,
  sensors,
  exportSignal = 0,
  onExportedGlb,
}: {
  flow: FlowConfig
  arrows: boolean
  sensors?: Sensor[]
  exportSignal?: number
  onExportedGlb?: (blob: Blob) => void
}) {
  const c = useEngine()
  const xr = c.xray
  const engineRootRef = useRef<THREE.Group>(null)
  const fuelPts = useMemo(() => ({ pump: FUEL_CURVE.getPoint(0.14), valve: FUEL_CURVE.getPoint(0.3), hx: FUEL_CURVE.getPoint(0.52), meter: FUEL_CURVE.getPoint(0.74) }), [])
  const injectors = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), [])
  const plumeOn = flow.exhaust && flow.combustion
  const showParticles = !c.isolate

  useEffect(() => {
    if (!exportSignal || !engineRootRef.current || !onExportedGlb) return
    const exporter = new GLTFExporter()
    exporter.parse(
      engineRootRef.current,
      (res) => {
        if (res instanceof ArrayBuffer) {
          onExportedGlb(new Blob([res], { type: 'model/gltf-binary' }))
        }
      },
      (err) => console.error('GLTF export failed:', err),
      { binary: true },
    )
  }, [exportSignal, onExportedGlb])

  return (
    <group>
      <group ref={engineRootRef} name="hydrogen_turbofan_root">
        {/* Intake */}
        <Part id="intake">
          <Lathe pts={INTAKE}><Mat id="intake" color={PARTS.intake.color} opacity={xr ? 0.3 : 1} double /></Lathe>
        </Part>

        {/* Fan */}
        <Part id="fan">
          <BladeRow x={-4.1} n={18} r0={0.4} r1={1.5} chord={0.34} thick={0.045} pitch={0.9} rate={5} id="fan" color={PARTS.fan.color} />
          <mesh position={[-4.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.4, 0.6, 28]} /><Mat id="fan" color="#e2e8f0" />
          </mesh>
        </Part>

        {/* Low-pressure compressor */}
        <Part id="lpc">
          {[-3.25, -2.95, -2.65].map((x, i) => (
            <BladeRow key={x} x={x} n={26} r0={0.3} r1={0.95 - i * 0.04} chord={0.1} pitch={0.8} rate={5} id="lpc" color={PARTS.lpc.color} />
          ))}
        </Part>

        {/* High-pressure compressor */}
        <Part id="hpc">
          {[-2.1, -1.8, -1.5, -1.2, -0.9, -0.6].map((x, i) => (
            <BladeRow key={x} x={x} n={30} r0={0.3} r1={0.84 - i * 0.05} chord={0.09} pitch={0.8} rate={11} id="hpc" color={PARTS.hpc.color} />
          ))}
        </Part>

        {/* Hydrogen injectors */}
        <Part id="injectors">
          <mesh rotation={[0, Math.PI / 2, 0]} position={[-0.05, 0, 0]}>
            <torusGeometry args={[0.6, 0.045, 10, 40]} /><Mat id="injectors" color="#475569" metalness={0.9} />
          </mesh>
          {injectors.map((a) => (
            <mesh key={a} position={[0.07, 0.6 * Math.cos(a), 0.6 * Math.sin(a)]} rotation={[a, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.045, 0.2, 8]} /><Mat id="injectors" color="#38bdf8" emissive="#0ea5e9" />
            </mesh>
          ))}
        </Part>

        {/* Combustion chamber */}
        <Part id="combustor">
          <Lathe pts={COMBUSTOR_SHELL}><Mat id="combustor" color={PARTS.combustor.color} opacity={xr ? 0.18 : 1} clip double /></Lathe>
          <Flame active={flow.combustion && showParticles} hot={plumeOn && showParticles} />
          {c.isolate && <Flame active hot={false} />}
        </Part>

        {/* High-pressure turbine */}
        <Part id="hpt">
          {[1.95, 2.25].map((x) => (
            <BladeRow key={x} x={x} n={26} r0={0.28} r1={0.7} chord={0.1} pitch={0.9} rate={11} id="hpt" color={PARTS.hpt.color} />
          ))}
        </Part>

        {/* Low-pressure turbine + LP shaft */}
        <Part id="lpt">
          {[2.7, 3.0, 3.3].map((x, i) => (
            <BladeRow key={x} x={x} n={30} r0={0.28} r1={0.78 + i * 0.05} chord={0.1} pitch={0.9} rate={5} id="lpt" color={PARTS.lpt.color} />
          ))}
          <mesh position={[-0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 7.9, 16]} /><Mat id="lpt" color="#94a3b8" metalness={0.95} />
          </mesh>
        </Part>

        {/* Exhaust nozzle */}
        <Part id="nozzle">
          <Lathe pts={NOZZLE}><Mat id="nozzle" color={PARTS.nozzle.color} clip double /></Lathe>
          <mesh position={[4.35, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.3, 1.5, 24]} /><Mat id="nozzle" color="#64748b" />
          </mesh>
          {plumeOn && showParticles && (
            <mesh position={[6.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={() => null}>
              <coneGeometry args={[0.9, 3, 24, 1, true]} />
              <meshBasicMaterial color="#ff8a3d" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          )}
        </Part>

        {/* Casing / nacelle / core cowl / pylon */}
        <Part id="casing" pickable={!xr && !c.highlight}>
          <Lathe pts={NACELLE}><Mat id="casing" color={PARTS.casing.color} opacity={xr ? 0.1 : 1} clip double metalness={0.55} roughness={0.4} /></Lathe>
          <Lathe pts={CORE_COWL}><Mat id="casing" color="#9fb0c3" opacity={xr ? 0.08 : 1} clip double metalness={0.6} roughness={0.4} /></Lathe>
          <mesh position={[-0.3, 2.15, 0]}>
            <boxGeometry args={[1.1, 1.4, 0.18]} /><Mat id="casing" color="#b5c2d1" opacity={xr ? 0.25 : 1} metalness={0.5} />
          </mesh>
        </Part>

        {/* Hydrogen fuel delivery system */}
        <Part id="fuelSystem">
          <mesh>
            <tubeGeometry args={[FUEL_CURVE, 48, 0.055, 8, false]} /><Mat id="fuelSystem" color="#7dd3fc" emissive="#0369a1" metalness={0.5} />
          </mesh>
          <mesh position={fuelPts.pump}><cylinderGeometry args={[0.14, 0.14, 0.3, 20]} /><Mat id="fuelSystem" color="#334155" metalness={0.9} /></mesh>
          <mesh position={fuelPts.valve}><sphereGeometry args={[0.13, 16, 16]} /><Mat id="fuelSystem" color="#f59e0b" metalness={0.6} /></mesh>
          <mesh position={fuelPts.meter}><boxGeometry args={[0.24, 0.24, 0.24]} /><Mat id="fuelSystem" color="#1e293b" metalness={0.8} /></mesh>
        </Part>

        {/* Thermal management: exhaust coil + heat exchanger on the fuel line */}
        <Part id="thermal">
          <mesh><tubeGeometry args={[HELIX, 200, 0.03, 6, false]} /><Mat id="thermal" color="#2dd4bf" emissive="#0f766e" /></mesh>
          <group position={fuelPts.hx}>
            <mesh><boxGeometry args={[0.36, 0.3, 0.3]} /><Mat id="thermal" color="#14b8a6" metalness={0.6} /></mesh>
            {FIN_X.map((x) => (
              <mesh key={x} position={[x * 1.5, 0, 0]}><boxGeometry args={[0.02, 0.42, 0.4]} /><Mat id="thermal" color="#99f6e4" metalness={0.4} /></mesh>
            ))}
          </group>
        </Part>

        {/* Liquid hydrogen tank */}
        <Part id="tank">
          <group position={[-2.2, 3.6, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.72, 2.0, 8, 28]} /><Mat id="tank" color={PARTS.tank.color} opacity={xr ? 0.22 : 1} clip metalness={0.35} roughness={0.35} double />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.55, 1.9, 8, 24]} /><Mat id="tank" color="#7dd3fc" emissive="#0284c7" opacity={0.85} metalness={0.2} />
            </mesh>
            {[-0.8, 0, 0.8].map((x) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.73, 0.02, 8, 36]} /><Mat id="tank" color="#475569" />
              </mesh>
            ))}
            <mesh position={[1.1, -0.72, 0]}><cylinderGeometry args={[0.07, 0.07, 0.3, 12]} /><Mat id="tank" color="#334155" /></mesh>
          </group>
        </Part>
      </group>

      {showParticles && <AirGasParticles flow={flow} show />}
      {showParticles && <HydrogenParticles show={flow.hydrogen} />}
      {arrows && !c.isolate && <FlowArrows />}

      {sensors?.map((s) => {
        const p = PARTS[s.id].center
        const col = s.status === 'ok' ? '#4ade80' : s.status === 'warn' ? '#fbbf24' : '#f87171'
        return (
          <Html key={s.label} position={[p[0], p[1] + (p[1] > 1 ? 1.2 : 1.1), 0.2]} center distanceFactor={10} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className="sensor-pill" style={{ borderColor: col, color: col }}>● {s.label}: {s.value}</div>
          </Html>
        )
      })}
    </group>
  )
}
