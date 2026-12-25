#!/bin/bash
# Holt die Originaltabellen des BKA einmalig zur Sichtung, mit kurzen Zeitgrenzen und vielen Versuchen.
P=https://www.bka.de/DE/AktuelleInformationen/StatistikenLagebilder/PolizeilicheKriminalstatistik
mkdir -p roh; cd roh
h() { for i in $(seq 12); do curl -sSL -f --connect-timeout 10 --max-time 90 --speed-limit 100 --speed-time 12 -o "$2.t" -w "%{http_code} %{size_download} %{time_total} $2\n" "$1" && { mv "$2.t" "$2"; return; }; sleep 2; done; echo "FEHL $2"; }
jahr() { y=$1; h "$2" s$y-$3.html
  grep -oE 'href="[^"]*\.(csv|xlsx)\?[^"]*"' s$y-$3.html | sed 's/^href="//;s/"$//;s/&amp;/\&/g' | grep -E 'KR-F-01-T01-Kreise|F-0[0-9]-T01-Kreise_|ST-F-01-T01|BU-F-01-T01|Staedte-ab-100T-EW-und-Landeshauptstaedte_' | sort -u | grep -v Fallentw > u$y-$3.txt
  [ $(grep -c csv u$y-$3.txt) -gt 0 ] && sed -i /xlsx/d u$y-$3.txt
  while read -r u; do [[ $u == /* ]] && u=https://www.bka.de$u; h "$u" "$y-$(basename "${u%%\?*}")"; done < u$y-$3.txt; }
curl -sS -m 20 https://www.bka.de/robots.txt -o robots.txt
for y in 2016 2017; do jahr $y "$P/PKS$y/BKATabellen/bkaTabellenLaenderKreiseStaedteFaelle.html" kreis & done
for y in 2019 2020 2021 2022 2023 2024; do jahr $y "$P/PKS$y/PKSTabellen/KreisFalltabellen/kreisfalltabellen.html" kreis & done
wait
for y in 2019 2020 2021 2022 2023 2024; do jahr $y "$P/PKS$y/PKSTabellen/StadtFalltabellen/stadtfalltabellen.html" stadt & done
jahr 2018 "$P/PKS2018/BKATabellen/bkaTabellenLaenderKreiseStaedteFaelle.html" kreis &
jahr 2025 "$P/PKS2025/pksTabellen_Interpretationshilfen/StadtFalltabellen/stadtfalltabellen.html" stadt &
jahr 2025 "$P/PKS2025/pksTabellen_Interpretationshilfen/BundFalltabellen/bundfalltabellen.html" bund &
wait
rm -f *.t; gzip -9f *.csv; ls -la
