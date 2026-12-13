const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const out = process.env.STUDIO_ACCESS_EVIDENCE || path.join(__dirname, "evidence"); fs.mkdirSync(out, { recursive: true });
const checks = [], errors = [], traffic = [];
const check = (name, value) => { assert.ok(value, name); checks.push(name); };
const areas = ["dashboard", "projects", "experiences", "education", "courses", "skills", "sources", "snapshots"];
const privateMarkers = ["PRJ-006", "EXP-002", "FNT-004", "SNP-002", "Arquivo de protótipos", "Pesquisa e prototipação", "Nota de contexto restrita", "Documento sem versão informada"];
const idle = page => page.waitForFunction(() => document.querySelector(".ks-assembly")?.dataset.assemblyState === "idle" && !document.querySelector(".ds-access-dialog[data-dialog-state='closing']"));
async function nav(page, area) { const trigger = page.locator(".ks-mobile-nav"); if (await trigger.isVisible() && await trigger.getAttribute("aria-expanded") !== "true") await trigger.click(); await page.locator(`[data-studio-area='${area}']`).click(); await idle(page); }
async function fields(page, identifier = "Revisor demonstrativo") { await page.getByRole("textbox", { name: "Identificação", exact: true }).fill(identifier); const secret = `valor-ficticio-${Date.now()}`; await page.locator("input[autocomplete='off'][type='password']").fill(secret); return secret; }
async function scenario(page, value) { const details = page.locator(".ds-access-lab"); if (!(await details.getAttribute("open") !== null)) await details.locator("summary").click(); await details.getByRole("combobox").selectOption(value); }
async function login(page) { await page.getByRole("button", { name: "Login", exact: true }).click(); await fields(page); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click(); await idle(page); }
async function noPrivate(page, name) { const content = await page.locator(".ks-shell").innerText(); check(name, privateMarkers.every(value => !content.includes(value))); }
(async () => {
  const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "light" });
    await context.addInitScript(() => localStorage.setItem("portfolio-platform-theme", "light"));
    const page = await context.newPage(); page.on("pageerror", error => { errors.push(error.stack); console.error(error.stack); });
    page.on("request", request => { if (request.method() !== "GET" || /\/api\//.test(request.url())) traffic.push({ method: request.method(), url: request.url(), body: request.postData() }); });
    await page.goto("http://localhost:3000/portfolio-knowledge-service"); await page.locator(".ks-shell").waitFor();
    check("Visitante começa em recorte público de 28 registros", (await page.locator(".ks-dashboard").innerText()).includes("28 registros nas fixtures"));
    for (const [key, value] of Object.entries({ projects: "7", experiences: "2", education: "3", courses: "3", skills: "6", sources: "4" })) check(`Indicador público ${key}`, (await page.locator(`[data-metric='${key}']`).innerText()).trim() === value);
    await noPrivate(page, "Dashboard público não enumera dados privados");
    await page.screenshot({ path: path.join(out, "desktop-public-light.png"), fullPage: true });
    await nav(page, "projects");
    check("Visitante sem botão de cadastro e sem filtro privado", await page.getByRole("button", { name: "Novo registro", exact: true }).count() === 0 && await page.locator("select[aria-label='Visibilidade'] option[value='private']").count() === 0);
    await page.getByRole("searchbox").fill("Arquivo"); check("Pesquisa pública não encontra registro privado", await page.locator(".ks-empty").count() === 1);
    await page.locator(".ks-list-context").getByRole("button", { name: "Limpar filtros", exact: true }).click();
    await nav(page, "skills"); await page.getByRole("searchbox").fill("React"); await page.getByRole("button", { name: "Inspecionar React", exact: true }).click();
    await page.getByRole("tab", { name: "Relações", exact: true }).click(); await noPrivate(page, "Relações públicas não entregam nome ou ID de projeto privado");
    check("Inspeção pública sem ações de edição/exclusão", await page.getByRole("button", { name: "Editar · prévia", exact: true }).count() === 0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Login", exact: true }).click();
    check("Diálogo nativo abre com foco na identificação", await page.locator(".ds-access-dialog").evaluate(element => element.open && element.contains(document.activeElement)) && await page.getByRole("textbox", { name: "Identificação", exact: true }).evaluate(element => element === document.activeElement));
    await page.screenshot({ path: path.join(out, "desktop-login-light.png") });
    await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click();
    check("Validação acessível de campos obrigatórios", await page.locator("input[aria-invalid='true']").count() === 2 && await page.getByRole("alert").count() >= 1);
    const secret = await fields(page);
    await page.getByRole("button", { name: "Mostrar senha", exact: true }).click(); check("Mostrar senha mantém nome, estado e controle associados", await page.getByRole("button", { name: "Ocultar senha", exact: true }).getAttribute("aria-pressed") === "true");
    await page.getByRole("button", { name: "Ocultar senha", exact: true }).click();
    for (const value of ["invalid", "unavailable", "denied"]) {
      await fields(page); await scenario(page, value); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click();
      check(`Erro demonstrativo ${value} identificado`, (await page.locator(".ds-access-error[role='alert']").innerText()).includes("Prévia:"));
      check(`Senha limpa após ${value}`, await page.locator("input[type='password']").inputValue() === "");
    }
    for (let index = 0; index < 12; index++) { await page.keyboard.press("Tab"); assert.ok(await page.evaluate(() => !document.hasFocus() || !!document.activeElement.closest("dialog"))); }
    checks.push("Foco contido no diálogo de Login");
    await fields(page); await page.getByRole("button", { name: "Mostrar senha", exact: true }).click();
    await page.evaluate(() => { window.closedSecretInput = document.querySelector("[data-secret-input]"); });
    await page.keyboard.press("Escape"); check("Escape fecha e devolve foco ao Login", await page.locator(".ds-access-dialog").count() === 0 && await page.getByRole("button", { name: "Login", exact: true }).evaluate(element => element === document.activeElement));
    check("Senha visível também é limpa antes de descartar o DOM", await page.evaluate(() => window.closedSecretInput.value === "")); await page.evaluate(() => { delete window.closedSecretInput; });
    await page.getByRole("button", { name: "Login", exact: true }).click(); check("Reabertura não recupera senha", await page.locator("input[type='password']").inputValue() === "");
    await fields(page); await scenario(page, "loading"); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click();
    check("Loading explícito sem requisição ou input de senha retido", await page.locator(".ds-access-loading [aria-busy='true']").count() === 1 && await page.locator("input[type='password']").count() === 0);
    check("Loading mantém foco no contexto do diálogo", await page.locator(".ds-access-loading h3").evaluate(element => element === document.activeElement));
    await page.getByRole("button", { name: "Voltar ao formulário", exact: true }).click();
    check("Cancelar loading devolve foco à identificação", await page.getByRole("textbox", { name: "Identificação", exact: true }).evaluate(element => element === document.activeElement));
    await fields(page); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click();
    await page.screenshot({ path: path.join(out, "desktop-loading-light.png") });
    await page.getByRole("button", { name: "Concluir prévia de carregamento", exact: true }).click(); await idle(page);
    check("Administração marcada como demonstração, com identidade e Logout", await page.getByRole("button", { name: "Logout", exact: true }).count() === 1 && (await page.locator(".ds-session-controls").innerText()).includes("Revisor demonstrativo"));
    check("Foco após entrada no controle da nova sessão", await page.getByRole("button", { name: "Logout", exact: true }).evaluate(element => element === document.activeElement));
    await nav(page, "dashboard"); check("Administrador vê recorte de 32 registros", (await page.locator(".ks-dashboard").innerText()).includes("32 registros nas fixtures"));
    await page.screenshot({ path: path.join(out, "desktop-admin-light.png"), fullPage: true });
    await nav(page, "projects"); await page.getByRole("button", { name: "Novo registro", exact: true }).click();
    await page.getByRole("button", { name: "Validar prévia", exact: true }).click(); check("Cadastro ilustrativo valida campo sem mutação", await page.getByRole("textbox", { name: "Nome do registro", exact: true }).getAttribute("aria-invalid") === "true");
    await page.getByRole("textbox", { name: "Nome do registro", exact: true }).fill("Registro de prévia"); await page.getByRole("button", { name: "Validar prévia", exact: true }).click(); check("Cadastro não alega salvamento", (await page.locator(".ks-operation-result").innerText()).includes("Nenhum registro"));
    await page.keyboard.press("Escape"); check("Cadastro não adicionou registro", (await page.locator(".ks-list-context").innerText()).includes("8 registros no domínio"));
    await page.getByRole("button", { name: "Inspecionar Arquivo de protótipos", exact: true }).click();
    await page.getByRole("button", { name: "Editar · prévia", exact: true }).click(); check("Prévia de edição preserva detalhe aberto", await page.locator("dialog[open]").count() === 2);
    await page.getByRole("textbox", { name: "Nome do registro", exact: true }).fill("Edição não persistida"); await page.getByRole("button", { name: "Validar prévia", exact: true }).click(); await page.keyboard.press("Escape");
    check("Cancelar edição mantém nome original e foco no detalhe", (await page.locator(".ks-inspector h2").innerText()) === "Arquivo de protótipos" && await page.getByRole("button", { name: "Editar · prévia", exact: true }).evaluate(element => element === document.activeElement));
    await page.getByRole("button", { name: "Excluir · prévia", exact: true }).click(); await page.getByRole("button", { name: "Confirmar prévia de exclusão", exact: true }).click(); check("Exclusão é confirmação ilustrativa sem remoção", (await page.locator(".ks-operation-result").innerText()).includes("Nenhum registro")); await page.keyboard.press("Escape");
    await page.locator(".ks-operation-options summary").click();
    for (const title of ["visibilidade", "publicação", "sincronização"]) { await page.getByRole("button", { name: `Prévia de ${title}`, exact: true }).click(); check(`Operação ${title} condicionada à integração`, (await page.locator(".ds-access-dialog").innerText()).includes("contratos")); await page.keyboard.press("Escape"); }
    await page.keyboard.press("Escape");
    await page.getByRole("searchbox").fill("Arquivo"); await page.getByRole("checkbox", { name: "Selecionar Arquivo de protótipos", exact: true }).check();
    await page.locator(".ds-session-details summary").click(); await page.getByRole("button", { name: "Simular acesso não autorizado", exact: true }).click();
    check("Acesso negado preserva sessão e consulta disponível", await page.getByRole("button", { name: "Logout", exact: true }).count() === 1 && (await page.locator(".ks-notice[role='alert']").innerText()).includes("Acesso não autorizado"));
    await page.getByRole("button", { name: "Inspecionar Arquivo de protótipos", exact: true }).click();
    await page.getByRole("button", { name: "Editar · prévia", exact: true }).click();
    // Modela a notificação externa de expiração usando o callback de apresentação já existente.
    await page.evaluate(() => [...document.querySelectorAll(".ds-session-panel button")].find(button => button.textContent === "Simular sessão expirada").click()); await idle(page);
    check("Expiração retira detalhe e operação administrativos abertos", await page.locator("dialog[open]").count() === 0);
    check("Expiração retorna a público e limpa consulta/seleção administrativas", await page.getByRole("searchbox").inputValue() === "" && await page.locator(".ks-selection").count() === 0 && await page.getByRole("button", { name: "Login", exact: true }).count() === 1); await noPrivate(page, "Expiração remove metadados privados da interface");
    await page.getByRole("button", { name: "Entrar novamente", exact: true }).click(); await fields(page); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click(); await idle(page); await page.getByRole("button", { name: "Logout", exact: true }).click(); await idle(page);
    check("Logout restaura visitante e foco", await page.getByRole("button", { name: "Login", exact: true }).evaluate(element => element === document.activeElement));
    const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } })); check("Credenciais e identidade não persistidas", !storage.includes(secret) && !storage.includes("valor-ficticio-") && !storage.includes("Revisor demonstrativo"));
    for (const mode of ["light", "dark"]) {
      await page.evaluate(mode => { localStorage.setItem("portfolio-platform-theme", mode); dispatchEvent(new StorageEvent("storage", { key: "portfolio-platform-theme", newValue: mode })); }, mode);
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const area of areas) { await nav(page, area); await noPrivate(page, `${mode} ${width}px ${area}: público sem metadados privados`); check(`${mode} ${width}px ${area}: sem overflow documental`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)); }
        await page.getByRole("button", { name: "Login", exact: true }).click();
        check(`${mode} ${width}px Login cabe no viewport`, await page.locator(".ds-access-dialog").evaluate(element => element.getBoundingClientRect().right <= innerWidth && element.getBoundingClientRect().left >= 0));
        if (width === 390 || width === 1440) await page.screenshot({ path: path.join(out, `${width}-${mode}-login.png`) });
        await fields(page); await page.getByRole("button", { name: "Entrar na prévia administrativa", exact: true }).click(); await idle(page); await nav(page, "projects");
        check(`${mode} ${width}px administração mantém pesquisa e cadastro`, await page.getByRole("button", { name: "Novo registro", exact: true }).isVisible());
        if (width === 390) await page.screenshot({ path: path.join(out, `${width}-${mode}-admin.png`), fullPage: true });
        await page.locator(".ds-session-details summary").click(); check(`${mode} ${width}px painel de sessão não excede viewport`, await page.locator(".ds-session-panel").evaluate(element => element.getBoundingClientRect().right <= innerWidth && element.getBoundingClientRect().left >= 0));
        await page.keyboard.press("Escape"); await page.getByRole("button", { name: "Logout", exact: true }).click(); await idle(page);
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" }); await page.getByRole("button", { name: "Login", exact: true }).click(); check("Login com movimento reduzido sem tween de opacidade", await page.locator(".ds-access-dialog").evaluate(element => !element.style.opacity)); await page.keyboard.press("Escape");
    await nav(page, "courses"); check("Montagem modular respeita movimento reduzido", await page.locator("[data-assembly-content]").evaluate(element => !element.style.transform && !element.inert));
    await login(page); await page.reload(); await page.locator(".ks-shell").waitFor(); check("Recarregar não restaura administração simulada", await page.getByRole("button", { name: "Login", exact: true }).count() === 1);
    check("Nenhuma requisição de autenticação ou mutação", traffic.length === 0); check("Nenhum erro JavaScript", errors.length === 0);
    fs.writeFileSync(path.join(out, "validation.json"), JSON.stringify({ checks, errors, traffic }, null, 2)); console.log(JSON.stringify({ passed: checks.length, errors, traffic })); await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
