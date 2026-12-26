import { standText, ueberfaellig, zuAlt } from "./aktuell.js";
import { DELIKTE, ERSTES_JAHR, LAENDER, aehnliche, ausreisser, lage, platz, rate, stufe, stufen, suche, takt, verlauf, wandel } from "./rechnen.js";

const $ = id => document.getElementById(id);
const element = (name, text = "", klasse = "") => Object.assign(document.createElement(name), { textContent: text, className: klasse });
const svg = (name, angaben, text = "") => {
  const e = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(angaben)) e.setAttribute(k, v);
  e.textContent = text;
  return e;
};
const ganz = n => Math.round(n).toLocaleString("de-DE");
const hz = n => n < 10 ? n.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : ganz(n);
const prozent = n => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(Math.round(n))}\u00a0%`;

const GRUPPEN = { besitz: "Wohnung, Rad und Auto", unterwegs: "Unterwegs", gesamt: "Insgesamt" };
const LAGE = { hoch: ["▲", "viele Fälle"], mittel: ["●", "mittel"], niedrig: ["▼", "wenige Fälle"] };
const ERKLAERT = {
  einbruch: "Einbrüche in Wohnungen und Häuser. Versuche zählen mit.",
  rad: "Gestohlene oder unerlaubt benutzte Fahrräder. Versuche zählen mit.",
  auto: "Gestohlene oder unerlaubt benutzte Autos. Versuche zählen mit.",
  ausauto: "Diebstahl aus Fahrzeugen und von Teilen, etwa Taschen, Navigationsgeräten oder Rädern. Versuche zählen mit.",
  sach: "Vor allem beschädigte Autos und Gebäude, auch Graffiti.",
  gewalt: "Vor allem gefährliche und schwere Körperverletzung und Raub, auch Vergewaltigung, Mord und Totschlag.",
  schlag: "Vorsätzliche einfache Körperverletzung, ohne Waffe und nicht gemeinschaftlich.",
  raub: "Überfälle auf Straßen, Wegen und Plätzen. Zählt auch zur Gewaltkriminalität.",
  tasche: "Diebstahl aus Kleidung oder Taschen, die jemand bei sich trägt.",
  alle: "Alle angezeigten Straftaten ohne Verstöße gegen das Aufenthaltsrecht. Verkehrsdelikte sind nicht enthalten.",
};

async function lade(datei) {
  const antwort = await fetch(`daten/${datei}`);
  if (!antwort.ok) throw new Error(`${datei}: HTTP ${antwort.status}`);
  return antwort.json();
}

// kreise: alle Kreise und kreisfreien Städte. gebiete: dazu Städte wie Hannover, die zu einem Kreis gehören.
let kreise, gebiete, orte, karte, werte, gewaehlt = null, delikt = "einbruch";
const kreis = id => gebiete.find(k => k.id === id);
const jahre = () => kreise[0].ew.map((_, i) => ERSTES_JAHR + i);
const art = k => k.art === "stadt" ? "ähnlich großen Städten" : "ähnlich dicht besiedelten Landkreisen";
const aufzaehlung = namen => namen.length < 2 ? namen.join("") : `${namen.slice(0, -1).join(", ")} und ${namen.at(-1)}`;

function zeigeUrteil(k, andere) {
  $("gebiet").textContent = k?.name ?? "Deutschland";
  $("beispiele").hidden = Boolean(k);
  const einzeln = DELIKTE.filter(d => d.id !== "alle").map(d => [d.name, wandel(k ? [k] : kreise, d.id)]).filter(d => d[1] !== null).sort((a, b) => a[1] - b[1]);
  const extreme = [einzeln[0], einzeln.at(-1)].filter((d, i) => d && (i ? d[1] >= 1 : d[1] <= -1)).map(d => `${d[0]} ${prozent(d[1])}`);
  $("bewegung").textContent = k && extreme.length ? `Stärkste Veränderung seit ${ERSTES_JAHR}: ${extreme.join(", ")}` : "";
  if (!k) {
    $("urteil").textContent = `Seit ${ERSTES_JAHR}: ${extreme.join(", ")}`;
    $("erklaerung").textContent = "Fälle je Einwohner, bundesweit. Suchen Sie Ihren Ort für den Vergleich.";
    return;
  }
  const mit = art => DELIKTE.filter(d => d.id !== "alle" && lage(platz(k, andere, d.id)) === art).map(d => d.name);
  const hoch = mit("hoch"), niedrig = mit("niedrig");
  const satz = (namen, wort) => namen.length > 4 ? `${wort} Fälle bei ${namen.length} von 9 Deliktarten.` : `${wort} Fälle: ${aufzaehlung(namen)}.`;
  $("urteil").replaceChildren(...[hoch.length && satz(hoch, "Viele"), niedrig.length && satz(niedrig, "Wenige"), !hoch.length && !niedrig.length && "Bei allen Deliktarten im Mittelfeld."]
    .filter(Boolean).map(t => element("span", t)));
  $("erklaerung").textContent = `Verglichen mit zehn ${art(k)}. ${ganz(k.ew.at(-1))} Einwohner.`;
}

function zeigeListe(k, andere) {
  $("liste-hinweis").textContent = `Fälle je 100.000 Einwohner ${jahre().at(-1)}. Tippen Sie für Verlauf und Vergleich.`;
  $("liste").replaceChildren(...Object.entries(GRUPPEN).flatMap(([gruppe, titel]) => {
    const ul = element("ul", "", "delikte");
    for (const d of DELIKTE.filter(d => d.gruppe === gruppe)) {
      const knopf = Object.assign(element("button"), { type: "button" });
      knopf.setAttribute("aria-pressed", d.id === delikt);
      knopf.append(element("span", d.name, "name"), element("strong", hz(rate(k ? [k] : kreise, d.id))));
      if (k) {
        const l = lage(platz(k, andere, d.id)), zeile = element("small", "", `lage ${l}`), zeichen = element("span", `${LAGE[l][0]} `);
        zeichen.setAttribute("aria-hidden", "true");
        zeile.append(zeichen, LAGE[l][1]);
        knopf.append(zeile);
      } else knopf.append(element("small", `${prozent(wandel(kreise, d.id))} seit ${ERSTES_JAHR}`, "lage mittel"));
      knopf.addEventListener("click", () => {
        delikt = d.id;
        merke();
        zeige();
        $("liste").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
        // Auf dem Handy steht das Ergebnis unter der Liste.
        if ($("detail").getBoundingClientRect().top > innerHeight * 0.6) { $("delikt").scrollIntoView({ block: "start" }); $("delikt").focus({ preventScroll: true }); }
      });
      const li = element("li");
      li.append(knopf);
      ul.append(li);
    }
    return [element("h3", titel), ul];
  }));
}

// Liniendiagramm mit zwei Reihen: der Ort blau, der Vergleich grau.
let B = 560;
const H = 230, LINKS = 8, RECHTS = 12, OBEN = 14, UNTEN = 28;
let reihen = [], xe = [], y = null;
function zeigeVerlauf(k, andere) {
  const ich = k ? [k] : kreise;
  reihen = [{ name: k?.name ?? "Deutschland", klasse: "ich", werte: verlauf(ich, delikt) }];
  if (k) reihen.unshift({ name: `Ø ${k.art === "stadt" ? "ähnlich große Städte" : "ähnliche Landkreise"}`, klasse: "andere", werte: verlauf(andere, delikt) });
  // Eine Einheit im Bild ist ein Pixel, damit die Schrift am Handy lesbar bleibt.
  B = Math.max(240, Math.round($("verlauf").clientWidth) || 560);
  const alle = jahre(), hoechst = Math.max(...reihen.flatMap(r => r.werte)), roh = hoechst / 3, zehner = 10 ** Math.floor(Math.log10(roh));
  const schritt = [1, 2, 2.5, 5, 10].find(s => s * zehner >= roh) * zehner, oben = Math.ceil(hoechst / schritt) * schritt;
  xe = alle.map((_, i) => LINKS + 38 + i * (B - LINKS - 38 - RECHTS) / (alle.length - 1));
  y = w => H - UNTEN - w / oben * (H - OBEN - UNTEN);
  const bild = $("verlauf");
  bild.setAttribute("viewBox", `0 0 ${B} ${H}`);
  bild.replaceChildren();
  for (let w = 0; w <= oben + schritt / 2; w += schritt) bild.append(
    svg("line", { x1: xe[0], x2: B - RECHTS, y1: y(w), y2: y(w), class: "gitter" }),
    svg("text", { x: xe[0] - 10, y: y(w) + 5, class: "achse", "text-anchor": "end" }, w.toLocaleString("de-DE", { maximumFractionDigits: 1 })));
  alle.forEach((j, i) => { if (i % 3 === 0) bild.append(svg("text", { x: xe[i], y: H - 6, class: "achse", "text-anchor": i === 0 ? "start" : i === alle.length - 1 ? "end" : "middle" }, j)); });
  bild.append(svg("line", { id: "strich", y1: OBEN, y2: H - UNTEN, x1: -9, x2: -9 }));
  for (const r of reihen) bild.append(svg("path", { d: r.werte.map((w, i) => `${i ? "L" : "M"}${xe[i].toFixed(1)} ${y(w).toFixed(1)}`).join(""), class: `linie ${r.klasse}` }),
    svg("circle", { cx: xe.at(-1), cy: y(r.werte.at(-1)), r: 5, class: `punkt ${r.klasse}` }));
  $("kurven").replaceChildren(...[...reihen].reverse().map(r => element("li", r.name, r.klasse)));

  const kopf = element("tr"), zeilen = alle.map((j, i) => {
    const tr = element("tr");
    const th = element("th", j);
    th.scope = "row";
    tr.append(th, element("td", ganz(ich.reduce((s, x) => s + x[delikt][i], 0))), ...[...reihen].reverse().map(r => element("td", hz(r.werte[i]))));
    return tr;
  });
  for (const t of ["Jahr", "Fälle", "je 100.000", ...(k ? ["Vergleich je 100.000"] : [])]) kopf.append(Object.assign(element("th", t), { scope: "col" }));
  const thead = element("thead"), tbody = element("tbody");
  thead.append(kopf);
  tbody.append(...zeilen);
  $("tabelle").replaceChildren(thead, tbody);

  const d = wandel(ich, delikt), v = k && wandel(andere, delikt), [a, z] = [0, -1].map(i => ich.reduce((s, x) => s + x[delikt].at(i), 0));
  $("wandel").textContent = d === null ? `Es sind wenige Fälle: ${ganz(a)} im Jahr ${alle[0]}, ${ganz(z)} im Jahr ${alle.at(-1)}. Schwankungen können Zufall sein.` :
    `Je Einwohner ${Math.abs(Math.round(d)) < 1 ? "praktisch unverändert" : `${Math.abs(Math.round(d))} Prozent ${d < 0 ? "weniger" : "mehr"} als ${alle[0]}`}.` +
    (v ? ` In den ähnlichen Orten zusammen: ${prozent(v)}.` : "") +
    (delikt === "alle" ? " Seit April 2024 ist Cannabis für Erwachsene teilweise erlaubt. Auch das senkt die Zahl." : "");
  const sprung = k ? ausreisser(k, delikt).map(i => alle[i]) : [];
  $("sprung").textContent = sprung.length ? `Auffällig ist ${aufzaehlung(sprung)}. So ein Sprung kann entstehen, wenn ein großes Verfahren mit vielen Einzelfällen auf einmal in die Statistik kommt.` : "";
}
function lupe(e) {
  const kasten = $("verlauf").getBoundingClientRect(), x = (e.clientX - kasten.left) / kasten.width * B;
  const i = xe.reduce((b, w, n) => Math.abs(w - x) < Math.abs(xe[b] - x) ? n : b, 0);
  for (const a of ["x1", "x2"]) $("strich").setAttribute(a, xe[i]);
  $("lupe").replaceChildren(element("strong", jahre()[i]), ...[...reihen].reverse().map(r => element("span", `${hz(r.werte[i])} ${r.name}`, r.klasse)));
  $("lupe").hidden = false;
  $("lupe").classList.toggle("links", i > 5);
}

function zeigeRang(k, andere) {
  const nach = liste => liste.map(x => ({ x, w: rate([x], delikt) })).sort((a, b) => b.w - a.w), bund = nach(kreise);
  // Ohne Ort: die fünf höchsten und die fünf niedrigsten Werte
  const alle = k ? nach([k, ...andere]) : [...bund.slice(0, 5), ...bund.slice(-5)];
  const hoechst = Math.max(alle[0].w, rate(kreise, delikt)) || 1;
  $("aehnlich-titel").textContent = k ? `Verglichen mit ${art(k)}` : "Höchste und niedrigste Werte";
  const niedriger = k && !k.teil && platz(k, kreise.filter(x => x !== k), delikt);
  $("aehnlich-text").textContent = (k && !k.teil ? `Bundesweit liegt der Wert höher als in ${niedriger} der ${kreise.length - 1} anderen Kreise und kreisfreien Städte. ` : "") +
    "Der Strich zeigt den Wert für Deutschland. Tippen Sie auf einen Ort, um ihn anzusehen.";
  $("rang").replaceChildren(...alle.map(({ x, w }, i) => {
    const li = element("li", "", x === k ? "eigen" : !k && i === 5 ? "abstand" : ""), zeile = x === k ? element("div") : Object.assign(element("button"), { type: "button" });
    const spur = element("span", "", "spur"), fuellung = element("span"), strich = element("i");
    fuellung.style.width = `${w / hoechst * 100}%`;
    strich.style.left = `${rate(kreise, delikt) / hoechst * 100}%`;
    spur.append(fuellung, strich);
    zeile.append(element("span", x.name, "name"), element("strong", hz(w)), spur);
    if (x !== k) zeile.addEventListener("click", () => { waehle(x.id); $("ort").value = x.name; $("gebiet").scrollIntoView({ block: "center" }); });
    li.append(zeile);
    return li;
  }));
}

function zeigeDetail(k) {
  const d = DELIKTE.find(x => x.id === delikt), ich = k ? [k] : kreise, n = ich.reduce((s, x) => s + x[delikt].at(-1), 0);
  const jahr = jahre().at(-1);
  $("delikt").textContent = `${d.name}${k ? `: ${k.name}` : " in Deutschland"}`;
  $("delikt-text").textContent = ERKLAERT[delikt];
  $("wert").textContent = hz(rate(ich, delikt));
  $("jahr").textContent = jahr;
  $("faelle").textContent = n ? `Insgesamt ${ganz(n)} ${n === 1 ? "Fall" : "Fälle"}${n >= 12 ? `, ${takt(n)}` : ""}.` : "Kein Fall im ganzen Jahr.";

  const quote = werte.werte.anzeigequote.wert[delikt], g = ich.reduce((s, x) => s + x.geklaert[delikt], 0);
  $("dunkel").textContent = quote ? `Viele Taten erfährt die Polizei nie. ${werte.werte.anzeigequote.text[delikt]} zeigen Betroffene bundesweit etwa ${quote} von 100 Fällen an.` :
    "Viele Taten erfährt die Polizei nie, weil niemand sie anzeigt. Hier stehen nur die bekannten.";
  $("geklaert").textContent = n >= 30 ? `Aufgeklärt wurden rechnerisch ${Math.round(g / n * 100)} von 100 Fällen${k ? `, in Deutschland ${Math.round(kreise.reduce((s, x) => s + x.geklaert[delikt], 0) / kreise.reduce((s, x) => s + x[delikt].at(-1), 0) * 100)}` : ""}.` : "";
  $("geklaert").hidden = !$("geklaert").textContent;
  $("tatort").textContent = "Gezählt wird am Tatort, geteilt durch die Einwohner. Wo viele Menschen pendeln, reisen oder feiern, liegt der Wert höher, ohne dass es für Bewohner gefährlicher sein muss.";
}

function faerbe() {
  const grenzen = stufen(kreise, delikt), d = DELIKTE.find(x => x.id === delikt);
  $("karte-titel").textContent = `${d.name} in allen Kreisen`;
  for (const p of $("landkarte").querySelectorAll("[data-id]")) p.setAttribute("class", `s${stufe(rate([kreis(p.dataset.id)], delikt), grenzen)}`);
  $("umriss").setAttribute("d", gewaehlt ? karte.find(x => x.id === gewaehlt.slice(0, 5)).d : "");
  kartenzeile(gewaehlt?.slice(0, 5));
  $("legende").replaceChildren(...[0, 1, 2, 3, 4].map(i => element("li", i ? `ab ${hz(grenzen[i - 1])}` : `unter ${hz(grenzen[0])}`, `s${i}`)));
}
const kartenzeile = id => { $("kartenzeile").textContent = id ? `${kreis(id).name}: ${hz(rate([kreis(id)], delikt))} Fälle je 100.000 Einwohner` : "Tippen Sie auf einen Kreis."; };

function zeige() {
  const k = gewaehlt && kreis(gewaehlt), andere = k ? aehnliche(gebiete, k.id) : [];
  zeigeUrteil(k, andere);
  zeigeListe(k, andere);
  zeigeDetail(k);
  zeigeVerlauf(k, andere);
  zeigeRang(k, andere);
  faerbe();
}

function zeichneKarte() {
  const feld = $("landkarte"), grenzen = karte.find(x => x.id === "grenzen");
  feld.setAttribute("viewBox", `-8 -8 ${grenzen.masse[0] + 16} ${grenzen.masse[1] + 16}`);
  feld.replaceChildren(...karte.filter(x => x !== grenzen).map(x => svg("path", { d: x.d, "data-id": x.id })),
    svg("path", { d: grenzen.d, class: "grenzen" }), svg("path", { id: "umriss", d: "" }));
  feld.addEventListener("click", e => { const id = e.target.dataset.id; if (id) { waehle(id); $("ort").value = kreis(id).name; } });
  feld.addEventListener("pointerover", e => e.pointerType === "mouse" && e.target.dataset.id && kartenzeile(e.target.dataset.id));
  feld.addEventListener("pointerleave", () => kartenzeile(gewaehlt?.slice(0, 5)));
}

// Ort und Delikt stehen in der Adresse, damit sich ein Ergebnis teilen lässt.
const merke = () => history.replaceState(null, "", gewaehlt || delikt !== "einbruch" ? `#${gewaehlt ?? "de"}/${delikt}` : location.pathname + location.search);
function lies() {
  const [id, d] = location.hash.slice(1).split("/");
  gewaehlt = kreis(id) ? id : null;
  delikt = DELIKTE.some(x => x.id === d) ? d : "einbruch";
  $("ort").value = gewaehlt ? kreis(id).name : "";
}
function waehle(id) {
  gewaehlt = id;
  merke();
  zeige();
}

