// Données et règles de préparation d'une sortie hors du camp.
// Fichier « métier » : quantités, poids et seuils sont modifiables ici sans toucher à l'interface.

export type Difficulty = 'facile' | 'moyenne' | 'difficile'
export type TravelMode = 'pied' | 'qrx16'

export interface OutingPlan {
  days: number
  difficulty: Difficulty
  mode: TravelMode
}

export type KitCategory = 'eau' | 'vivres' | 'communication' | 'securite' | 'sante' | 'technique' | 'bivouac'

export interface KitItem {
  id: string
  name: string
  category: KitCategory
  unit: string
  /** Poids d'une unité (kg) */
  unitWeightKg: number
  /** Quantité nécessaire pour la sortie ; 0 = non nécessaire */
  quantity: (plan: OutingPlan) => number
  /** Appareil sur batterie : consommation estimée par jour de sortie (% de batterie) */
  batteryPerDay?: number
}

export const CATEGORY_LABEL: Record<KitCategory, string> = {
  eau: '💧 Eau',
  vivres: '🍲 Vivres',
  communication: '📻 Communication',
  securite: '🛟 Sécurité',
  sante: '🩺 Santé',
  technique: '🔧 Technique',
  bivouac: '⛺ Bivouac',
}

/** Litres d'eau par jour selon la difficulté (désert, +45 °C en journée) */
export const WATER_LITERS_PER_DAY: Record<Difficulty, number> = { facile: 6, moyenne: 7, difficile: 8 }

/** Au-delà de cette charge à pied, on conseille d'emmener QrX16 */
export const MAX_FOOT_LOAD_KG = 25
/** Batterie minimale exigée en fin de sortie, par sécurité (%) */
export const BATTERY_SAFETY_MARGIN = 20
/** Consommation de QrX16 par jour de sortie (%) */
export const QRX16_BATTERY_PER_DAY = 15
/** Au-delà de cette température ressentie, le départ est déconseillé */
export const HEAT_INDEX_NO_GO = 41

const always = (n: number) => () => n
const multiDay = (n: number) => (p: OutingPlan) => (p.days >= 2 ? n : 0)

export const KIT: KitItem[] = [
  // Eau : besoin journalier + 1 jour de réserve
  { id: 'eau', name: 'Eau potable', category: 'eau', unit: 'L', unitWeightKg: 1,
    quantity: (p) => WATER_LITERS_PER_DAY[p.difficulty] * (p.days + 1) },
  { id: 'sels', name: 'Sels de réhydratation', category: 'eau', unit: 'sachets', unitWeightKg: 0.01,
    quantity: (p) => 2 * p.days },

  { id: 'rations', name: 'Rations lyophilisées', category: 'vivres', unit: 'rations', unitWeightKg: 0.6,
    quantity: (p) => p.days + 1 },

  { id: 'radio', name: 'Radio VHF', category: 'communication', unit: '', unitWeightKg: 0.4,
    quantity: always(1), batteryPerDay: 20 },
  { id: 'telsat', name: 'Téléphone satellite', category: 'communication', unit: '', unitWeightKg: 0.3,
    quantity: always(1), batteryPerDay: 15 },
  { id: 'cables', name: 'Câbles et connectique (USB-C, adaptateurs)', category: 'communication', unit: '', unitWeightKg: 0.1,
    quantity: always(1) },

  { id: 'balise', name: 'Balise de détresse (PLB)', category: 'securite', unit: '', unitWeightKg: 0.15,
    quantity: always(1), batteryPerDay: 3 },
  { id: 'gps', name: 'GPS de randonnée', category: 'securite', unit: '', unitWeightKg: 0.2,
    quantity: always(1), batteryPerDay: 15 },
  { id: 'frontale', name: 'Lampe frontale', category: 'securite', unit: '', unitWeightKg: 0.1,
    quantity: always(1), batteryPerDay: 10 },
  { id: 'couverture', name: 'Couverture de survie', category: 'securite', unit: '', unitWeightKg: 0.06,
    quantity: always(1) },
  { id: 'guetres', name: 'Guêtres anti-serpents', category: 'securite', unit: 'paire', unitWeightKg: 0.5,
    quantity: always(1) },

  { id: 'secours', name: 'Trousse de premiers secours', category: 'sante', unit: '', unitWeightKg: 0.4,
    quantity: always(1) },
  { id: 'antivenin', name: 'Kit antivenin', category: 'sante', unit: '', unitWeightKg: 0.2,
    quantity: always(1) },
  { id: 'solaire', name: 'Protection solaire (crème, chapeau, lunettes)', category: 'sante', unit: '', unitWeightKg: 0.3,
    quantity: always(1) },

  { id: 'powerbank', name: 'Batterie externe', category: 'technique', unit: '', unitWeightKg: 0.3,
    quantity: (p) => Math.ceil(p.days / 2), batteryPerDay: 0 },
  { id: 'panneau', name: 'Panneau solaire pliable', category: 'technique', unit: '', unitWeightKg: 0.5,
    quantity: (p) => (p.days >= 3 ? 1 : 0) },
  { id: 'outils-qrx16', name: 'Kit de réparation QrX16', category: 'technique', unit: '', unitWeightKg: 1.5,
    quantity: (p) => (p.mode === 'qrx16' ? 1 : 0) },

  { id: 'abri', name: 'Abri / tente légère', category: 'bivouac', unit: '', unitWeightKg: 1.8,
    quantity: multiDay(1) },
  { id: 'duvet', name: 'Sac de couchage', category: 'bivouac', unit: '', unitWeightKg: 1,
    quantity: multiDay(1) },
]

