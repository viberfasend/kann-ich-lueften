# Kann ich lüften?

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

## Stack

Vite, TypeScript, Lit (Web Components), Vitest. Kein Backend, keine API-Keys.

## Haftung

Rechenhilfe, keine Bausubstanzbewertung. Bei sichtbarem Schimmel oder anhaltend feuchten Wänden
gehört ein Sachverständiger ins Haus.
