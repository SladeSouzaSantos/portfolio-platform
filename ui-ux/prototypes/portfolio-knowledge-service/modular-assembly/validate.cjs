/* Playwright disponível no ambiente; nenhuma dependência adicionada. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = path.join(__dirname, "evidence"); fs.mkdirSync(out, { recursive: true });
const checks = [], errors = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); };
const idle = page => page.waitForFunction(() => document.querySelector(".ks-assembly")?.dataset.assemblyState === "idle");
async function trigger(page, area) {
  const mobile = page.locator(".ks-mobile-nav");
  if (await mobile.isVisible() && await mobile.getAttribute("aria-expanded") !== "true") await mobile.click();
  await page.locator(`[data-studio-area='${area}']`).click();
}
async function nav(page, area) { await trigger(page, area); await idle(page); }
async function clean(page, label) {
  check(label, await page.evaluate(() => {
    const root = document.querySelector(".ks-assembly"), body = root.querySelector("[data-assembly-content]");
    return root.dataset.assemblyState === "idle" && !root.style.height && !root.style.overflow && !root.hasAttribute("aria-busy") && !body.inert && !body.style.visibility && [...body.querySelectorAll("[data-assembly-unit]")].every(el => !el.style.transform && !el.style.opacity && !el.style.willChange);
  }));
}
async function sample(page, area) {
  await page.evaluate(() => {
    window.assemblySamples = []; window.assemblySampling = true; let active = false;
    window.assemblyStartedAt = 0; window.assemblyEndedAt = 0;
    const start = event => { if (event.target.closest("[data-studio-area]")) { window.assemblyStartedAt = performance.now(); document.removeEventListener("click", start, true); } };
    document.addEventListener("click", start, true);
    const phaseObserver = new MutationObserver(() => { if (document.querySelector(".ks-assembly").dataset.assemblyState === "idle" && window.assemblyStartedAt) { window.assemblyEndedAt = performance.now(); phaseObserver.disconnect(); } });
    phaseObserver.observe(document.querySelector(".ks-assembly"), { attributes: true, attributeFilter: ["data-assembly-state"] });
    function frame() {
      const root = document.querySelector(".ks-assembly"), phase = root.dataset.assemblyState;
      active ||= phase !== "idle";
      const units = [...root.querySelectorAll("[data-assembly-unit]")].filter(e => e.offsetWidth && e.offsetHeight);
      const group = name => units.filter(e => e.dataset.assemblyUnit === name).map(e => +getComputedStyle(e).opacity);
      window.assemblySamples.push({ time: performance.now(), phase, title: document.querySelector("#ks-area-title").textContent, opacities: units.map(e => +getComputedStyle(e).opacity), structure: group("structure"), items: group("item"), panels: group("panel"), inert: root.firstElementChild.inert, height: root.getBoundingClientRect().height, headerTop: document.querySelector(".ks-product-header").getBoundingClientRect().top, sidebarTop: document.querySelector(".ks-sidebar").getBoundingClientRect().top, overflow: document.documentElement.scrollWidth > innerWidth + 1 });
      if (window.assemblySampling && (!active || phase !== "idle")) requestAnimationFrame(frame);
    } requestAnimationFrame(frame);
  });
  await trigger(page, area); await idle(page);
  return page.evaluate(() => { window.assemblySampling = false; return window.assemblySamples; });
}
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.addInitScript(() => localStorage.setItem("portfolio-platform-theme", "light"));
    const page = await context.newPage(); page.on("pageerror", error => errors.push(error.stack));
    await page.goto("http://localhost:3000/portfolio-knowledge-service"); await page.locator(".ks-shell").waitFor();
    await clean(page, "Estado inicial sem resíduos");
    check("Tokens locais: desmontagem 280ms e montagem 520ms", await page.locator(".ks-assembly").evaluate(e => { const s = getComputedStyle(e), ms = name => { const v = s.getPropertyValue(name).trim(); return parseFloat(v) * (v.endsWith("ms") ? 1 : 1000); }; return ms("--ds-studio-assembly-exit-duration") === 280 && ms("--ds-studio-assembly-enter-duration") === 520; }));
    check("Sem recursos de vórtice nem alvos por célula", await page.locator(".ks-vortex, .ks-vortex-defs, td[data-assembly-unit], th[data-assembly-unit]").count() === 0);
    // Inspeção em câmera lenta: altera somente os tokens locais deste contexto de teste.
    const slow = await page.addStyleTag({ content: ".ks-workspace { --ds-studio-assembly-exit-duration:840ms; --ds-studio-assembly-enter-duration:1560ms; }" });
    const outgoing = await sample(page, "projects");
    const disassembly = outgoing.filter(s => s.phase === "disassemble"), assembly = outgoing.filter(s => s.phase === "assemble");
    check("Desmontagem altera unidades individualmente", disassembly.some(s => Math.max(...s.opacities) - Math.min(...s.opacities) > 0.15));
    check("Área antiga permanece durante toda desmontagem", disassembly.length > 5 && disassembly.every(s => s.title === "Dashboard"));
    check("Troca efetiva antes da montagem", assembly.length > 5 && assembly.every(s => s.title === "Projetos"));
    check("Conteúdo em transição fica inerte", [...disassembly, ...assembly].every(s => s.inert));
    check("Estrutura começa antes dos painéis", assembly.some(s => s.structure.some(o => o > 0.1) && s.panels.every(o => o === 0)));
    check("Sem overflow horizontal durante todos os frames", outgoing.every(s => !s.overflow));
    check("Header e sidebar estáveis", Math.max(...outgoing.map(s => s.headerTop)) - Math.min(...outgoing.map(s => s.headerTop)) < 1 && Math.max(...outgoing.map(s => s.sidebarTop)) - Math.min(...outgoing.map(s => s.sidebarTop)) < 1);
    check("Altura retida na desmontagem", Math.max(...disassembly.map(s => s.height)) - Math.min(...disassembly.map(s => s.height)) < 1);
    await clean(page, "Cleanup após mudança de altura");
    const incoming = await sample(page, "dashboard"), dashboard = incoming.filter(s => s.phase === "assemble");
    check("Cards apresentam montagem escalonada", dashboard.some(s => s.items.length === 6 && Math.max(...s.items) - Math.min(...s.items) > 0.15));
    check("Cards iniciam antes dos painéis", dashboard.some(s => s.items.some(o => o > 0) && s.panels.every(o => o === 0)));
    fs.writeFileSync(path.join(out, "slow-motion-samples.json"), JSON.stringify({ outgoing, incoming }, null, 2));
    await slow.evaluate(e => e.remove());
    const nominal = await sample(page, "projects"), frames = nominal.filter(s => s.phase !== "idle");
    const elapsed = await page.evaluate(() => window.assemblyEndedAt - window.assemblyStartedAt);
    fs.writeFileSync(path.join(out, "nominal-motion-samples.json"), JSON.stringify({ elapsed, frames }, null, 2));
    console.log(JSON.stringify({ nominalDurationMs: elapsed }));
    check("Duração nominal compatível com 800ms, sem espera artificial", elapsed >= 650 && elapsed <= 1050);
    await page.getByRole("searchbox").fill("Atlas");
    await page.getByRole("checkbox", { name: "Selecionar Atlas de bibliotecas abertas", exact: true }).check();
    await nav(page, "education"); await nav(page, "projects");
    check("Consulta e seleção preservadas", await page.getByRole("searchbox").inputValue() === "Atlas" && await page.locator(".ks-selection").count() === 1);
    check("Tabela permanece um único alvo estrutural", await page.locator(".ks-table-scroll[data-assembly-unit='panel']").count() === 1 && await page.locator("td[style], th[style]").count() === 0);
    await trigger(page, "education"); await page.waitForTimeout(60); await trigger(page, "sources"); await trigger(page, "skills"); await idle(page);
    check("Cliques rápidos durante desmontagem adotam último destino", await page.locator("#ks-area-title").innerText() === "Competências e tecnologias");
    await trigger(page, "dashboard"); await page.waitForFunction(() => document.querySelector(".ks-assembly").dataset.assemblyState === "assemble"); await trigger(page, "projects"); await idle(page);
    await clean(page, "Interrupção da montagem não deixa estilos/inércia");
    for (const key of ["Tab", "Escape"]) { await trigger(page, "education"); await page.keyboard.press(key); await idle(page); await clean(page, `${key} finaliza com segurança`); await nav(page, "projects"); }
    await trigger(page, "education"); await page.setViewportSize({ width: 1024, height: 900 }); await idle(page); await clean(page, "Resize durante transição limpa recursos");
    await nav(page, "dashboard"); await trigger(page, "projects"); await page.evaluate(() => scrollTo(0, 100)); await idle(page); await clean(page, "Scroll durante transição preserva consistência"); await page.evaluate(() => scrollTo(0, 0));
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => { localStorage.setItem("portfolio-platform-theme", theme); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: theme })); }, theme);
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        await nav(page, "dashboard"); await nav(page, "education");
        await clean(page, `${theme}/${width}: finalização limpa`);
        check(`${theme}/${width}: sem overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        if (width !== 320) await page.screenshot({ path: path.join(out, `${theme}-${width}.png`), fullPage: true });
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" }); await trigger(page, "projects"); await idle(page);
    await clean(page, "Preferência do sistema evita animação decorativa");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => { localStorage.setItem("portfolio-platform-reduced-motion", "true"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: "true" })); });
    await trigger(page, "dashboard"); await idle(page); await clean(page, "Preferência manual evita animação decorativa");
    await page.evaluate(() => { localStorage.removeItem("portfolio-platform-reduced-motion"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: null })); });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByRole("button", { name: "Login", exact: true }).click();
    check("Aviso de demonstração associado ao diálogo", await page.locator(".ds-access-dialog").evaluate(e => e.getAttribute("aria-describedby").split(" ").every(id => !!document.getElementById(id)) && document.getElementById(e.getAttribute("aria-describedby").split(" ").at(-1)).textContent.toLocaleLowerCase().includes("demonstração")));
    await page.getByRole("textbox", { name: "Identificação", exact: true }).fill("Revisor modular"); await page.locator("[data-secret-input]").fill(`ficticio-${Date.now()}`); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click(); await idle(page);
    await trigger(page, "projects"); await page.getByRole("button", { name: "Logout", exact: true }).click(); await idle(page);
    check("Logout interrompe montagem e retorna ao recorte público", await page.getByRole("button", { name: "Login", exact: true }).count() === 1 && await page.getByRole("button", { name: "Novo registro", exact: true }).count() === 0);
    await clean(page, "Logout limpa animação e mantém controles acessíveis");
    await trigger(page, "dashboard"); await page.goto("http://localhost:3000/"); await page.goto("http://localhost:3000/portfolio-knowledge-service"); await page.locator(".ks-shell").waitFor();
    await clean(page, "Desmontagem da rota e retorno sem resíduos");
    check("Nenhum erro JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(out, "validation.json"), JSON.stringify({ checks, errors, nominalDurationMs: elapsed, result: "passed" }, null, 2));
    console.log(JSON.stringify({ passed: checks.length, errors, nominalDurationMs: elapsed })); await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
