import type { DerivedReading, Reading } from './psychrometrics.js'

export type Verdict = 'yes' | 'weak' | 'neutral' | 'no'
export type Urgency = 'low' | 'normal' | 'high'
export type ReasonKind = 'good' | 'info' | 'warn'

export interface Reason {
  kind: ReasonKind
  text: string
}

export interface Recommendation {
  verdict: Verdict
  urgency: Urgency
  /** AF innen minus AF aussen in g/m^3. Positiv = Lueften trocknet. */
  deltaAbsolute: number
  /** Empfohlene Stosslueftungsdauer als [min, max] in Minuten. */
  durationMinutes: [number, number] | null
  reasons: Reason[]
  /** Relative Feuchte innen nach vollstaendigem Luftaustausch, in Prozent. */
  projectedIndoorRh: number
  indoor: DerivedReading
  outdoor: DerivedReading
}

export interface AppState {
  indoor: Reading
  outdoor: Reading
  /** Angenommene Abkuehlung der kaeltesten Oberflaeche gegenueber der Raumluft, in Kelvin. */
  surfaceOffsetK: number
}

export interface WeatherReading extends Reading {
  /** Zeitpunkt des Abrufs (ms seit Epoch). */
  fetchedAt: number
  /** Zeitpunkt, den der Wetterdienst fuer den Messwert selbst angibt (ms seit Epoch). */
  observedAt: number
  /** Tatsaechlich abgefragte Koordinaten, gerundet. */
  latitude: number
  longitude: number
  /** true, wenn der Wert aus dem Cache stammt und aelter als die TTL ist. */
  stale: boolean
}
