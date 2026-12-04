// Carte de commande d'un robot : gros boutons, confirmation dans la page,
// et prévenance du QG lors d'un rapatriement.
import { useState } from 'react'
import type { Robot, RobotCommand, RobotStatus } from '../../shared/types'
import { sendRobotCommand, sendVitals } from '../lib/live'

const STATUS_LABEL: Record<RobotStatus, string> = {
  idle: "À l'arrêt",
  following: "Suit l'explorateur",
  patrolling: 'En patrouille',
  returning: 'En route',
}

interface CommandDef {
  command: RobotCommand
  label: string
  icon: string
  tone: 'neutral' | 'danger'
}

const QRX16_COMMANDS: CommandDef[] = [
  { command: 'follow', label: "Suivre l'explorateur", icon: '👣', tone: 'neutral' },
  { command: 'wait', label: "Attendre sur place", icon: '✋', tone: 'neutral' },
  { command: 'return-camp', label: 'Retour au camp', icon: '🏕️', tone: 'neutral' },
  { command: 'return-helipad', label: "Rapatriement vers l'hélisurface", icon: '🚁', tone: 'danger' },
]

const CH2019_COMMANDS: CommandDef[] = [
  { command: 'patrol', label: 'Patrouiller autour du camp', icon: '🔄', tone: 'neutral' },
  { command: 'pause', label: 'Pause de la patrouille', icon: '⏸️', tone: 'neutral' },
]

const COMMANDS: Record<string, CommandDef[]> = {
  qrx16: QRX16_COMMANDS,
  ch2019: CH2019_COMMANDS,
}

export default function RobotControl({ robot }: { robot: Robot }) {
  const [confirming, setConfirming] = useState(false)
  const commands = COMMANDS[robot.id] ?? []
  const lowBattery = robot.battery <= 20

  /** Les commandes qui décrivent un état sont exposées comme des boutons à bascule. */
  const pressed = (command: RobotCommand): boolean | undefined => {
    if (command === 'patrol') return robot.status === 'patrolling'
    if (command === 'pause' || command === 'wait') return robot.status === 'idle'
    if (command === 'follow') return robot.status === 'following'
    return undefined
  }

  const run = (command: RobotCommand) => {
    if (command === 'return-helipad') {
      setConfirming(true)
      return
    }
    sendRobotCommand(robot.id, command)
  }

  const confirmRepatriation = () => {
    setConfirming(false)
    sendRobotCommand('qrx16', 'return-helipad')
    sendVitals({
      ts: Date.now(),
      note: "Rapatriement demandé par l'explorateur : QrX16 rejoint l'hélisurface de secours.",
    })
  }

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-extrabold">{robot.name}</h3>
          <p className="text-stone-600">
            {robot.role} · {STATUS_LABEL[robot.status]}
          </p>
        </div>
        <p className={`text-2xl font-extrabold ${lowBattery ? 'text-danger' : 'text-ok'}`}>
          🔋 {robot.battery.toFixed(0)} %
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {commands.map((c) => (
          <button
            key={c.command}
            onClick={() => run(c.command)}
            aria-pressed={pressed(c.command)}
            className={`btn flex min-h-14 items-center justify-center gap-2 ${
              c.tone === 'danger'
                ? 'bg-danger text-white'
                : 'border-2 border-stone-300 bg-white text-ink'
            }`}
          >
            <span aria-hidden>{c.icon}</span>
            {c.label}
          </button>
        ))}
      </div>

      {confirming && (
        <div
          role="alertdialog"
          aria-labelledby={`confirm-title-${robot.id}`}
          className="rounded-xl border-2 border-danger bg-red-50 p-3"
        >
          <p id={`confirm-title-${robot.id}`} className="text-lg font-extrabold text-danger">
            Rapatrier l'explorateur vers l'hélisurface ?
          </p>
          <p className="text-sm font-semibold text-stone-700">
            QrX16 roulera jusqu'à l'hélisurface, à environ 2 km du camp. Le QG sera prévenu.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button className="btn flex-1 bg-danger text-white" onClick={confirmRepatriation}>
              Confirmer le rapatriement
            </button>
            <button
              className="btn flex-1 border-2 border-stone-300 bg-white"
              onClick={() => setConfirming(false)}
            >
              Annuler
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
