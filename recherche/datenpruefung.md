# Datenprüfung (Stand 26. Dezember 2026)

## Neueste Fassung

| Quelle | Neueste Fassung beim Herausgeber | Verwendet | Gesucht am |
|---|---|---|---|
| PKS, Kreise, Tabelle 01 | Berichtsjahr 2025, Fassung 1.1 vom 1. April 2026 | dieselbe | 26. Dezember 2026 |
| PKS, Städte ab 100.000, Tabelle 01 | Berichtsjahr 2025, Fassung 1.2 vom 16. Oktober 2026 | dieselbe | 26. Dezember 2026 |

## Stichprobe gegen das Original

Original: [Kreistabellen 2025 des BKA](https://www.bka.de/DE/AktuelleInformationen/StatistikenLagebilder/PolizeilicheKriminalstatistik/PKS2025/pksTabellen_Interpretationshilfen/KreisFalltabellen/kreisfalltabellen.html), je Zeile Fälle und Häufigkeitszahl. Verglichen mit einem eigenen Skript, das den Code des Projekts nicht benutzt.

| Angabe auf der Seite | Wert | Wert im Original | Stimmt |
|---|---|---|---|
| Mülheim an der Ruhr, Einbruch (größter Wert) | 573 Fälle, 331 | 573, 331,12 | ja |
| Landkreis Regen, Einbruch (kleinster Wert) | 1 Fall, 1,3 | 1, 1,29 | ja |
| Frankfurt am Main, Gewaltkriminalität (größter Wert) | 5.224 Fälle, 691 | 5.224, 690,99 | ja |
| Landkreis Straubing-Bogen, Gewaltkriminalität (kleinster Wert) | 53 Fälle, 51 | 53, 51,44 | ja |
| Münster, Fahrraddiebstahl (größter Wert) | 4.561 Fälle, 1.480 | 4.561, 1.479,60 | ja |
| Berlin, Autodiebstahl (größter Wert) | 6.054 Fälle, 164 | 6.054, 164,28 | ja |
| Bremen, Diebstahl aus und an Autos (größter Wert) | 7.040 Fälle, 1.201 | 7.040, 1.200,81 | ja |
| Weimar, Sachbeschädigung (größter Wert) | 1.089 Fälle, 1.651 | 1.089, 1.651,15 | ja |
| Kaiserslautern, einfache Körperverletzung (größter Wert) | 1.160 Fälle, 1.155 | 1.160, 1.155,08 | ja |
| Düsseldorf, Taschendiebstahl (größter Wert) | 4.540 Fälle, 734 | 4.540, 733,81 | ja |
| Landkreis Coburg, Taschendiebstahl (kleinster Wert) | 0 Fälle | 0 | ja |
| Landkreis Regensburg, alle Straftaten (kleinster Wert) | 3.824 Fälle, 1.949 | 3.824, 1.948,90 | ja |
| Nordfriesland 2024, alle Straftaten (Ausreißer) | 27.516 Fälle | 27.516, 16.181,31 (Tabelle 2024) | ja |

Dasselbe Skript hat alle 4.000 Werte je Jahr für die Kreise 2024 und 2025 und die Werte der ergänzten Städte 2021, 2024 und 2025 verglichen: keine Abweichung.

Beim Einlesen wird für jeden Ort, jedes Delikt und jedes Jahr geprüft, ob Fälle geteilt durch Einwohner die veröffentlichte Häufigkeitszahl ergeben. Sonst bricht der Vorgang ab.

## Abgleich mit einer zweiten Quelle

- Wohnungseinbruch 2025: Summe der Kreise 82.911, veröffentlichter Bundeswert 82.920 laut [Stadtritter](https://stadtritter.de/kriminalstatistik-deutschland/). Mögliche Erklärung für die neun Fälle: Taten ohne zugeordneten Kreis (nicht geprüft).
- Die Quelle nutzt selbst die PKS. Eine wirklich unabhängige Zählung angezeigter Taten gibt es nicht.

## Nicht abschließend geprüft

- Ursache einzelner Sprünge, etwa Nordfriesland 2022 (42.714 Fälle nach 16.876) und 2024. Die Zahlen stehen so im Original. Die Seite weist auf solche Jahre hin und nennt große Verfahren nur als mögliche Erklärung.
- Die Anzeigequoten stammen aus einer Befragung und gelten bundesweit, nicht für den einzelnen Ort. Die Seite sagt das.
