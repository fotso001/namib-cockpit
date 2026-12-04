// Parcours d'interface : chaque écran est rendu dans l'application complète (en-tête, alertes, navigation).
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildPackingList } from '../shared/kit'
import App from '../src/App'
import { useMissions } from '../src/lib/missions'
import { useOuting } from '../src/lib/outing'
import { useVigilance } from '../src/lib/vigilance'
import { stopMonitoring } from '../src/lib/motion'
import { useStore } from '../src/store'
import { openMeteoResponse, sampleTelemetry } from './fixtures'

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(openMeteoResponse())))
  useStore.setState({ telemetry: structuredClone(sampleTelemetry), alerts: [], vitals: [], mode: 'online' })
  useVigilance.setState({ pending: null, monitoring: false, baselineMs: null, lastScore: null, lastReactionMs: null })
  useOuting.getState().reset()
  useMissions.getState().resetHistory()
})

afterEach(() => {
  stopMonitoring()
  vi.useRealTimers()
})

describe('mise en page', () => {
  it("redirige l'accueil vers le cockpit et active le grand texte", () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Namib Cockpit' })).toBeTruthy()
    expect(screen.getByText('Capteurs du camp (temps réel)')).toBeTruthy()

    const largeText = screen.getByRole('button', { name: 'Grand texte' })
    fireEvent.click(largeText)
    expect(largeText.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.classList.contains('large-text')).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Recharger' }))
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })
  })

  it("affiche une alerte et l'acquitte", () => {
    useStore.getState().addAlert({
      id: 'a1', key: 'snake', level: 'danger', source: 'CH2019', title: 'Serpent détecté', message: 'Porter les guêtres', ts: 1,
    })
    renderAt('/qg')
    const banner = screen.getAllByRole('alert').find((el) => within(el).queryByText(/Serpent détecté/))!
    fireEvent.click(within(banner).getByRole('button', { name: "J'ai compris" }))
    expect(useStore.getState().alerts[0].acknowledged).toBe(true)
  })
})

