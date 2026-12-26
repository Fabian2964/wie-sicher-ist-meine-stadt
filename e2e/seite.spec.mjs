import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Allgemeine Prüfungen, gelten für jede Themenseite.
for (const farbe of ["light", "dark"]) {
  test(`ist barrierefrei und zeigt keine Fehler (${farbe})`, async ({ page }) => {
    const fehler = [];
    page.on("console", m => m.type() === "error" && fehler.push(m.text()));
    page.on("pageerror", e => fehler.push(e.message));
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("#quellen li").first()).toBeAttached();
    for (const auf of await page.locator("details > summary").all()) await auf.click();
    // Vor axe prüfen: Testwerkzeuge fügen eigene Stile ein, die die Inhaltsrichtlinie in WebKit meldet.
    expect(fehler).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(" | ")}`)).toEqual([]);
  });

  test(`legt ein Bild ab (${farbe})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: farbe, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("#quellen li").first()).toBeAttached();
    await page.screenshot({ path: `bilder/${info.project.name}-${farbe}.png`, fullPage: true });
  });
}

test("passt auf 320 Pixel Breite", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.locator("#quellen li").first()).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("sendet nichts nach außen", async ({ page }) => {
  const fremd = [];
  page.on("request", r => new URL(r.url()).origin !== "http://localhost:8123" && fremd.push(r.url()));
  await page.goto("/");
  await expect(page.locator("#quellen li").first()).toBeAttached();
  expect(fremd).toEqual([]);
});

// Das Bild der Vorlage zeigt die Startseite. Dazu eines mit Ergebnis.
for (const farbe of ["light", "dark"]) test(`Ergebnis ist barrierefrei (${farbe})`, async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: farbe, reducedMotion: "reduce" });
  await page.goto("/#06412/tasche");
  await expect(page.locator("#gebiet")).toHaveText("Frankfurt am Main");
  await page.screenshot({ path: `bilder/${info.project.name}-frankfurt-${farbe}.png`, fullPage: true });
  await page.locator(".tabelle summary").click();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(" | ")}`)).toEqual([]);
});

test("führt von der Postleitzahl zum Ergebnis", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Ort, Postleitzahl oder Kreis").fill("45468");
  await expect(page.locator("#gebiet")).toHaveText("Mülheim an der Ruhr");
  await expect(page.locator("#delikt")).toHaveText("Wohnungseinbruch: Mülheim an der Ruhr");
  await expect(page.locator("#rang li")).toHaveCount(11);
  await page.getByRole("button", { name: /^Fahrraddiebstahl/ }).click();
  await expect(page.locator("#delikt")).toHaveText("Fahrraddiebstahl: Mülheim an der Ruhr");
  await expect(page).toHaveURL(/#05117\/rad$/);
  await page.locator("#rang button").first().click();
  await expect(page.locator("#gebiet")).not.toHaveText("Mülheim an der Ruhr");
});

test("lässt sich mit der Tastatur bedienen und sagt, wenn nichts passt", async ({ page }) => {
  await page.goto("/");
  const feld = page.getByLabel("Ort, Postleitzahl oder Kreis");
  await feld.fill("Hannover");
  await feld.press("ArrowDown");
  await feld.press("Enter");
  await expect(page.locator("#gebiet")).toHaveText("Hannover");
  await feld.fill("Bad Homburg");
  await feld.press("Enter");
  await expect(page.locator("#gebiet")).toHaveText("Hochtaunuskreis");
  await expect(page.locator("#suche-status")).toContainText("gehört zu: Hochtaunuskreis");
  await feld.fill("Atlantis");
  await expect(page.locator("#suche-status")).toContainText("Nichts gefunden");
  await expect(page.locator("#gebiet")).toHaveText("Deutschland");
});

test("bleibt bei langen Namen auf 320 Pixeln im Rahmen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const id of ["07332", "13076", "08425"]) {
    await page.goto(`/#${id}/ausauto`);
    await expect(page.locator("#rang li")).toHaveCount(11);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await page.goto("about:blank");
  }
});

test("vergisst nichts, was vor dem Laden der Daten getippt wurde", async ({ page }) => {
  let weiter;
  const warte = new Promise(r => { weiter = r; });
  await page.route("**/daten/kreise.json", async route => { await warte; await route.continue(); });
  await page.goto("/");
  await page.getByLabel("Ort, Postleitzahl oder Kreis").fill("60311");
  weiter();
  await expect(page.locator("#gebiet")).toHaveText("Frankfurt am Main");
});
