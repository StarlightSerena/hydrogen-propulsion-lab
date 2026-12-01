import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GltfMetadata, GltfSource, PartId } from '../types/engine'
import { useEngine } from './EngineContext'

const PART_KEYWORDS: [PartId, string[]][] = [
  ['intake', ['intake', 'inlet', 'lip']],
  ['fan', ['fan', 'spinner', 'nosecone']],
  ['lpc', ['lpc', 'booster', 'low_pressure_comp', 'lp_comp']],
  ['hpc', ['hpc', 'high_pressure_comp', 'hp_comp', 'compressor']],
  ['injectors', ['injector', 'manifold', 'swirler']],
  ['combustor', ['combustor', 'combustion', 'burner', 'liner', 'flame']],
  ['hpt', ['hpt', 'high_pressure_turb', 'hp_turb']],
  ['lpt', ['lpt', 'low_pressure_turb', 'lp_turb', 'turbine', 'shaft']],
  ['nozzle', ['nozzle', 'exhaust', 'plug', 'cone']],
  ['casing', ['casing', 'nacelle', 'cowl', 'pylon', 'housing', 'shroud']],
  ['fuelSystem', ['fuel', 'pump', 'valve', 'meter', 'pipe']],
  ['thermal', ['thermal', 'hx', 'heat', 'exchanger', 'helix', 'coil']],
  ['tank', ['tank', 'lh2', 'cryo', 'cryogenic', 'vessel']],
]

const ROTOR_RATES: Partial<Record<PartId, number>> = {
  fan: 5,
  lpc: 5,
  hpc: 11,
  hpt: 11,
  lpt: 5,
}

function inferPartId(name: string): PartId | null {
  const lower = name.toLowerCase()
  for (const [id, keys] of PART_KEYWORDS) {
    if (keys.some((k) => lower.includes(k))) return id
  }
  return null
}

interface MeshEntry {
  mesh: THREE.Mesh
  partId: PartId | null
  baseColor: THREE.Color
  baseOpacity: number
  baseTransparent: boolean
  baseEmissive: THREE.Color
  baseEmissiveIntensity: number
}