describe('cockpit', () => {
  it('commande QrX16 et demande le rapatriement avec confirmation', () => {
    renderAt('/cockpit')
    expect(screen.getAllByText('QrX16').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /Suivre l'explorateur/ }))
    fireEvent.click(screen.getByRole('button', { name: /Pause de la patrouille/ }))
    fireEvent.click(screen.getByRole('button', { name: /Rapatriement vers l'hélisurface/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    fireEvent.click(screen.getByRole('button', { name: /Rapatriement vers l'hélisurface/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer le rapatriement' }))
    expect(useStore.getState().vitals[0].note).toMatch(/[Rr]apatriement/)
  })

  it("injecte une prévision d'orage pour la démo", async () => {
    renderAt('/cockpit')
    fireEvent.click(await screen.findByRole('button', { name: "Injecter une prévision d'orage" }))
    await waitFor(() => expect(useStore.getState().alerts.some((a) => a.key === 'storm')).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Revenir aux prévisions réelles' }))
  })
})

describe('sortie', () => {
  it('bloque puis valide le départ et prévient le QG', () => {
    renderAt('/sortie')
    expect(screen.getByText(/points? bloquants?/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un jour de sortie' }))
    fireEvent.click(screen.getByRole('button', { name: 'Retirer un jour de sortie' }))
    fireEvent.click(screen.getByRole('button', { name: /Avec QrX16/ }))
    fireEvent.click(screen.getByRole('button', { name: /À pied/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Facile' }))
    fireEvent.click(screen.getByRole('button', { name: 'Difficile' }))
    fireEvent.click(screen.getByRole('button', { name: /Eau potable/ }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Recharger' }).at(-1)!)

    act(() => {
      const plan = useOuting.getState().plan
      useOuting.setState({ packed: Object.fromEntries(buildPackingList(plan).map((l) => [l.item.id, true])) })
    })
    const go = screen.getByRole('button', { name: 'Valider le départ' }) as HTMLButtonElement
    expect(go.disabled).toBe(false)
    fireEvent.click(go)
    expect(screen.getByText('Sortie validée')).toBeTruthy()
    expect(useStore.getState().vitals[0].note).toMatch(/Départ en sortie validé/)
    fireEvent.click(screen.getByRole('button', { name: 'Préparer une nouvelle sortie' }))
  })
})

describe('missions', () => {
  it('déroule le bilan de santé et signale une mesure hors plage', () => {
    renderAt('/missions')
    fireEvent.click(screen.getByRole('button', { name: /Bilan de santé du matin/ }))
    const inputs = screen.getAllByRole('textbox')
    ;['39,2', '72', '70', '2'].forEach((value, i) => fireEvent.change(inputs[i], { target: { value } }))
    expect(screen.getByText(/Hors plage/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Terminer' }))

    expect(useMissions.getState().history[0].anomalies).toHaveLength(1)
    expect(useStore.getState().alerts.some((a) => a.key === 'mission-measure-bilan-matin')).toBe(true)
  })

  it('ouvre un protocole à étapes et utilise le menu de démo', () => {
    renderAt('/missions')
    fireEvent.click(screen.getByRole('button', { name: /Nettoyage des panneaux solaires/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    fireEvent.click(screen.getByRole('button', { name: "Avancer d'un jour" }))
    fireEvent.click(screen.getByRole('button', { name: "Revenir à l'heure réelle" }))
    fireEvent.click(screen.getByRole('button', { name: "Effacer l'historique" }))
    expect(useMissions.getState().clockOffsetMs).toBe(0)
  })
})

describe('vigilance', () => {
  it('active la surveillance et déclenche les contrôles de démo', async () => {
    renderAt('/vigilance')
    fireEvent.click(screen.getByRole('button', { name: 'Activer' }))
    expect(useVigilance.getState().monitoring).toBe(true)
    // Sans capteur de mouvement (jsdom), l'appli le signale au bout de 3 s
    await screen.findByText(/Indisponibles sur cet appareil/, undefined, { timeout: 4500 })
    fireEvent.click(screen.getByRole('button', { name: '2 min' }))

    fireEvent.click(screen.getByRole('button', { name: 'Simuler une chute' }))
    expect(screen.getByText('Tout va bien ?')).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Je vais bien' })[0])
    expect(useVigilance.getState().pending).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Simuler 2 min/ }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Je vais bien' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer un signal de vie' }))
    expect(useStore.getState().vitals.some((v) => v.note === 'Signal de vie manuel')).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Activée/ }))
    expect(useVigilance.getState().monitoring).toBe(false)
  })

  it("alerte le QG quand l'explorateur ne répond pas au contrôle", () => {
    useVigilance.setState({ pending: { reason: 'Contrôle manuel', startedAt: Date.now() - 20_000, timeoutS: 15, escalated: false } })
    renderAt('/vigilance')
    expect(useStore.getState().alerts.some((a) => a.key === 'no-response')).toBe(true)
    expect(screen.getByText(/le QG a été alerté/)).toBeTruthy()
  })

  it('mesure les réflexes sur 5 essais', () => {
    vi.useFakeTimers()
    renderAt('/vigilance')
    fireEvent.click(screen.getByRole('button', { name: 'Lancer le test (5 essais)' }))
    fireEvent.pointerDown(screen.getByRole('button', { name: /Attendez le vert/ }))
    fireEvent.pointerDown(screen.getByRole('button', { name: /Trop tôt/ }))
    for (let i = 0; i < 5; i++) {
      act(() => {
        vi.advanceTimersByTime(4000)
      })
      act(() => {
        vi.advanceTimersByTime(250)
      })
      fireEvent.pointerDown(screen.getByRole('button', { name: /TOUCHEZ/ }))
    }
    expect(screen.getByText(/Résultat/)).toBeTruthy()
    expect(useVigilance.getState().baselineMs).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    expect(useVigilance.getState().baselineMs).toBeNull()
  })
})

describe('QG', () => {
  it("affiche l'urgence, les rapports et la courbe des réflexes", () => {
    const now = Date.now()
    useStore.setState({
      vitals: [
        { ts: now, note: 'Test de réflexes', reactionMs: 420, vigilanceScore: 40, steps: 1200, moving: false },
        { ts: now - 60_000, reactionMs: 300, vigilanceScore: 100, steps: 900, moving: true },
      ],
      alerts: [
        { id: 'x', key: 'no-response', level: 'danger', source: 'Télé-assistance', title: 'Explorateur sans réponse', message: 'Aucune réponse', ts: now },
      ],
    })
    renderAt('/qg')
    expect(screen.getAllByText(/Urgence/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/420 ms/).length).toBeGreaterThan(0)
    expect(screen.getByRole('img', { name: /temps de réaction/i })).toBeTruthy()
  })

  it("indique l'absence de données", () => {
    useStore.setState({ vitals: [], alerts: [] })
    renderAt('/qg')
    expect(screen.getByText('Aucune donnée')).toBeTruthy()
  })
})
