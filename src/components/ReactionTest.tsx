// Test de réflexes : toucher la zone dès qu'elle passe au vert, 5 essais, médiane retenue.
import { useEffect, useRef, useState } from 'react'
import { median, useVigilance } from '../lib/vigilance'

const TRIALS = 5
const MIN_DELAY_MS = 1500
const MAX_EXTRA_DELAY_MS = 2500

type Phase = 'idle' | 'waiting' | 'go' | 'early' | 'done'

const ZONE: Record<Exclude<Phase, 'idle' | 'done'>, { className: string; text: string }> = {
  waiting: { className: 'bg-warn', text: 'Attendez le vert…' },
  go: { className: 'bg-ok', text: 'TOUCHEZ !' },
  early: { className: 'bg-danger', text: 'Trop tôt ! Touchez pour refaire cet essai' },
}

export default function ReactionTest() {
  const submit = useVigilance((s) => s.submitReactionTest)
  const [phase, setPhase] = useState<Phase>('idle')
  const [times, setTimes] = useState<number[]>([])
  const [result, setResult] = useState<{ medianMs: number; score: number; isBaseline: boolean } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const goAt = useRef(0)

  useEffect(() => () => clearTimeout(timer.current), [])

  const arm = () => {
    setPhase('waiting')
    timer.current = setTimeout(() => {
      goAt.current = performance.now()
      setPhase('go')
    }, MIN_DELAY_MS + Math.random() * MAX_EXTRA_DELAY_MS)
  }

  const start = () => {
    setTimes([])
    setResult(null)
    arm()
  }

  const onPress = () => {
    if (phase === 'waiting') {
      clearTimeout(timer.current)
      setPhase('early')
    } else if (phase === 'early') {
      arm()
    } else if (phase === 'go') {
      const next = [...times, Math.round(performance.now() - goAt.current)]
      setTimes(next)
      if (next.length < TRIALS) {
        arm()
      } else {
        const medianMs = median(next)
        setResult({ medianMs, ...submit(medianMs) })
        setPhase('done')
      }
    }
  }

  if (phase === 'idle' || phase === 'done') {
    return (
      <div className="flex flex-col gap-3">
        {result && (
          <p className="text-lg">
            Résultat : <span className="font-extrabold">{result.medianMs} ms</span>
            {result.isBaseline ? ' (enregistré comme référence)' : ` · score ${result.score}/100`}
          </p>
        )}
        <button className="btn min-h-16 bg-ink text-xl text-white" onClick={start}>
          {result ? 'Refaire le test' : 'Lancer le test (5 essais)'}
        </button>
      </div>
    )
  }

  const zone = ZONE[phase]
  return (
    <button
      onPointerDown={onPress}
      className={`flex h-64 w-full select-none flex-col items-center justify-center rounded-2xl text-3xl font-extrabold text-white ${zone.className}`}
    >
      {zone.text}
      <span className="mt-2 text-lg font-semibold opacity-90">
        Essai {Math.min(times.length + 1, TRIALS)} / {TRIALS}
      </span>
    </button>
  )
}