export default function GltfEngineModel({
  source,
  onLoaded,
  onError,
}: {
  source: GltfSource
  onLoaded?: (meta: GltfMetadata) => void
  onError?: (msg: string) => void
}) {
  const c = useEngine()
  const [root, setRoot] = useState<THREE.Group | null>(null)
  const [entries, setEntries] = useState<MeshEntry[]>([])
  const rotorRefs = useRef<{ obj: THREE.Object3D; rate: number }[]>([])

  useEffect(() => {
    let cancelled = false
    const loader = new GLTFLoader()
    loader.load(
      source.url,
      (gltf) => {
        if (cancelled) return
        const wrapper = new THREE.Group()
        const scene = gltf.scene.clone(true)

        // Normalize bounding box to fit the ~10-unit engine stage
        const box = new THREE.Box3().setFromObject(scene)
        const size = new THREE.Vector3()
        const center = new THREE.Vector3()
        box.getSize(size)
        box.getCenter(center)
        const maxDim = Math.max(size.x, size.y, size.z, 0.001)
        const scale = 9.5 / maxDim
        scene.position.sub(center)
        wrapper.add(scene)
        wrapper.scale.setScalar(scale)
        wrapper.position.set(0, 0.2, 0)

        const collected: MeshEntry[] = []
        const rotors: { obj: THREE.Object3D; rate: number }[] = []
        const mappedSet = new Set<PartId>()
        const unmapped = new Set<string>()
        let triangles = 0

        scene.traverse((obj) => {
          // Walk ancestor chain for part name mapping
          let partId: PartId | null = null
          let cur: THREE.Object3D | null = obj
          while (cur && cur !== scene && !partId) {
            if (cur.name) partId = inferPartId(cur.name)
            cur = cur.parent
          }

          if (obj.name && partId && ROTOR_RATES[partId] && obj.type === 'Group') {
            rotors.push({ obj, rate: ROTOR_RATES[partId]! })
          }

          if (obj instanceof THREE.Mesh) {
            const geom = obj.geometry as THREE.BufferGeometry
            if (geom.index) triangles += Math.floor(geom.index.count / 3)
            else if (geom.attributes.position) triangles += Math.floor(geom.attributes.position.count / 3)

            if (partId) mappedSet.add(partId)
            else if (obj.name) unmapped.add(obj.name)

            const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material
            const stdMat = srcMat instanceof THREE.MeshStandardMaterial
              ? srcMat.clone()
              : new THREE.MeshStandardMaterial({
                  color: (srcMat as { color?: THREE.Color })?.color ?? '#94a3b8',
                  metalness: 0.72,
                  roughness: 0.35,
                })
            obj.material = stdMat
            obj.userData.partId = partId

            collected.push({
              mesh: obj,
              partId,
              baseColor: stdMat.color.clone(),
              baseOpacity: stdMat.opacity,
              baseTransparent: stdMat.transparent,
              baseEmissive: stdMat.emissive.clone(),
              baseEmissiveIntensity: stdMat.emissiveIntensity,
            })
          }
        })

        rotorRefs.current = rotors
        setEntries(collected)
        setRoot(wrapper)
        onLoaded?.({
          meshCount: collected.length,
          triangleCount: triangles,
          mappedParts: Array.from(mappedSet),
          unmappedNodes: Array.from(unmapped).slice(0, 12),
        })
      },
      undefined,
      (err) => {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Failed to parse GLTF/GLB asset.'
        onError?.(msg)
      },
    )

    return () => {
      cancelled = true
    }
  }, [source.url, onLoaded, onError])

  // Apply interactive highlighting, isolation, X-ray, status colors, and cutaway clipping
  useMemo(() => {
    for (const e of entries) {
      const m = e.mesh.material as THREE.MeshStandardMaterial
      const id = e.partId
      const visible = !c.isolate || (id ? c.isolate.includes(id) : false)
      e.mesh.visible = visible

      const hov = id !== null && c.hovered === id
      const sel = id !== null && c.selected === id
      const hl = id !== null && !!c.highlight && c.highlight.includes(id)
      const dim = !!c.highlight && !hl
      const st = id ? c.status?.[id] : undefined

      m.emissive.copy(e.baseEmissive)
      m.emissiveIntensity = e.baseEmissiveIntensity
      if (hl) { m.emissive.set('#0ea5e9'); m.emissiveIntensity = 0.45 }
      if (sel) { m.emissive.set('#38bdf8'); m.emissiveIntensity = 0.55 }
      if (hov) { m.emissive.set('#22d3ee'); m.emissiveIntensity = 0.75 }
      if (st === 'warn') { m.emissive.set('#f59e0b'); m.emissiveIntensity = 0.7 }
      if (st === 'alert') { m.emissive.set('#ef4444'); m.emissiveIntensity = 0.9 }

      let targetOp = e.baseOpacity
      if (c.xray && (id === 'casing' || id === 'intake' || id === 'combustor' || id === 'tank' || id === null)) {
        targetOp = Math.min(targetOp, id === 'casing' ? 0.14 : 0.28)
      }
      if (dim) targetOp = Math.min(targetOp, 0.16)

      m.opacity = targetOp
      m.transparent = e.baseTransparent || targetOp < 1
      m.depthWrite = targetOp >= 1
      m.clippingPlanes = c.clip.constant < 1e3 ? [c.clip] : []
      m.side = c.clip.constant < 1e3 ? THREE.DoubleSide : THREE.FrontSide
      m.needsUpdate = true
    }
  }, [entries, c.hovered, c.selected, c.highlight, c.isolate, c.xray, c.status, c.clip.constant, c.clip])

  useFrame((_, dt) => {
    if (!c.running) return
    const step = Math.min(dt, 0.05) * c.speed
    for (const r of rotorRefs.current) {
      r.obj.rotation.x += step * r.rate
    }
  })

  if (!root) return null

  return (
    <primitive
      object={root}
      onPointerOver={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
        if (!c.interactive) return
        const partId = e.object.userData?.partId as PartId | null | undefined
        if (partId) {
          e.stopPropagation()
          c.onHover(partId)
          document.body.style.cursor = 'pointer'
        }
      }}
      onPointerOut={() => {
        if (!c.interactive) return
        c.onHover(null)
        document.body.style.cursor = ''
      }}
      onClick={(e: { stopPropagation: () => void; object: THREE.Object3D }) => {
        if (!c.interactive) return
        const partId = e.object.userData?.partId as PartId | null | undefined
        if (partId) {
          e.stopPropagation()
          c.onSelect(partId)
        }
      }}
    />
  )
}
