# 01 – Grundlagen: Luftfeuchtigkeit

## Relative vs. absolute Feuchte

**Relative Luftfeuchte (rF, %)** gibt an, wie stark die Luft im Verhältnis zu ihrem
temperaturabhängigen Maximum mit Wasserdampf gesättigt ist. Sie sagt für sich genommen
**nichts** darüber aus, wie viel Wasser tatsächlich in der Luft ist.

**Absolute Luftfeuchte (AF, g/m³)** gibt die tatsächliche Wassermasse pro Kubikmeter Luft an.
Sie ist temperaturunabhängig und damit die einzige Größe, mit der man Innen- und Außenluft
sinnvoll vergleichen kann.

Der Zusammenhang: warme Luft kann deutlich mehr Wasserdampf aufnehmen als kalte.

| Temperatur | max. AF bei 100 % rF |
|-----------:|---------------------:|
| −10 °C | ca. 2,4 g/m³ |
| 0 °C | ca. 4,8 g/m³ |
| 10 °C | ca. 9,4 g/m³ |
| 20 °C | ca. 17,2 g/m³ |
| 30 °C | ca. 30,3 g/m³ |

(Werte aus der in `02-berechnungsmodell.md` beschriebenen Magnus-Formel; sie sind dort
reproduzierbar berechnet und dienen hier nur der Anschauung.)

## Warum die relative Feuchte in die Irre führt

Beispiel Winter:

- Innen: 21 °C / 60 % rF → AF ≈ 11,0 g/m³
- Außen: 0 °C / 90 % rF → AF ≈ 4,4 g/m³

Die Außenluft hat mit 90 % die **höhere relative** Feuchte, enthält aber nur rund 40 % 
des Wassers. Holt man sie herein und erwärmt sie auf 21 °C, fällt ihre relative Feuchte auf
ca. 22 %. Sie kann also viel Feuchtigkeit aufnehmen → **Lüften trocknet.**

Beispiel Sommer/Keller:

- Innen (Keller): 16 °C / 70 % rF → AF ≈ 9,5 g/m³
- Außen: 28 °C / 65 % rF → AF ≈ 17,6 g/m³

Hier ist Lüften **schädlich**: die warme, feuchte Außenluft kühlt an kalten Kellerwänden ab,
unterschreitet dort den Taupunkt und schlägt sich als Kondenswasser nieder.
Das ist der klassische Sommerkondensations-Fehler.

## Taupunkt

Der **Taupunkt (τ, °C)** ist die Temperatur, auf die Luft abgekühlt werden muss, damit sie mit
Wasserdampf gesättigt ist (rF = 100 %). Trifft Luft auf eine Oberfläche, die kälter als ihr
Taupunkt ist, kondensiert dort Wasser.

Praktische Bedeutung: der Taupunkt der **Raumluft** muss unter der Temperatur der **kältesten
Oberfläche** im Raum liegen (Wärmebrücke, Außenwandecke, Fensterlaibung). Schimmel braucht
kein flüssiges Wasser — ab dauerhaft ca. **80 % rF direkt an der Oberfläche** wächst er bereits.

## Woher kommt die Feuchtigkeit in der Wohnung?

Ein 4-Personen-Haushalt gibt grob 10–15 Liter Wasser pro Tag an die Raumluft ab:
Atmung und Schwitzen, Duschen/Baden, Kochen, Wäschetrocknen, Pflanzen. Dazu kommt
ggf. Restfeuchte aus dem Mauerwerk oder Bauschäden. Diese Feuchtigkeit muss aktiv
hinausgelüftet werden — moderne, dichte Fenster machen das nicht mehr von allein.

## Zielwerte

- **Relative Raumluftfeuchte: 40–60 %** (Umweltbundesamt) — darunter wird es für Schleimhäute
  unangenehm trocken, darüber steigt das Schimmelrisiko.
- **Raumtemperatur:** Wohnräume nicht unter 19–20 °C, Schlafzimmer mindestens 16 °C.
  Kalte Räume nicht mit warmer, feuchter Luft aus Nachbarräumen "mitheizen" — Türen zu.

Siehe `quellen.md`.
