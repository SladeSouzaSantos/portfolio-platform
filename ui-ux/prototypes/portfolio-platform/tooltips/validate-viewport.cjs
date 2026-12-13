const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = path.join(__dirname, "evidence"), checks = [], errors = [], contrastResults = [];
const check = (label, value) => { assert.ok(value, label); checks.push(label); };
const tooltip = page => page.getByRole("tooltip");
async function open(page, button) { const v = page.viewportSize(); await page.mouse.move(v.width - 8, v.height - 8); await page.waitForTimeout(160); await button.hover(); await page.waitForFunction(() => { const t = document.querySelector("[role=tooltip]"); return t && !t.hasAttribute("aria-hidden") && getComputedStyle(t.firstElementChild).opacity === "1"; }); }
async function route(page, value) { await page.goto(`http://localhost:3000${value}`); await page.waitForTimeout(1100); }
async function theme(page, value) { await page.evaluate(value => { localStorage.setItem("portfolio-platform-theme", value); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: value })); }, value); }
async function iconContrast(page, label) {
  const colors = await tooltip(page).evaluate(t => { const s = t.firstElementChild; return { icon: getComputedStyle(s.querySelector("svg")).color, surface: getComputedStyle(s).backgroundColor }; });
  const luminance = value => value.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const a = luminance(colors.icon), b = luminance(colors.surface), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  contrastResults.push({ label, ratio, ...colors }); check(`${label}: ícone com contraste mínimo 3:1`, ratio >= 3);
}
(async () => {
  fs.mkdirSync(out, { recursive: true }); const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const desktop = await browser.newContext({ viewport: { width: 1440, height: 960 }, recordVideo: { dir: out, size: { width: 1440, height: 960 } } });
    const page = await desktop.newPage(); page.on("pageerror", e => errors.push(e.stack));
    for (const mode of ["light", "dark"]) {
      await route(page, "/portfolio-knowledge-service"); await theme(page, mode); const collapse = page.locator(".ks-collapse"); await open(page, collapse); await iconContrast(page, `${mode}/esmeralda`); await page.waitForTimeout(400);
      await collapse.click(); await page.waitForTimeout(260); check(`${mode}: clique encerra dica sem remover foco`, await tooltip(page).count() === 0 && await collapse.evaluate(e => e === document.activeElement));
      await open(page, collapse); check(`${mode}: novo hover usa rótulo atualizado`, await tooltip(page).innerText() === await collapse.getAttribute("aria-label"));
      const projects = page.locator(".ks-sidebar [data-studio-area='projects']"); await open(page, projects); await page.waitForTimeout(400); await projects.click(); await page.waitForFunction(() => document.querySelector(".ks-assembly").dataset.assemblyState === "idle"); check(`${mode}: montagem encerra dicas`, await tooltip(page).count() === 0);
      // Dois dialogs em ordem DOM inversa à ordem de abertura: o foco identifica o modal efetivamente ativo.
      await page.evaluate(() => { const trigger = document.querySelector(".ks-collapse").parentElement; window.fixture = { trigger, parent: trigger.parentElement, next: trigger.nextSibling }; const top = document.createElement("dialog"), bottom = document.createElement("dialog"); top.id = "tooltip-top-dialog"; bottom.id = "tooltip-bottom-dialog"; bottom.innerHTML = "<button>Dialog inferior</button>"; top.style.cssText = "width:240px;padding:16px"; document.body.append(top, bottom); bottom.showModal(); top.append(trigger); top.showModal(); });
      await open(page, collapse); check(`${mode}: dois dialogs respeitam o modal superior`, await tooltip(page).evaluate(t => t.closest("dialog")?.id === "tooltip-top-dialog")); await page.keyboard.press("Escape");
      await page.evaluate(() => { const f = window.fixture; f.parent.insertBefore(f.trigger, f.next); document.querySelector("#tooltip-top-dialog").remove(); document.querySelector("#tooltip-bottom-dialog").remove(); delete window.fixture; });
    }
    const desktopVideo = page.video(); await desktop.close(); await desktopVideo.saveAs(path.join(out, "tooltips-desktop.webm")); await desktopVideo.delete();
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: out, size: { width: 390, height: 844 } } });
    const compact = await mobile.newPage(); compact.on("pageerror", e => errors.push(e.stack));
    for (const mode of ["light", "dark"]) {
      await route(compact, "/mcp-portfolio-server"); await theme(compact, mode); await compact.locator(".mcp-mobile-areas > button").click(); await compact.getByRole("button", { name: "Explorador de ferramentas", exact: true }).click(); await compact.waitForFunction(() => document.querySelector("[data-pixel-state]").dataset.pixelState === "idle");
      const selector = compact.getByRole("button", { name: "Selecionar ferramenta", exact: true }); await open(compact, selector); await iconContrast(compact, `${mode}/ciano`); check(`${mode}: dica compacta cabe no viewport`, await tooltip(compact).evaluate(t => { const r = t.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })); await compact.screenshot({ path: path.join(out, `mcp-${mode}-390.png`) }); await compact.waitForTimeout(400);
      await selector.click(); check(`${mode}: catálogo abre e dispensa dica`, await selector.getAttribute("aria-expanded") === "true" && await tooltip(compact).count() === 0); await selector.click();
      await compact.setViewportSize({ width: 768, height: 960 }); await compact.waitForTimeout(350); await selector.hover(); await compact.waitForTimeout(180); check(`${mode}: rótulo textual no tablet dispensa dica redundante`, await tooltip(compact).count() === 0); await compact.setViewportSize({ width: 390, height: 844 });
      await route(compact, "/"); const menu = compact.getByRole("button", { name: /navegação principal$/ }); await menu.hover(); await compact.waitForTimeout(600); await open(compact, menu); await iconContrast(compact, `${mode}/neutro`); await compact.keyboard.press("Escape");
      const cdp = await mobile.newCDPSession(compact); await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 2 }); await compact.waitForTimeout(150); await compact.keyboard.press("Tab"); await menu.focus();
      await compact.waitForFunction(() => !!document.querySelector("[role=tooltip]"));
      check(`${mode}: zoom visual 200% usa limites reais`, await tooltip(compact).evaluate(t => { const r = t.getBoundingClientRect(), v = visualViewport; return v.scale >= 1.9 && r.left >= v.offsetLeft && r.right <= v.offsetLeft + v.width + 1 && r.top >= v.offsetTop && r.bottom <= v.offsetTop + v.height + 1; }));
      await compact.screenshot({ path: path.join(out, `zoom-${mode}-200.png`) }); await compact.keyboard.press("Escape"); await cdp.send("Emulation.setPageScaleFactor", { pageScaleFactor: 1 }); await cdp.detach();
    }
    const mobileVideo = compact.video(); await mobile.close(); await mobileVideo.saveAs(path.join(out, "tooltips-mobile.webm")); await mobileVideo.delete();
    check("Sem erros JavaScript nas verificações complementares", errors.length === 0);
    fs.writeFileSync(path.join(out, "viewport-validation.json"), JSON.stringify({ result: "passed", checks, contrastResults, errors }, null, 2)); console.log(JSON.stringify({ passed: checks.length, minIconContrast: Math.min(...contrastResults.map(v => v.ratio)), errors }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
