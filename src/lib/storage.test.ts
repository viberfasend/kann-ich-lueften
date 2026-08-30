import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_STATE, debounce, loadState, saveState } from './storage.js'

class MemoryStorage {
  private map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
}

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('loadState / saveState', () => {
  it('liefert ohne gespeicherten Zustand die Standardwerte', () => {
    expect(loadState()).toEqual(DEFAULT_STATE)
  })

  it('stellt einen gespeicherten Zustand wieder her', () => {
    const state = { indoor: { t: 19, rh: 63 }, outdoor: { t: 3, rh: 88 }, surfaceOffsetK: 5 }
    saveState(state)
    expect(loadState()).toEqual(state)
  })

  it('verwirft kaputtes JSON', () => {
    localStorage.setItem('kil:v1:state', '{nicht json')
    expect(loadState()).toEqual(DEFAULT_STATE)
  })

  it('verwirft einen Zustand mit fehlenden Messwerten', () => {
    localStorage.setItem('kil:v1:state', JSON.stringify({ indoor: { t: 20 } }))
    expect(loadState()).toEqual(DEFAULT_STATE)
  })

  it('ersetzt einen ungueltigen Offset durch den Standardwert', () => {
    localStorage.setItem(
      'kil:v1:state',
      JSON.stringify({ indoor: { t: 20, rh: 50 }, outdoor: { t: 5, rh: 70 }, surfaceOffsetK: 'x' }),
    )
    expect(loadState().surfaceOffsetK).toBe(DEFAULT_STATE.surfaceOffsetK)
  })

  it('laeuft weiter, wenn localStorage nicht schreibbar ist', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded')
      },
    })
    expect(() => saveState(DEFAULT_STATE)).not.toThrow()
  })
})

describe('debounce', () => {
  it('ruft die Funktion nur einmal mit den letzten Argumenten auf', () => {
    vi.useFakeTimers()
    const spy = vi.fn()
    const debounced = debounce(spy, 400)

    debounced(1)
    debounced(2)
    debounced(3)
    vi.advanceTimersByTime(399)
    expect(spy).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(3)
  })
})
