import express from 'express'
import { createServer } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { Server } from 'socket.io'
import type { Alert, ClientToServerEvents, ServerToClientEvents, Telemetry, VitalsReport } from '../shared/types'
import { createSimulator, makeId, type Simulator } from '../shared/simulator'

const PORT = Number(process.env.PORT) || 3001
const MAX_HISTORY = 100

const app = express()
app.use(express.json())
const httpServer = createServer(app)
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, { cors: { origin: '*' } })

// État en mémoire (suffisant pour la nuit ; à remplacer par un fichier JSON si besoin de persistance)
let lastTelemetry: Telemetry | null = null
const alerts: Alert[] = []
const vitals: VitalsReport[] = []

let simulator: Simulator | null = null

const pushCapped = <T>(list: T[], item: T) => {
  list.unshift(item)
  if (list.length > MAX_HISTORY) list.pop()
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() })
})
app.get('/api/telemetry', (_req, res) => {
  res.json(lastTelemetry)
})
app.get('/api/alerts', (_req, res) => {
  res.json(alerts)
})
app.get('/api/vitals', (_req, res) => {
  res.json(vitals)
})

io.on('connection', (socket) => {
  if (lastTelemetry) socket.emit('telemetry', lastTelemetry)
  for (const alert of [...alerts].reverse()) socket.emit('alert', alert)
  for (const report of [...vitals].reverse()) socket.emit('vitals', report)

  socket.on('vitals', (report) => {
    pushCapped(vitals, report)
    io.emit('vitals', report)
  })
  socket.on('ackAlert', (id) => {
    const alert = alerts.find((a) => a.id === id)
    if (alert) alert.acknowledged = true
    io.emit('alertAck', id)
  })
  socket.on('raiseAlert', (draft) => {
    const alert: Alert = { ...draft, id: makeId(), ts: Date.now() }
    pushCapped(alerts, alert)
    io.emit('alert', alert)
  })
  socket.on('robotCommand', (msg) => {
    simulator?.command(msg.robotId, msg.command)
    // Relaie la commande pour que les autres écrans ouverts la voient tout de suite
    io.emit('robotCommand', msg)
  })
})

simulator = createSimulator(
  (t) => {
    lastTelemetry = t
    io.emit('telemetry', t)
  },
  (a) => {
    pushCapped(alerts, a)
    io.emit('alert', a)
  },
)

// En production, le serveur sert aussi le front compilé (un seul service à héberger)
const dist = path.resolve(import.meta.dirname, '../dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^(?!\/api|\/socket\.io).*/, (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'))
  })
}

httpServer.listen(PORT, () => {
  console.log(`Serveur prêt sur http://localhost:${PORT}`)
})
