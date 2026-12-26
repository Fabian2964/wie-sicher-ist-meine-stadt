import assert from "node:assert/strict";
import test from "node:test";
import { DELIKTE } from "../docs/rechnen.js";
import { auszug, baue } from "../werkzeug/aufbereiten.mjs";
import { fassung, folge, tabelle } from "../werkzeug/finden.mjs";
import { liesCsv } from "../werkzeug/tabelle.mjs";

const KOPF = ["Schluessel", "Straftat", "Gemeindeschluessel", "Stadt-/Landkreis", "Kreisart", "erfasste Faelle", "HZ", "Versuche", "in %", "gedroht", "geschossen", "aufgeklaerte Faelle"];
// Erfundene Kreise: 400 Stück mit je 100.000 Einwohnern
function zeilen({ kopf = KOPF, faelle = 50, hz = 50 } = {}) {
  const alle = [kopf];
  for (const schluessel of ["------", ...DELIKTE.map(d => d.schluessel)])
    for (let i = 0; i < 400; i++) alle.push([schluessel, "x", 1001 + i, `Kreis ${i}`, i % 4 ? "LK" : "KfS", faelle, hz, 0, 0, 0, 0, 10]);
  return alle;
}

test("liest die Kreistabelle", () => {
  const k = auszug(zeilen(), 2025);
  assert.equal(Object.keys(k).length, 400);
  assert.deepEqual([k["01001"].ew, k["01001"].art, k["01002"].art, k["01001"].faelle.einbruch], [100000, "stadt", "land", 50]);
});

test("bricht bei geändertem Aufbau oder unplausiblen Werten ab", () => {
  assert.throws(() => auszug(zeilen({ kopf: KOPF.with(5, "Tatverdaechtige") }), 2025), /Spalte 6/);
  assert.throws(() => auszug(zeilen().slice(0, 300), 2025), /300|299/);
  const falsch = zeilen();
  falsch.at(-1)[6] = 70;
  assert.throws(() => auszug(falsch, 2025), /Häufigkeitszahl/);
});

test("schlägt aufgelöste Kreise dem heutigen zu", () => {
  const satz = n => ({ name: "", art: "land", ew: 100000, faelle: Object.fromEntries(DELIKTE.map(d => [d.id, n])), geklaert: Object.fromEntries(DELIKTE.map(d => [d.id, 1])) });
  const [k] = baue({ 2016: { "16056": satz(3), "16063": satz(4) }, 2017: { "16063": satz(5) } }, { "16063": "Wartburgkreis" }, { "16063": 1000 });
  assert.deepEqual([k.einbruch, k.ew, k.dichte], [[7, 5], [200000, 100000], 100]);
  assert.throws(() => baue({ 2016: {}, 2018: {} }, {}, {}), /Lücke/);
});

test("liest Zahlen und Zeichensatz der BKA-Dateien", () => {
  assert.deepEqual(liesCsv(Buffer.from("------;Lübeck;1003;22,685;7.4\r\n", "latin1")), [["------", "Lübeck", 1003, 22685, 7.4]]);
  assert.deepEqual(liesCsv(Buffer.from("Köln;1,234,567")), [["Köln", 1234567]]);
  assert.deepEqual(liesCsv(Buffer.from("10,1;22. Mrz;1,234,5;12,997.40")), [[10100, 22.3, 1234500, 12997.4]]);
});

test("findet die Kreistabelle des neuesten Jahres", async () => {
  const B = "https://www.bka.de/DE/PolizeilicheKriminalstatistik/";
  const datei = "https://www.bka.de/x/2026/Kreis/Faelle/KR-F-01-T01-Kreise-Faelle-HZ_xls.xlsx?__blob=publicationFile&v=2";
  const seiten = {
    [`${B}pks_node.html`]: `<a href="${B}PKS2025/pks2025_node.html"><a href="${B}PKS2026/pks2026_node.html">`,
    [`${B}PKS2026/pks2026_node.html`]: `<a href="${B}PKS2026/pksTabellen/pksTabellen_node.html">`,
    [`${B}PKS2026/pksTabellen/pksTabellen_node.html`]: `<a href="${B}PKS2026/pksTabellen/KreisFalltabellen/kreisfalltabellen.html?nn=1">`,
    [`${B}PKS2026/pksTabellen/KreisFalltabellen/kreisfalltabellen.html`]: `<a href="${datei.replace("&", "&amp;")}"><a href="${datei.replace("F-01-T01-Kreise-Faelle", "F-02-T01-Kreise-Fallentw")}">`,
  };
  assert.deepEqual(await folge(`${B}pks_node.html`, async u => seiten[u] ?? ""), { jahr: 2026, url: datei });
  assert.equal(tabelle("<a href='x'>", B), null);
});

test("erkennt Fassung und falsches Jahr", () => {
  const kopf = [["V1.1 erstellt am: 01.04.2026", null, "Berichtszeitraum: 01.01.2025 bis 31.12.2025"]];
  assert.deepEqual(fassung(kopf, 2025), { version: "Fassung 1.1", erstellt: "2026-04-01" });
  assert.throws(() => fassung(kopf, 2026), /gilt für 2025/);
});
