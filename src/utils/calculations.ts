/**
 * Multi-station, two-spool high-bypass hydrogen turbofan thermodynamic cycle solver
 * (ISA atmosphere, variable c_p(T)/gamma(T) for dry air vs H2O-rich combustion gas,
 * HPT->HPC and LPT->Fan+LPC work matching, cryogenic HX recovery, choked nozzle check).
 *
 * Educational/conceptual model — NOT certified manufacturer performance data.
 */

export interface SimInputs {
  throttle: number // %
  airflow: number // %
  phi: number // equivalence ratio
  altitude: number // m (0..14000)
  mach: number // 0..0.88
  isaOffset: number // K (-15..+25)
}

export interface StationState {
  station: string
  name: string
  tempK: number
  pressBar: number
}

export interface Metrics {
  rpm: number
  n1Rpm: number
  n1Pct: number
  n2Pct: number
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
  bypassAirflow: number
  ve: number
  v19: number
  thrust: number
  coreThrust: number
  bypassThrust: number
  tsfc: number
  etaThermal: number
  etaPropulsive: number
  etaOverall: number
  surgeMargin: number
  nox: number
  h2o: number
  hxPowerKw: number
  h2TempK: number
  nozzleChoked: boolean
  stations: StationState[]
}

export interface FlightPreset {
  id: string
  label: string
  description: string
  inputs: SimInputs
}

export const DEFAULT_INPUTS: SimInputs = {
  throttle: 70,
  airflow: 60,
  phi: 0.35,
  altitude: 0,
  mach: 0.0,
  isaOffset: 0,
}

export const FLIGHT_PRESETS: FlightPreset[] = [
  {
    id: 'takeoff',
    label: 'Sea-Level Takeoff',
    description: 'Max thrust at sea level static (Mach 0.0, 0 m)',
    inputs: { throttle: 96, airflow: 92, phi: 0.44, altitude: 0, mach: 0.0, isaOffset: 10 },
  },
  {
    id: 'climb',
    label: 'Climb (6 km)',
    description: 'High-power climb at 6,000 m, Mach 0.55',
    inputs: { throttle: 85, airflow: 80, phi: 0.39, altitude: 6000, mach: 0.55, isaOffset: 0 },
  },
  {
    id: 'cruise',
    label: 'Mach 0.80 Cruise',
    description: 'Typical subsonic cruise at 11,000 m, lean H2 burn',
    inputs: { throttle: 72, airflow: 68, phi: 0.33, altitude: 11000, mach: 0.8, isaOffset: 0 },
  },
  {
    id: 'descent',
    label: 'Idle Descent',
    description: 'Low-power descent at 4,000 m, Mach 0.45',
    inputs: { throttle: 20, airflow: 35, phi: 0.19, altitude: 4000, mach: 0.45, isaOffset: 0 },
  },
  {
    id: 'lean_test',
    label: 'Ultra-Lean Stability',
    description: 'Low-NOx lean limit check near blowout boundary',
    inputs: { throttle: 60, airflow: 75, phi: 0.13, altitude: 0, mach: 0.0, isaOffset: 0 },
  },
]

/** Stoichiometric hydrogen-air fuel/air mass ratio (≈0.0292). */
export const H2_STOICH_FAR = 0.0292
const LHV_H2_J_KG = 120.0e6
const R_AIR = 287.05
const R_GAS = 295.0
const LH2_STORAGE_TEMP_K = 20.3

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

function isaAtmosphere(altM: number, isaOffset: number): [number, number] {
  const h = clamp(altM, 0, 14000)
  if (h <= 11000) {
    const tStd = 288.15 - 0.0065 * h
    const p = 101325 * Math.pow(tStd / 288.15, 5.25588)
    return [tStd + isaOffset, p]
  }
  const tStd = 216.65
  const p11 = 101325 * Math.pow(216.65 / 288.15, 5.25588)
  const p = p11 * Math.exp((-9.80665 * (h - 11000)) / (R_AIR * 216.65))
  return [tStd + isaOffset, p]
}

function cpAir(tK: number): number {
  const t = clamp(tK, 200, 1600)
  return 985 + 0.068 * t + 8.5e-5 * t * t
}

function cpH2Gas(tK: number, phi: number): number {
  const t = clamp(tK, 300, 2400)
  const h2oBoost = 1 + 0.16 * clamp(phi, 0, 1)
  return (1010 + 0.145 * t + 3.2e-5 * t * t) * h2oBoost
}

const gammaFromCp = (cp: number, r: number) => cp / (cp - r)

