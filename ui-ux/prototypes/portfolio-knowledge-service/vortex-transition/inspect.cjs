const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = process.env.STUDIO_VORTEX_EVIDENCE || path.join(__dirname, "evidence"); fs.mkdirSync(out, { recursive: true });
const results = [], errors = [], samples = [];
function check(label, value) { assert.ok(value, label); results.push(label); }
async function idle(page) { await page.waitForFunction(() => document.querySelector(".ks-vortex")?.dataset.vortexState === "idle"); }
async function nav(page, area) {
  const trigger = page.locator(".ks-mobile-nav");
  if (await trigger.isVisible() && await trigger.getAttribute("aria-expanded") !== "true") await trigger.click();
  await page.locator(`[data-studio-area='${area}']`).click();
}
async function theme(page, value) { await page.evaluate(value => { localStorage.setItem("portfolio-platform-theme", value); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: value })); }, value); }
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "light" });
    const page = await context.newPage(); page.on("pageerror", error => { errors.push(error.stack); console.error(error.stack); });
    await page.goto("http://localhost:3000/portfolio-knowledge-service");
    await page.locator(".ks-shell").waitFor();
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await page.getByRole("textbox", { name: "Identificação", exact: true }).fill("Revisor demonstrativo");
    await page.locator("input[type=password]").fill("ficticio-" + Date.now());
    await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".ks-vortex")?.dataset.vortexState === "idle");
    await page.waitForTimeout(300);
    // Câmera lenta de avaliação: somente a sessão isolada recebe tempos 3×.
    const slow = await page.addStyleTag({ content: ".ks-workspace { --ds-studio-vortex-absorb-duration:1050ms; --ds-studio-vortex-reveal-duration:1650ms; }" });
    await page.evaluate(() => {
      window.vortexFrames = []; let previous = performance.now();
      const sample = now => { const root = document.querySelector(".ks-vortex"), body = root?.querySelector("[data-vortex-content]"); if (!root) return;
        window.vortexFrames.push({ time: now, dt: now - previous, phase: root.dataset.vortexState, title: document.querySelector("#ks-area-title").textContent, transform: body.style.transform, scale: root.querySelector("feDisplacementMap").getAttribute("scale"), visibility: body.style.visibility, inert: body.inert, height: root.getBoundingClientRect().height, top: root.getBoundingClientRect().top, scroll: scrollY }); previous = now;
        window.vortexFrame = requestAnimationFrame(sample);
      }; window.vortexFrame = requestAnimationFrame(sample);
    });
    await nav(page, "projects");
    await page.waitForTimeout(450);
    check("Destino ainda não substitui o Dashboard durante absorção", await page.locator("#ks-area-title").textContent() === "Dashboard");
    check("Conteúdo inerte durante absorção", await page.locator("[data-vortex-content]").evaluate(element => element.inert));
    check("Torção SVG ativa além de transformação rígida", Number(await page.locator("feDisplacementMap").getAttribute("scale")) > 0);
    await page.screenshot({ path: path.join(out, "light-absorption-slow.png") });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, "light-core-slow.png") });
    await page.waitForFunction(() => document.querySelector(".ks-vortex").dataset.vortexState === "reveal");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, "light-reveal-slow.png") });
    await idle(page);
    const frames = await page.evaluate(() => { cancelAnimationFrame(window.vortexFrame); return window.vortexFrames; }); samples.push({ camera: "3x", frames });
    const changing = frames.filter(frame => frame.phase !== "idle");
    check("Absorção antecede revelação", changing[0].phase === "absorb" && changing.some(frame => frame.phase === "reveal"));
    check("Nenhum novo registro exposto durante absorção", changing.filter(frame => frame.phase === "absorb").every(frame => frame.title === "Dashboard"));
    check("Centro da região permanece estável", Math.max(...changing.map(frame => frame.top)) - Math.min(...changing.map(frame => frame.top)) < 2);
    check("Opacidade não é usada para simular o vórtice", await page.locator("[data-vortex-content]").evaluate(element => !element.style.opacity));
    check("Cleanup restaura conteúdo sem transformação, máscara ou filtro", await page.locator("[data-vortex-content]").evaluate(element => !element.inert && !element.style.transform && !element.style.filter && !element.style.maskImage && !element.style.willChange));
    await slow.evaluate(element => element.remove());
    await page.getByRole("checkbox", { name: "Selecionar Atlas de bibliotecas abertas", exact: true }).check();
    await page.getByRole("searchbox").fill("Atlas");
    await nav(page, "sources"); await idle(page); await nav(page, "projects"); await idle(page);
    check("Filtros e seleção preservados após ida e volta", await page.getByRole("searchbox").inputValue() === "Atlas" && await page.getByRole("checkbox", { name: "Selecionar Atlas de bibliotecas abertas", exact: true }).isChecked());
    await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
    // Retarget durante absorção: último destino vence.
    await nav(page, "education"); await page.waitForTimeout(80);
    await nav(page, "skills"); await page.waitForTimeout(80); await nav(page, "snapshots"); await idle(page);
    check("Cliques consecutivos durante absorção chegam ao último destino", await page.locator("#ks-area-title").textContent() === "Documentos e snapshots");
    await nav(page, "projects"); await page.waitForFunction(() => document.querySelector(".ks-vortex").dataset.vortexState === "reveal");
    await page.waitForTimeout(100); await nav(page, "courses"); await idle(page);
    check("Interrupção da revelação preserva consistência", await page.locator("#ks-area-title").textContent() === "Cursos e certificações");
    await nav(page, "projects"); await page.setViewportSize({ width: 1024, height: 900 }); await idle(page);
    check("Redimensionamento conclui sem conteúdo preso", await page.locator("[data-vortex-content]").evaluate(element => !element.inert && !element.style.visibility));
    for (const mode of ["light", "dark"]) {
      await theme(page, mode);
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const area of ["dashboard", "projects", "experiences", "education", "courses", "skills", "sources", "snapshots"]) {
          await nav(page, area); await idle(page);
          check(`${mode} ${width}px ${area}: estado final interativo`, await page.locator("[data-vortex-content]").evaluate(element => !element.inert && !element.style.filter && !element.style.transform));
          check(`${mode} ${width}px ${area}: sem overflow horizontal`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await nav(page, "projects"); await idle(page);
    await page.locator("[data-studio-area='education']").focus(); await page.keyboard.press("Enter"); await idle(page);
    check("Teclado apresenta destino sem giro", await page.locator("#ks-area-title").textContent() === "Formação acadêmica" && await page.locator("[data-vortex-content]").evaluate(element => !element.style.transform));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await nav(page, "sources"); await idle(page);
    check("Movimento reduzido do sistema respeitado", await page.locator("html").getAttribute("data-reduced-motion") === "true");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await nav(page, "courses"); await page.waitForTimeout(60);
    await page.evaluate(() => { localStorage.setItem("portfolio-platform-reduced-motion", "true"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: "true" })); }); await idle(page);
    check("Redução manual interrompe uma absorção em andamento", await page.locator("#ks-area-title").textContent() === "Cursos e certificações");
    await page.evaluate(() => { localStorage.removeItem("portfolio-platform-reduced-motion"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: null })); });
    await nav(page, "projects"); await page.waitForTimeout(75); await page.keyboard.press("Tab"); await idle(page);
    check("Tab interrompe com foco recuperável", await page.locator("[data-vortex-content]").evaluate(element => !element.inert) && await page.locator("#ks-area-title").textContent() === "Projetos");
    await nav(page, "skills"); await page.waitForFunction(() => document.querySelector(".ks-vortex").dataset.vortexState === "reveal");
    await page.keyboard.press("Escape"); await idle(page);
    check("Escape conclui uma revelação sem camada residual", await page.locator("[data-vortex-content]").evaluate(element => !element.style.filter && !element.style.transform));
    await nav(page, "education"); await page.waitForTimeout(60);
    await page.locator("[data-theme-control]").click(); await idle(page);
    check("Alternância compartilhada de tema durante transição mantém destino", await page.locator("#ks-area-title").textContent() === "Formação acadêmica");
    await page.evaluate(() => { window.savedSupports = CSS.supports; CSS.supports = () => false; });
    await nav(page, "projects"); await idle(page);
    check("Fallback sem recursos de máscara/filtro continua navegável", await page.locator("#ks-area-title").textContent() === "Projetos");
    await page.evaluate(() => { CSS.supports = window.savedSupports; });
    await page.getByRole("searchbox").fill("Atlas");
    await nav(page, "courses"); await page.waitForTimeout(70);
    await page.getByRole("link", { name: "Página inicial", exact: true }).click();
    await page.locator(".ks-vortex").waitFor({ state: "hidden" });
    await page.getByRole("link", { name: "Portfolio Knowledge Service", exact: true }).first().click();
    await page.locator(".ks-vortex").waitFor(); await idle(page);
    check("Saída e retorno de rota limpam a animação interrompida", await page.locator("[data-vortex-content]").evaluate(element => !element.inert && !element.style.filter && !element.style.transform));
    check("Nenhum erro JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(out, "validation.json"), JSON.stringify({ results, errors, samples }, null, 2));
    console.log(JSON.stringify({ passed: results.length, errors })); await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
