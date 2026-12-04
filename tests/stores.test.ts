// États de l'application. Sans serveur, live.ts fonctionne en local :
// les rapports et alertes arrivent directement dans le store global.
import { beforeEach, describe, expect, it } from 'vitest'
import { PROTOCOLS } from '../shared/missions'
import { useMissions } from '../src/lib/missions'
import { useOuting } from '../src/lib/outing'
import { computeScore, median, useVigilance } from '../src/lib/vigilance'
import { useStore } from '../src/store'
import type { Alert } from '../shared/types'

const alert = (id: string): Alert => ({ id, key: id, level: 'warning', source: 'test', title: id, message: '', ts: 0 })

beforeEach(() => {
  useStore.setState({ alerts: [], vitals: [], telemetry: null, mode: 'connecting' })
})

describe('store global', () => {
  it('ignore une alerte déjà reçue et marque les acquittements', () => {
    const { addAlert, ackAlert } = useStore.getState()
    addAlert(alert('a'))
    addAlert(alert('a'))
    addAlert(alert('b'))
    ackAlert('a')
    const alerts = useStore.getState().alerts
    expect(alerts.map((a) => a.id)).toEqual(['b', 'a'])
    expect(alerts[1].acknowledged).toBe(true)
  })

  it('garde au plus 100 rapports', () => {
    for (let i = 0; i < 120; i++) useStore.getState().addVitals({ ts: i })
    expect(useStore.getState().vitals).toHaveLength(100)
    expect(useStore.getState().vitals[0].ts).toBe(119)
  })
})

describe('vigilance', () => {
  beforeEach(() => {
    useVigilance.setState({ baselineMs: null, lastReactionMs: null, lastScore: null, pending: null, monitoring: false })
  })

  it('calcule le score et la médiane', () => {
    expect(computeScore(300, 300)).toBe(100)
    expect(computeScore(250, 300)).toBe(100)
    expect(computeScore(400, 300)).toBe(50)
    expect(computeScore(900, 300)).toBe(0)
    expect(median([300, 280, 500, 290, 310])).toBe(300)
    expect(median([200, 400])).toBe(300)
  })

  it('enregistre la référence puis alerte si la vigilance baisse', () => {
    const { submitReactionTest } = useVigilance.getState()
    expect(submitReactionTest(300)).toEqual({ score: 100, isBaseline: true })
    expect(submitReactionTest(450)).toEqual({ score: 25, isBaseline: false })
    expect(useStore.getState().vitals[0]).toMatchObject({ reactionMs: 450, vigilanceScore: 25 })
    expect(useStore.getState().alerts[0]).toMatchObject({ key: 'low-vigilance' })

    useVigilance.getState().resetBaseline()
    expect(useVigilance.getState().baselineMs).toBeNull()
  })

  it("envoie l'alerte au QG quand l'explorateur ne répond pas", () => {
    const s = useVigilance.getState()
    s.setMonitoring(true)
    s.setCheckInEvery(15)
    s.triggerCheckIn('Contrôle manuel', 15)
    s.triggerCheckIn('Ignoré : un contrôle est déjà en cours')
    expect(useVigilance.getState().pending?.reason).toBe('Contrôle manuel')

    useVigilance.getState().escalate()
    useVigilance.getState().escalate()
    expect(useStore.getState().alerts.filter((a) => a.key === 'no-response')).toHaveLength(1)

    useVigilance.getState().answerCheckIn()
    expect(useVigilance.getState().pending).toBeNull()
    expect(useStore.getState().vitals[0].note).toMatch(/a répondu après l'alerte/)
  })

  it('confirme au QG une réponse dans les temps', () => {
    useVigilance.getState().triggerCheckIn('Contrôle périodique')
    useVigilance.getState().answerCheckIn()
    useVigilance.getState().answerCheckIn()
    expect(useStore.getState().vitals).toHaveLength(1)
    expect(useStore.getState().vitals[0].note).toMatch(/Contrôle de vigilance OK/)
  })
})

describe('préparation de sortie', () => {
  it('mémorise le plan, le sac, les recharges et la validation', () => {
    const o = useOuting.getState()
    o.setPlan({ days: 2 })
    o.togglePacked('eau')
    o.recharge('radio')
    o.validate()
    const s = useOuting.getState()
    expect(s.plan).toMatchObject({ days: 2, difficulty: 'difficile' })
    expect(s.packed.eau).toBe(true)
    expect(s.batteries.radio).toBe(100)
    expect(s.validatedAt).not.toBeNull()

    s.reset()
    expect(useOuting.getState()).toMatchObject({ packed: {}, validatedAt: null })
  })
})

describe('missions', () => {
  const morning = PROTOCOLS.find((p) => p.id === 'bilan-matin')!

  beforeEach(() => useMissions.getState().resetHistory())

  it('enregistre un protocole, prévient le QG et alerte sur une mesure hors plage', () => {
    const completion = useMissions.getState().complete(morning, { temperature: 39, pouls: 70 }, Date.now())
    expect(completion.anomalies).toHaveLength(1)
    expect(useMissions.getState().history).toHaveLength(1)
    expect(useStore.getState().vitals[0].note).toMatch(/1 anomalie/)
    expect(useStore.getState().alerts[0]).toMatchObject({ key: 'mission-measure-bilan-matin' })
  })

  it('signale une seule fois chaque protocole en retard', () => {
    const lateDay = useMissions.getState().missionStart + 2 * 24 * 3_600_000 + 23 * 3_600_000
    useMissions.getState().checkLate(lateDay)
    const count = useStore.getState().alerts.length
    expect(count).toBe(PROTOCOLS.length)
    useMissions.getState().checkLate(lateDay)
    expect(useStore.getState().alerts).toHaveLength(count)
  })

  it("avance et réinitialise l'horloge de démo", () => {
    useMissions.getState().advanceDay()
    expect(useMissions.getState().clockOffsetMs).toBe(24 * 3_600_000)
    useMissions.getState().resetClock()
    expect(useMissions.getState().clockOffsetMs).toBe(0)
  })
})