export function computeTargets(i: SimInputs): Metrics {
  const frac = 0.3 + 0.7 * (clamp(i.throttle, 0, 100) / 100)
  const mach = clamp(i.mach, 0, 0.88)
  const [tAmb, pAmb] = isaAtmosphere(i.altitude, i.isaOffset)

  const cp0 = cpAir(tAmb)
  const g0 = gammaFromCp(cp0, R_AIR)
  const a0 = Math.sqrt(g0 * R_AIR * tAmb)
  const v0 = mach * a0
  const ramFactor = 1 + 0.5 * (g0 - 1) * mach * mach
  const etaIntake = 0.995 - 0.025 * Math.max(0, mach - 0.55)
  const t2 = tAmb * ramFactor
  const p2 = pAmb * Math.pow(1 + etaIntake * (ramFactor - 1), g0 / (g0 - 1))

  const n1Pct = 26 + 74 * Math.pow(frac, 0.92)
  const n2Pct = 54 + 46 * Math.pow(frac, 0.85)
  const n1Rpm = 3400 * (n1Pct / 100)
  const rpm = 13200 * (n2Pct / 100)

  const rhoRatio = (p2 / 101325) * (288.15 / t2)
  const bpr = 10.4 - 1.8 * frac
  const schedule = 0.55 + 0.45 * (clamp(i.airflow, 0, 100) / 100)
  const mCore = (16 + 38 * frac) * schedule * Math.pow(rhoRatio, 0.78)
  const mByp = mCore * bpr

  const fpr = 1 + 0.62 * Math.pow(frac, 1.35)
  const etaFan = 0.905 - 0.03 * Math.abs(frac - 0.82)
  const cpF = cpAir(t2 * 1.08)
  const gF = gammaFromCp(cpF, R_AIR)
  const t13 = t2 * (1 + (Math.pow(fpr, (gF - 1) / gF) - 1) / etaFan)
  const p13 = p2 * fpr
  const wFan = (mCore + mByp) * cpF * (t13 - t2)

  const nprByp = p13 / pAmb
  const v19 = 0.985 * Math.sqrt(Math.max(0, 2 * cpF * t13 * (1 - Math.pow(1 / Math.max(1.001, nprByp), (gF - 1) / gF))))
  const fBypN = mByp * Math.max(0, v19 - v0)

  const prLpc = 1 + 1.85 * Math.pow(frac, 1.25)
  const etaLpc = 0.89
  const cpL = cpAir(t13 * 1.1)
  const gL = gammaFromCp(cpL, R_AIR)
  const t25 = t13 * (1 + (Math.pow(prLpc, (gL - 1) / gL) - 1) / etaLpc)
  const p25 = p13 * prLpc
  const wLpc = mCore * cpL * (t25 - t13)

  const prHpc = 1 + 11.4 * Math.pow(frac, 1.45)
  const etaHpc = 0.885 - 0.025 * (1 - clamp(i.airflow, 0, 100) / 100)
  const t3Est = t25 * Math.pow(prHpc, 0.2857 / etaHpc)
  const cpH = cpAir(0.5 * (t25 + t3Est))
  const gH = gammaFromCp(cpH, R_AIR)
  const t3 = t25 * (1 + (Math.pow(prHpc, (gH - 1) / gH) - 1) / etaHpc)
  const p3 = p25 * prHpc
  const opr = p3 / p2

  const bleedCool = 0.11
  const mCombAir = mCore * (1 - bleedCool)
  const wHpc = mCore * cpH * (t3 - t25)
  const surgeMargin = Math.max(2, 29 - 9.5 * frac - 6.5 * (1 - i.airflow / 100) + 2 * (mach - 0.4))

  const mFuel = mCombAir * i.phi * H2_STOICH_FAR
  const etaB = i.phi >= 0.15 ? 0.995 : 0.995 - (0.14 * (0.15 - i.phi)) / 0.05
  const p4 = p3 * 0.955

  const m4 = mCombAir + mFuel
  let t4 = t3 + 900
  for (let iter = 0; iter < 4; iter++) {
    const cpG = cpH2Gas(0.5 * (t3 + t4), i.phi)
    const qComb = mFuel * LHV_H2_J_KG * etaB
    t4 = t3 + qComb / (m4 * cpG)
  }

  const etaMech = 0.99
  const cpHpt = cpH2Gas(t4 - 180, i.phi)
  const dtHpt = wHpc / (m4 * cpHpt * etaMech)
  const t45Raw = Math.max(500, t4 - dtHpt)
  const etaHpt = 0.9
  const gHpt = gammaFromCp(cpHpt, R_GAS)
  const prHpt = Math.pow(Math.max(0.25, 1 - (t4 - t45Raw) / (t4 * etaHpt)), -gHpt / (gHpt - 1))
  const p45 = p4 / prHpt
  const m45 = mCore + mFuel
  const t45 = (m4 * cpHpt * t45Raw + mCore * bleedCool * cpAir(t3) * t3) / (m45 * cpHpt)

  const cpLpt = cpH2Gas(t45 - 150, i.phi)
  const dtLpt = (wFan + wLpc) / (m45 * cpLpt * etaMech)
  const t5 = Math.max(420, t45 - dtLpt)
  const etaLpt = 0.91
  const gLpt = gammaFromCp(cpLpt, R_GAS)
  const prLpt = Math.pow(Math.max(0.22, 1 - (t45 - t5) / (t45 * etaLpt)), -gLpt / (gLpt - 1))
  const p5 = Math.max(pAmb * 1.02, p45 / prLpt)

  const hxPowerEff = 0.42
  const cpH2Fuel = 14300
  const h2TempK = Math.min(420, LH2_STORAGE_TEMP_K + hxPowerEff * Math.max(0, t5 - LH2_STORAGE_TEMP_K))
  const hxPowerKw = (mFuel * cpH2Fuel * (h2TempK - LH2_STORAGE_TEMP_K)) / 1000

  const cpNoz = cpH2Gas(t5, i.phi)
  const gNoz = gammaFromCp(cpNoz, R_GAS)
  const nprCrit = Math.pow((gNoz + 1) / 2, gNoz / (gNoz - 1))
  const nprCore = p5 / pAmb
  const nozzleChoked = nprCore >= nprCrit
  const cFg = 0.985
  let veEff: number
  let fCoreN: number
  if (nozzleChoked) {
    const t9 = t5 * (2 / (gNoz + 1))
    const veExit = cFg * Math.sqrt(gNoz * R_GAS * t9)
    const p9 = p5 / nprCrit
    const a9 = (m45 * R_GAS * t9) / (p9 * Math.max(1, veExit))
    fCoreN = m45 * (veExit - v0) + (p9 - pAmb) * a9
    veEff = veExit + ((p9 - pAmb) * a9) / Math.max(0.1, m45)
  } else {
    veEff = cFg * Math.sqrt(Math.max(0, 2 * cpNoz * t5 * (1 - Math.pow(1 / Math.max(1.001, nprCore), (gNoz - 1) / gNoz))))
    fCoreN = m45 * Math.max(0, veEff - v0)
  }

  const thrust = Math.max(0, (fCoreN + fBypN) / 1000)
  const coreThrust = Math.max(0, fCoreN / 1000)
  const bypassThrust = Math.max(0, fBypN / 1000)
  const tsfc = (mFuel * 1000) / Math.max(0.1, thrust)

  const fuelPower = mFuel * LHV_H2_J_KG
  const keJet = 0.5 * m45 * (veEff * veEff - v0 * v0) + 0.5 * mByp * (v19 * v19 - v0 * v0)
  const thrustPower = thrust * 1000 * Math.max(1, v0)
  const etaThermal = clamp((100 * keJet) / Math.max(1, fuelPower), 0, 72)
  const etaPropulsive = v0 < 1 ? 0 : clamp((100 * thrustPower) / Math.max(1, keJet), 0, 92)
  const etaOverall = v0 < 1 ? 0 : (etaThermal * etaPropulsive) / 100

  const nox = Math.pow(Math.max(1, p3 / 101325) / 25, 0.4) * Math.exp((t4 - 1600) / 195)
  const h2o = mFuel * 8.94

  const stations: StationState[] = [
    { station: '0', name: 'Ambient', tempK: Number(tAmb.toFixed(1)), pressBar: Number((pAmb / 1e5).toFixed(3)) },
    { station: '2', name: 'Intake / Fan Face', tempK: Number(t2.toFixed(1)), pressBar: Number((p2 / 1e5).toFixed(3)) },
    { station: '25', name: 'LPC Exit', tempK: Number(t25.toFixed(1)), pressBar: Number((p25 / 1e5).toFixed(3)) },
    { station: '3', name: 'HPC Exit', tempK: Number(t3.toFixed(1)), pressBar: Number((p3 / 1e5).toFixed(2)) },
    { station: '4', name: 'Combustor Exit', tempK: Number(t4.toFixed(1)), pressBar: Number((p4 / 1e5).toFixed(2)) },
    { station: '45', name: 'HPT Exit', tempK: Number(t45.toFixed(1)), pressBar: Number((p45 / 1e5).toFixed(2)) },
    { station: '5', name: 'LPT Exit', tempK: Number(t5.toFixed(1)), pressBar: Number((p5 / 1e5).toFixed(2)) },
    { station: '9', name: 'Core Nozzle', tempK: Number((t5 * 0.85).toFixed(1)), pressBar: Number((pAmb / 1e5).toFixed(3)) },
  ]

  return {
    rpm,
    n1Rpm,
    n1Pct,
    n2Pct,
    pr: opr,
    fpr,
    bpr,
    t2,
    t25,
    t3,
    t4,
    t45,
    t5,
    p3: p3 / 1e5,
    p5: p5 / 1e5,
    fuel: mFuel,
    airflow: mCore,
    bypassAirflow: mByp,
    ve: veEff,
    v19,
    thrust,
    coreThrust,
    bypassThrust,
    tsfc,
    etaThermal,
    etaPropulsive,
    etaOverall,
    surgeMargin,
    nox,
    h2o,
    hxPowerKw,
    h2TempK,
    nozzleChoked,
    stations,
  }
}
