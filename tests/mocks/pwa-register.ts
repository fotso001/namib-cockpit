// Remplace le module virtuel de vite-plugin-pwa pendant les tests.
export const updateServiceWorker = () => Promise.resolve()

export function useRegisterSW() {
  return { needRefresh: [true, () => {}], offlineReady: [false, () => {}], updateServiceWorker }
}
