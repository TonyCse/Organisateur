import { defineConfig, devices } from "@playwright/test";

const port = 3108;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    // Le Chrome installé sur la machine : aucun navigateur à télécharger.
    channel: "chrome",
    timezoneId: "Europe/Paris",
    locale: "fr-FR",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "ordinateur", use: { viewport: { width: 1440, height: 900 } } },
    { name: "telephone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `node tests/e2e/server.mjs ${port}`,
    url: `http://localhost:${port}/connexion`,
    timeout: 180_000,
  },
});
