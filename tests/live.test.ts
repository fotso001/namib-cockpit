// Connexion temps réel : socket.io-client est remplacé par un faux socket contrôlable.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Handler = (...args: unknown[]) => void

const fakeSocket = {
  connected: false,
  handlers: new Map<string, Handler>(),
  emit: vi.fn(),
  on(event: string, handler: Handler) {
    this.handlers.set(event, handler)
    return this
  },
  fire(event: string, ...args: unknown[]) {
    this.handlers.get(event)?.(...args)
  },
}

vi.mock('socket.io-client', () => ({ io: () => fakeSocket }))

const load = async () => {
  vi.resetModules()
  const live = await import('../src/lib/live')
  const { useStore } = await import('../src/store')
  return { live, useStore }
}

beforeEach(() => {
  vi.useFakeTimers()
  fakeSocket.connected = false
  fakeSocket.handlers.clear()
  fakeSocket.emit.mockClear()
})

afterEach(() => vi.useRealTimers())

describe('live', () => {
  it('passe en mode autonome si le serveur ne répond pas', async () => {
    const { live, useStore } = await load()
    live.startLive()
    live.startLive()
    vi.advanceTimersByTime(4000)
    expect(useStore.getState().mode).toBe('local')
    expect(useStore.getState().telemetry).not.toBeNull()

    live.sendRobotCommand('qrx16', 'follow')
    live.sendVitals({ ts: 1, note: 'local' })
    live.raiseAlert({ key: 'k', level: 'info', source: 's', title: 't', message: 'm' })
    expect(useStore.getState().vitals[0].note).toBe('local')
    expect(useStore.getState().alerts.some((a) => a.key === 'k')).toBe(true)
    expect(fakeSocket.emit).not.toHaveBeenCalled()
  })

  it('relaie les événements du serveur une fois connecté', async () => {
    const { live, useStore } = await load()
    live.startLive()
    fakeSocket.connected = true
    fakeSocket.fire('connect')
    expect(useStore.getState().mode).toBe('online')

    fakeSocket.fire('alert', { id: 'a1', key: 'snake', level: 'danger', source: 'CH2019', title: 'Serpent', message: '', ts: 1 })
    fakeSocket.fire('vitals', { ts: 2, note: 'du QG' })
    fakeSocket.fire('alertAck', 'a1')
    expect(useStore.getState().alerts[0]).toMatchObject({ id: 'a1', acknowledged: true })
    expect(useStore.getState().vitals[0].note).toBe('du QG')

    live.acknowledgeAlert('a1')
    live.sendVitals({ ts: 3 })
    live.raiseAlert({ key: 'k', level: 'info', source: 's', title: 't', message: 'm' })
    live.sendRobotCommand('qrx16', 'wait')
    expect(fakeSocket.emit.mock.calls.map((c) => c[0])).toEqual(['ackAlert', 'vitals', 'raiseAlert', 'robotCommand'])
  })

  it('bascule en mode autonome après une déconnexion', async () => {
    const { live, useStore } = await load()
    live.startLive()
    fakeSocket.connected = true
    fakeSocket.fire('connect')
    fakeSocket.connected = false
    fakeSocket.fire('disconnect')
    vi.advanceTimersByTime(4000)
    expect(useStore.getState().mode).toBe('local')
    fakeSocket.connected = true
    fakeSocket.fire('connect')
    expect(useStore.getState().mode).toBe('online')
  })
})
