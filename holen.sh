#!/bin/bash
# Holt die Originaltabellen des BKA einmalig zur Sichtung.
P=https://www.bka.de/DE/AktuelleInformationen/StatistikenLagebilder/PolizeilicheKriminalstatistik
T=$P/PKS2025/pksTabellen_Interpretationshilfen
mkdir -p roh; cd roh
h() { curl -sSL --retry 4 --retry-all-errors --max-time 120 -o "$2" -w "%{http_code} %{size_download} %{time_total} $2\n" "$1"; }
for p in KreisFalltabellen/kreisfalltabellen StadtFalltabellen/stadtfalltabellen BundFalltabellen/bundfalltabellen KreisOpfertabellen/kreisOpfertabellen; do h "$T/$p.html" "s2025-$(basename $p).html"; done
for y in 2024 2023 2022 2021 2020 2019; do h "$P/PKS$y/PKSTabellen/KreisFalltabellen/kreisfalltabellen.html" s$y-kreis.html; h "$P/PKS$y/PKSTabellen/BundFalltabellen/bundfalltabellen.html" s$y-bund.html; done
for y in 2018 2017 2016 2015; do h "$P/PKS$y/BKATabellen/bkaTabellenLaenderKreiseStaedteFaelle.html" s$y-kreis.html; done
h "$T/pksTabellen_Interpretationshilfen_node.html" s2025-hilfen.html
h "$T/Zeitreihen/zeitreihen_node.html" s2025-zeit.html
h "https://www.bka.de/DE/Service/Impressum/impressum_node.html" impressum.html
h "$P/PKS2025/pks2025_node.html" s2025.html
for f in s*.html; do
  grep -oE 'href="[^"]*\.(csv|xlsx|zip)\?[^"]*"' $f | sed 's/^href="//;s/"$//;s/&amp;/\&/g' | grep -E 'Kreise-Faelle|T01-Kreise_|Kreise_(csv|excel)|Staedte-Faelle-HZ|BU-F-01-T01|KR-O-01|ZR-Bund-F|Kreise-Fallentw' | sort -u | while read -r u; do
    [[ $u == /* ]] && u=https://www.bka.de$u
    n=${f%.html}-$(basename "${u%%\?*}"); h "$u" "$n"; echo "$n $u" >> urls.txt; done
done
for d in Wichtige-Hinweise-zur-Interpretation Ausgewaehlte-Straftaten-fuer-Kreise-und-Staedte; do h "https://www.bka.de/SharedDocs/Downloads/DE/Publikationen/PolizeilicheKriminalstatistik/2025/Interpretation/01_div_Dok/$d.pdf?__blob=publicationFile" $d.pdf; done
h "https://www.bka.de/SharedDocs/Downloads/DE/Publikationen/PolizeilicheKriminalstatistik/2025/Aenderungsnachweis/pks2025Aenderungsnachweis.pdf?__blob=publicationFile" aenderung.pdf
gzip -9 *.csv 2>/dev/null; ls -la
