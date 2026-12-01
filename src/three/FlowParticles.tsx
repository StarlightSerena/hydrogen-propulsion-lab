import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { FlowConfig } from '../types/engine'
import { useEngine } from './EngineContext'
import { FUEL_CURVE } from './geometry'

const COLD = new THREE.Color('#7dd3fc')
const WARM = new THREE.Color('#fef3c7')
const HOT = new THREE.Color('#ff7a1a')
const STEAM = new THREE.Color('#e2e8f0')
const tmp = new THREE.Color()
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t))

/** Core flow radius envelope along the engine axis (matches the procedural geometry). */
function coreR(x: number) {
  if (x < -3.4) return 1.25
  if (x < 0) return lerp(0.9, 0.5, (x + 3.4) / 3.4)
  if (x < 1.6) return 0.62
  if (x < 3.4) return 0.66
  if (x < 5) return lerp(0.7, 0.6, (x - 3.4) / 1.6)
  return lerp(0.6, 1.5, (x - 5) / 4)
}

interface P { x: number; a: number; f: number; s: number; byp: boolean; dir: number }

/** Air, hot combustion gas and exhaust: one instanced mesh, colour-coded by axial position. */
export function AirGasParticles({ flow, show }: { flow: FlowConfig; show: boolean }) {
  const c = useEngine()
  const count = c.simple ? 130 : 300
  const mesh = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const ps = useMemo<P[]>(() => Array.from({ length: count }, () => ({
    x: -7 + Math.random() * 16, a: Math.random() * Math.PI * 2, f: 0.15 + Math.random() * 0.85,
    s: 0.8 + Math.random() * 0.5, byp: Math.random() < 0.35, dir: Math.random() < 0.5 ? 1 : -1,
  })), [count])

  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    const step = c.running ? Math.min(dt, 0.05) * c.speed : 0
    for (let i = 0; i < count; i++) {
      const p = ps[i]
      let v = p.byp ? 3.0 : p.x < 0 ? 2.0 : p.x < 3.4 ? 3.0 : 4.6
      v *= p.s
      p.x += v * step
      if (p.x > 9) { p.x = -7; p.a = Math.random() * Math.PI * 2 }
      const x = p.x
      const inEngine = x >= -4.4 && x <= 3.4
      let vis = show
      if (x < 0) vis = vis && flow.air
      else if (!p.byp && x < 3.4) vis = vis && flow.combustion
      else if (x >= 3.4) vis = vis && flow.exhaust
      else vis = vis && flow.air
      let r: number
      if (p.byp && x > -3.4 && x < 3.0) r = 1.05 + 0.4 * p.f
      else if (p.byp && x >= 3.0) r = lerp(1.1, 1.8, (x - 3) / 6) * p.f + 0.2
      else r = coreR(x) * p.f
      if (x < -3.4 && p.byp) r = 1.4 * p.f
      const ang = p.a + (x + 7) * 0.22 * p.dir * (inEngine ? 1 : 0.4)
      dummy.position.set(x, r * Math.cos(ang), r * Math.sin(ang))
      let sc = vis ? 0.9 + p.f * 0.6 : 0
      if (x > 7.2) sc *= Math.max(0, (9 - x) / 1.8)
      dummy.scale.setScalar(sc)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      // colour: cold → warm in compressors, hot after the combustor, pale steam in the plume
      if (p.byp) tmp.copy(COLD)
      else if (x < 0) tmp.lerpColors(COLD, WARM, (x + 4) / 4)
      else if (x < 5.2) tmp.copy(HOT)
      else tmp.lerpColors(HOT, STEAM, (x - 5.2) / 2.5)
      m.setColorAt(i, tmp)
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} raycast={() => null}>
      <sphereGeometry args={[0.035, 6, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/** Blue hydrogen particles travelling along the fuel line, then spraying out of the injectors. */
export function HydrogenParticles({ show }: { show: boolean }) {
  const c = useEngine()
  const nLine = c.simple ? 40 : 90
  const nSpray = c.simple ? 50 : 130
  const line = useRef<THREE.InstancedMesh>(null)
  const spray = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const lp = useMemo(() => Array.from({ length: nLine }, (_, i) => ({ t: i / nLine, o: (Math.random() - 0.5) * 0.06, o2: (Math.random() - 0.5) * 0.06 })), [nLine])
  const sp = useMemo(() => Array.from({ length: nSpray }, () => ({ u: Math.random(), a: Math.random() * Math.PI * 2, j: Math.random() })), [nSpray])
  const pt = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, dt) => {
    const step = c.running ? Math.min(dt, 0.05) * c.speed : 0
    if (line.current) {
      for (let i = 0; i < nLine; i++) {
        const p = lp[i]
        p.t = (p.t + step * 0.28) % 1
        FUEL_CURVE.getPoint(p.t, pt)
        dummy.position.set(pt.x, pt.y + p.o, pt.z + p.o2)
        dummy.scale.setScalar(show ? 1.4 : 0)
        dummy.updateMatrix()
        line.current.setMatrixAt(i, dummy.matrix)
      }
      line.current.instanceMatrix.needsUpdate = true
    }
    if (spray.current) {
      for (let i = 0; i < nSpray; i++) {
        const p = sp[i]
        p.u += step * (0.5 + p.j * 0.3)
        if (p.u > 1) { p.u = 0; p.a = Math.random() * Math.PI * 2 }
        const r = 0.62 - 0.28 * p.u * (0.6 + p.j * 0.4)
        dummy.position.set(0.05 + p.u * 1.1, r * Math.cos(p.a + p.u), r * Math.sin(p.a + p.u))
        dummy.scale.setScalar(show ? (1 - p.u * 0.6) * 1.2 : 0)
        dummy.updateMatrix()
        spray.current.setMatrixAt(i, dummy.matrix)
      }
      spray.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <instancedMesh ref={line} args={[undefined, undefined, nLine]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#38bdf8" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={spray} args={[undefined, undefined, nSpray]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[0.032, 6, 6]} /><meshBasicMaterial color="#93c5fd" toneMapped={false} />
      </instancedMesh>
    </>
  )
}

/** Directional arrows used in Flow Mode. */
export function FlowArrows() {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const xs = [-4.6, -3.2, -1.8, -0.4, 1.0, 2.4, 3.8, 5.2]
  useFrame(({ clock }) => {
    refs.current.forEach((m, i) => {
      if (!m) return
      const mat = m.material as THREE.MeshBasicMaterial
      mat.opacity = 0.25 + 0.65 * Math.max(0, Math.sin(clock.elapsedTime * 3 - i * 0.7))
    })
  })
  const q = useMemo(() => {
    const out: THREE.Quaternion[] = []
    for (const t of [0.15, 0.45, 0.78]) {
      const tan = FUEL_CURVE.getTangent(t)
      out.push(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan))
    }
    return out
  }, [])
  return (
    <group>
      {xs.map((x, i) => (
        <mesh key={x} ref={(el) => { refs.current[i] = el }} position={[x, -2.0, 0]} rotation={[0, 0, -Math.PI / 2]} raycast={() => null}>
          <coneGeometry args={[0.13, 0.36, 12]} />
          <meshBasicMaterial color="#22d3ee" transparent toneMapped={false} />
        </mesh>
      ))}
      {[0.15, 0.45, 0.78].map((t, i) => {
        const p = FUEL_CURVE.getPoint(t)
        return (
          <mesh key={t} position={[p.x + 0.28, p.y, p.z]} quaternion={q[i]} raycast={() => null}>
            <coneGeometry args={[0.1, 0.28, 10]} />
            <meshBasicMaterial color="#60a5fa" toneMapped={false} />
          </mesh>
        )
      })}
    </group>
  )
}
