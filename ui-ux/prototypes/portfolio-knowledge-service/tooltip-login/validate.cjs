const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = path.join(__dirname, "evidence"); fs.mkdirSync(out, { recursive: true });
const checks = [], errors = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); };
const toggle = page => page.locator(".ks-collapse");
const tip = page => page.locator(".ks-sidebar-heading [data-variant='informative']");
const surface = page => tip(page).locator(".ds-tooltip-surface");
// O acionador fica inerte e fora da árvore acessível enquanto o dialog está aberto.
const login = page => page.locator("[data-session-login]");
const waitTip = page => surface(page).evaluate(e => new Promise(resolve => { function frame() { const s = getComputedStyle(e); if (s.opacity === "1" && s.visibility === "visible") resolve(); else requestAnimationFrame(frame); } frame(); }));
const sidebarIdle = page => page.locator(".ks-workspace").evaluate(async e => { getComputedStyle(e).gridTemplateColumns; await Promise.all(e.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {}))); });
async function hide(page) { await page.mouse.move(950, 220); await page.waitForTimeout(150); }
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => localStorage.setItem("portfolio-platform-theme", "light"));
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.stack));
    await page.goto("http://localhost:3000/portfolio-knowledge-service"); await toggle(page).waitFor();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => { localStorage.setItem("portfolio-platform-theme", theme); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: theme })); }, theme);
      await page.setViewportSize({ width: 1440, height: 1000 }); await hide(page); await toggle(page).hover(); await waitTip(page);
      check(`${theme}: tooltip acima e alinhado ao início`, await tip(page).evaluate(e => { const b = e.parentElement.querySelector("button").getBoundingClientRect(), r = e.getBoundingClientRect(); return e.dataset.side === "top" && r.bottom <= b.top + 1 && Math.abs(r.left - b.left) < 1; }));
      check(`${theme}: superfície neutra, borda e ícone da marca`, await surface(page).evaluate(e => { const s = getComputedStyle(e), icon = e.querySelector("svg"); return s.backgroundColor === getComputedStyle(document.querySelector(".ks-workspace")).backgroundColor && parseFloat(s.borderTopWidth) > 0 && getComputedStyle(icon).color !== s.color && getComputedStyle(e, "::after").content !== "none"; }));
      check(`${theme}: descrição aponta ao tooltip`, await toggle(page).getAttribute("aria-describedby") === await tip(page).getAttribute("id"));
      check(`${theme}: transição de entrada/saída usa tokens`, await surface(page).evaluate(e => getComputedStyle(e).transitionDuration.includes("0.12s")));
      await page.screenshot({ path: path.join(out, `tooltip-${theme}-expanded.png`) });
      const bounds = await surface(page).boundingBox(); await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2); await page.waitForTimeout(100);
      check(`${theme}: superfície permanece hoverable`, await tip(page).getAttribute("aria-hidden") === null);
      await hide(page); await page.waitForTimeout(150);
      check(`${theme}: saída termina sem nó acessível residual`, await tip(page).getAttribute("aria-hidden") === "true" && await surface(page).evaluate(e => getComputedStyle(e).visibility === "hidden"));
      await toggle(page).hover(); await waitTip(page); await toggle(page).click();
      check(`${theme}: clique oculta imediatamente`, await tip(page).getAttribute("aria-hidden") === "true" && await surface(page).evaluate(e => getComputedStyle(e).opacity === "0"));
      await sidebarIdle(page); await page.waitForTimeout(150);
      check(`${theme}: foco por clique não fixa ou reabre a dica`, await toggle(page).evaluate(e => e === document.activeElement) && await tip(page).getAttribute("aria-hidden") === "true");
      await hide(page); await toggle(page).hover(); await waitTip(page);
      check(`${theme}: novo hover usa estado atualizado`, (await tip(page).innerText()).includes("Expandir"));
      await page.screenshot({ path: path.join(out, `tooltip-${theme}-collapsed.png`) });
      for (let i = 0; i < 4; i++) { await toggle(page).click({ force: true }); await page.waitForTimeout(30); } await sidebarIdle(page);
      check(`${theme}: cliques consecutivos não reabrem tooltip`, await tip(page).getAttribute("aria-hidden") === "true");
      await hide(page); await login(page).focus(); await page.keyboard.press("Tab"); await waitTip(page);
      check(`${theme}: teclado mostra dica e foco visível`, await toggle(page).evaluate(e => e === document.activeElement && e.matches(":focus-visible") && getComputedStyle(e).outlineStyle !== "none"));
      await page.keyboard.press("Escape"); check(`${theme}: Escape dispensa sem retirar foco`, await tip(page).getAttribute("aria-hidden") === "true" && await toggle(page).evaluate(e => e === document.activeElement));
      await page.keyboard.press("Enter"); await sidebarIdle(page); check(`${theme}: ativação por teclado não deixa dica presa`, await tip(page).getAttribute("aria-hidden") === "true");
      await hide(page); await toggle(page).evaluate(e => e.blur());
      const root = toggle(page).locator("..");
      await root.evaluate(e => { e.dataset.savedStyle = e.style.cssText; e.style.cssText = "position:fixed;left:auto;right:8px;top:60px;"; });
      await toggle(page).hover(); await waitTip(page);
      check(`${theme}: ajuste horizontal ao viewport`, await tip(page).evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }));
      await hide(page); await root.evaluate(e => { e.style.top = "8px"; }); await toggle(page).hover(); await waitTip(page);
      check(`${theme}: fallback abaixo quando não cabe acima`, await tip(page).getAttribute("data-side") === "bottom");
      await hide(page); await root.evaluate(e => { e.style.cssText = e.dataset.savedStyle; delete e.dataset.savedStyle; });
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        check(`${theme}/${width}: botão pill e ícone decorativo`, await login(page).evaluate(e => parseFloat(getComputedStyle(e).borderRadius) > e.offsetHeight / 2 && !!e.querySelector("svg[aria-hidden='true']")));
        await login(page).hover();
        await login(page).evaluate(e => { window.loginFrames = []; window.loginStart = performance.now(); const arrow = e.querySelector("[data-login-arrow]"); const observer = new MutationObserver(() => window.loginFrames.push({ time: performance.now() - window.loginStart, transform: arrow.getAttribute("transform"), opacity: getComputedStyle(arrow).opacity, dialogOpen: !!document.querySelector("dialog[open]") })); observer.observe(arrow, { attributes: true }); window.loginObserver = observer; });
        await login(page).click(); await page.locator("dialog[open]").waitFor(); await page.waitForTimeout(330);
        check(`${theme}/${width}: modal abre junto ao movimento do ícone`, await page.evaluate(() => window.loginFrames.some(s => s.dialogOpen && s.opacity !== "1")));
        check(`${theme}/${width}: cleanup do SVG`, await login(page).locator("[data-login-arrow]").evaluate(e => !e.style.transform && !e.style.opacity && !e.getAttribute("transform")));
        await page.evaluate(() => window.loginObserver.disconnect());
        await page.keyboard.press("Escape");
        check(`${theme}/${width}: fechamento restaura foco no Login`, await login(page).evaluate(e => e === document.activeElement));
        await hide(page); if (width !== 320) await page.screenshot({ path: path.join(out, `login-${theme}-${width}.png`) });
        check(`${theme}/${width}: sem rolagem horizontal`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await login(page).focus(); await page.keyboard.press("Enter"); await page.locator("dialog[open]").waitFor();
        check(`${theme}/${width}: teclado abre sem movimento decorativo`, await login(page).locator("[data-login-arrow]").evaluate(e => !e.style.transform && !e.style.opacity)); await page.keyboard.press("Escape");
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await login(page).dblclick({ force: true }); await page.locator("dialog[open]").waitFor();
    check("Cliques consecutivos no Login mantêm um único modal", await page.locator("dialog[open]").count() === 1); await page.keyboard.press("Escape");
    for (const mode of ["system", "manual"]) {
      if (mode === "system") await page.emulateMedia({ reducedMotion: "reduce" });
      else { await page.emulateMedia({ reducedMotion: "no-preference" }); await page.evaluate(() => { localStorage.setItem("portfolio-platform-reduced-motion", "true"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: "true" })); }); }
      await hide(page); await toggle(page).hover(); await waitTip(page);
      check(`${mode}: dica sem animação`, await surface(page).evaluate(e => getComputedStyle(e).transitionDuration.split(",").every(v => parseFloat(v) === 0)));
      await login(page).click(); await page.locator("dialog[open]").waitFor();
      check(`${mode}: Login e modal sem tween`, await login(page).locator("[data-login-arrow]").evaluate(e => !e.style.transform && !e.style.opacity) && await page.locator("dialog").evaluate(e => !e.style.transform && !e.style.opacity)); await page.keyboard.press("Escape");
    }
    await page.evaluate(() => { localStorage.removeItem("portfolio-platform-reduced-motion"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: null })); });
    const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await touchContext.addInitScript(() => localStorage.setItem("portfolio-platform-theme", "dark"));
    const touchPage = await touchContext.newPage(); touchPage.on("pageerror", e => errors.push(e.stack)); await touchPage.goto("http://localhost:3000/portfolio-knowledge-service"); await login(touchPage).waitFor();
    check("Touch: sem hover persistente no ícone", await touchPage.evaluate(() => !matchMedia("(hover: hover)").matches));
    await login(touchPage).tap(); await touchPage.locator("dialog[open]").waitFor();
    check("Touch: Login abre o modal existente", await touchPage.getByRole("dialog", { name: "Acesso administrativo" }).count() === 1);
    await touchPage.getByRole("button", { name: "Fechar: Acesso administrativo", exact: true }).tap(); await touchPage.locator("dialog").waitFor({ state: "detached" }); await touchPage.screenshot({ path: path.join(out, "login-dark-touch.png") }); await touchContext.close();
    await page.goto("http://localhost:3000/mcp-portfolio-server");
    await page.getByRole("button", { name: "JSON Schema", exact: true }).click();
    const copy = page.locator("[data-console-copy]").first(); await copy.hover();
    check("MCP: tooltip padrão preserva aparência original", await copy.locator("..").locator("[role='tooltip']").getAttribute("data-variant") === "default" && await copy.locator("..").locator(".ds-tooltip-surface").count() === 0);
    await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async value => { window.demoCopied = value; } } }); });
    await copy.click(); await page.waitForFunction(() => document.querySelector("[data-console-copy]").dataset.consoleCopy === "success");
    check("MCP: clique mantém feedback do tooltip padrão", (await copy.locator("..").getByRole("tooltip").innerText()) === await copy.getAttribute("aria-label"));
    await page.keyboard.press("Escape"); check("MCP: Escape preservado", await copy.locator("..").getByRole("tooltip").count() === 0);
    check("Sem erros JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(out, "validation.json"), JSON.stringify({ checks, errors, result: "passed" }, null, 2)); console.log(JSON.stringify({ passed: checks.length, errors })); await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
