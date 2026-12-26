// Findet auf bka.de die Tabelle 01 (ausgewählte Straftaten) für Kreise und für Städte ab 100.000 Einwohnern. Die Adressen ändern sich fast jedes Jahr.
const MUSTER = { kreise: /KR-F-01-T01-Kreise/i, staedte: /ST-F-01-T01-Staedte/i };
const SEITE = { kreise: /KreisFall/i, staedte: /StadtFall/i };

const verweise = (html, seite) => [...html.matchAll(/href="([^"#]+)/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), seite))
  .filter(u => u.protocol === "https:" && u.hostname === "www.bka.de");

export function tabelle(html, seite, art = "kreise") {
  const treffer = verweise(html, seite).filter(u => MUSTER[art].test(u.pathname)).map(String);
  // Excel zuerst: Nur dort stehen Fassung und Berichtszeitraum, und eine CSV-Datei war schon einmal beschädigt.
  return treffer.find(u => /\.xlsx/i.test(u)) ?? treffer.find(u => /\.csv/i.test(u)) ?? null;
}

// Breitensuche ab der Startseite, nur Seiten des neuesten Berichtsjahrs, höchstens 25 Abrufe.
export async function folge(start, lies, art = "kreise") {
  const html = await lies(start);
  const jahr = Math.max(...verweise(html, start).map(u => Number(/\/PKS(20\d\d)\//.exec(u.pathname)?.[1] ?? 0)));
  if (!(jahr > 2000)) throw new Error("Startseite nennt kein Berichtsjahr");
  const gesehen = new Set();
  let ebene = verweise(html, start);
  for (let tiefe = 0; tiefe < 5; tiefe++) {
    const naechste = [];
    for (const u of ebene) {
      const adresse = u.origin + u.pathname;
      if (gesehen.has(adresse) || !u.pathname.includes(`/PKS${jahr}/`) || !u.pathname.endsWith(".html")) continue;
      // Nur Wege, die zu Tabellen führen
      if (!/pks\d{4}_node|pksTabellen[^/]*_node|tabellenthema/i.test(u.pathname) && !SEITE[art].test(u.pathname)) continue;
      if (gesehen.size >= 25) throw new Error(`${jahr}: Tabelle ${art} nach 25 Seiten nicht gefunden`);
      gesehen.add(adresse);
      const seite = await lies(adresse), url = tabelle(seite, adresse, art);
      if (url) return { jahr, url };
      naechste.push(...verweise(seite, adresse));
    }
    ebene = naechste;
  }
  throw new Error(`${jahr}: Tabelle ${art} nicht gefunden`);
}

// "V1.1 erstellt am: 01.04.2026" und der Berichtszeitraum stehen über der Tabelle. In CSV-Dateien fehlt beides.
export function fassung(zeilen, jahr) {
  const kopf = zeilen.slice(0, 6).flat().filter(f => typeof f === "string").join(" | ");
  const zeitraum = /Berichtszeitraum:? *01\.01\.(\d{4})/.exec(kopf)?.[1];
  if (zeitraum && Number(zeitraum) !== jahr) throw new Error(`Tabelle gilt für ${zeitraum} statt ${jahr}`);
  const f = /V ?(\d+\.\d+) *erstellt am:? *(\d\d)\.(\d\d)\.(\d{4})/.exec(kopf);
  return { version: f ? `Fassung ${f[1]}` : null, erstellt: f ? `${f[4]}-${f[3]}-${f[2]}` : null };
}
