import { describe, expect, it } from 'vitest'
import {
  absoluteHumidity,
  derive,
  dewPoint,
  mixingRatio,
  relativeHumidityAt,
  saturationVapourPressure,
  vapourPressure,
} from './psychrometrics.js'

/** Wetterochs-Variante zur Basis 10 als unabhaengige Gegenprobe (docs/02-berechnungsmodell.md). */
function saturationWetterochs(t: number): number {
  const [a, b] = t >= 0 ? [7.5, 237.3] : [7.6, 240.7]
  return 6.1078 * 10 ** ((a * t) / (b + t))
}

describe('saturationVapourPressure', () => {
  it('trifft den Referenzwert bei 0 °C', () => {
    expect(saturationVapourPressure(0)).toBeCloseTo(6.112, 3)
  })

  it('trifft Tabellenwerte im Wohnbereich', () => {
    // Referenz: Magnus/Sonntag, gerundet auf 0,01 hPa
    expect(saturationVapourPressure(20)).toBeCloseTo(23.33, 1)
    expect(saturationVapourPressure(21)).toBeCloseTo(24.81, 1)
    expect(saturationVapourPressure(30)).toBeCloseTo(42.34, 1)
  })

  it('weicht von der Wetterochs-Variante um weniger als 1 % ab', () => {
    for (const t of [-20, -10, 0, 5, 10, 20, 30, 40]) {
      const sonntag = saturationVapourPressure(t)
      const ochs = saturationWetterochs(t)
      expect(Math.abs(sonntag - ochs) / ochs).toBeLessThan(0.01)
    }
  })

  it('stimmt im Wohnbereich auf besser als 0,3 % mit Wetterochs ueberein', () => {
    for (const t of [0, 5, 10, 20, 30, 40]) {
      const sonntag = saturationVapourPressure(t)
      const ochs = saturationWetterochs(t)
      expect(Math.abs(sonntag - ochs) / ochs).toBeLessThan(0.003)
    }
  })
})

describe('vapourPressure', () => {
  it('skaliert linear mit der relativen Feuchte', () => {
    expect(vapourPressure(20, 50)).toBeCloseTo(saturationVapourPressure(20) / 2, 10)
  })

  it('ist bei 0 % Feuchte null', () => {
    expect(vapourPressure(20, 0)).toBe(0)
  })
})

describe('dewPoint', () => {
  it('entspricht bei 100 % der Lufttemperatur', () => {
    for (const t of [-10, 0, 15, 25]) {
      expect(dewPoint(t, 100)).toBeCloseTo(t, 6)
    }
  })

  it('trifft bekannte Referenzpaare', () => {
    expect(dewPoint(20, 50)).toBeCloseTo(9.26, 1)
    expect(dewPoint(21, 60)).toBeCloseTo(12.9, 1)
    expect(dewPoint(0, 90)).toBeCloseTo(-1.4, 1)
  })

  it('liegt immer unter oder auf der Lufttemperatur', () => {
    for (const t of [-15, 0, 10, 22, 35]) {
      for (const rh of [10, 40, 80, 100]) {
        expect(dewPoint(t, rh)).toBeLessThanOrEqual(t + 1e-9)
      }
    }
  })

  it('ist bei 0 % Feuchte nicht definiert und liefert -Infinity', () => {
    expect(dewPoint(20, 0)).toBe(Number.NEGATIVE_INFINITY)
  })
})

describe('absoluteHumidity', () => {
  it('trifft die Saettigungswerte der Tabelle in docs/01', () => {
    expect(absoluteHumidity(-10, 100)).toBeCloseTo(2.4, 1)
    expect(absoluteHumidity(0, 100)).toBeCloseTo(4.8, 1)
    expect(absoluteHumidity(10, 100)).toBeCloseTo(9.4, 1)
    expect(absoluteHumidity(20, 100)).toBeCloseTo(17.2, 1)
    expect(absoluteHumidity(30, 100)).toBeCloseTo(30.3, 1)
  })

  it('reproduziert das Rechenbeispiel aus docs/02', () => {
    expect(absoluteHumidity(21, 60)).toBeCloseTo(10.97, 2)
    expect(absoluteHumidity(0, 90)).toBeCloseTo(4.36, 2)
  })

  it('waechst monoton mit der Temperatur bei gleicher relativer Feuchte', () => {
    let previous = -Infinity
    for (const t of [-5, 0, 10, 20, 30]) {
      const value = absoluteHumidity(t, 60)
      expect(value).toBeGreaterThan(previous)
      previous = value
    }
  })
})

describe('mixingRatio', () => {
  it('liefert plausible Werte fuer Raumluft', () => {
    // 21 °C / 60 % entsprechen rund 9,2 g Wasser je kg trockener Luft
    expect(mixingRatio(21, 60)).toBeCloseTo(9.27, 1)
  })
})

describe('relativeHumidityAt', () => {
  it('erwaermte Winterluft wird deutlich trockener', () => {
    expect(relativeHumidityAt(0, 90, 21)).toBeCloseTo(22.17, 1)
  })

  it('ist bei gleicher Zieltemperatur die Ausgangsfeuchte', () => {
    expect(relativeHumidityAt(18, 55, 18)).toBeCloseTo(55, 6)
  })

  it('deckelt bei 100 %', () => {
    expect(relativeHumidityAt(20, 80, 5)).toBe(100)
  })
})

describe('derive', () => {
  it('reicht die Eingangswerte durch und ergaenzt die abgeleiteten', () => {
    const d = derive({ t: 21, rh: 60 })
    expect(d.t).toBe(21)
    expect(d.rh).toBe(60)
    expect(d.absolute).toBeCloseTo(10.97, 2)
    expect(d.dewPoint).toBeCloseTo(12.9, 1)
  })
})
