// Lädt die Kreistabellen des BKA nach daten-roh/ und baut daraus docs/daten/kreise.json.
// Das BKA nimmt keine Verbindungen von GitHub an, deshalb läuft das Laden außerhalb, siehe README.
// Schon geladene Jahre bleiben liegen. Geprüft wird, ob es ein neues Jahr oder eine berichtigte Fassung des jüngsten gibt.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ERSTES_JAHR } from "../docs/rechnen.js";
import { auszug, baue, baueStaedte } from "./aufbereiten.mjs";
import { hole, speichere } from "./holen.mjs";
import { fassung, folge } from "./finden.mjs";
import { liesCsv, liesXlsx } from "./tabelle.mjs";

const pfad = p => fileURLToPath(new URL(p, import.meta.url));
const ROH = pfad("../daten-roh/"), ZIEL = pfad("../docs/daten/");
const json = async datei => JSON.parse(await readFile(datei, "utf8"));
const adressen = await json(pfad("./adressen.json"));

// Der Server des BKA bricht Verbindungen oft ab, deshalb viele Versuche.
const geduldig = (url, lesen, frist) => {
  console.log(`Lade ${url}`);
  return hole(url, { versuche: 15, pause: 2000, hoechstens: 8000, lesen, frist });
};

async function ladeTabelle(art, jahr, url, datei = null) {
  const puffer = datei ? await readFile(datei) : Buffer.from(await geduldig(url, "arrayBuffer", 90_000));
  const pruefsumme = createHash("sha256").update(puffer).digest("hex");
  const zeilen = puffer.subarray(0, 2).toString() === "PK" ? liesXlsx(puffer) : liesCsv(puffer);
  return { jahr, ...fassung(zeilen, jahr), url, pruefsumme, orte: auszug(zeilen, jahr, art === "staedte") };
}

await mkdir(ROH, { recursive: true });
const vorhanden = { kreise: new Map(), staedte: new Map() };
for (const name of (await readdir(ROH)).sort()) {
  const [, art, jahr] = /^(kreise|staedte)-(\d{4})\.json$/.exec(name) ?? [];
  if (art) vorhanden[art].set(Number(jahr), await json(ROH + name));
}
async function sichere(art, neu) {
  const alt = vorhanden[art].get(neu.jahr);
  if (alt?.pruefsumme === neu.pruefsumme) return console.log(`${art} ${neu.jahr}: unverändert (${neu.version ?? "ohne Fassung"})`);
  await writeFile(`${ROH}${art}-${neu.jahr}.json`, JSON.stringify(neu).replaceAll(/("\d{5,8}":)/g, "\n$1") + "\n");
  vorhanden[art].set(neu.jahr, neu);
  console.log(`${art} ${neu.jahr}: ${alt ? "berichtigte Fassung" : "neu"} ${neu.version ?? ""}, ${Object.keys(neu.orte).length} Orte`);
}

// Tabellen, die schon auf der Platte liegen: node werkzeug/laden.mjs <kreise|staedte> <Jahr> <Datei> <Adresse beim BKA> ...
const hand = process.argv.slice(2);
if (hand.length % 4) throw new Error("Aufruf: node werkzeug/laden.mjs [<kreise|staedte> <Jahr> <Datei> <Adresse> ...]");
for (let i = 0; i < hand.length; i += 4) await sichere(hand[i], await ladeTabelle(hand[i], Number(hand[i + 1]), hand[i + 3], hand[i + 2]));

// Jüngstes Jahr: von der Startseite der Statistik aus suchen. Beide Tabellen müssen da sein, sonst gilt die alte Fassung weiter.
if (!hand.length) {
  const lies = u => geduldig(u, "text", 25_000);
  const funde = [];
  for (const art of ["kreise", "staedte"]) {
    const { jahr, url } = await folge(adressen.start, lies, art);
    if (jahr < Math.max(...vorhanden[art].keys())) throw new Error(`${art}: gefunden wurde nur ${jahr}`);
    funde.push([art, await ladeTabelle(art, jahr, url)]);
  }
  for (const fund of funde) await sichere(...fund);
}

// Zusammenbauen
const letztes = Math.max(...vorhanden.kreise.keys());
if (letztes !== Math.max(...vorhanden.staedte.keys())) throw new Error("Kreise und Städte haben verschiedene Jahre");
const jahrgaenge = art => Object.fromEntries([...vorhanden[art]].map(([j, d]) => [j, d.orte]));
const { namen, flaechen } = await json(pfad("./gebiete.json"));
const neu = await speichere(ZIEL, { quelle: "pks", datei: "kreise.json", stand: String(letztes), eintraege: [...baue(jahrgaenge("kreise"), namen, flaechen), ...baueStaedte(jahrgaenge("staedte"))] });
const quellen = await json(`${ZIEL}quellen.json`), pks = quellen.find(q => q.id === "pks");
const name = `Bundeskriminalamt: Polizeiliche Kriminalstatistik ${letztes}, ${vorhanden.kreise.get(letztes).version ?? "ohne Fassungsangabe"}`;
if (pks.name !== name) {
  pks.name = name;
  await writeFile(`${ZIEL}quellen.json`, JSON.stringify(quellen, null, 1) + "\n");
}
console.log(`kreise.json: ${ERSTES_JAHR} bis ${letztes}, ${neu ? "aktualisiert" : "unverändert"}`);
