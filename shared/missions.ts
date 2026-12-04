// Protocoles médicaux et techniques de la mission, et règles de suivi.
// Fichier « métier » : protocoles, étapes, plages normales et créneaux sont modifiables ici sans toucher à l'interface.

export type MissionCategory = 'sante' | 'energie' | 'robots' | 'eau' | 'camp' | 'science'
export type Slot = 'matin' | 'midi' | 'soir'

export type Frequency =
  | { kind: 'quotidienne' }
  | { kind: 'tousLesNJours'; days: number }
  | { kind: 'hebdomadaire' }

export interface Measure {
  unit: string
  /** Bornes de la plage normale (incluses) ; absentes = pas de contrôle */
  min?: number
  max?: number
}

export interface ProtocolStep {
  id: string
  label: string
  /** Étape qui demande de saisir une mesure */
  measure?: Measure
}

export interface Protocol {
  id: string
  title: string
  category: MissionCategory
  frequency: Frequency
  slot: Slot
  /** Durée estimée (min) */
  durationMin: number
  steps: ProtocolStep[]
}

/** Réalisation d'un protocole, gardée dans l'historique */
export interface Completion {
  protocolId: string
  ts: number
  /** Mesures saisies, par identifiant d'étape */
  values: Record<string, number>
  anomalies: string[]
}

export type MissionStatus = 'fait' | 'a_faire' | 'en_retard'

export const CATEGORY_LABEL: Record<MissionCategory, string> = {
  sante: '🩺 Santé',
  energie: '☀️ Énergie',
  robots: '🤖 Robots',
  eau: '💧 Eau',
  camp: '⛺ Camp',
  science: '🔬 Science',
}

export const SLOT_LABEL: Record<Slot, string> = { matin: 'Matin', midi: 'Midi', soir: 'Soir' }

/** Heure limite de chaque créneau : passé cette heure, la tâche du jour est en retard */
export const SLOT_DEADLINE_HOUR: Record<Slot, number> = { matin: 10, midi: 14, soir: 21 }

/** Fenêtre du taux de conformité (jours, aujourd'hui compris) */
export const COMPLIANCE_WINDOW_DAYS = 7

