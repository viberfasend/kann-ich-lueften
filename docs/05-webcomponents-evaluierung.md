# 05 – Web Components: was gibt es, was wird benutzt

## Suche nach fertigen Fachkomponenten

Gesucht wurde nach existierenden Custom Elements für Taupunkt/Lüften/Psychrometrie.
Ergebnis: **es gibt keine.** Der Bereich ist als npm-Web-Component nicht abgedeckt; was
existiert, sind Home-Assistant-Lovelace-Karten (an HA gebunden, kein eigenständiges Custom
Element) und Python-Bibliotheken (`psychrolib`, `metpy`) ohne Browser-Pendant für diesen
Zweck. Die Fachlogik wird deshalb selbst implementiert — sie sind vier Formeln, siehe
`02-berechnungsmodell.md`.

## Generische UI-Bibliotheken

| Kandidat | Bewertung |
|----------|-----------|
| **Lit** (Google, Nachfolger von Polymer) | Basisbibliothek, ~6 kB gzip, reaktives Rendering, Standard-Custom-Elements ohne Framework-Lock-in. **Gewählt.** |
| **Shoelace / Web Awesome** | Vollständige UI-Suite auf Lit-Basis. Für vier Zahlenfelder und eine Ergebniskarte unverhältnismäßig — das eigene Layout ist der eigentliche Wert der App, und Shoelace bringt ein eigenes Design-System mit, das man dann wieder übersteuert. Verworfen. |
| **Material Web / Fluent UI WC** | Gleiche Begründung, plus stärkere visuelle Prägung. Verworfen. |
| **Nativ ohne Bibliothek** | Machbar, aber jedes `attributeChangedCallback` und jedes manuelle DOM-Update von Hand. Lit kostet 6 kB und spart das komplett. Verworfen. |

## Entscheidung

**Lit + TypeScript**, eigene Komponenten:

| Element | Aufgabe |
|---------|---------|
| `<kil-app>` | Zustandshalter: hält die vier Messwerte, rechnet, persistiert |
| `<kil-station>` | eine Messstation (innen ODER außen): zwei Eingabefelder + abgeleitete Werte |
| `<kil-verdict>` | Ampel/Ergebniskarte: Verdikt, Dauer, Begründungen |
| `<kil-metric>` | kleine Kennzahl mit Label und Einheit |
| `<kil-bar>` | Balkenvergleich AF innen vs. außen |

Alles sind echte Custom Elements mit Shadow DOM — die App ist damit ohne Umbau in jede
andere Seite einbettbar.

## Warum Shadow DOM und nicht globales CSS

Style-Kapselung pro Komponente; Design-Tokens (`--kil-*`) werden als CSS Custom Properties
von `:root` durchgereicht und sind damit von außen überschreibbar. Das ist der übliche
Kompromiss: gekapselt, aber themebar.
