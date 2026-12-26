// Macht aus den Kreistabellen des BKA (Tabelle 01) einen schmalen Auszug je Jahr und daraus docs/daten/kreise.json.
import { DELIKTE, ERSTES_JAHR } from "../docs/rechnen.js";

const SCHLUESSEL = Object.fromEntries(DELIKTE.map(d => [d.schluessel, d.id]));
const GESAMT = "------";
const kreisart = art => art === "KfS" || art === "SK" ? "stadt" : "land";
const kopf = z => String(z ?? "").toLowerCase().replace(/[^a-zäöü]/g, "");

// Spalten 1 bis 7 und "aufgeklärt" (12) sind seit 2016 unverändert. Weicht der Kopf ab, brechen wir ab.
// Die Tabelle der Städte ab 100.000 Einwohnern hat dieselben Spalten, nur ohne Kreisart.
function pruefeKopf(zeilen, staedte) {
  const zeile = zeilen.slice(0, 12).find(z => /^schl/i.test(z[0] ?? ""));
  if (!zeile) throw new Error("Kreistabelle: Kopfzeile nicht gefunden");
  const muster = [/^schl/, /^straftat/, /^gemeindesch/, staedte ? /^stadt/ : /kreis/, ...(staedte ? [] : [/^kreisart/]), /erfasste/, /^hz|häufigkeit|haeufigkeit/];
  muster.forEach((m, i) => { if (!m.test(kopf(zeile[i]))) throw new Error(`Kreistabelle: Spalte ${i + 1} heißt „${zeile[i]}“, Aufbau geändert`); });
  const geklaert = zeile[staedte ? 10 : 11];
  if (!/^auff?(ge)?kl?[aä]/.test(kopf(geklaert))) throw new Error(`Spalte „aufgeklärt“ heißt „${geklaert}“, Aufbau geändert`);
}

export function auszug(zeilen, jahr, staedte = false) {
  pruefeKopf(zeilen, staedte);
  const kreise = {}, hz = {}, stellen = staedte ? 8 : 5;
  for (const roh of zeilen) {
    const z = staedte ? roh.toSpliced(4, 0, "SK") : roh;
    const nr = String(z[2] ?? "").padStart(stellen, "0");
    if (!/^(0[1-9]|1[0-6])\d+$/.test(nr) || nr.length !== stellen || typeof z[5] !== "number" || typeof z[6] !== "number") continue;
    const schluessel = String(z[0]).padStart(6, "0");
    const k = kreise[nr] ??= { name: String(z[3]).trim(), art: kreisart(z[4]), ew: null, faelle: {}, geklaert: {} };
    if (schluessel === GESAMT) k.ew = Math.round(z[5] / z[6] * 100000);
    const id = SCHLUESSEL[schluessel];
    if (!id) continue;
    if (id in k.faelle) throw new Error(`${jahr}, ${nr}: ${id} doppelt`);
    k.faelle[id] = z[5];
    k.geklaert[id] = z[11];
    (hz[nr] ??= {})[id] = z[6];
  }
  const nummern = Object.keys(kreise);
  const [wenig, viel] = staedte ? [70, 95] : [395, 410];
  if (nummern.length < wenig || nummern.length > viel) throw new Error(`${jahr}: ${nummern.length} ${staedte ? "Städte" : "Kreise"} gelesen`);
  for (const nr of nummern) for (const { id } of DELIKTE) {
    const k = kreise[nr], n = k.faelle[id];
    if (!(k.ew > 25000) || !(n >= 0) || !(k.geklaert[id] >= 0)) throw new Error(`${jahr}, ${nr} ${k.name}: ${id} fehlt oder ist unplausibel`);
    // Unsere Rechnung muss die veröffentlichte Häufigkeitszahl treffen.
    if (Math.abs(n / k.ew * 100000 - hz[nr][id]) > Math.max(0.6, hz[nr][id] * 0.0005)) throw new Error(`${jahr}, ${nr} ${k.name}: ${id} passt nicht zur Häufigkeitszahl`);
  }
  return kreise;
}

// Gebietsänderungen seit 2016: alte Kreise werden dem heutigen zugeschlagen.
export const HEUTE = { "03152": "03159", "03156": "03159", "16056": "16063" };
// Göttingen bekam 2016 eine neue Nummer.
const STADT_FRUEHER = { "03159016": "03152012" };

function pruefeLuecken(jahre) {
  if (jahre[0] !== ERSTES_JAHR || jahre.some((j, i) => i && j !== jahre[i - 1] + 1)) throw new Error(`Lücke in den Jahren: ${jahre}`);
}

// Städte, die zu einem Kreis gehören, kommen mit "teil" dazu: die Nummer ihres Kreises. Kreisfreie stehen schon in der Kreistabelle.
export function baueStaedte(jahrgaenge) {
  const jahre = Object.keys(jahrgaenge).map(Number).sort((a, b) => a - b), letztes = jahrgaenge[jahre.at(-1)];
  pruefeLuecken(jahre);
  const satz = (j, id) => jahrgaenge[j][id] ?? jahrgaenge[j][STADT_FRUEHER[id]];
  return Object.keys(letztes).filter(id => !id.endsWith("000") && jahre.every(j => satz(j, id))).sort().map(id => ({
    id, name: letztes[id].name, art: "stadt", teil: id.slice(0, 5), dichte: null,
    ew: jahre.map(j => satz(j, id).ew),
    ...Object.fromEntries(DELIKTE.map(d => [d.id, jahre.map(j => satz(j, id).faelle[d.id])])),
    geklaert: letztes[id].geklaert,
  }));
}

export function baue(jahrgaenge, namen, flaechen) {
  const jahre = Object.keys(jahrgaenge).map(Number).sort((a, b) => a - b);
  pruefeLuecken(jahre);
  const letztes = jahre.at(-1), summen = {};
  for (const jahr of jahre) for (const [alt, k] of Object.entries(jahrgaenge[jahr])) {
    const s = (summen[HEUTE[alt] ?? alt] ??= {})[jahr] ??= { ew: 0, faelle: {}, geklaert: {} };
    s.ew += k.ew;
    for (const { id } of DELIKTE) for (const feld of ["faelle", "geklaert"]) s[feld][id] = (s[feld][id] ?? 0) + k[feld][id];
  }
  return Object.keys(jahrgaenge[letztes]).sort().map(id => {
    for (const j of jahre) if (!summen[id][j]) throw new Error(`${id}: ${j} fehlt`);
    if (!namen[id] || !flaechen[id]) throw new Error(`${id}: Name oder Fläche fehlt`);
    const neu = summen[id][letztes];
    return {
      id, name: namen[id], art: jahrgaenge[letztes][id].art, dichte: Math.round(neu.ew / flaechen[id]),
      ew: jahre.map(j => summen[id][j].ew),
      ...Object.fromEntries(DELIKTE.map(d => [d.id, jahre.map(j => summen[id][j].faelle[d.id])])),
      geklaert: Object.fromEntries(DELIKTE.map(d => [d.id, neu.geklaert[d.id]])),
    };
  });
}