export const PROTOCOLS: Protocol[] = [
  {
    id: 'bilan-matin', title: 'Bilan de santé du matin', category: 'sante',
    frequency: { kind: 'quotidienne' }, slot: 'matin', durationMin: 5,
    steps: [
      { id: 'temperature', label: 'Température corporelle', measure: { unit: '°C', min: 36, max: 37.5 } },
      { id: 'pouls', label: 'Pouls au repos (1 min assis)', measure: { unit: 'bpm', min: 50, max: 100 } },
      { id: 'poids', label: 'Poids', measure: { unit: 'kg' } },
      { id: 'urines', label: 'Couleur des urines (échelle 1 clair à 8 foncé)', measure: { unit: '/8', min: 1, max: 3 } },
    ],
  },
  {
    id: 'bilan-soir', title: 'Bilan de santé du soir', category: 'sante',
    frequency: { kind: 'quotidienne' }, slot: 'soir', durationMin: 5,
    steps: [
      { id: 'temperature', label: 'Température corporelle', measure: { unit: '°C', min: 36, max: 37.5 } },
      { id: 'pouls', label: 'Pouls au repos (1 min assis)', measure: { unit: 'bpm', min: 50, max: 100 } },
      { id: 'eau-bue', label: "Eau bue aujourd'hui", measure: { unit: 'L', min: 6 } },
      { id: 'peau', label: 'Inspecter la peau : coups de soleil, ampoules, piqûres' },
    ],
  },
  {
    id: 'panneaux', title: 'Nettoyage des panneaux solaires', category: 'energie',
    frequency: { kind: 'tousLesNJours', days: 2 }, slot: 'matin', durationMin: 20,
    steps: [
      { id: 'couper', label: 'Déconnecter les panneaux du régulateur' },
      { id: 'brosser', label: 'Retirer le sable à la brosse douce, sans eau' },
      { id: 'fixations', label: 'Vérifier les fixations et les câbles' },
      { id: 'tension', label: 'Reconnecter, puis tension de la batterie du camp', measure: { unit: 'V', min: 12.2, max: 14.6 } },
    ],
  },
  {
    id: 'eolienne', title: "Contrôle de l'éolienne", category: 'energie',
    frequency: { kind: 'hebdomadaire' }, slot: 'matin', durationMin: 30,
    steps: [
      { id: 'arret', label: "Mettre l'éolienne en arrêt (frein)" },
      { id: 'pales', label: 'Inspecter les pales : fissures, érosion par le sable' },
      { id: 'haubans', label: 'Vérifier les haubans et les ancrages' },
      { id: 'bruit', label: 'Remettre en marche : aucun bruit ni vibration anormale' },
    ],
  },
  {
    id: 'qrx16', title: 'Vérification de QrX16', category: 'robots',
    frequency: { kind: 'quotidienne' }, slot: 'soir', durationMin: 15,
    steps: [
      { id: 'filtres', label: 'Nettoyer les filtres à air (sable)' },
      { id: 'pneus', label: 'Pression des pneus', measure: { unit: 'bar', min: 1.5, max: 2.5 } },
      { id: 'batterie', label: 'Batterie (mettre en charge si besoin)', measure: { unit: '%', min: 35, max: 100 } },
      { id: 'retour', label: 'Tester la fonction « retour au camp »' },
    ],
  },
  {
    id: 'ch2019', title: 'Vérification de CH2019', category: 'robots',
    frequency: { kind: 'quotidienne' }, slot: 'matin', durationMin: 10,
    steps: [
      { id: 'capteurs', label: 'Nettoyer la caméra et le capteur thermique' },
      { id: 'batterie', label: 'Batterie', measure: { unit: '%', min: 35, max: 100 } },
      { id: 'detection', label: 'Tester la détection de serpents (mode test)' },
      { id: 'parcours', label: 'Vérifier le parcours de patrouille autour du camp' },
    ],
  },
  {
    id: 'eau', title: "Contrôle des réserves d'eau", category: 'eau',
    frequency: { kind: 'quotidienne' }, slot: 'soir', durationMin: 10,
    steps: [
      { id: 'reserve', label: "Relever la réserve d'eau potable", measure: { unit: 'L', min: 60 } },
      { id: 'fuites', label: 'Vérifier les cuves et les robinets : aucune fuite' },
      { id: 'filtre', label: "Contrôler le filtre de purification" },
    ],
  },
  {
    id: 'perimetre', title: 'Inspection du périmètre du camp', category: 'camp',
    frequency: { kind: 'quotidienne' }, slot: 'soir', durationMin: 15,
    steps: [
      { id: 'tour', label: 'Faire le tour du camp, lampe et guêtres' },
      { id: 'traces', label: 'Chercher des traces de serpents ou de scorpions' },
      { id: 'tente', label: 'Vérifier piquets et haubans de la tente' },
      { id: 'vivres', label: 'Ranger vivres et déchets à l\'abri des animaux' },
    ],
  },
  {
    id: 'sauvegarde', title: 'Sauvegarde des données scientifiques', category: 'science',
    frequency: { kind: 'tousLesNJours', days: 3 }, slot: 'soir', durationMin: 20,
    steps: [
      { id: 'copie', label: 'Copier les données sur le disque de secours' },
      { id: 'espace', label: 'Espace libre sur le disque de secours', measure: { unit: '%', min: 20, max: 100 } },
      { id: 'envoi', label: 'Envoyer le résumé au QG par satellite' },
    ],
  },
  {
    id: 'journal', title: 'Journal de bord', category: 'science',
    frequency: { kind: 'quotidienne' }, slot: 'soir', durationMin: 10,
    steps: [
      { id: 'observations', label: 'Noter les observations du jour' },
      { id: 'photos', label: 'Classer les photos du jour' },
      { id: 'forme', label: 'Forme ressentie (1 épuisé à 5 en pleine forme)', measure: { unit: '/5', min: 3, max: 5 } },
    ],
  },
]

// ── Calcul des dates (jours locaux) ─────────────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000

