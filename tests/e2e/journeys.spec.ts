import { readFile } from "node:fs/promises";
import { expect, test as base, type Page } from "@playwright/test";

/** Ouvre la session du compte réservé à ce parcours et à cette taille d'écran. */
const test = base.extend<{ as: (journey: string) => Promise<void> }>({
  as: async ({ context, baseURL }, provide, info) => {
    await provide(async (journey) => {
      const value = `session-${journey}-${info.project.name}`;
      await context.addCookies([{ name: "authjs.session-token", value, url: baseURL }]);
    });
  },
});

/** Le serveur répond aux actions par un POST : l'attendre avant de recharger. */
const saved = (page: Page) =>
  page.waitForResponse((response) => response.request().method() === "POST" && response.ok());

/** Réseau calme : la page est devenue interactive. */
const open = (page: Page, path: string) => page.goto(path, { waitUntil: "networkidle" });
const reload = (page: Page) => page.reload({ waitUntil: "networkidle" });

test("sans session, tout renvoie à la connexion", async ({ page, request }) => {
  for (const path of ["/", "/semaine", "/taches", "/reglages"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/connexion/);
  }
  await expect(page.getByRole("button", { name: /GitHub/ })).toBeVisible();
  expect((await request.get("/api/export")).status()).toBe(401);
  expect((await request.get("/api/fond")).status()).toBe(401);
  expect((await request.put("/api/fond?voile=0")).status()).toBe(401);
});

test("une phrase crée des tâches, qui se cochent, se suppriment et reviennent", async ({
  page,
  as,
}) => {
  await as("taches");
  await open(page, "/");
  const list = page.getByRole("region", { name: "Tâches du jour" });
  await page.getByLabel("Dis ta journée en une phrase").fill(
    "aujourd'hui appeler le vétérinaire, aujourd'hui acheter du pain, demain envoyer le devis",
  );
  await expect(page.getByText("3 tâches détectées")).toBeVisible();
  await Promise.all([saved(page), page.keyboard.press("Enter")]);
  await expect(list.getByRole("checkbox")).toHaveCount(2);

  await Promise.all([
    saved(page),
    list.getByRole("checkbox", { name: /vétérinaire/ }).press("Space"),
  ]);
  await reload(page);
  await expect(list.getByRole("checkbox", { name: /vétérinaire/ })).toBeChecked();

  await list.getByRole("button", { name: /pain/ }).click();
  await page.getByRole("button", { name: "Supprimer" }).click();
  await expect(list.getByRole("checkbox")).toHaveCount(1);
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(list.getByRole("checkbox")).toHaveCount(2);

  await open(page, "/taches");
  await page.getByRole("searchbox").fill("DEVIS");
  await expect(page.getByRole("main").getByRole("checkbox")).toHaveCount(1);
});

test("l'eau bue survit au rechargement", async ({ page, as }) => {
  await as("eau");
  await open(page, "/");
  const water = page.getByRole("region", { name: "Eau" });
  await Promise.all([saved(page), water.getByRole("button", { name: "Ajouter 2 verres" }).click()]);
  await reload(page);
  await expect(water.getByText("2 verres sur 8")).toBeVisible();
});

test("un rituel s'ajoute, se coche, s'archive et se rétablit", async ({ page, as }) => {
  await as("rituels");
  await open(page, "/");
  const habits = page.getByRole("region", { name: "Rituels" });
  await Promise.all([saved(page), habits.getByRole("button", { name: /Ajouter/ }).click()]);
  await Promise.all([saved(page), habits.getByRole("checkbox").press("Space")]);
  await reload(page);
  await expect(habits.getByRole("checkbox")).toBeChecked();

  await habits.getByRole("button", { name: "Modifier les rituels" }).click();
  await page.getByRole("button", { name: /^Archiver/ }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByRole("button", { name: /^Archiver/ })).toBeVisible();
});

test("le focus survit au rechargement et à la navigation", async ({ page, as }) => {
  await as("focus");
  await open(page, "/");
  await Promise.all([saved(page), page.getByRole("button", { name: /Lancer un focus/ }).click()]);
  const focus = page.getByRole("dialog", { name: "Focus" });
  await expect(focus.getByRole("timer")).toHaveText(/24:5\d/);
  await reload(page);
  await expect(focus.getByRole("timer")).toHaveText(/24:[45]\d/);

  await Promise.all([saved(page), focus.getByRole("button", { name: "Pause" }).click()]);
  await page.keyboard.press("Escape");
  await expect(focus).toBeHidden();
  await open(page, "/taches");
  await page.getByRole("button", { name: "Agrandir le focus" }).click();
  await focus.getByRole("button", { name: "Arrêter" }).click();
  await expect(focus).toBeHidden();
  await expect(page.getByRole("button", { name: "Agrandir le focus" })).toBeHidden();
});

