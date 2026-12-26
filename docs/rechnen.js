// Rechenkern ohne Bezug zur Oberfläche.
export const LAENDER = {
  "01": "Schleswig-Holstein", "02": "Hamburg", "03": "Niedersachsen", "04": "Bremen", "05": "Nordrhein-Westfalen",
  "06": "Hessen", "07": "Rheinland-Pfalz", "08": "Baden-Württemberg", "09": "Bayern", "10": "Saarland", "11": "Berlin",
  "12": "Brandenburg", "13": "Mecklenburg-Vorpommern", "14": "Sachsen", "15": "Sachsen-Anhalt", "16": "Thüringen",
};

// Auswahl aus Tabelle 01 des BKA. schluessel ist die Schlüsselzahl dort.
export const DELIKTE = [
  { id: "einbruch", schluessel: "435*00", gruppe: "besitz", name: "Wohnungseinbruch" },
  { id: "rad", schluessel: "***300", gruppe: "besitz", name: "Fahrraddiebstahl" },
  { id: "auto", schluessel: "***100", gruppe: "besitz", name: "Autodiebstahl" },
  { id: "ausauto", schluessel: "*50*00", gruppe: "besitz", name: "Diebstahl aus und an Autos" },
  { id: "sach", schluessel: "674000", gruppe: "besitz", name: "Sachbeschädigung" },
  { id: "gewalt", schluessel: "892000", gruppe: "unterwegs", name: "Gewaltkriminalität" },
  { id: "schlag", schluessel: "224000", gruppe: "unterwegs", name: "Einfache Körperverletzung" },
  { id: "raub", schluessel: "217000", gruppe: "unterwegs", name: "Raub auf der Straße" },
  { id: "tasche", schluessel: "*90*00", gruppe: "unterwegs", name: "Taschendiebstahl" },
  { id: "alle", schluessel: "890000", gruppe: "gesamt", name: "Alle Straftaten" },
];
export const ERSTES_JAHR = 2016;

// Fälle je 100.000 Einwohner, für einen oder mehrere Kreise zusammen. nr zählt die Jahre, ohne Angabe das jüngste.
export function rate(kreise, id, nr = kreise[0].ew.length - 1) {
  let faelle = 0, ew = 0;
  for (const k of kreise) { faelle += k[id][nr]; ew += k.ew[nr]; }
  return faelle / ew * 100000;
}
export const verlauf = (kreise, id) => kreise[0].ew.map((_, nr) => rate(kreise, id, nr));

// Zehn Vergleichsorte: bei Städten die mit der ähnlichsten Einwohnerzahl, bei Landkreisen die mit der ähnlichsten Besiedlungsdichte.
export const ANZAHL = 10;
export function aehnliche(kreise, id) {
  const k = kreise.find(x => x.id === id), mass = x => Math.log(k.art === "stadt" ? x.ew.at(-1) : x.dichte);
  return kreise.filter(x => x !== k && x.art === k.art)
    .sort((a, b) => Math.abs(mass(a) - mass(k)) - Math.abs(mass(b) - mass(k)) || a.id.localeCompare(b.id)).slice(0, ANZAHL);
}

// In wie vielen der anderen Orte ist die Rate niedriger?
export function platz(k, andere, id) {
  const wert = rate([k], id);
  return andere.filter(x => rate([x], id) < wert).length;
}
export const lage = niedriger => niedriger >= 8 ? "hoch" : niedriger <= 2 ? "niedrig" : "mittel";

// Veränderung der Rate vom ersten zum letzten Jahr in Prozent. Bei wenigen Fällen sagt sie nichts, dann null.
export const WENIG = 30;
export function wandel(kreise, id) {
  const summe = nr => kreise.reduce((s, k) => s + k[id].at(nr), 0);
  if (summe(0) < WENIG || summe(-1) < WENIG) return null;
  return (rate(kreise, id) / rate(kreise, id, 0) - 1) * 100;
}

// Jahre, die weit über ihren Nachbarn liegen. Meist steckt ein einzelnes großes Verfahren dahinter.
export function ausreisser(k, id) {
  const w = verlauf([k], id);
  return w.flatMap((x, i) => {
    const nachbarn = [w[i - 1], w[i + 1]].filter(n => n !== undefined);
    return k[id][i] >= 100 && nachbarn.every(n => x > n * 1.7) ? [i] : [];
  });
}