// Suchfeld mit Vorschlägen
let treffer = [], aktiv = -1;
function markiere(nr) {
  aktiv = nr;
  [...$("treffer").children].forEach((li, i) => li.setAttribute("aria-selected", i === nr));
  if (nr >= 0) {
    $("ort").setAttribute("aria-activedescendant", `t${nr}`);
    $("treffer").children[nr].scrollIntoView({ block: "nearest" });
  } else $("ort").removeAttribute("aria-activedescendant");
}
function schliesse() {
  $("treffer").hidden = true;
  $("ort").setAttribute("aria-expanded", "false");
  markiere(-1);
}
// Wer eine Gemeinde sucht, sieht den Kreis. Das sagen wir dazu.
function melde(t) {
  $("suche-status").textContent = t.ort && !/^\d/.test(t.ort) && t.ort !== t.name ? `${t.ort} gehört zu: ${t.name}. Zahlen gibt es nur für das ganze Gebiet.` : "";
}
function uebernimm(t) {
  $("ort").value = t.ort ?? t.name;
  schliesse();
  waehle(t.id);
  melde(t);
}
function schlageVor() {
  const text = $("ort").value;
  treffer = suche(text, gebiete, orte);
  $("treffer").replaceChildren(...treffer.map((t, i) => {
    const li = Object.assign(element("li"), { id: `t${i}` });
    li.setAttribute("role", "option");
    li.append(element("span", t.ort ?? t.name), element("small", t.ort ? t.name : LAENDER[t.id.slice(0, 2)]));
    li.addEventListener("pointerdown", e => e.preventDefault());
    li.addEventListener("click", () => uebernimm(t));
    return li;
  }));
  markiere(-1);
  $("treffer").hidden = !treffer.length;
  $("ort").setAttribute("aria-expanded", String(treffer.length > 0));
  const leer = !treffer.length && (/^\s*\d{5,}\s*$/.test(text) || (!/^\s*\d/.test(text) && text.trim().length > 2));
  $("suche-status").textContent = leer ? "Nichts gefunden. Bitte prüfen Sie die Schreibweise. Bei einem Stadtteil hilft der Name der Stadt." : "";
  // Sonst stünde unter der erfolglosen Suche noch der Ort von vorher.
  if (leer && gewaehlt) waehle(null);
  // Eine Postleitzahl in nur einem Kreis braucht keinen weiteren Schritt.
  if (treffer.length === 1 && /^\s*\d{5}\s*$/.test(text)) { schliesse(); waehle(treffer[0].id); }
}