test("une tâche change de jour au clavier dans la semaine", async ({ page, as }) => {
  await as("semaine");
  await open(page, "/");
  await page.getByLabel("Dis ta journée en une phrase").fill("aujourd'hui aller au marché");
  await Promise.all([saved(page), page.keyboard.press("Enter")]);
  await open(page, "/semaine");

  const today = page.locator("section[aria-current=date]");
  const card = page.getByRole("button", { name: /^Aller au marché/ });
  await expect(today.getByRole("checkbox")).toHaveCount(1);
  // Le lundi, il n'y a pas de colonne à gauche.
  const days = page.getByRole("group", { name: "Jours de la semaine" }).locator("section");
  const labels = await days.evaluateAll((list) => list.map((day) => day.ariaLabel ?? ""));
  const index = labels.indexOf((await today.getAttribute("aria-label")) ?? "");
  const target = labels[index === 0 ? 1 : index - 1] ?? "";
  await card.focus();
  await page.keyboard.press("Space");
  await expect(page.getByText(`au-dessus de ${labels[index]}.`)).toBeAttached();
  // dnd-kit n'écoute les flèches que quelques millisecondes après la saisie.
  await page.waitForTimeout(100);
  await page.keyboard.press(index === 0 ? "ArrowRight" : "ArrowLeft");
  await expect(page.getByText(`au-dessus de ${target}.`)).toBeAttached();
  await Promise.all([saved(page), page.keyboard.press("Space")]);
  await expect(today.getByRole("checkbox")).toHaveCount(0);
  await reload(page);
  await expect(card).toHaveCount(1);
  await expect(today.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("region", { name: target }).getByRole("checkbox")).toHaveCount(1);
});

test("prénom, image de fond et export", async ({ page, as }) => {
  await as("reglages");
  await open(page, "/reglages");
  const name = page.getByLabel("Prénom");
  await name.fill("Alix");
  await Promise.all([saved(page), name.press("Enter")]);

  const picture = await page.screenshot();
  await page.locator("input[type=file]").setInputFiles({
    name: "montagne.png",
    mimeType: "image/png",
    buffer: picture,
  });
  await expect(page.getByRole("button", { name: "Retirer" })).toBeVisible();
  await expect(page.locator("img[src^='/api/fond']")).toHaveJSProperty("complete", true);
  await page.getByRole("button", { name: "Retirer" }).click();
  await expect(page.locator("img[src^='/api/fond']")).toHaveCount(0);
  await page.getByRole("button", { name: "Annuler" }).click();
  await expect(page.locator("img[src^='/api/fond']")).toHaveCount(1);

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Exporter mes données" }).click();
  const data = JSON.parse(await readFile(await (await download).path(), "utf8"));
  expect(data.settings.firstName).toBe("Alix");

  await open(page, "/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Alix");
});

test("la suppression du compte s'annule, puis efface l'accès", async ({ page, as }) => {
  await as("compte");
  await open(page, "/reglages");
  const remove = async () => {
    await page.getByRole("button", { name: "Supprimer mon compte" }).click();
    await page.getByRole("button", { name: "Tout supprimer" }).click();
  };
  await remove();
  await page.getByRole("button", { name: "Annuler" }).click();
  await page.waitForTimeout(6500);
  await reload(page);
  await expect(page).toHaveURL(/reglages/);

  await remove();
  await expect(page).toHaveURL(/connexion/, { timeout: 12_000 });
  await open(page, "/");
  await expect(page).toHaveURL(/connexion/);
});

test("aucun écran ne déborde en largeur", async ({ page, as }) => {
  await as("eau");
  for (const width of [360, 768, 1024, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/semaine", "/taches", "/reglages"]) {
      await open(page, path);
      const excess = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(excess, `${path} à ${width} px`).toBeLessThanOrEqual(0);
    }
  }
});

test("l'apparence choisie est gardée au rechargement", async ({ page, as }) => {
  await as("eau");
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "/reglages");
  const scheme = () => page.evaluate(() => getComputedStyle(document.body).color);
  const dark = await scheme();
  await page.getByText("Clair", { exact: true }).click();
  await expect.poll(scheme).not.toBe(dark);
  const light = await scheme();
  await reload(page);
  await expect(page.getByRole("radio", { name: "Clair" })).toBeChecked();
  expect(await scheme()).toBe(light);
});

test("les cartes de l'accueil ont la même hauteur et le verre reste dans la sienne", async ({
  page,
  as,
}) => {
  await as("eau");
  for (const width of [390, 1024, 1440, 1600, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "/");
    const cards = page.locator("main section");
    const heights = await cards.evaluateAll((list) => list.map((card) => (card as HTMLElement).offsetHeight));
    expect(heights).toHaveLength(4);
    expect(new Set(heights).size, `${width} px : ${heights.join(", ")}`).toBe(1);

    const card = await page.getByRole("region", { name: "Eau" }).boundingBox();
    const glass = await page.locator("canvas").boundingBox();
    if (!card || !glass) throw new Error("Carte ou verre absent");
    expect(glass.y).toBeGreaterThanOrEqual(card.y);
    expect(glass.y + glass.height).toBeLessThanOrEqual(card.y + card.height);
  }
});
