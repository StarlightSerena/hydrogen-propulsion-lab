import { useCallback, useEffect, useRef, useState } from 'react'

/** Step sequencer for the How-It-Works simulation (play / pause / restart / next / prev / speed). */
export function useEngineAnimation(count: number, stepMs = 7500) {
  const [step, setStep] = useState(0)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [speed, setSpeed] = useState(1)
  const stepRef = useRef(0)
  const progRef = useRef(0)

  const goTo = useCallback((s: number) => {
    const n = Math.max(0, Math.min(count - 1, s))
    stepRef.current = n; progRef.current = 0
    setStep(n); setProgress(0)
  }, [count])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    let lastUi = 0
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100)
      last = now
      if (!document.hidden) {
        progRef.current += (dt * speed) / stepMs
        if (progRef.current >= 1) {
          if (stepRef.current >= count - 1) {
            progRef.current = 1
            setProgress(1); setPlaying(false)
            return
          }
          stepRef.current += 1; progRef.current = 0
          setStep(stepRef.current)
        }
        if (now - lastUi > 80) { lastUi = now; setProgress(progRef.current) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, speed, count, stepMs])

  return {
    step, progress, playing, started, speed, setSpeed, goTo,
    play: () => { if (progRef.current >= 1 && stepRef.current >= count - 1) goTo(0); setStarted(true); setPlaying(true) },
    pause: () => setPlaying(false),
    restart: () => { goTo(0); setStarted(true); setPlaying(true) },
    next: () => goTo(stepRef.current + 1),
    prev: () => goTo(stepRef.current - 1),
  }
}
