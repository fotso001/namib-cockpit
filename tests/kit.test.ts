import { describe, expect, it } from 'vitest'
import {
  INITIAL_BATTERIES,
  KIT,
  buildPackingList,
  checkOuting,
  requiredBattery,
  type OutingPlan,
} from '../shared/kit'

const plan = (patch: Partial<OutingPlan> = {}): OutingPlan => ({ days: 4, difficulty: 'difficile', mode: 'pied', ...patch })
const item = (id: string) => KIT.find((i) => i.id === id)!

describe('buildPackingList', () => {
  it("calcule l'eau selon la difficulté avec un jour de réserve", () => {
    const water = buildPackingList(plan()).find((l) => l.item.id === 'eau')
    expect(water?.quantity).toBe(8 * 5)
    expect(water?.weightKg).toBe(40)
  })

  it("n'emporte pas de bivouac pour une sortie d'un jour", () => {
    const ids = buildPackingList(plan({ days: 1, difficulty: 'facile' })).map((l) => l.item.id)
    expect(ids).not.toContain('abri')
    expect(ids).not.toContain('panneau')
  })

  it('ajoute le kit de réparation quand QrX16 accompagne', () => {
    const ids = buildPackingList(plan({ mode: 'qrx16' })).map((l) => l.item.id)
    expect(ids).toContain('outils-qrx16')
  })
})

describe('requiredBattery', () => {
  it("n'exige rien pour un objet sans batterie", () => {
    expect(requiredBattery(item('couverture'), plan())).toBeUndefined()
  })

  it('plafonne à deux jours de consommation plus la marge', () => {
    expect(requiredBattery(item('radio'), plan({ days: 1 }))).toBe(40)
    expect(requiredBattery(item('radio'), plan({ days: 6 }))).toBe(60)
  })
})

describe('checkOuting', () => {
  const allPacked = (p: OutingPlan) => Object.fromEntries(buildPackingList(p).map((l) => [l.item.id, true]))

  it('bloque le départ tant que le sac est vide', () => {
    const check = checkOuting({ plan: plan(), packed: {}, batteries: INITIAL_BATTERIES })
    expect(check.blockers.length).toBeGreaterThan(10)
  })

  it('bloque le départ si la radio est trop peu chargée', () => {
    const p = plan()
    const check = checkOuting({ plan: p, packed: allPacked(p), batteries: INITIAL_BATTERIES })
    expect(check.blockers).toEqual(['Radio VHF : batterie 40 %, 60 % requis'])
  })

  it('autorise le départ quand tout est prêt', () => {
    const p = plan()
    const check = checkOuting({ plan: p, packed: allPacked(p), batteries: { ...INITIAL_BATTERIES, radio: 100 } })
    expect(check.blockers).toEqual([])
    expect(check.warnings[0]).toMatch(/emmener QrX16/)
  })

  it('vérifie la batterie de QrX16 et la chaleur', () => {
    const p = plan({ mode: 'qrx16' })
    const check = checkOuting({
      plan: p,
      packed: allPacked(p),
      batteries: { ...INITIAL_BATTERIES, radio: 100 },
      qrx16Battery: 30,
      heatIndex: 45,
    })
    expect(check.blockers).toEqual(['QrX16 : batterie 30 %, 80 % requis pour 4 j'])
    expect(check.warnings).toHaveLength(1)
    expect(check.warnings[0]).toMatch(/départ déconseillé/)
  })
})
