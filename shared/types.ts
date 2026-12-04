// Contrat de données partagé entre le front et le serveur.
// Toute modification ici doit être répercutée des deux côtés.

export type AlertLevel = 'info' | 'warning' | 'danger'

export interface Alert {
  id: string
  /** Clé de la règle qui a déclenché l'alerte (sert à éviter les doublons). */
  key: string
  level: AlertLevel
  source: string
  title: string
  message: string
  ts: number
  acknowledged?: boolean
}

/** Alerte avant attribution de son identifiant et de son horodatage */
export type AlertDraft = Omit<Alert, 'id' | 'ts'>

export interface CampSensors {
  /** Température de l'air (°C) */
  temperature: number
  /** Température au sol (°C) */
  groundTemperature: number
  /** Humidité relative (%) */
  humidity: number
  /** Vent (km/h) */
  windSpeed: number
}

export type RobotStatus = 'idle' | 'following' | 'patrolling' | 'returning'

export interface Robot {
  id: string
  name: string
  role: string
  battery: number
  lat: number
  lng: number
  status: RobotStatus
}

export interface Telemetry {
  ts: number
  camp: CampSensors
  robots: Robot[]
}

export interface VitalsReport {
  ts: number
  reactionMs?: number
  steps?: number
  moving?: boolean
  vigilanceScore?: number
  note?: string
}

export interface ServerToClientEvents {
  telemetry: (t: Telemetry) => void
  alert: (a: Alert) => void
  alertAck: (id: string) => void
  vitals: (v: VitalsReport) => void
}

export interface ClientToServerEvents {
  vitals: (v: VitalsReport) => void
  ackAlert: (id: string) => void
  /** Alerte levée par l'appareil de l'explorateur (chute, absence de réponse…) */
  raiseAlert: (a: AlertDraft) => void
}