export function startOfDay(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function addDays(dayTs: number, days: number): number {
  const d = new Date(dayTs)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

/** Nombre de jours entre deux débuts de journée (arrondi : insensible au changement d'heure) */
function daysBetween(fromDay: number, toDay: number): number {
  return Math.round((toDay - fromDay) / DAY_MS)
}

export function periodDays(f: Frequency): number {
  if (f.kind === 'quotidienne') return 1
  if (f.kind === 'hebdomadaire') return 7
  return Math.max(1, f.days)
}

export function frequencyLabel(f: Frequency): string {
  if (f.kind === 'quotidienne') return 'Tous les jours'
  if (f.kind === 'hebdomadaire') return 'Chaque semaine'
  return `Tous les ${f.days} jours`
}

/** Heure limite d'une occurrence prévue le jour dayTs */
export function deadline(protocol: Protocol, dayTs: number): number {
  const d = new Date(dayTs)
  d.setHours(SLOT_DEADLINE_HOUR[protocol.slot], 0, 0, 0)
  return d.getTime()
}

// ── Suivi : occurrences, statut, échéance, conformité ──────────────────────
// Les occurrences suivent une grille fixe à partir du premier jour de mission :
// jour 0, puis tous les N jours. Une occurrence est faite si le protocole a été
// réalisé entre le jour de l'occurrence et la suivante.

/** Jour de l'occurrence en cours (la dernière qui a commencé) */
export function currentOccurrence(protocol: Protocol, missionStart: number, now: number): number {
  const start = startOfDay(missionStart)
  const elapsed = Math.max(0, daysBetween(start, startOfDay(now)))
  const period = periodDays(protocol.frequency)
  return addDays(start, elapsed - (elapsed % period))
}

function isDoneIn(protocol: Protocol, history: Completion[], fromDay: number, toDay: number): boolean {
  return history.some((c) => c.protocolId === protocol.id && c.ts >= fromDay && c.ts < toDay)
}

export function lastCompletion(protocolId: string, history: Completion[]): Completion | undefined {
  let last: Completion | undefined
  for (const c of history) if (c.protocolId === protocolId && (!last || c.ts > last.ts)) last = c
  return last
}

/**
 * Première occurrence pas encore réalisée : celle qui suit la dernière réalisation,
 * ou le premier jour de mission. Une occurrence oubliée reste due tant qu'elle n'est pas rattrapée.
 */
export function pendingOccurrence(protocol: Protocol, history: Completion[], missionStart: number): number {
  const last = lastCompletion(protocol.id, history)
  if (!last) return startOfDay(missionStart)
  return addDays(currentOccurrence(protocol, missionStart, last.ts), periodDays(protocol.frequency))
}

function isCurrentDone(protocol: Protocol, history: Completion[], missionStart: number, now: number): boolean {
  const occ = currentOccurrence(protocol, missionStart, now)
  return isDoneIn(protocol, history, occ, addDays(occ, periodDays(protocol.frequency)))
}

export function missionStatus(protocol: Protocol, history: Completion[], missionStart: number, now: number): MissionStatus {
  if (isCurrentDone(protocol, history, missionStart, now)) return 'fait'
  const pending = pendingOccurrence(protocol, history, missionStart)
  return now > deadline(protocol, pending) ? 'en_retard' : 'a_faire'
}

/** Prochaine échéance : la plus ancienne occurrence non réalisée, ou la suivante si l'occurrence en cours est faite */
export function nextDue(protocol: Protocol, history: Completion[], missionStart: number, now: number): number {
  if (isCurrentDone(protocol, history, missionStart, now)) {
    const occ = currentOccurrence(protocol, missionStart, now)
    return deadline(protocol, addDays(occ, periodDays(protocol.frequency)))
  }
  return deadline(protocol, pendingOccurrence(protocol, history, missionStart))
}

/**
 * Taux de conformité (%) sur les 7 derniers jours : occurrences faites / occurrences dues.
 * Une occurrence compte comme due quand son heure limite est passée ou qu'elle a déjà été faite.
 * null si rien n'était encore dû.
 */
export function complianceRate(
  protocols: Protocol[],
  history: Completion[],
  missionStart: number,
  now: number,
): number | null {
  const start = startOfDay(missionStart)
  const windowStart = addDays(startOfDay(now), -(COMPLIANCE_WINDOW_DAYS - 1))
  let due = 0
  let done = 0
  for (const protocol of protocols) {
    const period = periodDays(protocol.frequency)
    for (let occ = start; occ <= now; occ = addDays(occ, period)) {
      if (occ < windowStart) continue
      const isDone = isDoneIn(protocol, history, occ, addDays(occ, period))
      if (isDone || now > deadline(protocol, occ)) {
        due++
        if (isDone) done++
      }
    }
  }
  return due === 0 ? null : Math.round((done / due) * 100)
}

// ── Mesures ─────────────────────────────────────────────────────────────────

export function isOutOfRange(measure: Measure, value: number): boolean {
  return (measure.min !== undefined && value < measure.min) || (measure.max !== undefined && value > measure.max)
}

const fmt = (n: number) => n.toLocaleString('fr-FR')

export function rangeLabel(measure: Measure): string {
  const { min, max, unit } = measure
  if (min !== undefined && max !== undefined) return `${fmt(min)} à ${fmt(max)} ${unit}`
  if (min !== undefined) return `au moins ${fmt(min)} ${unit}`
  if (max !== undefined) return `au plus ${fmt(max)} ${unit}`
  return ''
}

/** Liste des mesures hors plage, en phrases courtes pour le QG */
export function findAnomalies(protocol: Protocol, values: Record<string, number>): string[] {
  const anomalies: string[] = []
  for (const step of protocol.steps) {
    const value = values[step.id]
    if (!step.measure || value === undefined) continue
    if (isOutOfRange(step.measure, value)) {
      anomalies.push(`${step.label} : ${fmt(value)} ${step.measure.unit} (normal : ${rangeLabel(step.measure)})`)
    }
  }
  return anomalies
}
