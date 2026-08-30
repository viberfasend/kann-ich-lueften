# Kann ich lüften?

**Live: https://andi1984.github.io/kann-ich-lueften/**

Kleine Web-App, die aus Temperatur und relativer Luftfeuchte **innen und außen** ausrechnet,
ob Lüften die Wohnung gerade trocknet oder ihr Feuchtigkeit zuführt.

Entscheidend ist nicht die relative, sondern die **absolute** Feuchte in g/m³: 90 % rF bei 0 °C
sind trockener als 60 % rF bei 21 °C. Die App vergleicht beide Luftmassen, prüft zusätzlich, ob
die Außenluft an kalten Oberflächen im Raum kondensieren würde, und nennt eine Lüftungsdauer.

## Loslegen

```bash
npm install
npm run dev        # Dev-Server
npm run build      # Typecheck + Produktionsbuild nach dist/
npm run preview    # gebautes dist/ lokal ausliefern
npm test           # Unit-Tests (Vitest)
```

Einen einzelnen Test laufen lassen:

```bash
npx vitest run src/lib/recommendation.test.ts
npx vitest run -t "Kondensationsgefahr"
```

## Bedienung

1. Innenwerte aus der Govee-App eintragen (Temperatur, relative Feuchte).
2. Außenwerte ebenso – oder **„Werte per Standort holen"** klicken, dann kommen sie vom
   Wetterdienst Open-Meteo für den aktuellen Standort.
3. Ergebnis lesen: Verdikt, Lüftungsdauer, Begründungen.

Der Regler *Kälteste Oberfläche im Raum* stellt ein, wie viel kälter Wärmebrücken und
Außenwandecken gegenüber der Raumluft sind. Standard 3 K; 0–1 K im erdberührten Keller,
5 K und mehr im Altbau mit bekannten kalten Ecken.

Eingaben werden lokal gespeichert, die Seite ist installierbar (PWA) und funktioniert offline –
nur die Standortabfrage braucht Netz.

## Nein, das Handy kann keine Luftfeuchte messen

Es gibt keine Web-API für Temperatur oder Feuchte, und die meisten Smartphones haben dafür auch
keinen Sensor. Deshalb: Werte von Hand eintragen oder per Standort vom Wetterdienst holen.
Details und Belege in [`docs/04-sensoren-und-web-apis.md`](docs/04-sensoren-und-web-apis.md).

## Dokumentation

| Datei | Inhalt |
|-------|--------|
| [`docs/01-grundlagen-luftfeuchtigkeit.md`](docs/01-grundlagen-luftfeuchtigkeit.md) | relative vs. absolute Feuchte, Taupunkt, Zielwerte |
| [`docs/02-berechnungsmodell.md`](docs/02-berechnungsmodell.md) | Magnus-Formel, Taupunkt, absolute Feuchte, Genauigkeit |
| [`docs/03-entscheidungslogik.md`](docs/03-entscheidungslogik.md) | Schwellwerte, Regeln R1–R4, Lüftungsdauer |
| [`docs/04-sensoren-und-web-apis.md`](docs/04-sensoren-und-web-apis.md) | Web-Sensor-APIs, Open-Meteo, Govee-Ausbaustufe |
| [`docs/05-webcomponents-evaluierung.md`](docs/05-webcomponents-evaluierung.md) | Auswahl der Komponentenbibliothek |
| [`docs/06-architektur-und-caching.md`](docs/06-architektur-und-caching.md) | Schichten, Datenfluss, drei Cache-Ebenen |
| [`docs/quellen.md`](docs/quellen.md) | alle Quellen |

## Deployment

Jeder Push auf `main` baut und veröffentlicht die Seite über GitHub Actions
(`.github/workflows/deploy.yml`): `npm ci`, `npm test`, `npm run build`, dann Upload von
`dist/` als Pages-Artefakt. Schlagen die Tests fehl, wird nichts deployt.

Als Quelle ist in den Repository-Einstellungen **GitHub Actions** eingestellt, nicht der
klassische Branch-Modus – sonst würde Pages die ungebaute `index.html` mit ihrem
Dev-Einstiegspunkt `/src/main.ts` ausliefern.

Vite baut mit `base: './'`, alle Pfade sind also relativ. Die Seite läuft dadurch sowohl unter
`/kann-ich-lueften/` als auch unter einer eigenen Domain, ohne dass etwas umkonfiguriert werden
muss – das gilt auch für den Service-Worker-Scope und die Manifest-URLs.

## Stack

Vite, TypeScript, Lit (Web Components), Vitest. Kein Backend, keine API-Keys.

## Haftungsausschluss

Privates Projekt, rechnerische Orientierungshilfe – kein Ersatz für eine fachgerechte Messung
oder die Beurteilung durch eine sachkundige Person.

Die Berechnung beruht auf vereinfachten Modellen und auf Werten, deren Richtigkeit hier nicht
überprüfbar ist: Fühler können falsch aufgestellt oder dejustiert sein, Wetterdaten sind
Modellwerte für einen Gitterpunkt, und die Temperatur der kältesten Oberfläche im Raum wird
lediglich geschätzt. Die Ergebnisse können im Einzelfall falsch sein.

Es wird keine Gewähr für Richtigkeit, Vollständigkeit, Aktualität oder Verfügbarkeit übernommen.
Die Nutzung erfolgt auf eigene Verantwortung. Eine Haftung für Schäden, die aus der Nutzung oder
Nichtnutzung dieser Seite oder aus dem Vertrauen auf ihre Ergebnisse entstehen, ist
ausgeschlossen – insbesondere für Feuchte-, Schimmel- und sonstige Bauschäden, für Energiekosten
sowie für gesundheitliche Folgen. Unberührt bleibt die Haftung für Vorsatz und grobe
Fahrlässigkeit sowie für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit.

Bei sichtbarem Schimmel, durchfeuchteten Wänden oder dem Verdacht auf einen Bauschaden gehört
eine Fachperson ins Haus.
