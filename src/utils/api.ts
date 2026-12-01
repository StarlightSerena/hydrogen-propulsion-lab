import type { GltfSource, Status } from '../types/engine'
import type { Metrics, SimInputs, StationState } from './calculations'

interface BackendMetrics {
  rpm: number
  n1_rpm: number
  n1_pct: number
  n2_pct: number
  pr: number
  fpr: number
  bpr: number
  t2: number
  t25: number
  t3: number
  t4: number
  t45: number
  t5: number
  p3: number
  p5: number
  fuel: number
  airflow: number
  bypass_airflow: number
  ve: number
  v19: number
  thrust: number
  core_thrust: number
  bypass_thrust: number
  tsfc: number
  eta_thermal: number
  eta_propulsive: number
  eta_overall: number
  surge_margin: number
  nox: number
  h2o: number
  hx_power_kw: number
  h2_temp_k: number
  nozzle_choked: boolean
  stations: { station: string; name: string; temp_k: number; press_bar: number }[]
}

const toBackendInputs = (i: SimInputs) => ({
  throttle: i.throttle,
  airflow: i.airflow,
  phi: i.phi,
  altitude: i.altitude,
  mach: i.mach,
  isa_offset: i.isaOffset,
})

const toBackendMetrics = (m: Metrics): BackendMetrics => ({
  rpm: m.rpm,
  n1_rpm: m.n1Rpm,
  n1_pct: m.n1Pct,
  n2_pct: m.n2Pct,
  pr: m.pr,
  fpr: m.fpr,
  bpr: m.bpr,
  t2: m.t2,
  t25: m.t25,
  t3: m.t3,
  t4: m.t4,
  t45: m.t45,
  t5: m.t5,
  p3: m.p3,
  p5: m.p5,
  fuel: m.fuel,
  airflow: m.airflow,
  bypass_airflow: m.bypassAirflow,
  ve: m.ve,
  v19: m.v19,
  thrust: m.thrust,
  core_thrust: m.coreThrust,
  bypass_thrust: m.bypassThrust,
  tsfc: m.tsfc,
  eta_thermal: m.etaThermal,
  eta_propulsive: m.etaPropulsive,
  eta_overall: m.etaOverall,
  surge_margin: m.surgeMargin,
  nox: m.nox,
  h2o: m.h2o,
  hx_power_kw: m.hxPowerKw,
  h2_temp_k: m.h2TempK,
  nozzle_choked: m.nozzleChoked,
  stations: m.stations.map((s) => ({ station: s.station, name: s.name, temp_k: s.tempK, press_bar: s.pressBar })),
})

const fromBackendMetrics = (b: BackendMetrics): Metrics => ({
  rpm: b.rpm,
  n1Rpm: b.n1_rpm,
  n1Pct: b.n1_pct,
  n2Pct: b.n2_pct,
  pr: b.pr,
  fpr: b.fpr,
  bpr: b.bpr,
  t2: b.t2,
  t25: b.t25,
  t3: b.t3,
  t4: b.t4,
  t45: b.t45,
  t5: b.t5,
  p3: b.p3,
  p5: b.p5,
  fuel: b.fuel,
  airflow: b.airflow,
  bypassAirflow: b.bypass_airflow,
  ve: b.ve,
  v19: b.v19,
  thrust: b.thrust,
  coreThrust: b.core_thrust,
  bypassThrust: b.bypass_thrust,
  tsfc: b.tsfc,
  etaThermal: b.eta_thermal,
  etaPropulsive: b.eta_propulsive,
  etaOverall: b.eta_overall,
  surgeMargin: b.surge_margin,
  nox: b.nox,
  h2o: b.h2o,
  hxPowerKw: b.hx_power_kw,
  h2TempK: b.h2_temp_k,
  nozzleChoked: b.nozzle_choked,
  stations: b.stations.map<StationState>((s) => ({ station: s.station, name: s.name, tempK: s.temp_k, pressBar: s.press_bar })),
})

export async function checkBackendHealth(): Promise<{ ok: boolean; solver?: string }> {
  try {
    const r = await fetch('/api/health', { signal: AbortSignal.timeout(1200) })
    if (!r.ok) return { ok: false }
    const j = (await r.json()) as { status?: string; solver?: string }
    return { ok: j.status === 'ok', solver: j.solver }
  } catch {
    return { ok: false }
  }
}

export async function stepTransientBackend(inputs: SimInputs, current: Metrics, dt: number): Promise<Metrics> {
  const r = await fetch('/api/simulate/transient', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs: toBackendInputs(inputs), current: toBackendMetrics(current), dt }),
    signal: AbortSignal.timeout(1800),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return fromBackendMetrics((await r.json()) as BackendMetrics)
}

export interface BackendTwinAnalysis {
  ew: Record<string, number>
  statuses: Record<string, Status>
  score: number
  overall: Status
  worst_channel: string
  estimated_rul_cycles: number
  recommendation: string
}

export async function analyzeTwinBackend(payload: { temp: number; vib: number; press: number; flow: number; ew: Record<string, number> }): Promise<BackendTwinAnalysis> {
  const r = await fetch('/api/twin/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(1500),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return (await r.json()) as BackendTwinAnalysis
}

export async function listBackendModels(): Promise<GltfSource[]> {
  const r = await fetch('/api/models', { signal: AbortSignal.timeout(1500) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const j = (await r.json()) as { models: { name: string; url: string; size_bytes: number; source: 'builtin' | 'uploaded' }[] }
  return j.models.map((m) => ({ name: m.name, url: m.url, sizeBytes: m.size_bytes, source: m.source }))
}

export async function uploadBackendModel(file: File): Promise<GltfSource> {
  const fd = new FormData()
  fd.append('file', file)
  const r = await fetch('/api/models/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(10000) })
  if (!r.ok) {
    const err = await r.json().catch(() => ({ detail: `HTTP ${r.status}` }))
    throw new Error((err as { detail?: string }).detail ?? `HTTP ${r.status}`)
  }
  const m = (await r.json()) as { name: string; url: string; size_bytes: number; source: 'uploaded' }
  return { name: m.name, url: m.url, sizeBytes: m.size_bytes, source: m.source }
}
