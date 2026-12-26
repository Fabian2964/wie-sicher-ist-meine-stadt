import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DELIKTE, aehnliche, ausreisser, lage, platz, rate, stufe, stufen, suche, takt, wandel } from "../docs/rechnen.js";

const lies = async name => JSON.parse(await readFile(new URL(`../docs/daten/${name}`, import.meta.url), "utf8"));
const alle = await lies("kreise.json"), orte = await lies("orte.json"), karte = await lies("karte.json");
const kreise = alle.filter(k => !k.teil), finde = id => alle.find(k => k.id === id);
const satz = (id, ew, faelle, mehr = {}) => ({ id, name: id, art: "stadt", dichte: 100, ew, einbruch: faelle, ...mehr });

test("rechnet Fälle je 100.000 Einwohner, auch für mehrere Kreise zusammen", () => {
  const a = satz("a", [100000, 200000], [50, 40]), b = satz("b", [100000, 100000], [150, 200]);
  assert.equal(rate([a], "einbruch"), 20);
  assert.equal(rate([a, b], "einbruch", 0), 100);
  assert.equal(wandel([a], "einbruch"), -60);
  assert.equal(wandel([satz("c", [1e5, 1e5], [50, 29])], "einbruch"), null);
});

test("ordnet einen Ort unter zehn ähnlichen ein", () => {
  const liste = Array.from({ length: 14 }, (_, i) => satz(String(i), [100000 + i], [i]));
  liste.push(satz("dorf", [100000], [99], { art: "land" }));
  const andere = aehnliche(liste, "0");
  assert.deepEqual(andere.map(k => k.id).sort((a, b) => a - b), ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
  assert.equal(lage(platz(liste[0], andere, "einbruch")), "niedrig");
  assert.deepEqual([2, 3, 7, 8].map(lage), ["niedrig", "mittel", "mittel", "hoch"]);
});

test("macht Fallzahlen greifbar", () => {
  assert.equal(takt(3650), "etwa 10 am Tag");
  assert.equal(takt(365), "etwa einer am Tag");
  assert.equal(takt(104), "etwa 2 in der Woche");
  assert.equal(takt(24), "etwa 2 im Monat");
  assert.equal(takt(5), "5 im ganzen Jahr");
});

test("teilt die Karte in fünf Gruppen", () => {
  const liste = Array.from({ length: 10 }, (_, i) => satz(String(i), [100000], [i]));
  assert.deepEqual(stufen(liste, "einbruch").map(Math.round), [2, 4, 6, 8]);
  assert.equal(stufe(4, [2, 4, 6, 8]), 2);
});

// Extern veröffentlicht: https://stadtritter.de/kriminalstatistik-deutschland/ nennt für 2025 bundesweit 82.920 Einbrüche
// (Häufigkeitszahl 99,2), als höchsten Kreiswert Mülheim an der Ruhr mit 331,1 (573 Fälle), als niedrigsten Regen mit 1,3 (1 Fall).
test("trifft veröffentlichte Werte zum Wohnungseinbruch 2025", () => {
  const nr = 2025 - 2016, summe = kreise.reduce((s, k) => s + k.einbruch[nr], 0);
  assert.ok(82920 - summe >= 0 && 82920 - summe < 50, `Summe ${summe}`);
  assert.equal(rate(kreise, "einbruch", nr).toFixed(1), "99.2");
  const nach = kreise.toSorted((a, b) => rate([a], "einbruch", nr) - rate([b], "einbruch", nr));
  assert.deepEqual([nach.at(-1).id, nach.at(-1).einbruch[nr], rate([nach.at(-1)], "einbruch", nr).toFixed(1)], ["05117", 573, "331.1"]);
  assert.deepEqual([nach[0].id, nach[0].einbruch[nr], rate([nach[0]], "einbruch", nr).toFixed(1)], ["09276", 1, "1.3"]);
});

test("Daten, Karte und Ortsverzeichnis passen zusammen", () => {
  assert.equal(kreise.length, 400);
  assert.deepEqual(karte.map(k => k.id).filter(id => id !== "grenzen").sort(), kreise.map(k => k.id).sort());
  const ids = new Set(alle.map(k => k.id));
  for (const [plz, liste] of Object.entries(orte.plz)) assert.ok(liste.length && liste.every(id => ids.has(id)), plz);
  for (const id of Object.keys(orte.orte)) assert.ok(ids.has(id), id);
  for (const k of alle) for (const { id } of DELIKTE) assert.ok(k[id].length === k.ew.length && k[id].every(n => Number.isInteger(n) && n >= 0), `${k.id} ${id}`);
  // Eine Stadt kann nicht mehr Fälle haben als ihr Kreis.
  for (const k of alle.filter(x => x.teil)) for (const { id } of DELIKTE) k[id].forEach((n, i) => assert.ok(n <= finde(k.teil)[id][i], `${k.name} ${id} ${i}`));
});

test("findet Orte, Postleitzahlen und Städte in Kreisen", () => {
  const erster = t => suche(t, alle, orte)[0]?.id;
  assert.equal(erster("60311"), "06412");
  assert.equal(erster("frankfurt"), "06412");
  assert.equal(erster("München"), "09162");
  assert.equal(erster("Hannover"), "03241001");
  assert.equal(erster("30159"), "03241001");
  assert.equal(erster("Goettingen"), "03159016");
  assert.equal(erster("Hanau"), "06435");
  assert.equal(erster("Bad Homburg"), "06434");
  assert.equal(erster("xyzxyz"), undefined);
});

test("erkennt Jahre mit einem auffälligen Sprung", () => {
  assert.deepEqual(ausreisser(satz("a", [1e5, 1e5, 1e5, 1e5], [100, 300, 110, 120]), "einbruch"), [1]);
  assert.deepEqual(ausreisser(satz("a", [1e5, 1e5], [10, 90]), "einbruch"), []);
  assert.deepEqual(ausreisser(finde("01054"), "alle").map(i => 2016 + i), [2022, 2024]);
});
