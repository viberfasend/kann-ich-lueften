# 06 – Architektur und Caching

## Stack

- **Vite** – Build und Dev-Server
- **TypeScript** – strict
- **Lit** – Web Components (Begründung: `05-webcomponents-evaluierung.md`)
- **Vitest** – Unit-Tests für Physik und Entscheidungslogik
- **kein Backend** – reine statische Seite, überall hostbar (GitHub Pages, Netlify, …)

## Schichten

```
src/
  lib/                     reines TypeScript, kein DOM, voll testbar
    psychrometrics.ts      Magnus, Taupunkt, absolute Feuchte
    recommendation.ts      Entscheidungslogik, Regeln R1–R4
    weather.ts             Open-Meteo-Client + Cache
    storage.ts             localStorage-Persistenz der Eingaben
    types.ts
  components/              Lit-Elemente, keine Fachlogik
    kil-app.ts
    kil-station.ts
    kil-verdict.ts
    kil-metric.ts
    kil-bar.ts
  styles/tokens.ts         Design-Tokens als geteiltes CSSResult
  main.ts                  Registrierung + Service-Worker-Anmeldung
```

Regel: `lib/` kennt kein DOM, `components/` enthält keine Formel. Damit sind die Tests
schnell und die Fachlogik ist wiederverwendbar.

## Datenfluss

```
Eingabe (kil-station)
   → kil-app State { indoor: {t, rh}, outdoor: {t, rh}, offsetK }
   → derive() aus psychrometrics.ts
   → evaluate() aus recommendation.ts
   → kil-verdict + kil-bar rendern
   → storage.save() (debounced)
```

Alles synchron und lokal. Nur die optionale Wetterabfrage ist asynchron.

## Caching – drei Ebenen

### 1. Eingabewerte: `localStorage`
Die vier Messwerte plus Wärmebrücken-Offset werden bei jeder Änderung (debounced, 400 ms)
unter `kil:v1:state` gespeichert und beim Start wiederhergestellt. Beim Öffnen steht damit
sofort das letzte Ergebnis da statt einer leeren Maske. Fehlerhafte oder alte Payloads werden
beim Lesen verworfen (Schema-Version im Key).

### 2. Wetterdaten: TTL-Cache in `localStorage`
Key: `kil:v1:weather:<lat2>:<lon2>` (Koordinaten auf 2 Nachkommastellen gerundet).
**TTL 10 Minuten** — Open-Meteo aktualisiert die Current-Werte ohnehin nur etwa stündlich,
und der Nutzer klickt beim Ausprobieren mehrfach. Innerhalb der TTL wird kein Request
gestellt, die Herkunft ("vor 4 Min. abgerufen") wird in der UI angezeigt.
Ist der Eintrag älter als die TTL, aber jünger als 3 Stunden, wird er als **Stale-Fallback**
behalten: schlägt der Request fehl (offline), zeigt die App den alten Wert mit Hinweis
statt eines Fehlers.

### 3. App-Shell: Service Worker
`public/sw.js`, ohne Workbox (die App hat drei Dateien, das lohnt nicht):

- **install**: Precache von `/`, `index.html`, gebautem JS/CSS, Manifest, Icons.
- **fetch, Navigation**: *network-first mit Cache-Fallback* → Updates kommen sofort an,
  offline funktioniert die Seite trotzdem.
- **fetch, statische Assets** (gehashte Vite-Dateinamen): *cache-first* → keine Requests.
- **fetch, Open-Meteo**: bewusst **nicht** vom Service Worker gecacht. Die TTL-Logik gehört
  in die Anwendungsschicht (Ebene 2), doppeltes Caching würde die Frische-Anzeige verfälschen.
- **activate**: alte Cache-Versionen löschen (`CACHE = 'kil-v1'`).

Zusätzlich `manifest.webmanifest` → die Seite ist auf dem Handy installierbar und startet
im Standalone-Modus. Genau der Anwendungsfall "kurz vorm Fenster nachschauen".

## Progressive Enhancement

- Ohne JavaScript: nichts (bewusste Entscheidung, es ist ein Rechner).
- Ohne Geolocation-Freigabe: manuelle Eingabe, voll funktionsfähig.
- Ohne Netz: alles außer der Wetterabfrage; letzte Werte aus dem Cache.
- Ohne Service-Worker-Support: normale Seite, nur kein Offline-Betrieb.

## Was bewusst nicht drin ist

- Kein Verlauf/Chart. Bräuchte kontinuierliche Datenerfassung, also die Govee-API und damit
  ein Backend (siehe `04-sensoren-und-web-apis.md`).
- Keine Push-Benachrichtigung "jetzt wäre gut". Bräuchte einen Server, der periodisch prüft.
- Kein Raumprofil-Management (Keller/Bad/Schlafzimmer getrennt). Der Wärmebrücken-Offset
  deckt den wesentlichen Unterschied ab.
