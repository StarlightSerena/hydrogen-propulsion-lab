import { useCallback, useEffect, useRef, useState } from 'react'
import { checkBackendHealth, stepTransientBackend } from '../utils/api'
import { computeTargets, DEFAULT_INPUTS, type Metrics, type SimInputs } from '../utils/calculations'

export interface Sample extends Metrics {
  time: number
}

const SMOOTH_KEYS: (keyof Metrics)[] = [
  'rpm', 'n1Rpm', 'n1Pct', 'n2Pct', 'pr', 'fpr', 'bpr',
  't25', 't3', 't4', 't45', 't5', 'p3', 'p5',
  'fuel', 'airflow', 'bypassAirflow', 've', 'v19',
  'thrust', 'coreThrust', 'bypassThrust', 'tsfc',
  'etaThermal', 'etaPropulsive', 'etaOverall', 'surgeMargin',
  'nox', 'h2o', 'hxPowerKw', 'h2TempK',
]

const NOISE: Partial<Record<keyof Metrics, number>> = {
  rpm: 35, n1Rpm: 12, pr: 0.12, t3: 2.2, t4: 4.5, t5: 3.5,
  fuel: 0.003, airflow: 0.2, ve: 2.2, thrust: 0.18, nox: 0.008,
}

function stepLocal(inputs: SimInputs, cur: Metrics, dt: number): Metrics {
  const tg = computeTargets(inputs)
  const kSpool = 1 - Math.exp(-dt / 1.1)
  const next = structuredClone(cur)
  for (const k of SMOOTH_KEYS) {
    const a = cur[k] as number
    const b = tg[k] as number
    const jitter = NOISE[k] ? (Math.random() - 0.5) * NOISE[k]! : 0
    ;(next as unknown as Record<string, unknown>)[k] = a + (b - a) * kSpool + jitter
  }
  next.t2 = tg.t2
  next.nozzleChoked = tg.nozzleChoked
  next.stations = tg.stations
  return next
}

export function useSimulation() {
  const [inputs, setInputs] = useState<SimInputs>(DEFAULT_INPUTS)
  const [running, setRunning] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [backendOnline, setBackendOnline] = useState(false)
  const [solverMode, setSolverMode] = useState<'auto' | 'local'>('auto')
  const [solverTag, setSolverTag] = useState('Local Brayton-v2 (TS)')

  const inputsRef = useRef(inputs)
  inputsRef.current = inputs
  const cur = useRef<Metrics>(computeTargets(DEFAULT_INPUTS))
  const clock = useRef(0)
  const inFlight = useRef(false)

  const [history, setHistory] = useState<Sample[]>(() => {
    const t = computeTargets(DEFAULT_INPUTS)
    return Array.from({ length: 40 }, (_, i) => ({ ...t, time: i - 40 }))
  })

  useEffect(() => {
    let active = true
    const probe = async () => {
      const h = await checkBackendHealth()
      if (!active) return
      setBackendOnline(h.ok)
      setSolverTag(h.ok && solverMode === 'auto' ? `FastAPI (${h.solver ?? 'hydrogen-brayton-v2'})` : 'Local Brayton-v2 (TS)')
    }
    probe()
    const id = window.setInterval(probe, 10000)
    return () => {
      active = false
      window.clearInterval(id)
    }
  }, [solverMode])

  useEffect(() => {
    if (!running) return
    const dt = 0.5
    const id = window.setInterval(async () => {
      if (document.hidden || inFlight.current) return
      inFlight.current = true
      try {
        let next: Metrics
        if (backendOnline && solverMode === 'auto') {
          try {
            next = await stepTransientBackend(inputsRef.current, cur.current, dt)
          } catch {
            setBackendOnline(false)
            next = stepLocal(inputsRef.current, cur.current, dt)
          }
        } else {
          next = stepLocal(inputsRef.current, cur.current, dt)
        }
        cur.current = next
        clock.current += 1
        const s: Sample = { ...next, time: clock.current }
        setHistory((h) => [...h.slice(-59), s])
      } finally {
        inFlight.current = false
      }
    }, 500 / speed)
    return () => window.clearInterval(id)
  }, [running, speed, backendOnline, solverMode])

  const applyInputs = useCallback((next: SimInputs) => {
    setInputs(next)
  }, [])

  const reset = useCallback(() => {
    setInputs(DEFAULT_INPUTS)
    cur.current = computeTargets(DEFAULT_INPUTS)
    clock.current = 0
    const t = cur.current
    setHistory(Array.from({ length: 40 }, (_, i) => ({ ...t, time: i - 40 })))
  }, [])

  return {
    inputs,
    setInputs: applyInputs,
    running,
    setRunning,
    speed,
    setSpeed,
    history,
    latest: history[history.length - 1],
    reset,
    backendOnline,
    solverMode,
    setSolverMode,
    solverTag,
  }
}
