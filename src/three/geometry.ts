import * as THREE from 'three'

/** Fuel line from the LH2 tank outlet down to the injector manifold. */
export const FUEL_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-1.1, 3.35, 0), new THREE.Vector3(-0.8, 2.9, 0), new THREE.Vector3(-0.35, 2.3, 0),
  new THREE.Vector3(-0.05, 1.5, 0), new THREE.Vector3(0.0, 0.66, 0),
])

/** Heat-exchanger coil wrapped around the exhaust nozzle. */
export const HELIX = new THREE.CatmullRomCurve3(
  Array.from({ length: 70 }, (_, i) => {
    const t = i / 69
    const x = 3.55 + t * 1.2
    const r = 0.9 - ((x - 3.4) / 1.5) * 0.28 + 0.06
    const a = t * Math.PI * 2 * 4
    return new THREE.Vector3(x, r * Math.cos(a), r * Math.sin(a))
  }),
)

// Lathe profiles: [radius, axial position]
export const NACELLE: [number, number][] = [[1.62, -4.3], [1.66, -3.2], [1.6, -1.0], [1.5, 0.8], [1.3, 2.0], [1.12, 3.0]]
export const INTAKE: [number, number][] = [[1.32, -4.3], [1.26, -4.7], [1.3, -5.0], [1.43, -5.06], [1.58, -4.9], [1.65, -4.55], [1.62, -4.3]]
export const CORE_COWL: [number, number][] = [[0.98, -3.5], [0.98, -2.0], [0.96, 0.0], [0.92, 1.6], [0.9, 3.4]]
export const COMBUSTOR_SHELL: [number, number][] = [[0.9, 0.05], [0.93, 0.8], [0.88, 1.65]]
export const NOZZLE: [number, number][] = [[0.9, 3.4], [0.78, 4.2], [0.62, 4.95]]
