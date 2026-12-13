const fs = require("node:fs/promises"), path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
(async () => {
  const out = path.join(__dirname, "evidence"); await fs.mkdir(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, recordVideo: { dir: out, size: { width: 1440, height: 1000 } } });
    const page = await context.newPage(); await page.goto("http://localhost:3000/portfolio-knowledge-service"); await page.locator(".ks-collapse").waitFor();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => { localStorage.setItem("portfolio-platform-theme", theme); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: theme })); }, theme);
      const toggle = page.locator(".ks-collapse");
      await toggle.hover(); await page.waitForTimeout(550); await toggle.click(); await page.waitForTimeout(400);
      await page.mouse.move(900, 300); await toggle.hover(); await page.waitForTimeout(550); await toggle.click(); await page.waitForTimeout(400);
      const login = page.locator("[data-session-login]"); await login.hover(); await page.waitForTimeout(400); await login.click(); await page.waitForTimeout(650);
      await page.getByRole("button", { name: "Fechar: Acesso administrativo", exact: true }).click(); await page.locator("dialog").waitFor({ state: "detached" });
    }
    const video = page.video(); await context.close(); await video.saveAs(path.join(out, "tooltip-login-light-dark.webm")); await video.delete();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
