import { useState } from 'react'
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { QUIZ } from '../data/quiz'
import { Page, PageHeader } from '../components/ui'

export default function Quiz() {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const q = QUIZ[i]
  const answered = picked !== null
  const choose = (k: number) => { if (answered) return; setPicked(k); if (k === q.answer) setScore((s) => s + 1) }
  const next = () => { if (i === QUIZ.length - 1) setDone(true); else { setI(i + 1); setPicked(null) } }
  const restart = () => { setI(0); setPicked(null); setScore(0); setDone(false) }
  const pct = Math.round((score / QUIZ.length) * 100)
  return (
    <>
      <PageHeader eyebrow="Knowledge test" title="Test Your Understanding">Fifteen questions on engines, hydrogen, combustion, turbines and sustainability.</PageHeader>
      <Page>
        <div className="mx-auto max-w-2xl">
          {done ? (
            <div className="glass p-8 text-center" aria-live="polite">
              <h2 className="text-3xl font-extrabold text-white">Score: {score} / {QUIZ.length}</h2>
              <p className="mt-1 text-4xl font-black text-cyan-300">{pct}%</p>
              <p className="mt-3 text-slate-300">{pct >= 80 ? 'Excellent: you have a strong grasp of hydrogen propulsion.' : pct >= 50 ? 'Good start. Revisit the How It Works and Knowledge pages to fill the gaps.' : 'Keep exploring the lab and try again.'}</p>
              <button className="btn btn-primary mt-5" onClick={restart}><RotateCcw size={15} />Restart quiz</button>
            </div>
          ) : (
            <div className="glass p-6">
              <div className="mb-3 flex justify-between text-xs font-semibold text-slate-400"><span>Question {i + 1} of {QUIZ.length}</span><span>Score {score}</span></div>
              <div className="mb-4 h-1.5 rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${((i + (answered ? 1 : 0)) / QUIZ.length) * 100}%` }} /></div>
              <h2 className="text-lg font-bold text-white">{q.q}</h2>
              <ul className="mt-4 space-y-2">
                {q.options.map((o, k) => {
                  const right = answered && k === q.answer
                  const wrong = answered && k === picked && k !== q.answer
                  return (
                    <li key={o}>
                      <button onClick={() => choose(k)} disabled={answered && !right && !wrong} aria-pressed={picked === k}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${right ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100' : wrong ? 'border-red-400 bg-red-500/15 text-red-100' : 'border-cyan-400/20 bg-slate-950/40 text-slate-100 hover:border-cyan-400'}`}>
                        {o}{right && <CheckCircle2 size={18} className="text-emerald-400" />}{wrong && <XCircle size={18} className="text-red-400" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
              {answered && (
                <div className="mt-4 rounded-xl border border-cyan-400/25 bg-cyan-400/5 p-3 text-sm" aria-live="polite">
                  <strong className={picked === q.answer ? 'text-emerald-300' : 'text-red-300'}>{picked === q.answer ? 'Correct. ' : `Not quite. Correct answer: ${q.options[q.answer]}. `}</strong>{q.why}
                </div>
              )}
              <div className="mt-4 flex justify-between"><button className="btn" onClick={restart}><RotateCcw size={15} />Restart</button><button className="btn btn-primary" disabled={!answered} onClick={next}>{i === QUIZ.length - 1 ? 'See score' : 'Next question'}</button></div>
            </div>
          )}
        </div>
      </Page>
    </>
  )
}