$("form").addEventListener("submit", e => e.preventDefault());
try {
  const [quellen, w, k, o, m] = await Promise.all(["quellen.json", "werte.json", "kreise.json", "orte.json", "karte.json"].map(lade));
  [werte, gebiete, kreise, orte, karte] = [w, k, k.filter(x => !x.teil), o, m];
  $("quellen").replaceChildren(...quellen.map(q => {
    const punkt = element("li");
    punkt.append(Object.assign(element("a", q.name), { href: q.url, rel: "noopener" }), ` Stand ${standText(q.stand)}. Lizenz: `,
      Object.assign(element("a", q.lizenz.name), { href: q.lizenz.url, rel: "noopener" }), ".");
    return punkt;
  }));
  $("warnung").hidden = !(quellen.some(q => q.rolle === "Hauptdaten" && zuAlt(q)) || ueberfaellig(werte.pruefenBis));
  zeichneKarte();
  for (const id of ["06412", "09162", "14713", "06434"]) {
    const knopf = Object.assign(element("button", kreis(id).name), { type: "button" });
    knopf.addEventListener("click", () => { waehle(id); $("ort").value = kreis(id).name; $("ort").focus(); });
    $("beispiele").append(knopf);
  }
  const getippt = $("ort").value;
  lies();
  if (!gewaehlt) $("ort").value = getippt;
  addEventListener("hashchange", () => { lies(); zeige(); });
  zeige();
  new ResizeObserver(() => {
    if (Math.abs($("verlauf").clientWidth - B) > 1) { const k = gewaehlt && kreis(gewaehlt); zeigeVerlauf(k, k ? aehnliche(gebiete, k.id) : []); }
  }).observe($("verlauf").parentNode);
  $("verlauf").addEventListener("pointermove", lupe);
  $("verlauf").addEventListener("pointerdown", lupe);
  $("verlauf").addEventListener("pointerleave", () => { $("lupe").hidden = true; for (const a of ["x1", "x2"]) $("strich").setAttribute(a, -9); });

  $("ort").addEventListener("input", schlageVor);
  $("ort").addEventListener("focus", () => $("ort").select());
  $("ort").addEventListener("blur", schliesse);
  $("ort").addEventListener("keydown", e => {
    if (e.key === "Escape") return schliesse();
    if (e.key === "Enter") {
      e.preventDefault();
      if (!$("treffer").hidden && treffer.length) uebernimm(treffer[Math.max(aktiv, 0)]);
      return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || $("treffer").hidden) return;
    e.preventDefault();
    markiere((aktiv + (e.key === "ArrowDown" ? 1 : aktiv < 0 ? 0 : -1) + treffer.length) % treffer.length);
  });
  // Wer schon tippt, während die Daten laden, bekommt seine Treffer jetzt.
  if (document.activeElement === $("ort") && $("ort").value) schlageVor();
} catch (fehler) {
  console.error(fehler);
  $("erklaerung").textContent = "Die Daten konnten nicht geladen werden. Bitte laden Sie die Seite neu.";
}

// In einem iframe meldet die Seite nur ihre Höhe.
if (parent !== window) {
  new ResizeObserver(() => parent.postMessage({ typ: "wie-sicher-ist-meine-stadt:hoehe", hoehe: document.body.scrollHeight }, "*")).observe(document.body);
}
