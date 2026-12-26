# Wie sicher ist meine Stadt?

Die Seite zeigt für jede kreisfreie Stadt und jeden Kreis, wie viele Einbrüche, Diebstähle und Gewalttaten die Polizei zählt, wie sich das seit 2016 entwickelt hat und ob es für einen Ort dieser Art viel ist. Statische Seite in `docs/`, alle Eingaben bleiben im Browser.

Online: https://fabian2964.github.io/wie-sicher-ist-meine-stadt/

## Daten

Hauptquelle ist die Polizeiliche Kriminalstatistik des Bundeskriminalamts, Tabelle 01 „ausgewählte Straftaten“, je Jahr eine Datei für Kreise und eine für Städte ab 100.000 Einwohnern. Excel, früher auch CSV, rund 16.400 Zeilen für 400 Kreise. Lizenz: Datenlizenz Deutschland, Namensnennung 2.0. Erscheint jährlich im Frühjahr, Berichtigungen kommen vor.

- `daten-roh/`: Auszug je Jahr mit Adresse, Fassung und Prüfsumme der Originaldatei
- `docs/daten/kreise.json`: daraus gebaut, zehn Deliktarten je Ort und Jahr
- `docs/daten/quellen.json`, `werte.json`: Quellen, Lizenzen, Stand, Anzeigequoten
- `werkzeug/gebiete.json`: Namen und Flächen der Kreise
- `docs/daten/orte.json`, `karte.json`: Ortsverzeichnis und Grenzen aus dem Projekt kita-check, Städte wie Hannover ergänzt

Bekannte Lücken und Zuordnungen:
- Hanau zählt noch zum Main-Kinzig-Kreis. Eisenach ist im Wartburgkreis enthalten, Osterode in Göttingen, auch rückwirkend.
- Elf Städte in Kreisen sind einzeln enthalten. Gütersloh und Hildesheim fehlen, weil das BKA sie nicht für jedes Jahr ausweist.
- Seit 2024 beruhen die Einwohnerzahlen auf dem Zensus 2022. In 15 Orten ändert allein das die Werte um mehr als fünf Prozent.
- Die CSV-Dateien der Städte 2021 bis 2023 enthalten beschädigte Zahlen. 2021 kommt deshalb aus der Excel-Fassung. Jede Zahl wird beim Einlesen an der veröffentlichten Häufigkeitszahl geprüft.

## Aktualisieren

Das BKA nimmt keine Verbindungen von GitHub-Servern an (geprüft am 25. Dezember 2026). Geladen wird deshalb von einem anderen Rechner aus:

1. `npm ci && npm run daten` sucht auf bka.de das neueste Berichtsjahr und jede berichtigte Fassung.
2. `npm test && npm run pruefen`
3. Änderungen als Pull Request. Nach dem Zusammenführen geht die Seite von selbst online.

Claude führt das am 2. und 16. jedes Monats um 7.17 Uhr aus und schlägt neue Daten als Pull Request vor.

Der Server antwortet oft erst nach mehreren Versuchen. Von Hand geladene Dateien liest `node werkzeug/laden.mjs kreise 2026 <Datei> <Adresse> staedte 2026 <Datei> <Adresse>` ein.

GitHub prüft jeden Montag das Alter der Daten. Fehlt bis Ende Juni 2027 der Jahrgang 2026, schlägt der Lauf fehl und die Seite warnt selbst.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm start` | Vorschau unter http://localhost:8123 |
| `npm run daten` | neue Daten laden |
| `npm test` | Rechenkern und Datenprüfung testen |
| `npm run pruefen` | zeigt, was für den Entwurf noch fehlt |
| `npm run pruefen:veroeffentlichen` | zeigt, was vor der Veröffentlichung noch fehlt |
| `npm run test:e2e` | Bedienung und Barrierefreiheit, legt Bilder in `bilder/` ab |

## Grenzen

Nur angezeigte Taten, gezählt am Tatort und geteilt durch Einwohner. Pendler, Reisende und Kontrollen verzerren den Wert. Keine Daten zu Stadtteilen. Es gibt keine Gesamtnote für Sicherheit, weil die Statistik das nicht hergibt.

## Später

Zwei Orte direkt vergleichen, Sexualdelikte (die Zählung hat sich Ende 2016 geändert), Opfer nach Alter und Geschlecht, Verknüpfung mit Artikeln der F.A.Z.

## Veröffentlichen

`freigabe` in `projekt.json` hat Fabian am 25. Dezember 2026 erteilt. Seitdem geht jede geprüfte Änderung auf `main` online.
