# 04 – Sensoren und Web-APIs

## Frage: Kann eine Webseite Temperatur/Luftfeuchte vom Handy lesen?

**Nein.** Es gibt dafür keine Web-API — weder heute noch in absehbarer Planung.

Recherchestand (Aug 2026):

- Die **Generic Sensor API** (W3C, Candidate Recommendation Draft, Stand 14.05.2026) definiert
  nur einen Rahmen. Die konkret spezifizierten Sensoren sind Accelerometer, Gyroscope,
  Magnetometer, Orientation, AmbientLightSensor sowie – als Low-Level-Typ – das Barometer.
- **Feuchtesensoren wurden von der W3C Device and Sensors Working Group explizit als
  out of scope** eingestuft. Ein `HumiditySensor`-Interface existiert nicht.
- Ein `TemperatureSensor` existiert ebenfalls nicht. Das alte `deviceproximity`/
  `devicelight`-Umfeld ist entfernt worden.
- Praktisch relevant: die meisten Smartphones haben ohnehin **keinen** Umgebungs-Thermometer
  oder Hygrometer. Verbaut sind fast nur Akku-/CPU-Temperatursensoren, und deren Werte
  spiegeln die Gerätewärme, nicht die Raumluft. Selbst native Apps messen darüber nicht
  sinnvoll.

Was der Browser tatsächlich an Umgebungsdaten liefern kann:

| API | Verfügbar | Nutzen hier |
|-----|-----------|-------------|
| `Geolocation` | ja, alle Browser, Permission | Standort → Wetterdienst |
| `AmbientLightSensor` | Chrome/Android, Flag/Permission | keiner |
| Barometer (`Sensor`-Framework) | teilweise Chrome/Android | keiner (Luftdruck ≠ Feuchte) |
| Temperatur | **existiert nicht** | – |
| Feuchte | **existiert nicht** | – |
| `WebBluetooth` | Chrome/Edge/Android, kein iOS Safari | theoretisch direkter Draht zu BLE-Hygrometern |
| `WebUSB`/`WebHID` | Chrome-basiert | für USB-Sensoren |

## Umgesetzte Alternative: Standort + Wetterdienst

Statt eines nicht existierenden Handysensors nutzt die App:

1. `navigator.geolocation.getCurrentPosition()` → Koordinaten (nur auf Nutzerklick, nie automatisch).
2. **Open-Meteo** Forecast-API → aktuelle Außentemperatur und relative Feuchte am Standort.

```
GET https://api.open-meteo.com/v1/forecast
      ?latitude=<lat>&longitude=<lon>
      &current=temperature_2m,relative_humidity_2m
```

Warum Open-Meteo:
- kostenlos, **kein API-Key**, keine Registrierung, keine Kreditkarte → kein Secret im
  Frontend, keine Backend-Proxy-Schicht nötig
- CORS erlaubt, direkt aus dem Browser aufrufbar
- freie Lizenz für nicht-kommerzielle Nutzung

Koordinaten werden vor dem Request auf 2 Nachkommastellen (~1 km) gerundet — das reicht
meteorologisch, verbessert die Cache-Trefferquote und gibt weniger genauen Standort preis.

### Warum der Modellwert vom eigenen Fühler abweicht

Gemessene Streuung der Modelle untereinander für denselben Punkt (30.08.2026, Köln):

| Modell | T | rF |
|--------|---|----|
| ICON-D2 | 21,4 °C | 56 % |
| ICON-EU | 21,3 °C | 60 % |
| ECMWF IFS 0.25 | 21,3 °C | 61 % |
| GFS | 22,3 °C | 54 % |
| best_match | 21,6 °C | 61 % |

Die Modelle liegen also rund 1 K und 7 Prozentpunkte auseinander. Wer eine deutlich größere
Abweichung zum eigenen Fühler sieht, hat fast immer eine der drei folgenden Ursachen:

1. **Standort falsch bestimmt.** Am Rechner kommt die Geolocation aus WLAN- oder
   IP-Datenbanken und kann zweistellige Kilometer danebenliegen. Die App zeigt deshalb die
   tatsächlich abgefragten Koordinaten und die gemeldete Ortsunschärfe an und warnt ab
   `ACCURACY_WARN_M` (5 km).
2. **Fühlerstandort.** Ein Außenfühler in der Sonne oder direkt an der Hauswand misst die
   Strahlungswärme mit. Bei echten 21,4 °C / 56 % zeigt er dann:

   | Fühler zeigt | daraus rF | absolute Feuchte |
   |---|---|---|
   | 21,4 °C | 56 % | 10,47 g/m³ |
   | 26 °C | 42 % | 10,31 g/m³ |
   | 32 °C | 30 % | 10,11 g/m³ |

   Temperatur und relative Feuchte laufen weit auseinander, die **absolute Feuchte bleibt
   fast identisch**. Wer prüfen will, ob Modell und Fühler dieselbe Luft beschreiben,
   vergleicht deshalb die g/m³ und nicht die Prozent.
3. **Modell ist kein Messwert.** Der Wert stammt aus einem interpolierten Gitter, nicht von
   der Hauswand. Für die absolute Feuchte ist das meist gut genug (großräumig homogen), für
   die Temperatur je nach Lage weniger.

Der eigene Govee-Außenfühler bleibt bei sauberer Aufstellung (Schatten, freie Luft, nicht an
der Wand) die genauere Quelle; die Wetterabfrage ist der Komfortweg.

### Was die App zur Nachvollziehbarkeit anzeigt

- die tatsächlich abgefragten, gerundeten Koordinaten
- die Ortsunschärfe der Geolocation (`coords.accuracy`), ab 5 km mit Warnung
- den **Messzeitpunkt des Dienstes** (`current.time`), nicht den Abrufzeitpunkt — der
  Abruf kann frisch, der Modellwert trotzdem eine Viertelstunde alt sein

## Warum die Frage "bist du drinnen oder draußen?" entfällt

Ursprünglich angedacht: Nutzer fragen, wo er ist, und die entsprechende Station füllen.
Da es keinen Handysensor gibt, hätte "ich bin drinnen" keinen Messwert geliefert.
Umgesetzt ist stattdessen der eindeutig nützliche Fall: **Außenwerte per Standort holen,
Innenwerte selbst eintragen** (aus der Govee-App). Ein Button, kein Dialog.

## Ausbaustufe: Govee-Werte direkt holen

Govee bietet eine offizielle Developer-API (API-Key per E-Mail-Anfrage in der App unter
*Profil → Einstellungen → Apply for API Key*):

```
GET  https://developer-api.govee.com/v1/devices
POST https://openapi.api.govee.com/router/api/v1/device/state
Header: Govee-API-Key: <key>
```

Bewusst **nicht** eingebaut, weil:
- der API-Key ein Secret ist und im reinen Frontend nicht sicher liegen kann,
- Govee für die Endpunkte keine CORS-Header setzt → Aufruf aus dem Browser scheitert ohnehin,
- es damit einen Server/Proxy bräuchte, was die App von "statische Seite" zu "Deployment mit
  Backend" ändert.

Wenn das gewünscht ist, ist der saubere Weg eine kleine Serverless-Funktion
(Cloudflare Worker / Netlify Function), die den Key hält, Govee abfragt und mit CORS-Header
antwortet. Die App bräuchte dafür nur eine zweite Implementierung des
`ReadingSource`-Interface neben `weather.ts`.