/** Batterie simulée des appareils connectés (remontée par les objets eux-mêmes) */
export const INITIAL_BATTERIES: Record<string, number> = {
  radio: 40,
  telsat: 85,
  balise: 100,
  gps: 70,
  frontale: 55,
  powerbank: 90,
}

export interface PackingLine {
  item: KitItem
  quantity: number
  weightKg: number
  /** Batterie minimale requise au départ (%), pour les appareils */
  requiredBattery?: number
}

export function requiredBattery(item: KitItem, plan: OutingPlan): number | undefined {
  if (item.batteryPerDay === undefined) return undefined
  // Avec une batterie externe pour 2 jours, on peut recharger en route : on exige au moins une journée + marge
  const days = Math.min(plan.days, 2)
  return Math.min(100, item.batteryPerDay * days + BATTERY_SAFETY_MARGIN)
}

export function buildPackingList(plan: OutingPlan): PackingLine[] {
  return KIT.map((item) => {
    const quantity = item.quantity(plan)
    return { item, quantity, weightKg: quantity * item.unitWeightKg, requiredBattery: requiredBattery(item, plan) }
  }).filter((line) => line.quantity > 0)
}

export interface OutingCheckInput {
  plan: OutingPlan
  packed: Record<string, boolean>
  batteries: Record<string, number>
  qrx16Battery?: number
  heatIndex?: number
}

export interface OutingCheck {
  lines: PackingLine[]
  totalWeightKg: number
  /** Points qui empêchent de valider le départ */
  blockers: string[]
  /** Points de vigilance qui n'empêchent pas le départ */
  warnings: string[]
}

export function checkOuting({ plan, packed, batteries, qrx16Battery, heatIndex }: OutingCheckInput): OutingCheck {
  const lines = buildPackingList(plan)
  const totalWeightKg = lines.reduce((sum, l) => sum + l.weightKg, 0)
  const blockers: string[] = []
  const warnings: string[] = []

  for (const line of lines) {
    if (!packed[line.item.id]) blockers.push(`${line.item.name} : pas encore dans le sac`)
    if (line.requiredBattery !== undefined) {
      const level = batteries[line.item.id] ?? 0
      if (level < line.requiredBattery) {
        blockers.push(`${line.item.name} : batterie ${level} %, ${line.requiredBattery} % requis`)
      }
    }
  }

  if (plan.mode === 'qrx16' && qrx16Battery !== undefined) {
    const needed = Math.min(100, QRX16_BATTERY_PER_DAY * plan.days + BATTERY_SAFETY_MARGIN)
    if (qrx16Battery < needed) {
      blockers.push(`QrX16 : batterie ${qrx16Battery.toFixed(0)} %, ${needed} % requis pour ${plan.days} j`)
    }
  }

  if (plan.mode === 'pied' && totalWeightKg > MAX_FOOT_LOAD_KG) {
    warnings.push(`Charge de ${totalWeightKg.toFixed(0)} kg à pied : au-delà de ${MAX_FOOT_LOAD_KG} kg, emmener QrX16`)
  }

  if (heatIndex !== undefined && heatIndex >= HEAT_INDEX_NO_GO) {
    warnings.push(`Température ressentie ${heatIndex.toFixed(0)} °C : départ déconseillé maintenant, attendre la fin de journée`)
  }

  return { lines, totalWeightKg, blockers, warnings }
}
