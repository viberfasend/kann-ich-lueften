# 03 – Entscheidungslogik "Kann ich lüften?"

Implementiert in `src/lib/recommendation.ts`, getestet in `src/lib/recommendation.test.ts`.

## Hauptkriterium

```
Δ = AF_innen - AF_außen        [g/m³]
```

Ist Δ positiv, entzieht Lüften dem Raum Feuchtigkeit. Ist Δ negativ, bringt Lüften
Feuchtigkeit herein.

Wegen Sensortoleranz (±3 % rF ≈ ±0,5 g/m³ je Fühler, siehe `02-berechnungsmodell.md`) wird
nicht bei `Δ > 0` entschieden, sondern mit einer **Totzone**:

| Δ (g/m³) | Verdikt | Bedeutung |
|---------:|---------|-----------|
| ≥ 1,5 | `yes` | Lüften bringt deutlich etwas |
| 0,5 … 1,5 | `weak` | Bringt etwas, aber wenig — Nutzen liegt nahe der Messgenauigkeit |
| −0,5 … 0,5 | `neutral` | Kein Trocknungseffekt. Für Luftqualität (CO₂, Gerüche) trotzdem sinnvoll |
| < −0,5 | `no` | Lüften macht den Raum feuchter |

`neutral` ist bewusst kein "Nein": Lüften dient nicht nur der Entfeuchtung, sondern auch dem
CO₂-Abtransport. Die App sagt das explizit dazu.

## Zusatzregeln (Modifikatoren)

Diese ändern das Verdikt nach oben/unten oder erzeugen Hinweise:

### R1 – Schimmelalarm: rF innen zu hoch
`rF_innen > 65 %` → Dringlichkeit `high`. Bei `Δ > 0` wird `weak` auf `yes` hochgestuft:
auch ein kleiner Trocknungseffekt ist dann wichtig.

### R2 – Zu trocken werden
`rF_innen < 35 %` und `Δ > 0` → Hinweis "Raumluft ist bereits trocken, nur kurz lüften".
Verdikt wird auf `weak` gedeckelt. Unter 30 % rF wird zu `no` abgewertet (nur noch
Stoßlüften für Luftqualität).

### R3 – Sommerkondensation / Taupunktwarnung
Kritisch, wenn warme Außenluft auf kalte Oberflächen im Raum trifft. Die Temperatur der
kältesten Oberfläche ist nicht messbar, deshalb wird sie konservativ geschätzt:

```
T_oberfläche ≈ T_innen - offsetK        (Standard offsetK = 3 K, in der App einstellbar)
```

`offsetK`-Empfehlung: 2 K bei gut gedämmtem Neubau, 3 K Standard, 5 K bei Altbau mit
bekannten Wärmebrücken, Keller mit erdberührter Wand eher 0–1 K (dort ist die Wand
ungefähr so kalt wie die Raumluft, teils kälter).

Ist `τ_außen > T_oberfläche`, kondensiert die hereingeholte Luft an der kalten Stelle
→ Verdikt hart auf `no`, Warnung "Kondensationsgefahr".

Dieser Fall ist der klassische Sommer-Keller-Fehler und wird von der reinen Δ-Regel bereits
in den meisten Fällen mit abgedeckt (warme Außenluft hat fast immer auch die höhere absolute
Feuchte), aber nicht in allen — deshalb die eigene Prüfung.

**Sichtbarkeit:** In der kalten Jahreszeit liegt der Außentaupunkt weit unter jeder
Raumoberfläche, R3 feuert also nicht, und der Regler ändert am Verdikt nichts. Damit er
trotzdem nicht wie ein totes Bedienelement wirkt, zeigt die App durchgehend die daraus
folgenden Werte an: kälteste Oberfläche, Außentaupunkt und die **Reserve bis zur
Kondensation** (`T_oberfläche − τ_außen`). Die Reserve reagiert auf jede Reglerbewegung und
wird bei ≤ 0 K farblich hervorgehoben.

### R4 – Wärmeverlust / Wärmeeintrag
Rein informativ, kein Verdiktwechsel:
- `T_außen < T_innen - 10 K` → "Kurz und kräftig: Stoßlüften, Heizung runter."
- `T_außen > T_innen + 3 K` → "Bringt Wärme herein — im Sommer besser nachts/früh morgens."

## Lüftungsdauer

Empfehlung nach Umweltbundesamt, in Abhängigkeit der Temperaturdifferenz (großer Unterschied
= schnellerer Luftaustausch durch stärkeren Auftrieb):

| Bedingung | Empfohlene Dauer |
|-----------|------------------|
| `T_außen ≤ 0 °C` | 3–5 Minuten |
| `0 °C < T_außen ≤ 10 °C` | 5–10 Minuten |
| `10 °C < T_außen ≤ 15 °C` | 10–15 Minuten |
| `T_außen > 15 °C` | 15–25 Minuten |

Immer als **Stoßlüften** (Fenster ganz auf, idealerweise quer durch die Wohnung),
**nie Dauerkipp**: gekippte Fenster tauschen kaum Luft, kühlen aber die Fensterlaibung aus
und erzeugen genau dort Schimmel — bei drastisch höherem Heizkostenverbrauch.

Richtwert Grundlüftung unabhängig vom Verdikt: 2–3× täglich, im Schlafzimmer direkt nach dem
Aufstehen 5–10 Minuten, in Küche/Bad während und direkt nach Kochen/Duschen 5–10 Minuten.

## Ergebnisobjekt

```ts
type Recommendation = {
  verdict: 'yes' | 'weak' | 'neutral' | 'no'
  urgency: 'low' | 'normal' | 'high'
  deltaAbsolute: number       // g/m³
  durationMinutes: [number, number] | null
  reasons: Reason[]           // { kind: 'info'|'warn'|'good', text: string }
  projectedIndoorRh: number   // rF innen nach vollständigem Luftaustausch
}
```

Die App zeigt Verdikt + Dauer groß, die `reasons` als Liste darunter. Jede Regel, die gefeuert
hat, erzeugt genau einen Grund — der Nutzer sieht also immer, *warum* das Ergebnis so lautet.
