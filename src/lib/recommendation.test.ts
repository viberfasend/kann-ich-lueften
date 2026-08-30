import { describe, expect, it } from 'vitest'
import { evaluate, ventilationDuration } from './recommendation.js'
import type { AppState } from './types.js'

function state(partial: Partial<AppState>): AppState {
  return {
    indoor: { t: 21, rh: 60 },
    outdoor: { t: 0, rh: 90 },
    surfaceOffsetK: 3,
    ...partial,
  }
}

describe('evaluate – Hauptregel ueber die absolute Feuchte', () => {
  it('empfiehlt Lueften bei kalter Winterluft', () => {
    const r = evaluate(state({}))
    expect(r.verdict).toBe('yes')
    expect(r.deltaAbsolute).toBeCloseTo(6.6, 1)
    expect(r.projectedIndoorRh).toBeCloseTo(22.2, 1)
  })

  it('raet im schwuelen Sommer vom Lueften des kuehlen Raums ab', () => {
    const r = evaluate(state({ indoor: { t: 16, rh: 70 }, outdoor: { t: 28, rh: 65 } }))
    expect(r.verdict).toBe('no')
    expect(r.deltaAbsolute).toBeLessThan(0)
    expect(r.durationMinutes).toBeNull()
  })

  it('meldet neutral, wenn beide Seiten praktisch gleich feucht sind', () => {
    const r = evaluate(state({ indoor: { t: 21, rh: 50 }, outdoor: { t: 20, rh: 52 } }))
    expect(Math.abs(r.deltaAbsolute)).toBeLessThan(0.5)
    expect(r.verdict).toBe('neutral')
  })

  it('stuft einen Effekt knapp ueber der Messtoleranz nur als schwach ein', () => {
    // rund 0,8 g/m³ Unterschied
    const r = evaluate(state({ indoor: { t: 20, rh: 55 }, outdoor: { t: 14, rh: 70 } }))
    expect(r.deltaAbsolute).toBeGreaterThan(0.5)
    expect(r.deltaAbsolute).toBeLessThan(1.5)
    expect(r.verdict).toBe('weak')
  })
})

describe('evaluate – R1 zu feuchte Raumluft', () => {
  it('setzt die Dringlichkeit hoch und warnt vor Schimmel', () => {
    const r = evaluate(state({ indoor: { t: 20, rh: 72 } }))
    expect(r.urgency).toBe('high')
    expect(r.reasons.some((x) => x.kind === 'warn' && x.text.includes('Schimmelrisiko'))).toBe(true)
  })

  it('stuft einen schwachen Effekt auf ein klares Ja hoch', () => {
    const r = evaluate(state({ indoor: { t: 20, rh: 70 }, outdoor: { t: 19, rh: 70 } }))
    expect(r.deltaAbsolute).toBeGreaterThan(0.5)
    expect(r.deltaAbsolute).toBeLessThan(1.5)
    expect(r.verdict).toBe('yes')
  })
})

describe('evaluate – R2 bereits trockene Raumluft', () => {
  it('deckelt bei unter 35 % auf schwach', () => {
    const r = evaluate(state({ indoor: { t: 22, rh: 33 }, outdoor: { t: -5, rh: 80 } }))
    expect(r.verdict).toBe('weak')
    expect(r.urgency).toBe('low')
  })

  it('raet bei unter 30 % vom Entfeuchten ab', () => {
    const r = evaluate(state({ indoor: { t: 22, rh: 25 }, outdoor: { t: -5, rh: 80 } }))
    expect(r.verdict).toBe('no')
    expect(r.reasons.some((x) => x.text.includes('sehr trocken'))).toBe(true)
  })
})

describe('evaluate – R3 Kondensationsgefahr', () => {
  it('verbietet Lueften, wenn der Aussentaupunkt ueber der kalten Oberflaeche liegt', () => {
    // Keller 18 °C, Oberflaeche mit Offset 3 K also 15 °C; Aussentaupunkt ~17,6 °C
    const r = evaluate(state({ indoor: { t: 18, rh: 55 }, outdoor: { t: 24, rh: 68 } }))
    expect(r.verdict).toBe('no')
    expect(r.urgency).toBe('high')
    expect(r.reasons.some((x) => x.text.includes('kondensieren'))).toBe(true)
  })

  it('greift nicht, wenn der Aussentaupunkt klar unter der Oberflaeche liegt', () => {
    const r = evaluate(state({}))
    expect(r.reasons.some((x) => x.text.includes('kondensieren'))).toBe(false)
  })

  it('reagiert auf den eingestellten Waermebrueckenoffset', () => {
    const mild = evaluate(state({ indoor: { t: 20, rh: 45 }, outdoor: { t: 19, rh: 80 }, surfaceOffsetK: 0 }))
    const harsh = evaluate(state({ indoor: { t: 20, rh: 45 }, outdoor: { t: 19, rh: 80 }, surfaceOffsetK: 6 }))
    expect(harsh.reasons.some((x) => x.text.includes('kondensieren'))).toBe(true)
    expect(mild.reasons.some((x) => x.text.includes('kondensieren'))).toBe(false)
  })
})

describe('evaluate – R4 Energiehinweise', () => {
  it('weist bei grossem Temperaturunterschied auf kurzes Stosslueften hin', () => {
    const r = evaluate(state({}))
    expect(r.reasons.some((x) => x.text.includes('Heizung'))).toBe(true)
  })

  it('weist auf Waermeeintrag hin, wenn es draussen waermer ist', () => {
    const r = evaluate(state({ indoor: { t: 22, rh: 65 }, outdoor: { t: 27, rh: 30 } }))
    expect(r.reasons.some((x) => x.text.includes('Wärme herein'))).toBe(true)
  })
})

describe('evaluate – Sonderfaelle', () => {
  it('kommt mit 0 % Aussenfeuchte klar', () => {
    const r = evaluate(state({ outdoor: { t: -10, rh: 0 } }))
    expect(r.verdict).toBe('yes')
    expect(r.projectedIndoorRh).toBe(0)
    expect(Number.isFinite(r.deltaAbsolute)).toBe(true)
  })

  it('liefert immer mindestens eine Begruendung', () => {
    for (const rh of [20, 45, 70, 95]) {
      expect(evaluate(state({ indoor: { t: 21, rh } })).reasons.length).toBeGreaterThan(0)
    }
  })
})

describe('ventilationDuration', () => {
  it('wird mit steigender Aussentemperatur laenger', () => {
    expect(ventilationDuration(-5)).toEqual([3, 5])
    expect(ventilationDuration(5)).toEqual([5, 10])
    expect(ventilationDuration(12)).toEqual([10, 15])
    expect(ventilationDuration(25)).toEqual([15, 25])
  })

  it('behandelt die Grenzwerte einschliesslich', () => {
    expect(ventilationDuration(0)).toEqual([3, 5])
    expect(ventilationDuration(10)).toEqual([5, 10])
    expect(ventilationDuration(15)).toEqual([10, 15])
  })
})
