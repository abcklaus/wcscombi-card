# WCS Kombi Card

Lovelace-Karte für Home Assistant, die den Energiefluss einer **WCS Kombi**
(Wechselrichter/Ladegerät, z. B. WCS-SI-2000W) im Wohnmobil zeigt:
**Landstrom → Kombi → AC-Verbraucher** und **Kombi ↔ Batterie**.

Die Werte liefert die ESPHome-Firmware
[ha-esphome-wcscombi](https://github.com/abcklaus/ha-esphome-wcscombi), die
die Kombi über den CAN-Bus ausliest. Die Karte funktioniert aber mit
beliebigen Sensoren. Die Zuordnung erfolgt im grafischen Editor.

![Vorschau](images/preview.png)

## Betriebsarten

| Modus | Darstellung |
|---|---|
| **Wechselrichter** | Batterie → Kombi → Verbraucher fließen. Landstrom ist ausgegraut („nicht verbunden“). |
| **Ladegerät** | Landstrom → Kombi → Verbraucher und Kombi → Batterie fließen. Die Batterie zeigt einen Blitz. Angezeigt werden max. Ladestrom (% / A) und die Auslastung des Landstrom-Limits als Balken. |
| **Netz + Batterie** | Die Last ist größer als der erlaubte Landstrom. Das Batteriekabel wird rot und fließt zur Kombi. Es erscheinen das Badge „Batterie unterstützt“ und ein Hinweis mit der Aufteilung *Netz X W + Batterie Y W = Verbrauch*. Der Limit-Balken ist rot. |
| **Aus** | Alles ist gedämpft, keine Animation. |

Der Modus wird so ermittelt:
1. aus dem Text-Sensor **Betriebszustand** der ESPHome-Firmware,
2. sonst aus den Binärsensoren *Batterie stützt Netz* / *Landstrom vorhanden*,
3. sonst aus den Messwerten. AC-Eingangsspannung > 100 V bedeutet Landstrom. Kommt eine Batterie-Entladung dazu, gilt „Netz + Batterie“.

Unter der Grafik liegen die **Details** in vier farbigen Gruppen. Sie sind
zum Platzsparen standardmäßig zugeklappt und öffnen sich mit einem Klick auf
„Details“. Der zuletzt gewählte Zustand wird pro Browser gespeichert. Der
Hinweis „Batterie unterstützt den Landstrom“ bleibt auch zugeklappt sichtbar.

- **Violett – Landstrom:** Leistung, Spannung, Strom, Frequenz, max. Landstrom und Auslastung des Limits
- **Orange – AC-Verbraucher:** Leistung, Spannung, Strom, Frequenz
- **Blau – Batterie:** SoC, Strom (lädt / entlädt / stützt Netz), Leistung, Spannung, im Lademodus zusätzlich der max. Ladestrom
- **Grün – Kombi:** Betriebszustand, Auslastung, Temperatur 1/2. Ab der Warnschwelle wird die Gruppe orange, ab der kritischen Schwelle rot.

## Kombi schalten

Mit `switch` erscheint rechts in der Kopfzeile ein Ein/Aus-Schalter. Er
bedient eine beliebige `switch`-, `input_boolean`- oder `light`-Entität, zum
Beispiel ein Relais am Fernbedienungsanschluss der Kombi oder eine schaltbare
Steckdose. Beim Ausschalten fragt die Karte nach („Kombi ausschalten?“). Das
lässt sich mit `confirm_off: false` abschalten.

> Die ESPHome-Firmware [ha-esphome-wcscombi](https://github.com/abcklaus/ha-esphome-wcscombi)
> hört den CAN-Bus nur mit und kann die Kombi **nicht** schalten. Für den
> Schalter ist eine eigene Schalt-Entität nötig.

## Installation über HACS

1. HACS öffnen → Menü (⋮) → **Benutzerdefinierte Repositories**.
2. `https://github.com/abcklaus/wcscombi-card` eintragen und den Typ **Dashboard** wählen.
3. „WCS Kombi Card“ suchen und herunterladen.
4. Browser neu laden und dabei den Cache leeren.

### Manuell

`dist/wcs-kombi-card.js` nach `/config/www/` kopieren. Dann unter
*Einstellungen → Dashboards → Ressourcen* als JavaScript-Modul
`/local/wcs-kombi-card.js` hinzufügen.

## Konfiguration

Im grafischen Editor („Karte hinzufügen“ → „WCS Kombi Card“) sind die
Entitäten in aufklappbare Abschnitte gegliedert. Ist die ESPHome-Firmware
installiert, ordnet die Karte beim Hinzufügen alle Entitäten automatisch zu.
Nur den **SoC** musst du meist selbst wählen. Beispiel als YAML (Gerätename
`wcs-kombi-can`):

```yaml
type: custom:wcs-kombi-card
name: WCS Kombi
state: sensor.wcs_kombi_can_betriebszustand
shore_power: binary_sensor.wcs_kombi_can_landstrom_vorhanden
battery_assist: binary_sensor.wcs_kombi_can_batterie_stutzt_netz
battery_soc: sensor.batterie_soc
battery_voltage: sensor.wcs_kombi_can_batteriespannung
battery_current: sensor.wcs_kombi_can_batteriestrom
battery_power: sensor.wcs_kombi_can_batterieleistung
ac_in_power: sensor.wcs_kombi_can_ac_eingangsleistung
ac_in_voltage: sensor.wcs_kombi_can_ac_eingangsspannung
ac_in_current: sensor.wcs_kombi_can_ac_eingangsstrom
max_shore_current: sensor.wcs_kombi_can_max_landstrom
ac_out_power: sensor.wcs_kombi_can_ac_ausgangsleistung
ac_out_voltage: sensor.wcs_kombi_can_ac_ausgangsspannung
ac_frequency: sensor.wcs_kombi_can_ac_frequenz
load_percent: sensor.wcs_kombi_can_auslastung
temperature_1: sensor.wcs_kombi_can_temperatur_1
temperature_2: sensor.wcs_kombi_can_temperatur_2
max_charge_percent: sensor.wcs_kombi_can_max_ladestrom
max_charge_current: sensor.wcs_kombi_can_max_ladestrom_a
```

### Alle Optionen

| Option | Typ | Standard | Beschreibung |
|---|---|---|---|
| `name` | string | `WCS Kombi` | Titel; leer = kein Kopfbereich |
| `state` | entity | – | Betriebszustand als Text (z. B. „Laden“, „Netz + Batterie“) |
| `shore_power` | entity | – | Binärsensor „Landstrom vorhanden“ |
| `battery_assist` | entity | – | Binärsensor „Batterie stützt Netz“ |
| `switch` | entity | – | Schalter für die Kombi (`switch`, `input_boolean`, `light`) |
| `confirm_off` | boolean | `true` | Ausschalten erst bestätigen |
| `battery_soc` | entity | – | Ladezustand in % (**nicht von der Kombi**, z. B. vom Batterie-Shunt) |
| `battery_voltage` | entity | – | Batteriespannung (V) |
| `battery_current` | entity | – | Batteriestrom (A), + Laden / − Entladen |
| `battery_power` | entity | – | Batterieleistung (W), + Laden / − Entladen |
| `ac_in_power` | entity | – | Landstrom-Leistung (W). Ohne Angabe: U × I |
| `ac_in_voltage` | entity | – | Landstrom-Spannung (V) |
| `ac_in_current` | entity | – | Landstrom-Strom (A) |
| `max_shore_current` | entity | – | Eingestellter max. Landstrom (A) |
| `ac_out_power` | entity | – | Leistung der AC-Verbraucher (W) |
| `ac_out_voltage` | entity | – | AC-Ausgangsspannung (V) |
| `ac_out_current` | entity | – | AC-Ausgangsstrom (A). Ohne Angabe: P ÷ U, die Kombi liefert ihn nicht |
| `ac_frequency` | entity | – | AC-Frequenz (Hz) |
| `load_percent` | entity | – | Auslastung (%), auch als Balken auf dem Gerät |
| `temperature_1`, `temperature_2` | entity | – | Temperaturen der Kombi |
| `max_charge_percent` | entity | – | Max. Ladestrom (%) |
| `max_charge_current` | entity | – | Max. Ladestrom (A) |
| `temp_warning` | number | `60` | Ab dieser Temperatur orange |
| `temp_critical` | number | `75` | Ab dieser Temperatur rot |
| `soc_low` | number | `20` | Unter diesem SoC rot |
| `max_power` | number | `2000` | Leistung, bei der die Fluss-Animation am schnellsten läuft |
| `max_current` | number | `100` | Batteriestrom, bei dem die Fluss-Animation am schnellsten läuft |
| `show_diagram` | boolean | `true` | Grafik anzeigen |
| `details_expanded` | boolean | `false` | Details anfangs aufgeklappt (bis der Nutzer selbst auf- oder zuklappt) |
| `flow_values` | string | `both` | Beschriftung der Kabel in der Grafik: `both` (Leistung und Strom), `power` (nur W), `current` (nur A) |

Nicht konfigurierte Werte werden ausgeblendet. Nicht verfügbare Sensoren
erscheinen als „—“. Ein Klick auf einen Wert oder ein Element der Grafik
öffnet die Detailansicht der Entität. Die Nachkommastellen folgen der in
Home Assistant eingestellten Anzeigegenauigkeit.

Die Farben lassen sich z. B. mit card-mod über CSS-Variablen anpassen:
`--wcs-grid`, `--wcs-load`, `--wcs-battery`, `--wcs-device`,
`--wcs-device-top` und `--wcs-assist`.

## Testen ohne Kombi

- `dev/demo.html` im Browser öffnen. Die Seite simuliert alle Modi mit einem Fake-`hass`.
- In Home Assistant hilft der **Demo-Modus der ESPHome-Firmware** (Entität *Datenquelle*). Mit `Demo: Ladegerät` und einer Demo-Last über dem Landstrom-Limit entsteht „Netz + Batterie“.

## Entwicklung

```bash
npm run build   # erzeugt dist/wcs-kombi-card.js
```

Der Quellcode liegt in `src/`. Für ein Release einen GitHub-Release mit Tag
`vX.Y.Z` anlegen. Der Workflow baut dann die Datei und hängt sie an.
