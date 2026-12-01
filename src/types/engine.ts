export type PartId =
  | 'intake' | 'fan' | 'lpc' | 'hpc' | 'injectors' | 'combustor' | 'hpt' | 'lpt'
  | 'nozzle' | 'casing' | 'fuelSystem' | 'thermal' | 'tank'
export type ViewMode = 'exterior' | 'cutaway' | 'exploded' | 'component' | 'flow'
export type Status = 'ok' | 'warn' | 'alert'
export type Maturity = 'established' | 'adapted' | 'experimental'

export interface FlowConfig { air: boolean; hydrogen: boolean; combustion: boolean; exhaust: boolean }

export interface GltfSource {
  name: string
  url: string
  sizeBytes?: number
  source: 'builtin' | 'local' | 'uploaded'
}

export interface GltfMetadata {
  meshCount: number
  triangleCount: number
  mappedParts: PartId[]
  unmappedNodes: string[]
}

export interface PartInfo {
  id: PartId
  name: string
  center: [number, number, number]
  radius: number
  color: string
  maturity: Maturity
  purpose: string
  how: string
  materials: string
  importance: string
  challenges: string[]
  diagram: string[]
}

export interface Sensor { id: PartId; label: string; value: string; status: Status }

export interface SceneProps {
  mode?: ViewMode
  selected?: PartId | null
  onSelect?: (id: PartId | null) => void
  showLabels?: boolean
  labelIds?: PartId[]
  speed?: number
  running?: boolean
  highlight?: PartId[] | null
  isolate?: PartId[] | null
  focus?: PartId[] | null
  flow?: FlowConfig
  xray?: boolean
  autoRotate?: boolean
  resetSignal?: number
  interactive?: boolean
  zoom?: boolean
  showGrid?: boolean
  status?: Partial<Record<PartId, Status>>
  sensors?: Sensor[]
  gltfSource?: GltfSource | null
  onGltfLoaded?: (meta: GltfMetadata) => void
  onGltfError?: (message: string) => void
  exportSignal?: number
  onExportedGlb?: (blob: Blob) => void
}
