import { createContext, useContext } from 'react'
import type * as THREE from 'three'
import type { PartId, Status } from '../types/engine'

export interface EngineCtxValue {
  hovered: PartId | null
  selected: PartId | null
  highlight: PartId[] | null
  isolate: PartId[] | null
  xray: boolean
  explode: number
  showLabels: boolean
  labelIds: PartId[] | null
  speed: number
  running: boolean
  interactive: boolean
  status?: Partial<Record<PartId, Status>>
  onHover: (id: PartId | null) => void
  onSelect: (id: PartId | null) => void
  clip: THREE.Plane
  simple: boolean
}
export const EngineCtx = createContext<EngineCtxValue>(null as unknown as EngineCtxValue)
export const useEngine = () => useContext(EngineCtx)