// "etwa 3 am Tag", "etwa 2 in der Woche": gerundet, damit die Zahl greifbar wird.
export function takt(faelle) {
  if (!faelle) return "kein Fall im ganzen Jahr";
  for (const [n, wort] of [[365, "am Tag"], [52, "in der Woche"], [12, "im Monat"]])
    if (faelle / n >= 1.5) return `etwa ${Math.round(faelle / n).toLocaleString("de-DE")} ${wort}`;
    else if (faelle / n >= 0.95) return `etwa einer ${wort}`;
  return faelle === 1 ? "ein Fall im ganzen Jahr" : `${faelle} im ganzen Jahr`;
}

// Vier Grenzen für fünf etwa gleich große Gruppen auf der Karte.
export function stufen(kreise, id) {
  const werte = kreise.map(k => rate([k], id)).sort((a, b) => a - b);
  return [.2, .4, .6, .8].map(q => werte[Math.floor(q * werte.length)]);
}
export const stufe = (wert, grenzen) => grenzen.filter(g => wert >= g).length;

export const normal = t => t.toLowerCase().replaceAll("ß", "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim();

// Schreibweisen, unter denen ein Name gefunden wird: "Göttingen" auch als "Goettingen", "St." auch als "Sankt".
function schreibweisen(name) {
  const klein = name.toLowerCase();
  const formen = [klein, klein.replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue")].map(normal);
  return [...new Set(formen.flatMap(f => [f, f.replace(/\bst /g, "sankt "), f.replace(/\bsankt /g, "st ")]))];
}

// Stadtteile stehen nicht im Gemeindeverzeichnis. Für die beiden größten Städte kennen wir die Bezirke und die Altbezirke Berlins.
const STADTTEILE = {
  "11000": ["Charlottenburg", "Friedrichshain", "Hellersdorf", "Hohenschönhausen", "Köpenick", "Kreuzberg", "Lichtenberg", "Marzahn", "Mitte",
    "Neukölln", "Pankow", "Prenzlauer Berg", "Reinickendorf", "Schöneberg", "Spandau", "Steglitz", "Tempelhof", "Tiergarten", "Treptow",
    "Wedding", "Weißensee", "Wilmersdorf", "Zehlendorf"].map(n => [n, `Berlin-${n}`]),
  "02000": ["Altona", "Bergedorf", "Eimsbüttel", "Harburg", "Mitte", "Nord", "Wandsbek"].map(n => [n, `Hamburg-${n}`]),
};

// Sucht Postleitzahl, Kreis oder Gemeinde. Liefert höchstens zehn Treffer { id, name, ort }.
export function suche(text, kreise, { plz, orte }, hoechstens = 10) {
  const t = normal(text);
  const name = Object.fromEntries(kreise.map(k => [k.id, k.name]));
  if (/^\d+$/.test(t)) {
    if (t.length < 5) return [];
    return (plz[t] ?? []).filter(id => name[id]).map(id => ({ id, name: name[id], ort: t }));
  }
  if (t.length < 2) return [];
  const treffer = [];
  // 0 gleich, 1 Anfang des Namens, 2 Anfang eines Worts, sonst unendlich
  const guete = n => Math.min(...schreibweisen(n).map(f => f === t ? 0 : f.startsWith(t) ? 1 : ` ${f}`.includes(` ${t}`) ? 2 : Infinity));
  for (const k of kreise) {
    // "München" soll die Stadt vor dem Landkreis zeigen.
    const kurz = k.name.replace(/^(Landkreis|Kreis|Region|Städteregion|Regionalverband) /, "");
    // "Halle" und "Frankfurt" sollen die Großstädte finden, bei gleichem Namen die größere zuerst.
    const stamm = kurz.replace(/ (\(|am |an der |im |in der ).*$/, "");
    const g = Math.min(guete(k.name) * 10, Math.min(guete(kurz), guete(stamm)) * 10 + (kurz === k.name ? 0 : 2));
    if (g < Infinity) treffer.push({ id: k.id, name: k.name, ort: null, g, n: -k.ew.at(-1) });
    for (const [teil, voll] of STADTTEILE[k.id] ?? []) {
      const gt = Math.min(guete(teil), guete(voll)) * 10 + 3;
      if (gt < Infinity) treffer.push({ id: k.id, name: k.name, ort: voll, g: gt, n: 0 });
    }
    (orte[k.id] ?? []).forEach((o, i) => {
      const go = guete(o);
      // Die kreisfreie Stadt steht schon als Kreis in der Liste.
      if (go < Infinity && !(orte[k.id].length === 1)) treffer.push({ id: k.id, name: k.name, ort: o, g: go * 10 + 1, n: i });
    });
  }
  return treffer.sort((a, b) => a.g - b.g || a.n - b.n || (a.ort ?? a.name).localeCompare(b.ort ?? b.name, "de"))
    .slice(0, hoechstens).map(({ id, name, ort }) => ({ id, name, ort }));
}
