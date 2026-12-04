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

/** Commandes que l'explorateur peut envoyer aux robots. */
export type RobotCommand =
  | 'follow'
  | 'wait'
  | 'return-camp'
  | 'return-helipad'
  | 'patrol'
  | 'pause'

export interface RobotCommandMessage {
  robotId: string
  command: RobotCommand
}

export interface Robot {
  id: string
  name: string
  role: string
  battery: number
  lat: number
  lng: number
  status: RobotStatus
  /** Destination d'un déplacement automatique (rapatriement), affichée sur la carte. */
  destination?: { lat: number; lng: number }
}

/** Prévision horaire Open-Meteo, sur 48 h. */
export interface HourlyForecast {
  /** Date ISO de l'heure concernée. */
  time: string
  temperature: number
  /** Rafales (km/h) */
  windGusts: number
  /** Probabilité de précipitations (%) */
  precipProbability: number
  /** Code météo WMO */
  weatherCode: number
}

/** Résumé journalier sur 3 jours. */
export interface DailyForecast {
  /** Date ISO (jour) */
  date: string
  min: number
  max: number
  weatherCode: number
  precipProbability: number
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
  /** Commande de robot relayée à tous les écrans ouverts */
  robotCommand: (msg: RobotCommandMessage) => void
}

export interface ClientToServerEvents {
  vitals: (v: VitalsReport) => void
  ackAlert: (id: string) => void
  /** Alerte levée par l'appareil de l'explorateur (chute, absence de réponse…) */
  raiseAlert: (a: AlertDraft) => void
  /** Commande envoyée à un robot du camp */
  robotCommand: (msg: RobotCommandMessage) => void
}
