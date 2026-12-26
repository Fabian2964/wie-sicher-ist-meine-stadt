// Liest das erste Blatt einer Excel-Datei oder eine CSV-Datei des BKA als Zeilen. Ohne Bibliotheken.
import { inflateRawSync } from "node:zlib";

const ZEICHEN = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const klar = t => t.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (alles, hex, dez, name) =>
  hex ? String.fromCodePoint(parseInt(hex, 16)) : dez ? String.fromCodePoint(Number(dez)) : ZEICHEN[name] ?? alles);

export function entpacke(puffer) {
  const ende = puffer.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (ende < 0) throw new Error("Keine vollständige Excel-Datei");
  const dateien = new Map();
  let p = puffer.readUInt32LE(ende + 16);
  for (let i = puffer.readUInt16LE(ende + 10); i > 0; i--) {
    const art = puffer.readUInt16LE(p + 10), laenge = puffer.readUInt32LE(p + 20), n = puffer.readUInt16LE(p + 28);
    const kopf = puffer.readUInt32LE(p + 42), name = puffer.toString("utf8", p + 46, p + 46 + n);
    const start = kopf + 30 + puffer.readUInt16LE(kopf + 26) + puffer.readUInt16LE(kopf + 28);
    dateien.set(name, () => {
      const teil = puffer.subarray(start, start + laenge);
      return (art === 8 ? inflateRawSync(teil) : teil).toString("utf8");
    });
    p += 46 + n + puffer.readUInt16LE(p + 30) + puffer.readUInt16LE(p + 32);
  }
  return dateien;
}

const texte = xml => [...xml.matchAll(/<t(?: [^>]*)?>([^<]*)<\/t>/g)].map(t => klar(t[1])).join("");

export function liesXlsx(puffer) {
  const dateien = entpacke(puffer);
  const namen = [...dateien.keys()].filter(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
  if (!namen.length) throw new Error("Excel-Datei ohne Tabellenblatt");
  const gemeinsam = [...(dateien.get("xl/sharedStrings.xml")?.() ?? "").matchAll(/<si>(.*?)<\/si>/gs)].map(t => texte(t[1]));
  return [...dateien.get(namen[0])().matchAll(/<row[^>]*>(.*?)<\/row>/gs)].map(([, reihe]) => {
    const zeile = [];
    for (const [, angaben, inhalt = ""] of reihe.matchAll(/<c ([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      let spalte = 0;
      for (const b of /r="([A-Z]+)/.exec(angaben)[1]) spalte = spalte * 26 + b.charCodeAt(0) - 64;
      const art = /t="(\w+)"/.exec(angaben)?.[1], wert = /<v>([^<]*)<\/v>/.exec(inhalt)?.[1];
      zeile[spalte - 1] = art === "s" ? gemeinsam[Number(wert)] : art === "inlineStr" ? texte(inhalt) : wert === undefined ? null : art === "str" ? klar(wert) : Number(wert);
    }
    return Array.from(zeile, z => z ?? null);
  });
}

// Die CSV-Dateien des BKA nutzen Semikolon, Tausenderkomma und Dezimalpunkt ("8,156", "7.8").
// Manchmal fehlen Nullen am Ende ("10,1" steht für 10.100). Ob das stimmt, prüft auszug() an der Häufigkeitszahl.
// Ältere Jahrgänge sind in Latin-1 gespeichert.
// In den Städtetabellen 2022 und 2023 hat ein Programm Kommazahlen in Daten verwandelt: "16. Jun" war 16.6.
const MONATE = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep"];
export function liesCsv(puffer) {
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(puffer); } catch { text = new TextDecoder("windows-1252").decode(puffer); }
  return text.split(/\r?\n/).filter(Boolean).map(z => z.split(";").map(f => {
    const t = f.replace(/^"|"$/g, "").trim(), datum = /^(\d\d)\. (\w{3})$/.exec(t);
    if (datum && MONATE.includes(datum[2])) return Number(`${datum[1]}.${MONATE.indexOf(datum[2]) + 1}`);
    return /^\d{1,3}(,\d{3})*(,\d{3}\.\d+|,\d{1,3})$/.test(t) ? Number(t.split(",").map((g, i) => i ? g.padEnd(3, "0") : g).join("")) : /^\d+(\.\d+)?$/.test(t) && !/^0\d/.test(t) ? Number(t) : t || null;
  }));
}
