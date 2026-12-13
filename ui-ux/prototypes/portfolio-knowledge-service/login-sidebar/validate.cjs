const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = path.join(__dirname, "evidence"); fs.mkdirSync(out, { recursive: true });
const checks = [], errors = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); };
const login = page => page.getByRole("button", { name: "Login", exact: true });
const close = page => page.getByRole("button", { name: "Fechar: Acesso administrativo", exact: true });
const collapsed = page => page.locator(".ks-sidebar").getAttribute("data-collapsed");
const settle = page => page.waitForFunction(() => !document.querySelector(".ds-access-dialog[data-dialog-state='closing']") && document.querySelector(".ks-assembly")?.dataset.assemblyState === "idle");
async function open(page) { await login(page).click(); await page.locator("dialog[open]").waitFor(); await page.waitForTimeout(230); }
async function sampleSidebar(page) {
  await page.evaluate(() => {
    window.sidebarSamples = []; window.sidebarSampling = true;
    function frame() { const s = document.querySelector(".ks-sidebar"), b = s.querySelector("[data-studio-area='projects']"), l = b.querySelector(".ks-nav-label"); window.sidebarSamples.push({ time: performance.now(), width: s.getBoundingClientRect().width, top: b.getBoundingClientRect().top, opacity: +getComputedStyle(l).opacity, overflow: document.documentElement.scrollWidth > innerWidth + 1 }); if (window.sidebarSampling) requestAnimationFrame(frame); } requestAnimationFrame(frame);
  });
  await page.locator(".ks-collapse").click();
  await page.locator(".ks-workspace").evaluate(async e => { getComputedStyle(e).gridTemplateColumns; await Promise.all(e.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {}))); });
  return page.evaluate(() => { window.sidebarSampling = false; return window.sidebarSamples; });
}
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => localStorage.setItem("portfolio-platform-theme", "light"));
    const page = await context.newPage(); page.on("pageerror", e => errors.push(e.stack));
    await page.goto("http://localhost:3000/portfolio-knowledge-service"); await page.locator(".ks-shell").waitFor();
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => { localStorage.setItem("portfolio-platform-theme", theme); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: theme })); }, theme);
      await page.setViewportSize({ width: 1440, height: 1000 });
      if (await collapsed(page) === "true") { await page.locator(".ks-collapse").click(); await page.waitForTimeout(320); }
      const exit = await sampleSidebar(page);
      fs.writeFileSync(path.join(out, `sidebar-${theme}-exit.json`), JSON.stringify({ exit, info: await page.locator(".ks-workspace").evaluate(e => ({ duration: getComputedStyle(e).transitionDuration, reduced: document.documentElement.dataset.reducedMotion, columns: getComputedStyle(e).gridTemplateColumns, instant: e.querySelector(".ks-sidebar").dataset.sidebarInstant })) }, null, 2));
      check(`${theme}: largura interpola na retração`, exit.some(s => s.width > 70 && s.width < 230));
      check(`${theme}: labels saem progressivamente`, exit.some(s => s.opacity > 0 && s.opacity < 1));
      check(`${theme}: ícones não saltam verticalmente`, Math.max(...exit.map(s => s.top)) - Math.min(...exit.map(s => s.top)) < 1);
      check(`${theme}: sem overflow nos frames`, exit.every(s => !s.overflow));
      check(`${theme}: rail compacto e ícones centrados`, await page.locator(".ks-sidebar").evaluate(s => { const r = s.getBoundingClientRect(); return Math.abs(r.width - 64) < 2 && [...s.querySelectorAll(".ks-nav-item > svg")].every(icon => { const b = icon.getBoundingClientRect(); return Math.abs(b.x + b.width / 2 - r.x - r.width / 2) < 3; }); }));
      check(`${theme}: nomes acessíveis preservados e labels ocultos`, await page.locator(".ks-sidebar").getByRole("button", { name: "Experiências profissionais", exact: true }).count() === 1 && await page.locator(".ks-nav-label").first().evaluate(e => getComputedStyle(e).visibility === "hidden"));
      check(`${theme}: indicador acompanha o botão ativo`, await page.evaluate(() => { const a = document.querySelector(".ks-nav-item[data-selected='true']").getBoundingClientRect(), p = document.querySelector("[data-studio-indicator]").getBoundingClientRect(); return Math.abs(a.x - p.x) < 1 && Math.abs(a.y - p.y) < 1 && Math.abs(a.width - p.width) < 1; }));
      await page.mouse.move(900, 300); await page.screenshot({ path: path.join(out, `sidebar-${theme}-collapsed.png`) });
      await page.locator(".ks-sidebar").getByRole("button", { name: "Projetos", exact: true }).click(); await settle(page);
      await page.locator(".ks-sidebar").getByRole("button", { name: "Experiências profissionais", exact: true }).click(); await settle(page);
      check(`${theme}: dicas laterais não bloqueiam itens adjacentes`, await page.locator("#ks-area-title").innerText() === "Experiências profissionais");
      await page.locator(".ks-sidebar").getByRole("button", { name: "Dashboard", exact: true }).click(); await settle(page);
      const enter = await sampleSidebar(page);
      check(`${theme}: expansão revela labels progressivamente`, enter.some(s => s.opacity > 0 && s.opacity < 1));
      check(`${theme}: expansão conclui sem resíduos`, await collapsed(page) === "false" && await page.locator(".ks-nav-label").first().evaluate(e => getComputedStyle(e).opacity === "1" && !e.style.transform));
      fs.writeFileSync(path.join(out, `sidebar-${theme}-samples.json`), JSON.stringify({ exit, enter }, null, 2));
      for (let i = 0; i < 4; i++) { await page.locator(".ks-collapse").click({ force: true }); await page.waitForTimeout(35); } await page.waitForTimeout(350);
      check(`${theme}: reversões rápidas preservam estado final`, await collapsed(page) === "false" && await page.locator(".ks-collapse").getAttribute("aria-expanded") === "true");
      await page.locator(".ks-collapse").focus(); await page.keyboard.press("Enter");
      check(`${theme}: teclado altera largura imediatamente`, await page.locator(".ks-sidebar").evaluate(e => e.getBoundingClientRect().width < 66 && e.dataset.sidebarInstant === "true"));
      await page.keyboard.press("Space");
      check(`${theme}: toggle mantém foco visível`, await page.locator(".ks-collapse").evaluate(e => e === document.activeElement && getComputedStyle(e).outlineStyle !== "none"));
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 }); await open(page);
        const label = `${theme}/${width}`;
        check(`${label}: fechar por ícone com nome descritivo`, await close(page).evaluate(e => e.textContent.trim() === "" && !!e.querySelector("svg[aria-hidden='true']")));
        check(`${label}: modal cabe na tela`, await page.locator("dialog").evaluate(e => { const r = e.getBoundingClientRect(); return r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight; }));
        check(`${label}: ícone integra o campo de senha sem sobreposição`, await page.locator(".ds-access-password").evaluate(e => { const i = e.querySelector("input"), b = e.querySelector("button"), ir = i.getBoundingClientRect(), br = b.getBoundingClientRect(); return br.x > ir.x && br.right < ir.right && br.y >= ir.y && br.bottom <= ir.bottom && parseFloat(getComputedStyle(i).paddingInlineEnd) >= br.width; }));
        check(`${label}: ação principal pill`, await page.locator(".ds-access-form > button[type='submit']").evaluate(e => parseFloat(getComputedStyle(e).borderRadius) >= e.offsetHeight / 2));
        await page.locator("[data-secret-input]").fill(`ficticio-${Date.now()}`);
        await page.getByRole("button", { name: "Mostrar senha", exact: true }).focus(); await page.keyboard.press("Space");
        check(`${label}: senha acessível por teclado`, await page.getByRole("button", { name: "Ocultar senha", exact: true }).getAttribute("aria-pressed") === "true" && await page.locator("[data-secret-input]").getAttribute("type") === "text");
        await page.keyboard.press("Space");
        await page.mouse.move(900, 300); if (width !== 320) await page.screenshot({ path: path.join(out, `login-${theme}-${width}.png`) });
        const input = await page.locator("[data-secret-input]").elementHandle();
        await close(page).click(); await page.locator("dialog").waitFor({ state: "detached" });
        check(`${label}: senha limpa e foco restaurado`, await input.evaluate(e => e.value === "") && await login(page).evaluate(e => e === document.activeElement));
        check(`${label}: sem overflow documental`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
      if (await collapsed(page) !== "true") { await page.locator(".ks-collapse").click(); await page.waitForTimeout(320); }
      await page.setViewportSize({ width: 390, height: 900 }); await page.locator(".ks-mobile-nav").click();
      check(`${theme}: mobile restaura labels após rail compacto desktop`, await page.locator(".ks-nav-label").first().evaluate(e => getComputedStyle(e).visibility === "visible" && getComputedStyle(e).opacity === "1"));
      await page.locator(".ks-sidebar").getByRole("button", { name: "Projetos", exact: true }).click(); await settle(page);
      check(`${theme}: navegação mobile preservada`, await page.locator("#ks-area-title").innerText() === "Projetos" && await page.locator(".ks-mobile-nav").getAttribute("aria-expanded") === "false");
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".ks-collapse").click();
    check("Sistema: sidebar sem transição", await page.locator(".ks-workspace").evaluate(e => getComputedStyle(e).transitionDuration === "0s"));
    await open(page); check("Sistema: modal sem tween", await page.locator("dialog").evaluate(e => !e.style.opacity && !e.style.transform)); await page.keyboard.press("Escape");
    check("Escape imediato e foco restaurado", await page.locator("dialog").count() === 0 && await login(page).evaluate(e => e === document.activeElement));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => { localStorage.setItem("portfolio-platform-reduced-motion", "true"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: "true" })); });
    await page.locator(".ks-collapse").click(); await open(page);
    check("Preferência manual também evita movimento", await page.locator("dialog").evaluate(e => !e.style.opacity && !e.style.transform) && await page.locator(".ks-workspace").evaluate(e => getComputedStyle(e).transitionDuration === "0s")); await page.keyboard.press("Escape");
    check("Nenhum erro JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(out, "validation.json"), JSON.stringify({ checks, errors, result: "passed" }, null, 2)); console.log(JSON.stringify({ passed: checks.length, errors }));
    await context.close();
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
