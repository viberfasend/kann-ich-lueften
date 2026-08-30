import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  STALE_MAX_MS,
  TTL_MS,
  WeatherError,
  fetchOutdoor,
  formatAccuracy,
  formatAge,
} from './weather.js'

class MemoryStorage {
  private map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
  clear(): void {
    this.map.clear()
  }
}

const NOW = 1_700_000_000_000

const OBSERVED_ISO = '2026-08-30T10:15'
const OBSERVED_MS = Date.parse(`${OBSERVED_ISO}Z`)

function okResponse(t: number, rh: number, time = OBSERVED_ISO) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      current: { time, temperature_2m: t, relative_humidity_2m: rh },
    }),
  }
}

let storage: MemoryStorage

beforeEach(() => {
  storage = new MemoryStorage()
  vi.stubGlobal('localStorage', storage)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchOutdoor', () => {
  it('holt Werte vom Wetterdienst und legt sie in den Cache', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(12.3, 81))
    vi.stubGlobal('fetch', fetchMock)

    const reading = await fetchOutdoor(50.9411, 6.9583, NOW)

    expect(reading).toEqual({
      t: 12.3,
      rh: 81,
      fetchedAt: NOW,
      observedAt: OBSERVED_MS,
      latitude: 50.94,
      longitude: 6.96,
      stale: false,
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(storage.getItem('kil:v2:weather:50.94:6.96')).not.toBeNull()
  })

  it('rundet die Koordinaten in der Anfrage auf zwei Nachkommastellen', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(5, 60))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOutdoor(50.941357, 6.958307, NOW)

    const url = String(fetchMock.mock.calls[0]?.[0])
    expect(url).toContain('latitude=50.94')
    expect(url).toContain('longitude=6.96')
    expect(url).toContain('current=temperature_2m,relative_humidity_2m')
  })

  it('nutzt innerhalb der TTL den Cache ohne weiteren Request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(9, 70))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOutdoor(50.94, 6.96, NOW)
    const second = await fetchOutdoor(50.94, 6.96, NOW + TTL_MS - 1)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(second.stale).toBe(false)
    expect(second.fetchedAt).toBe(NOW)
  })

  it('fragt nach Ablauf der TTL erneut an', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(okResponse(9, 70))
      .mockResolvedValueOnce(okResponse(11, 65))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOutdoor(50.94, 6.96, NOW)
    const second = await fetchOutdoor(50.94, 6.96, NOW + TTL_MS + 1)

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(second.t).toBe(11)
  })

  it('meldet den Messzeitpunkt des Dienstes, nicht den Abrufzeitpunkt', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse(9, 70)))

    const reading = await fetchOutdoor(50.94, 6.96, NOW)

    expect(reading.observedAt).toBe(OBSERVED_MS)
    expect(reading.observedAt).not.toBe(reading.fetchedAt)
  })

  it('faellt auf den Abrufzeitpunkt zurueck, wenn der Dienst keine Zeit mitschickt', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ current: { temperature_2m: 9, relative_humidity_2m: 70 } }),
      }),
    )

    const reading = await fetchOutdoor(50.94, 6.96, NOW)

    expect(reading.observedAt).toBe(NOW)
  })

  it('liefert bei Netzfehler den abgelaufenen Cache als Fallback', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(okResponse(9, 70))
      .mockRejectedValueOnce(new TypeError('offline'))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOutdoor(50.94, 6.96, NOW)
    const stale = await fetchOutdoor(50.94, 6.96, NOW + TTL_MS + 1)

    expect(stale.stale).toBe(true)
    expect(stale.t).toBe(9)
    expect(stale.fetchedAt).toBe(NOW)
  })

  it('wirft, wenn der Cache zu alt fuer einen Fallback ist', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(okResponse(9, 70))
      .mockRejectedValueOnce(new TypeError('offline'))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOutdoor(50.94, 6.96, NOW)
    await expect(fetchOutdoor(50.94, 6.96, NOW + STALE_MAX_MS + 1)).rejects.toBeInstanceOf(
      WeatherError,
    )
  })

  it('wirft bei einer Fehlerantwort ohne brauchbaren Cache', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))
    await expect(fetchOutdoor(50.94, 6.96, NOW)).rejects.toBeInstanceOf(WeatherError)
  })

  it('wirft, wenn die Antwort keine Messwerte enthaelt', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ current: {} }) }),
    )
    await expect(fetchOutdoor(50.94, 6.96, NOW)).rejects.toBeInstanceOf(WeatherError)
  })

  it('trennt Cache-Eintraege verschiedener Orte', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(okResponse(9, 70))
      .mockResolvedValueOnce(okResponse(21, 40))
    vi.stubGlobal('fetch', fetchMock)

    const koeln = await fetchOutdoor(50.94, 6.96, NOW)
    const rom = await fetchOutdoor(41.9, 12.5, NOW)

    expect(koeln.t).toBe(9)
    expect(rom.t).toBe(21)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('formatAccuracy', () => {
  it('schaltet ab einem Kilometer auf Kilometer um', () => {
    expect(formatAccuracy(35)).toBe('±35 m')
    expect(formatAccuracy(940)).toBe('±940 m')
    expect(formatAccuracy(1200)).toBe('±1 km')
    expect(formatAccuracy(24_800)).toBe('±25 km')
  })
})

describe('formatAge', () => {
  it('formatiert kurze und lange Abstaende', () => {
    expect(formatAge(NOW, NOW + 10_000)).toBe('gerade eben')
    expect(formatAge(NOW, NOW + 60_000)).toBe('vor 1 Minute')
    expect(formatAge(NOW, NOW + 4 * 60_000)).toBe('vor 4 Minuten')
    expect(formatAge(NOW, NOW + 60 * 60_000)).toBe('vor 1 Stunde')
    expect(formatAge(NOW, NOW + 5 * 60 * 60_000)).toBe('vor 5 Stunden')
  })
})
