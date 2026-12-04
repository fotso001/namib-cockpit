// Préparation commune des tests : nettoyage du DOM et du stockage entre deux tests.
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
