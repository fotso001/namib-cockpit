import { describe, expect, it } from 'vitest'
import {
  PROTOCOLS,
  addDays,
  complianceRate,
  currentOccurrence,
  deadline,
  findAnomalies,
  frequencyLabel,
  isOutOfRange,
  lastCompletion,
  missionStatus,
  nextDue,
  periodDays,
  rangeLabel,
  startOfDay,
  type Completion,
} from '../shared/missions'

const protocol = (id: string) => PROTOCOLS.find((p) => p.id === id)!
const morning = protocol('bilan-matin') // quotidien, avant 10 h
const panels = protocol('panneaux') // tous les 2 jours
const start = new Date(2026, 11, 1, 6, 0).getTime()
const at = (day: number, hour: number) => new Date(2026, 11, 1 + day, hour, 0).getTime()
const done = (protocolId: string, ts: number): Completion => ({ protocolId, ts, values: {}, anomalies: [] })

describe('fréquences et dates', () => {
  it('donne la période et le libellé de chaque fréquence', () => {
    expect(periodDays({ kind: 'quotidienne' })).toBe(1)
    expect(periodDays({ kind: 'hebdomadaire' })).toBe(7)
    expect(periodDays({ kind: 'tousLesNJours', days: 3 })).toBe(3)
    expect(frequencyLabel({ kind: 'quotidienne' })).toBe('Tous les jours')
    expect(frequencyLabel({ kind: 'hebdomadaire' })).toBe('Chaque semaine')
    expect(frequencyLabel({ kind: 'tousLesNJours', days: 2 })).toBe('Tous les 2 jours')
  })

  it('calcule début de journée, ajout de jours et heure limite', () => {
    const day = startOfDay(at(0, 15))
    expect(new Date(day).getHours()).toBe(0)
    expect(addDays(day, 2)).toBe(startOfDay(at(2, 12)))
    expect(new Date(deadline(morning, day)).getHours()).toBe(10)
  })

  it("aligne l'occurrence en cours sur la grille de la mission", () => {
    expect(currentOccurrence(panels, start, at(3, 12))).toBe(startOfDay(at(2, 0)))
  })
})

describe('statut des protocoles', () => {
  it("passe de « à faire » à « en retard » après l'heure limite", () => {
    expect(missionStatus(morning, [], start, at(0, 8))).toBe('a_faire')
    expect(missionStatus(morning, [], start, at(0, 11))).toBe('en_retard')
  })

  it('devient « fait » une fois réalisé et repousse la prochaine échéance', () => {
    const history = [done('bilan-matin', at(0, 7))]
    expect(missionStatus(morning, history, start, at(0, 12))).toBe('fait')
    expect(nextDue(morning, history, start, at(0, 12))).toBe(deadline(morning, startOfDay(at(1, 0))))
  })

  it("garde due une occurrence oubliée jusqu'à son rattrapage", () => {
    const history = [done('bilan-matin', at(0, 7))]
    expect(missionStatus(morning, history, start, at(2, 12))).toBe('en_retard')
    expect(nextDue(morning, history, start, at(2, 12))).toBe(deadline(morning, startOfDay(at(1, 0))))
  })

  it('retrouve la dernière réalisation', () => {
    const history = [done('bilan-matin', at(0, 7)), done('bilan-matin', at(1, 7)), done('eau', at(1, 20))]
    expect(lastCompletion('bilan-matin', history)?.ts).toBe(at(1, 7))
    expect(lastCompletion('journal', history)).toBeUndefined()
  })
})

describe('complianceRate', () => {
  it("vaut null quand rien n'est encore dû", () => {
    expect(complianceRate([morning], [], start, at(0, 8))).toBeNull()
  })

  it('compte les occurrences faites sur les occurrences dues', () => {
    const history = [done('bilan-matin', at(0, 7))]
    expect(complianceRate([morning], history, start, at(0, 12))).toBe(100)
    expect(complianceRate([morning], history, start, at(1, 12))).toBe(50)
  })
})

describe('mesures', () => {
  const temperature = { unit: '°C', min: 36, max: 37.5 }

  it('détecte une valeur hors plage', () => {
    expect(isOutOfRange(temperature, 36.8)).toBe(false)
    expect(isOutOfRange(temperature, 38.2)).toBe(true)
    expect(isOutOfRange({ unit: 'L', min: 60 }, 40)).toBe(true)
  })

  it('formate la plage normale', () => {
    expect(rangeLabel(temperature)).toBe('36 à 37,5 °C')
    expect(rangeLabel({ unit: 'L', min: 60 })).toBe('au moins 60 L')
    expect(rangeLabel({ unit: '%', max: 5 })).toBe('au plus 5 %')
    expect(rangeLabel({ unit: 'kg' })).toBe('')
  })

  it('liste les anomalies du bilan de santé', () => {
    const anomalies = findAnomalies(morning, { temperature: 38.5, pouls: 70, poids: 72 })
    expect(anomalies).toEqual(['Température corporelle : 38,5 °C (normal : 36 à 37,5 °C)'])
  })
})
