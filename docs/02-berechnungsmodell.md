# 02 – Berechnungsmodell

Alle Formeln sind in `src/lib/psychrometrics.ts` implementiert und in
`src/lib/psychrometrics.test.ts` gegen Referenzwerte getestet.

## Eingangsgrößen

| Symbol | Bedeutung | Einheit |
|--------|-----------|---------|
| `T`    | Lufttemperatur | °C |
| `rF`   | relative Luftfeuchte | % |

Vier Messwerte: `T_innen`, `rF_innen`, `T_außen`, `rF_außen`.

## 1. Sättigungsdampfdruck – Magnus-Formel

Verwendet werden die Koeffizienten nach **Sonntag (1990)**, von der WMO empfohlen,
gültig von −45 °C bis +60 °C über Wasser:

```
E(T) = 6.112 * exp( (17.62 * T) / (243.12 + T) )      [hPa]
```

Für Temperaturen unter 0 °C existiert eine separate Parametrisierung **über Eis**
(a = 22.46, b = 272.62). Für die Lüftungsentscheidung wird bewusst durchgehend die
Wasser-Variante benutzt, weil Hygrometer die relative Feuchte konventionell über Wasser
angeben — sonst entstünden Sprünge bei 0 °C.

Alternative, in deutscher Literatur weit verbreitete Variante (Wetterochs), 10er-Basis:

```
E(T) = 6.1078 * 10^((a*T)/(b+T))    mit a = 7.5,  b = 237.3   (T >= 0 °C)
                                        a = 7.6,  b = 240.7   (T <  0 °C, über Wasser)
```

Beide stimmen im Wohnbereich (0 … 40 °C) auf besser als **0,3 %** überein, bei −20 °C
auf 0,7 %. Beides liegt weit unter der Sensortoleranz. Implementiert ist die
Sonntag-Variante; die Wetterochs-Konstanten sind im Test als Gegenprobe hinterlegt
(`src/lib/psychrometrics.test.ts`).

## 2. Tatsächlicher Dampfdruck

```
e(T, rF) = (rF / 100) * E(T)          [hPa]
```

## 3. Taupunkt

Umkehrung der Magnus-Formel:

```
v = ln( e / 6.112 )
τ = (243.12 * v) / (17.62 - v)        [°C]
```

## 4. Absolute Feuchte

Aus der idealen Gasgleichung für Wasserdampf:

```
AF = 10^5 * (m_w / R*) * e / T_K
   = 216.679 * e / (T + 273.15)       [g/m³]
```

mit `m_w = 18.016 kg/kmol`, `R* = 8314.3 J/(kmol·K)`, `e` in hPa, `T_K` in Kelvin.

## 5. Mischungsverhältnis (optional, für Energiebetrachtung)

```
x = 622 * e / (p - e)                 [g Wasser / kg trockene Luft],  p = 1013.25 hPa
```

Das Mischungsverhältnis ist druck- statt volumenbezogen und ändert sich beim Erwärmen der
Luft nicht. Für die reine Vergleichslogik ist es äquivalent zur absoluten Feuchte; die App
zeigt g/m³, weil dieser Wert im Heimwerker-/Hygrometer-Kontext gebräuchlicher ist.

## 6. Prognose: rF nach dem Lüften

Wenn die Außenluft hereingeholt und auf Innentemperatur erwärmt wird, bleibt ihr
Wassergehalt gleich, ihr Sättigungsdampfdruck steigt aber:

```
rF_danach = 100 * e_außen / E(T_innen)      [%]
```

Das ist der Wert, den die App als "So feucht wäre es nach vollständigem Luftaustausch"
anzeigt. Er ist eine **obere Abschätzung des Trocknungseffekts**: in der Praxis wird die
Luft nie zu 100 % ausgetauscht, und Möbel, Textilien und Wände geben gepufferte Feuchte
nach. Realistisch stellt sich ein Wert zwischen `rF_innen` und `rF_danach` ein.

## Rechenbeispiel (nachvollziehbar)

Innen 21 °C / 60 %, außen 0 °C / 90 %:

```
E(21)  = 6.112 * exp(17.62*21 / (243.12+21))   = 24.81 hPa
e_in   = 0.60 * 24.81                          = 14.89 hPa
AF_in  = 216.679 * 14.89 / 294.15              = 10.97 g/m³
τ_in   = 12.9 °C

E(0)   = 6.112 hPa
e_out  = 0.90 * 6.112                          =  5.50 hPa
AF_out = 216.679 * 5.50 / 273.15               =  4.36 g/m³
τ_out  = -1.4 °C

Δ AF   = 10.97 - 4.36                          =  6.60 g/m³   → deutlich lüften
rF nach vollem Austausch = 100 * 5.50 / 24.81  =  22.2 %
```

## Genauigkeit und Fehlerquellen

- Consumer-Hygrometer (auch Govee) haben typisch **±3 % rF** und **±0,5 K**. Bei 20 °C
  entspricht 3 % rF etwa 0,5 g/m³. Deshalb arbeitet die Entscheidungslogik mit einer
  Totzone (siehe `03-entscheidungslogik.md`) statt mit `Δ > 0`.
- Der Außenfühler muss **im Schatten** und nicht direkt an der Hauswand hängen, sonst misst
  er Strahlungswärme statt Lufttemperatur.
- Die Formeln gelten für Normaldruck auf Meereshöhe. Der Höhenfehler ist für den
  *Vergleich* innen/außen irrelevant, da er beide Seiten gleich betrifft.
