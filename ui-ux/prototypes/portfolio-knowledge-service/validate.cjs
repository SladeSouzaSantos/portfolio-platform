/* Usa Playwright já disponível no ambiente; não instala dependências. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const root = process.env.STUDIO_URL || "http://localhost:3000";
const output = process.env.STUDIO_EVIDENCE || path.join(__dirname, "evidence");
fs.mkdirSync(output, { recursive: true });
const results = [], errors = [], businessRequests = [];
function check(label, condition) { assert.ok(condition, label); results.push(label); }
const areas = ["Dashboard", "Projetos", "Experiências profissionais", "Formação acadêmica", "Cursos e certificações", "Competências e tecnologias", "Fontes e evidências", "Documentos e snapshots"];
async function navigation(page, label) {
  const trigger = page.locator(".ks-mobile-nav");
  if (await trigger.isVisible() && await trigger.getAttribute("aria-expanded") !== "true") await trigger.click();
  await page.getByRole("navigation", { name: "Navegação do Knowledge Studio", exact: true }).getByRole("button", { name: label, exact: true }).click();
  await page.locator("#ks-area-title").filter({ hasText: label }).waitFor();
  await page.waitForFunction(() => document.querySelector(".ks-assembly")?.dataset.assemblyState === "idle" && !document.querySelector(".ds-access-dialog[data-dialog-state='closing']"));
}
async function state(page, value) {
  const details = page.locator(".ks-preview");
  if (!(await details.getAttribute("open") !== null)) await details.locator("summary").click();
  await details.getByRole("combobox").selectOption(value);
}
async function noOverflow(page, label) {
  const sizes = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  check(label, sizes.scroll <= sizes.width + 1);
}
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, colorScheme: "light", reducedMotion: "no-preference" });
    await context.addInitScript(() => { localStorage.setItem("portfolio-platform-theme", "light"); localStorage.setItem("portfolio-platform-ambient-paused", "true"); });
    const page = await context.newPage();
    page.on("pageerror", error => { errors.push(error.message); console.error("Browser runtime:", error.stack); });
    page.on("request", request => { if (/\/api\/|https?:\/\/(?!localhost|127\.0\.0\.1)/.test(request.url())) businessRequests.push(request.url()); });
    await page.goto(`${root}/portfolio-knowledge-service`);
    await page.locator(".ks-shell").waitFor();
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await page.getByRole("textbox", { name: "Identificação", exact: true }).fill("Revisor demonstrativo");
    await page.locator("input[type=password]").fill("ficticio-" + Date.now());
    await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".ks-assembly")?.dataset.assemblyState === "idle" && !document.querySelector(".ds-access-dialog[data-dialog-state='closing']"));
    await page.waitForTimeout(400);
    check("Região principal nomeada pelo h1", await page.locator("main[aria-labelledby='page-title'] #page-title").count() === 1);
    const expected = { projects: "8", experiences: "3", education: "3", courses: "3", skills: "6", sources: "5" };
    for (const [domain, count] of Object.entries(expected)) check(`Indicador ${domain}: ${count}`, (await page.locator(`[data-metric='${domain}']`).innerText()).trim() === count);
    check("32 IDs únicos no catálogo", (await page.locator(".ks-dashboard").innerText()).includes("32 registros nas fixtures"));
    check("Zero confirmado de anexos", (await page.locator(".ks-governance-grid").innerText()).includes("Zero confirmado"));
    await page.screenshot({ path: path.join(output, "desktop-light-dashboard.png"), fullPage: true });
    await page.getByRole("button", { name: "Cursos concluídos", exact: true }).click();
    await page.waitForFunction(() => document.querySelector(".ks-assembly")?.dataset.assemblyState === "idle" && !document.querySelector(".ds-access-dialog[data-dialog-state='closing']"));
    check("Indicador abre somente três conclusões, sem contar trilhas", await page.locator(".ks-table tbody tr").count() === 3);
    check("Filtro de situação explícito", await page.getByRole("combobox", { name: "Situação", exact: true }).inputValue() === "completed");
    check("Associações em trilhas não duplicam cursos", (await page.locator(".ks-course-scope").innerText()).startsWith("5 cursos únicos no domínio · 7 associações"));
    await navigation(page, "Projetos");
    check("Paginação inicial de cinco em oito projetos", await page.locator(".ks-table tbody tr").count() === 5);
    await page.getByRole("button", { name: "Próxima página", exact: true }).click();
    check("Segunda página com três projetos", await page.locator(".ks-table tbody tr").count() === 3);
    await page.getByRole("button", { name: "Página anterior", exact: true }).click();
    await page.getByRole("checkbox", { name: "Selecionar registros desta página", exact: true }).check();
    check("Seleção em lote de cinco registros", await page.locator(".ks-selection").innerText().then(value => value.includes("5 selecionados")));
    await page.getByRole("button", { name: "Limpar seleção", exact: true }).click();
    await page.getByRole("checkbox", { name: "Selecionar Atlas de bibliotecas abertas", exact: true }).check();
    await page.getByRole("searchbox", { name: "Pesquisar registros", exact: true }).fill("colecao");
    check("Busca sem acento encontra Coleção", await page.locator(".ks-table tbody tr").count() === 1);
    check("Seleção fora do filtro é explícita", (await page.locator(".ks-selection").innerText()).includes("1 fora do filtro"));
    await navigation(page, "Fontes e evidências"); await navigation(page, "Projetos");
    check("Pesquisa e seleção preservadas ao alternar domínio", await page.getByRole("searchbox").inputValue() === "colecao" && (await page.locator(".ks-selection").innerText()).includes("1 selecionado"));
    await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
    await page.getByRole("combobox", { name: "Visibilidade", exact: true }).selectOption("private");
    check("Filtro privado retorna apenas fixture privada", await page.locator(".ks-table tbody tr").count() === 1 && (await page.locator(".ks-table tbody").innerText()).includes("Arquivo de protótipos"));
    await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
    await page.getByRole("combobox", { name: "Completude", exact: true }).selectOption("incomplete");
    check("Filtro de completude: três projetos", await page.locator(".ks-table tbody tr").count() === 3);
    await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
    await page.getByRole("combobox", { name: "Ordenação", exact: true }).selectOption("nameDesc");
    check("Ordenação descendente", (await page.locator(".ks-record-title").first().innerText()) === "Observatório de trilhas");
    await page.getByRole("button", { name: "Inspecionar Observatório de trilhas", exact: true }).click();
    let dialog = page.getByRole("dialog");
    check("Inspeção modal nativa com foco no título", await dialog.count() === 1 && await page.evaluate(() => document.activeElement?.tagName === "H2"));
    check("Associações ARIA das abas apontam para painel existente", await dialog.evaluate(element => [...element.querySelectorAll("[role='tab']")].every(tab => !!document.getElementById(tab.getAttribute("aria-controls")))));
    check("Campo ausente não substitui zero", (await dialog.locator("[data-value-state='missing']").innerText()) === "Não informado" && (await dialog.locator("[data-value-state='known']").allTextContents()).includes("0"));
    await page.keyboard.press("Tab");
    check("Foco contido no diálogo", await page.evaluate(() => document.activeElement?.closest("dialog") !== null));
    // O modal bloqueia a página, mas permite alcançar os controles do próprio navegador.
    for (let index = 0; index < 20; index++) { await page.keyboard.press("Tab"); assert.ok(await page.evaluate(() => !document.hasFocus() || !!document.activeElement?.closest("dialog")), "Foco escapa para a página externa"); }
    for (let index = 0; index < 20; index++) { await page.keyboard.press("Shift+Tab"); assert.ok(await page.evaluate(() => !document.hasFocus() || !!document.activeElement?.closest("dialog")), "Foco reverso escapa para a página externa"); }
    results.push("Contenção nativa verificada em 20 Tab e 20 Shift+Tab");
    await dialog.getByRole("tab", { name: "Visão geral", exact: true }).focus();
    check("Conteúdo externo inerte", await page.evaluate(() => { document.querySelector(".ks-nav-item").focus(); return !!document.activeElement?.closest("dialog"); }));
    await dialog.getByRole("tab", { name: "Relações", exact: true }).click();
    await dialog.getByRole("button", { name: /TypeScript/ }).click();
    check("Relação abre tecnologia sem perder origem", (await dialog.getByRole("heading", { level: 2 }).innerText()) === "TypeScript");
    check("Associação não vira competência comprovada", (await dialog.innerText()).includes("não comprova competência"));
    await dialog.getByRole("button", { name: "Voltar ao registro anterior", exact: true }).click();
    check("Volta ao registro anterior", (await dialog.getByRole("heading", { level: 2 }).innerText()) === "Observatório de trilhas");
    await dialog.getByRole("tab", { name: "Visão geral", exact: true }).focus(); await page.keyboard.press("ArrowRight");
    check("Abas com navegação direcional", await dialog.getByRole("tab", { name: "Relações", exact: true }).getAttribute("aria-selected") === "true");
    await page.keyboard.press("End");
    check("End seleciona Governança", await dialog.getByRole("tab", { name: "Governança", exact: true }).getAttribute("aria-selected") === "true");
    await page.keyboard.press("Escape");
    check("Escape fecha e restaura foco ao acionador", await dialog.count() === 0 && await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Inspecionar Observatório de trilhas"));
    await page.getByRole("searchbox").fill("Coleção");
    await page.getByRole("button", { name: "Inspecionar Coleção de referências", exact: true }).click();
    await dialog.getByRole("tab", { name: "Relações", exact: true }).click();
    check("Referência inexistente não vira link ou ausência silenciosa", (await dialog.locator(".ks-missing-relation").innerText()).includes("FNT-AUSENTE"));
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Limpar filtros", exact: true }).click();
    await state(page, "partial");
    await page.getByRole("button", { name: "Inspecionar Atlas de bibliotecas abertas", exact: true }).click();
    await dialog.getByRole("tab", { name: "Relações", exact: true }).click();
    check("Falha parcial preserva atributos e relações válidas", (await dialog.innerText()).includes("Relacionamentos indisponíveis") && (await dialog.innerText()).includes("TypeScript"));
    await dialog.getByRole("button", { name: "Restaurar seção de fontes", exact: true }).click();
    check("Recuperação localizada de fontes", (await dialog.innerText()).includes("Memorial do Atlas"));
    await page.keyboard.press("Escape");
    for (const preview of ["loading", "empty", "error", "stale"]) {
      await state(page, preview);
      check(`Prévia ${preview} identificada`, (await page.locator(".ks-notice").innerText()).includes("Prévia"));
      check(`Prévia ${preview} preserva seleção`, await page.locator(".ks-selection").count() === 1);
      if (["loading", "empty", "error"].includes(preview)) check(`Prévia ${preview} não mostra linhas antigas`, await page.locator(".ks-table tbody tr").count() === 0);
    }
    await state(page, "ready");
    await page.setViewportSize({ width: 1440, height: 900 });
    await navigation(page, "Dashboard");
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await navigation(page, "Projetos");
    check("Navegação de área longa mantém o título focado visível", await page.locator("#ks-area-title").evaluate(element => element === document.activeElement && element.getBoundingClientRect().top >= 0));
    await navigation(page, "Cursos e certificações");
    await page.getByRole("combobox", { name: "Situação", exact: true }).selectOption("all");
    await page.getByRole("button", { name: "Inspecionar Documentação de decisões", exact: true }).click();
    check("Não aplicável é distinto de desconhecido", await dialog.locator("[data-value-state='not-applicable']").count() === 1);
    await page.keyboard.press("Escape");
    await page.evaluate(() => { window.studioOpacitySamples = []; const element = document.querySelector("[data-assembly-content]"); const observer = new MutationObserver(() => window.studioOpacitySamples.push(element.querySelector("[data-assembly-unit]").style.transform)); observer.observe(element, { attributes: true, attributeFilter: ["style"], subtree: true }); window.studioObserver = observer; });
    await navigation(page, "Projetos");
    await page.waitForTimeout(250);
    check("Montagem modular GSAP conclui e limpa os estilos das unidades", await page.evaluate(() => window.studioOpacitySamples.length > 0 && Array.from(document.querySelectorAll("[data-assembly-unit]")).every(element => !element.style.transform && !element.style.opacity)));
    await page.evaluate(() => window.studioObserver.disconnect());
    await page.getByRole("navigation", { name: "Navegação do Knowledge Studio" }).getByRole("button", { name: "Formação acadêmica", exact: true }).focus();
    await page.keyboard.press("Enter");
    check("Navegação por teclado apresenta conteúdo imediatamente", await page.locator("#ks-area [data-studio-motion]").evaluate(element => getComputedStyle(element).opacity === "1"));
    await page.evaluate(() => { localStorage.setItem("portfolio-platform-reduced-motion", "true"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: "true" })); });
    await navigation(page, "Dashboard");
    check("Redução manual também evita tween decorativo", await page.locator("html").getAttribute("data-reduced-motion") === "true" && await page.locator("#ks-area [data-studio-motion]").evaluate(element => !element.style.opacity));
    await page.evaluate(() => { localStorage.removeItem("portfolio-platform-reduced-motion"); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-reduced-motion", newValue: null })); });
    await navigation(page, "Projetos");
    await page.getByRole("searchbox").fill("sem-resultados-xyz");
    check("Vazio por filtro distingue consulta vazia", (await page.locator(".ks-empty").innerText()).includes("Nenhum resultado encontrado"));
    await page.locator(".ks-empty").getByRole("button", { name: "Limpar filtros", exact: true }).click();
    for (const area of areas.slice(1)) {
      await navigation(page, area);
      check(`Área ${area} renderiza registros`, await page.locator(".ks-table tbody tr").count() > 0);
      check(`Área ${area} mantém operação identificada como prévia`, await page.getByRole("button", { name: "Novo registro", exact: true }).isEnabled() && (await page.locator(".ks-write-scope").innerText()).includes("contratos e permissões"));
    }
    await page.getByRole("button", { name: "Inspecionar Recorte histórico do catálogo", exact: true }).click();
    check("Snapshot separa versão divergente e hash desconhecido", (await dialog.innerText()).includes("Versões ilustrativas divergentes") && await dialog.locator("[data-value-state='unknown']").count() >= 2);
    await page.screenshot({ path: path.join(output, "desktop-light-inspector.png"), fullPage: false });
    await page.keyboard.press("Escape");
    await navigation(page, "Projetos");
    await page.screenshot({ path: path.join(output, "desktop-light-projects.png"), fullPage: true });
    await page.getByRole("button", { name: "Recolher navegação", exact: true }).click();
    check("Sidebar recolhida preserva nomes acessíveis", await page.locator(".ks-sidebar").getAttribute("data-collapsed") === "true" && await page.getByRole("navigation", { name: "Navegação do Knowledge Studio" }).getByRole("button", { name: "Projetos", exact: true }).count() === 1);
    await page.getByRole("button", { name: "Expandir navegação", exact: true }).click();
    // A alternância utiliza o controle compartilhado, sem modificar sua implementação.
    await page.getByRole("switch").filter({ has: page.locator("svg") }).first().click();
    await page.waitForTimeout(600);
    check("ThemeToggle compartilhado aplica dark", await page.locator("html").getAttribute("data-theme") === "dark");
    check("Alternância de tema preserva seleção", await page.locator(".ks-selection").count() === 1);
    await navigation(page, "Dashboard");
    await page.screenshot({ path: path.join(output, "desktop-dark-dashboard.png"), fullPage: true });
    await state(page, "partial");
    check("Indicador indisponível não vira zero", (await page.locator("[data-metric='sources']").innerText()).includes("Não confirmado"));
    await state(page, "ready");
    // Percorre todas as áreas em larguras representativas e nos dois temas.
    for (const theme of ["light", "dark"]) {
      await page.evaluate(theme => { localStorage.setItem("portfolio-platform-theme", theme); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: theme })); }, theme);
      for (const width of [1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        for (const area of areas) {
          await navigation(page, area);
          await noOverflow(page, `${theme} ${width}px ${area}: sem overflow documental`);
        }
        if (width === 768) { await navigation(page, "Projetos"); await page.screenshot({ path: path.join(output, `tablet-${theme}-projects.png`), fullPage: true }); }
        if (width === 390) {
          await navigation(page, "Dashboard"); await page.screenshot({ path: path.join(output, `mobile-${theme}-dashboard.png`), fullPage: true });
          await navigation(page, "Projetos"); await page.screenshot({ path: path.join(output, `mobile-${theme}-projects.png`), fullPage: true });
          await page.getByRole("button", { name: "Inspecionar Atlas de bibliotecas abertas", exact: true }).click();
          await noOverflow(page, `${theme} mobile inspector sem overflow`);
          await page.screenshot({ path: path.join(output, `mobile-${theme}-inspector.png`), fullPage: false });
          await page.keyboard.press("Escape");
        }
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await navigation(page, "Dashboard");
    check("Preferência de movimento reduzido efetiva", await page.locator("html").getAttribute("data-reduced-motion") === "true");
    check("Conteúdo visível sem tween de entrada no modo reduzido", await page.locator("#ks-area [data-studio-motion]").evaluate(element => getComputedStyle(element).opacity === "1" && !element.style.opacity));
    for (const route of ["/", "/portfolio-ai", "/mcp-portfolio-server"]) {
      await page.goto(`${root}${route}`); await page.locator("#page-title").waitFor();
      check(`Rota preservada ${route}`, await page.locator("#page-title").isVisible());
    }
    check("Nenhuma requisição de negócio ou serviço externo", businessRequests.length === 0);
    check("Nenhum erro JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(output, "validation.json"), JSON.stringify({ results, errors, businessRequests }, null, 2) + "\n");
    console.log(JSON.stringify({ passed: results.length, errors, evidence: output }, null, 2));
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
