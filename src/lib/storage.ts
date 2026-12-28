import type { AppState } from '../types'
import { createSeedState, emptyState } from './seed'

export const STORAGE_KEY = 'tarang-wela-tham-ngan:v1'
export const INIT_KEY = 'tarang-wela-tham-ngan:initialized'

function isState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false
  const state = value as AppState
  return Array.isArray(state.employees) && Array.isArray(state.shifts) && Array.isArray(state.records)
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isState(parsed)) return parsed
    }
    const initialized = localStorage.getItem(INIT_KEY)
    if (!initialized) {
      const seeded = createSeedState()
      saveState(seeded)
      localStorage.setItem(INIT_KEY, '1')
      return seeded
    }
    return emptyState()
  } catch {
    return emptyState()
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  localStorage.setItem(INIT_KEY, '1')
}

export function clearAllData(): AppState {
  const empty = emptyState()
  saveState(empty)
  return empty
}

export function restoreSampleData(): AppState {
  const seeded = createSeedState()
  saveState(seeded)
  return seeded
}
