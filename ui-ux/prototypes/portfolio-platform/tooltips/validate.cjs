const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = path.join(__dirname, "evidence"); fs.mkdirSync(out, { recursive: true });
const checks = [], errors = [], contrasts = [];
const check = (name, condition) => { assert.ok(condition, name); checks.push(name); };
const tip = page => page.getByRole("tooltip");
async function settled(page) { await page.waitForFunction(() => { const t = document.querySelector("[role='tooltip']"); return t && !t.hasAttribute("aria-hidden") && getComputedStyle(t.firstElementChild).opacity === "1"; }); }
async function show(page, button) {
  const kind = await button.evaluate(b => b.closest("[data-appearance-preferences]") ? "[data-appearance-preferences]" : b.closest("[data-responsive-navigation]") ? "[data-responsive-navigation]" : null);
  if (kind) {
    await button.hover(); await page.locator(`${kind}[data-expanding-motion='ready']`).waitFor(); await page.waitForTimeout(200);
    await page.evaluate(async () => { await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished)); });
  }
  const viewport = page.viewportSize(); await page.mouse.move(viewport.width - 8, viewport.height - 8); await page.waitForTimeout(150); await button.hover(); await settled(page);
}
async function hide(page) { await page.keyboard.press("Escape"); await page.waitForFunction(() => !document.querySelector("[role='tooltip']")); }
async function sidebarIdle(page) { await page.locator(".ks-workspace").evaluate(async e => { getComputedStyle(e).gridTemplateColumns; await Promise.all(e.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {}))); }); }
const rgb = color => (color.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
function contrast(a, b) { const lum = value => rgb(value).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
async function inspect(page, button, label, native = true) {
  console.log(label);
  if (/^(light|dark)\//.test(label)) check(`${label}: tema efetivo corresponde ao cenário`, await page.locator("html").getAttribute("data-theme") === label.split("/")[0]);
  await show(page, button);
  const data = await tip(page).evaluate(t => { const s = t.firstElementChild, st = getComputedStyle(s), r = s.getBoundingClientRect(); return { host: t.parentElement.hasAttribute("data-overlay-host"), layer: typeof t.showPopover === "function" ? t.matches(":popover-open") : false, fg: st.color, bg: st.backgroundColor, icon: getComputedStyle(s.querySelector("svg")).color, opacity: st.opacity, primary: getComputedStyle(t).getPropertyValue("--ds-primary").trim(), font: st.fontFamily, id: t.id, side: t.dataset.side, module: t.dataset.module, hit: t.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)), controls: t.querySelectorAll("button,a,input,[tabindex]").length, border: parseFloat(st.borderTopWidth), arrow: getComputedStyle(s, "::after").content, rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom } }; });
  check(`${label}: Portal na camada compartilhada`, data.host);
  check(`${label}: top layer ou fallback esperado`, data.layer === native);
  check(`${label}: superfície sólida, borda e seta`, data.opacity === "1" && data.border > 0 && data.arrow !== "none" && !data.bg.includes("rgba") && data.bg !== data.icon);
  const ratio = contrast(data.fg, data.bg); contrasts.push({ label, ratio, fg: data.fg, bg: data.bg }); check(`${label}: contraste mínimo 4,5:1`, ratio >= 4.5);
  check(`${label}: hit testing acima do conteúdo`, data.hit);
  check(`${label}: escopo de marca preservado`, data.primary === await button.evaluate(b => getComputedStyle(b).getPropertyValue("--ds-primary").trim()));
  check(`${label}: nome acessível e descrição válidos`, await button.getAttribute("aria-describedby") === data.id && !!await button.getAttribute("aria-label"));
  check(`${label}: não captura foco nem contém controles`, data.controls === 0);
  return data;
}
async function app(page, route) { await page.goto(`http://localhost:3000${route}`); await page.locator("#main-content").waitFor(); await page.waitForTimeout(900); }
async function theme(page, value) { await page.evaluate(value => { localStorage.setItem("portfolio-platform-theme", value); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: value })); }, value); }
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => { if (!localStorage.getItem("portfolio-platform-theme")) localStorage.setItem("portfolio-platform-theme", "light"); });
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.stack));
    for (const mode of ["light", "dark"]) {
      await app(page, "/"); await theme(page, mode);
      const prefs = page.locator("[data-appearance-preferences] button").first();
      await inspect(page, prefs, `${mode}/Home preferências`); await page.screenshot({ path: path.join(out, `home-${mode}.png`) });
      await prefs.click(); check(`${mode}: preferências abrem e tooltip fecha`, await page.locator("[data-appearance-preferences] [role='dialog']").getAttribute("aria-hidden") === "false" && await tip(page).count() === 0); await page.keyboard.press("Escape");
      await app(page, "/portfolio-knowledge-service"); const toggle = page.locator(".ks-collapse"); await toggle.waitFor();
      let data = await inspect(page, toggle, `${mode}/Studio toggle`);
      const b = await toggle.boundingBox(); check(`${mode}: acima e alinhado ao início`, data.side === "top" && Math.abs(data.rect.left - b.x) < 1 && data.rect.bottom < b.y);
      await page.screenshot({ path: path.join(out, `studio-${mode}-top.png`) });
      // Reproduz o problema original sem alterar componentes de produção.
      await hide(page); await page.locator(".ks-sidebar").evaluate(e => { e.dataset.beforeStyle = e.style.cssText; e.style.opacity = ".3"; e.style.transform = "translateZ(0)"; e.style.overflow = "hidden"; });
      await inspect(page, toggle, `${mode}/ancestral com opacity e recorte`);
      await page.evaluate(() => { const t = document.querySelector("[role='tooltip']"), r = t.firstElementChild.getBoundingClientRect(), cover = document.createElement("div"); cover.id = "tooltip-cover"; cover.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:999999;background:var(--ds-foreground)`; document.body.append(cover); });
      check(`${mode}: tooltip prevalece sobre stacking context alto`, await tip(page).evaluate(t => { const r = t.firstElementChild.getBoundingClientRect(); return t.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }));
      await page.screenshot({ path: path.join(out, `stacking-${mode}.png`) }); await hide(page);
      await page.evaluate(() => document.querySelector("#tooltip-cover").remove()); await page.locator(".ks-sidebar").evaluate(e => { e.style.cssText = e.dataset.beforeStyle; delete e.dataset.beforeStyle; });
      await show(page, toggle); const r = await tip(page).boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(60);
      check(`${mode}: superfície hoverable por ponte de ponteiro`, await tip(page).count() === 1);
      await page.mouse.move(800, 180); await page.waitForFunction(() => !document.querySelector("[role='tooltip']")); check(`${mode}: saída remove conteúdo e associação`, await toggle.getAttribute("aria-describedby") === null);
      await show(page, toggle); await page.mouse.move(800, 180); await page.waitForTimeout(25); await toggle.hover(); await settled(page);
      check(`${mode}: reversão antes do fim da saída`, await tip(page).count() === 1);
      await toggle.click(); await page.waitForTimeout(300); check(`${mode}: clique não fixa dica no foco`, await tip(page).count() === 0 && await toggle.evaluate(e => e === document.activeElement));
      const projects = page.locator(".ks-sidebar [data-studio-area='projects']"); data = await inspect(page, projects, `${mode}/rail Studio`);
      check(`${mode}: preferência lateral direita`, data.side === "right"); await page.screenshot({ path: path.join(out, `rail-${mode}.png`) });
      await projects.click(); await page.waitForFunction(() => document.querySelector(".ks-assembly").dataset.assemblyState === "idle"); check(`${mode}: navegação e descarte preservados`, await tip(page).count() === 0 && await page.locator("#ks-area-title").innerText() === "Projetos");
      await page.locator("[data-session-login]").focus(); await page.keyboard.press("Tab"); await settled(page);
      check(`${mode}: teclado, foco visível e descrição`, await toggle.evaluate(e => e === document.activeElement && e.matches(":focus-visible")));
      await hide(page); check(`${mode}: Escape não retira foco`, await toggle.evaluate(e => e === document.activeElement));
      // Dialog nativo real, com o mesmo componente e overflow proposital.
      await page.evaluate(() => { const trigger = document.querySelector(".ks-collapse").parentElement; window.dialogFixture = { trigger, parent: trigger.parentElement, next: trigger.nextSibling }; const d = document.createElement("dialog"); d.id = "tooltip-native-dialog"; d.dataset.module = "knowledge-studio"; d.style.cssText = "width:240px;padding:16px;overflow:hidden"; document.body.append(d); d.append(trigger); d.showModal(); });
      await inspect(page, toggle, `${mode}/dialog nativo`);
      check(`${mode}: Portal dentro do dialog e acima de seu recorte`, await tip(page).evaluate(t => { const d = t.closest("dialog"), r = t.firstElementChild.getBoundingClientRect(); return d?.id === "tooltip-native-dialog" && r.bottom > d.getBoundingClientRect().bottom; }));
      await page.screenshot({ path: path.join(out, `dialog-${mode}.png`) }); await page.keyboard.press("Escape"); check(`${mode}: Escape fecha dica antes do dialog`, await page.locator("#tooltip-native-dialog").evaluate(d => d.open));
      await page.evaluate(() => { const f = window.dialogFixture; f.parent.insertBefore(f.trigger, f.next); document.querySelector("#tooltip-native-dialog").remove(); delete window.dialogFixture; });
      await show(page, toggle); await page.evaluate(() => document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark"); await page.waitForTimeout(100);
      check(`${mode}: Portal acompanha troca de tokens em tempo real`, await tip(page).evaluate(t => getComputedStyle(t).getPropertyValue("--ds-surface").trim() === getComputedStyle(document.querySelector(".ks-collapse")).getPropertyValue("--ds-surface").trim())); await hide(page); await theme(page, mode);
      await show(page, toggle); await page.evaluate(() => document.documentElement.style.fontSize = "200%"); await sidebarIdle(page); await show(page, toggle);
      check(`${mode}: zoom de texto mantém viewport`, await tip(page).evaluate(t => { const r = t.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; })); await hide(page); await page.evaluate(() => document.documentElement.style.removeProperty("font-size")); await sidebarIdle(page);
      // Posiciona a âncora em um limite para exercitar flip e clamp.
      const trigger = toggle.locator(".."); await trigger.evaluate(e => { e.dataset.beforeStyle = e.style.cssText; e.style.cssText = "position:fixed;top:8px;right:8px;left:auto"; }); await show(page, toggle);
      check(`${mode}: flip e clamp na borda`, await tip(page).evaluate(t => { const r = t.getBoundingClientRect(); return t.dataset.side !== "top" && r.right <= innerWidth && r.left >= 0; })); await hide(page); await trigger.evaluate(e => { e.style.cssText = e.dataset.beforeStyle; delete e.dataset.beforeStyle; });
      await app(page, "/mcp-portfolio-server"); await page.getByRole("button", { name: "JSON Schema", exact: true }).click(); const copy = page.locator("[data-console-copy]").first();
      await inspect(page, copy, `${mode}/MCP cópia`); await page.screenshot({ path: path.join(out, `mcp-${mode}.png`) });
      await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.copiedFixture = text; } } }));
      await copy.click(); await page.waitForFunction(() => document.querySelector("[data-console-copy]").dataset.consoleCopy === "success");
      check(`${mode}: cópia JSON e feedback sem tooltip preso`, await tip(page).count() === 0 && await page.evaluate(() => !!JSON.parse(window.copiedFixture)) && /copiad/i.test(await copy.getAttribute("aria-label")));
      await app(page, "/portfolio-ai"); await page.getByRole("textbox", { name: "Sua pergunta", exact: true }).fill("Quais são as principais competências técnicas de Pedro Santos?"); await page.getByRole("button", { name: "Enviar pergunta", exact: true }).click();
      const responseCopy = page.locator("[data-copy-state]"); await responseCopy.waitFor(); await page.waitForTimeout(600);
      await inspect(page, responseCopy, `${mode}/Portfolio AI cópia`); await page.screenshot({ path: path.join(out, `ai-${mode}.png`) });
      await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.copiedFixture = text; } } })); await responseCopy.click(); await page.waitForFunction(() => document.querySelector("[data-copy-state]").dataset.copyState === "success");
      check(`${mode}: resposta integral continua copiável`, await page.evaluate(() => window.copiedFixture.length > 200) && /copiad/i.test(await responseCopy.getAttribute("aria-label")) && await tip(page).count() === 0);
      for (const width of [768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 }); await app(page, "/");
        const menu = page.getByRole("button", { name: /navegação principal$/ });
        await inspect(page, menu, `${mode}/${width} menu`); await menu.click();
        check(`${mode}/${width}: menu preservado e dica dispensada`, await menu.getAttribute("aria-expanded") === "true" && await tip(page).count() === 0); await page.keyboard.press("Escape");
        const preferences = page.locator("[data-appearance-preferences] button").first(); await inspect(page, preferences, `${mode}/${width} preferências`);
        check(`${mode}/${width}: sem overflow documental`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await page.screenshot({ path: path.join(out, `home-${mode}-${width}.png`) }); await hide(page);
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    await app(page, "/portfolio-knowledge-service"); const toggle = page.locator(".ks-collapse");
    await toggle.focus(); await settled(page); await page.evaluate(() => scrollTo(0, 150)); await page.waitForTimeout(80);
    check("Scroll reposiciona sem perder associação", await tip(page).evaluate(t => { const r = t.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }) && !!await toggle.getAttribute("aria-describedby")); await hide(page);
    await page.evaluate(() => scrollTo(0, 0)); await show(page, toggle);
    await page.locator(".ks-sidebar").evaluate(e => e.style.transform = "translateX(10px)"); await page.waitForTimeout(60); check("Layout shift descarta imediatamente", await tip(page).count() === 0); await page.locator(".ks-sidebar").evaluate(e => e.style.removeProperty("transform"));
    for (const mode of ["system", "manual"]) {
      if (mode === "system") await page.emulateMedia({ reducedMotion: "reduce" });
      else { await page.emulateMedia({ reducedMotion: "no-preference" }); await page.evaluate(() => { localStorage.setItem("portfolio-platform-reduced-motion", "true"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: "true" })); }); }
      await show(page, toggle); check(`${mode}: movimento reduzido finaliza sem tween`, await tip(page).evaluate(t => getComputedStyle(t.firstElementChild).opacity === "1" && getComputedStyle(t.firstElementChild).transform === "matrix(1, 0, 0, 1, 0, 0)")); await hide(page);
    }
    const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const mobile = await touch.newPage(); mobile.on("pageerror", e => errors.push(e.stack)); await app(mobile, "/"); const mobilePrefs = mobile.locator("[data-appearance-preferences] button").first(); await mobilePrefs.tap(); check("Touch não deixa tooltip preso", await tip(mobile).count() === 0); await touch.close();
    const fallback = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); await fallback.addInitScript(() => Object.defineProperty(HTMLElement.prototype, "showPopover", { configurable: true, value: undefined })); const legacy = await fallback.newPage(); legacy.on("pageerror", e => errors.push(e.stack)); await app(legacy, "/portfolio-knowledge-service"); await inspect(legacy, legacy.locator(".ks-collapse"), "Fallback sem Popover", false); await hide(legacy); check("Fallback limpa a superfície", await legacy.locator("[role='tooltip']").count() === 0); await fallback.close();
    check("Sem dicas nativas restantes", await page.locator("button[title],a[title],span[title]").count() === 0);
    check("Sem erros JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(out, "validation.json"), JSON.stringify({ checks, contrasts, errors, result: "passed" }, null, 2)); console.log(JSON.stringify({ passed: checks.length, errors, minContrast: Math.min(...contrasts.map(v => v.ratio)) })); await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
