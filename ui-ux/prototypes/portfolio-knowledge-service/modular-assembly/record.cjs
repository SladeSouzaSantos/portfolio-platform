const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  const out = path.join(__dirname, "evidence"); await fs.mkdir(out, { recursive: true });
  try {
    for (const [name, width, height] of [["desktop", 1440, 1000], ["mobile", 390, 900]]) {
      const context = await browser.newContext({ viewport: { width, height }, recordVideo: { dir: out, size: { width, height } } });
      await context.addInitScript(() => localStorage.setItem("portfolio-platform-theme", "light"));
      const page = await context.newPage(); await page.goto("http://localhost:3000/portfolio-knowledge-service");
      await page.locator(".ks-assembly").waitFor(); await page.waitForTimeout(500);
      async function nav(area) { const trigger = page.locator(".ks-mobile-nav"); if (await trigger.isVisible() && await trigger.getAttribute("aria-expanded") !== "true") await trigger.click(); await page.locator(`[data-studio-area='${area}']`).click(); await page.waitForFunction(() => document.querySelector(".ks-assembly").dataset.assemblyState === "idle"); await page.waitForTimeout(350); }
      await nav("projects"); await nav("education");
      await page.evaluate(() => { localStorage.setItem("portfolio-platform-theme", "dark"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: "dark" })); });
      await nav("dashboard"); await nav("skills");
      if (name === "desktop") {
        await page.addStyleTag({ content: ".ks-workspace { --ds-studio-assembly-exit-duration:840ms; --ds-studio-assembly-enter-duration:1560ms; }" });
        await nav("dashboard"); await nav("projects");
      }
      const video = page.video(); await context.close();
      await video.saveAs(path.join(out, `${name}-light-dark.webm`)); await video.delete();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
