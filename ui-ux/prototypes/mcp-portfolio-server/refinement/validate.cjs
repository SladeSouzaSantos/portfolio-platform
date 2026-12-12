const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const results = { checks: [], errors: [], resources: [], requests: [] };
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name, pass ? '' : JSON.stringify(detail)); };

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  page.on('pageerror', error => results.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') (message.location().url.endsWith('/favicon.ico') ? results.resources : results.errors).push(message.text()); });
  page.on('request', request => results.requests.push({ method: request.method(), url: request.url() }));
  const root = page.locator('[data-mcp-console]');
  const inspector = root.locator('section[aria-labelledby="mcp-tool-title"]');
  const output = root.locator('section[aria-labelledby="mcp-result-title"]');
  const wait = (ms = 250) => page.waitForTimeout(ms);
  const nav = async name => {
    const trigger = root.locator('.mcp-area-trigger');
    if (await trigger.isVisible()) { await trigger.click(); await root.locator('[data-expanding-panel]').getByRole('button', { name: new RegExp('^' + name) }).click(); }
    else await root.getByRole('navigation').getByRole('button', { name: new RegExp('^' + name) }).click();
    await page.waitForFunction(() => document.querySelector('[data-pixel-state]')?.dataset.pixelState === 'idle');
  };
  const choose = async name => {
    const tools = root.getByRole('tab', { name: 'Ferramentas', exact: true });
    if (await tools.isVisible()) await tools.click();
    const expand = root.getByRole('button', { name: 'Selecionar ferramenta', exact: true });
    if (await expand.isVisible() && await expand.getAttribute('aria-expanded') !== 'true') await expand.click();
    await root.getByRole('button', { name: new RegExp('^' + name + ' ') }).click();
  };
  const run = async () => { await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await page.waitForFunction(() => document.querySelector('#mcp-result-title') === document.activeElement); await wait(); };
  const json = async raw => { await inspector.getByRole('button', { name: 'JSON', exact: true }).click(); await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).fill(raw); };
  try {
    await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' }); await page.bringToFront();
    check('Título único, main compartilhado e escopo ciano', await page.locator('main').count() === 1 && await page.getByRole('heading', { level: 1, name: 'Developer Console' }).count() === 1 && await page.locator('[data-module="mcp-console"] [data-mcp-console]').count() === 1);
    check('Administração demonstrativa sem conexão real', (await root.innerText()).includes('Sem conexão real.') && await root.getByText('Não configurada', { exact: true }).count() >= 1);
    await nav('Histórico de execuções'); check('Histórico começa vazio, sem dados pré-fabricados', await root.getByRole('heading', { name: 'Nenhuma execução registrada', exact: true }).isVisible());
    await nav('Playground');
    await root.getByRole('searchbox', { name: 'Pesquisar ferramentas' }).fill('inexistente'); check('Pesquisa sem correspondências tem estado próprio', await root.getByRole('heading', { name: 'Nenhuma ferramenta encontrada', exact: true }).isVisible());
    await root.getByRole('button', { name: 'Limpe os filtros', exact: true }).click();
    await root.getByRole('combobox', { name: 'Domínio', exact: true }).selectOption('Formação'); check('Filtro de domínio contém três exemplos', await root.getByRole('list', { name: 'Ferramentas', exact: true }).getByRole('button').count() === 3); await root.getByRole('combobox', { name: 'Domínio', exact: true }).selectOption('');
    await run();
    check('Execução local retorna projetos ilustrativos e foca resultado', await output.getByText('Execução concluída', { exact: true }).isVisible() && await page.locator('#mcp-result-title').evaluate(element => element === document.activeElement));
    await output.getByRole('button', { name: 'JSON do resultado', exact: true }).click();
    const firstJson = await output.locator('pre.mcp-json-code').innerText(); check('JSON formatado corresponde a dois projetos Java', JSON.parse(firstJson).length === 2 && JSON.parse(firstJson).every(project => project.technologies.includes('Java')));
    await output.getByRole('button', { name: 'Copiar JSON', exact: true }).click(); await page.waitForFunction(() => document.querySelector('[aria-labelledby="mcp-result-title"] [data-console-copy]')?.dataset.consoleCopy === 'success');
    const copiedJson = await page.evaluate(() => navigator.clipboard.readText());
    check('Cópia contém JSON integral do resultado', copiedJson.replace(/\r\n/g, '\n') === firstJson.replace(/\r\n/g, '\n'));
    await inspector.getByRole('textbox', { name: /Tecnologia/ }).fill('');
    await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await wait();
    check('Campo obrigatório inválido preserva resultado e focaliza o erro', await inspector.getByRole('textbox', { name: /Tecnologia/ }).getAttribute('aria-invalid') === 'true' && await inspector.getByRole('textbox', { name: /Tecnologia/ }).evaluate(element => element === document.activeElement) && await output.getByText('demo-001', { exact: true }).isVisible());
    await json('{'); await inspector.getByRole('button', { name: 'Formulário', exact: true }).click();
    check('Alternar modo não descarta JSON malformado', await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).inputValue() === '{' && await inspector.getByText('Conversão não concluída', { exact: true }).isVisible());
    await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); check('JSON inválido tem erro de sintaxe próprio', await inspector.getByText('Sintaxe JSON não reconhecida', { exact: true }).isVisible());
    const unknown = '{"technology":"Java","extra":{"keep":true}}'; await json(unknown); await inspector.getByRole('button', { name: 'Formulário', exact: true }).click(); check('Campos não representáveis permanecem no JSON', await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).inputValue() === unknown);
    await inspector.getByRole('button', { name: 'Validar parâmetros', exact: true }).click(); check('Validação identifica caminho do campo desconhecido', (await inspector.innerText()).includes('$.extra'));
    await json('{"technology":"Java","limit":0}'); await inspector.getByRole('button', { name: 'Validar parâmetros', exact: true }).click(); check('Zero é preservado e validado pelos limites do exemplo', (await inspector.innerText()).includes('$.limit') && (await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).inputValue()).includes(':0'));
    await json('{"technology":null}'); await inspector.getByRole('button', { name: 'Formulário', exact: true }).click(); check('Null não sofre coerção para string', await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).inputValue() === '{"technology":null}');
    await json('{"technology":"Java"}'); await inspector.getByRole('button', { name: 'Formulário', exact: true }).click(); check('Opcional omitido continua omitido', !(await inspector.getByRole('checkbox').isChecked()) && await inspector.getByRole('spinbutton').isDisabled());
    await inspector.getByRole('button', { name: 'JSON', exact: true }).click(); check('Formulário e JSON compartilham o mesmo rascunho', await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).inputValue() === '{"technology":"Java"}');
    await json('{"technology":"TypeScript"}'); await choose('listProjects'); await choose('findProjectsByTechnology'); await inspector.getByRole('button', { name: 'JSON', exact: true }).click(); check('Seleção preserva rascunhos por ferramenta', await inspector.getByRole('textbox', { name: 'Parâmetros em JSON', exact: true }).inputValue() === '{"technology":"TypeScript"}');
    await inspector.getByRole('button', { name: 'Restaurar exemplo', exact: true }).click();
    for (const name of ['findProjectsByTechnology', 'listProjects', 'listSkills', 'findExperiencesByTechnology', 'getSkillEvidence', 'getExperienceDetails', 'findEducationsByStatus', 'countCompletedCourses', 'getCompletedCourseStatistics', 'calculateExperienceDuration']) {
      await choose(name); await run(); check(`Exemplo executável: ${name}`, await output.getByText('Execução concluída', { exact: true }).isVisible());
    }
    await json('{"startDate":"2024-01-01","endDate":"2024-01-01"}'); await run(); await output.getByRole('button', { name: 'JSON do resultado', exact: true }).click(); check('Intervalo de zero dias é sucesso com valor zero', JSON.parse(await output.locator('pre.mcp-json-code').innerText()).totalDays === 0 && await output.getByText('Execução concluída', { exact: true }).isVisible());
    await json('{"startDate":"2023-02-30","endDate":"2024-01-01"}'); await inspector.getByRole('button', { name: 'Validar parâmetros', exact: true }).click(); check('Datas inexistentes são rejeitadas sem normalização', (await inspector.innerText()).includes('$.startDate'));
    await choose('findProjectsByTechnology'); await inspector.getByRole('button', { name: 'Restaurar exemplo', exact: true }).click();
    for (const [scenario, title] of [['empty','Execução sem registros'], ['tool-error','Falha na ferramenta'], ['transport-error','Falha de transporte'], ['protocol-error','Erro de protocolo JSON-RPC'], ['timeout','Tempo de execução excedido'], ['not-found','Ferramenta não encontrada'], ['unknown','Execução não confirmada'], ['truncated','Resultado truncado'], ['unsupported','Formato não suportado']]) {
      await inspector.getByRole('combobox', { name: 'Cenário da demonstração', exact: true }).selectOption(scenario); await run(); check(`Estado demonstrativo distinto: ${scenario}`, await output.getByText(title, { exact: true }).isVisible());
      if (scenario === 'truncated') { await output.getByRole('button', { name: 'Copiar trecho JSON', exact: true }).click(); await wait(); check('Cópia limitada é explicitamente identificada', JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).visibleItems.length === 2 && (await output.innerText()).includes('2 de 3')); }
      await page.screenshot({ path: path.join(__dirname, `state-${scenario}.png`), fullPage: true });
    }
    await nav('Histórico de execuções'); check('Histórico contém apenas ações locais e respeita limite 20', await root.locator('.mcp-history-table tbody > tr').count() === 20 && (await root.innerText()).includes('demo-local'));
    await root.getByRole('button', { name: 'Limpar histórico', exact: true }).click(); check('Limpeza exige confirmação explícita', await root.getByRole('button', { name: 'Confirmar limpeza', exact: true }).isVisible()); await root.getByRole('button', { name: 'Cancelar', exact: true }).click(); check('Cancelar mantém o histórico', await root.locator('.mcp-history-table tbody > tr').count() === 20);
    await root.getByRole('button', { name: /Inspecionar execução demo-/ }).first().click(); check('Inspecionar histórico restaura snapshot sem nova execução', await output.getByText('Formato não suportado', { exact: true }).isVisible());
    await nav('Histórico de execuções'); await root.getByRole('button', { name: 'Limpar histórico', exact: true }).click(); await root.getByRole('button', { name: 'Confirmar limpeza', exact: true }).click(); check('Limpeza local remove registros', await root.getByRole('heading', { name: 'Nenhuma execução registrada', exact: true }).isVisible());
    await nav('Configurações'); await root.getByRole('combobox', { name: 'Prévia de conexão', exact: true }).selectOption('connected'); check('Prévia conectada nunca altera transporte real', (await root.innerText()).includes('O transporte real permanece não configurado.') && await root.getByText('Não configurada', { exact: true }).count() >= 2);
    for (const state of ['empty', 'loading', 'error', 'stale']) {
      await root.getByRole('combobox', { name: 'Prévia do catálogo local', exact: true }).selectOption(state); await nav('Playground'); check(`Catálogo ${state}: execução bloqueada`, await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).isDisabled()); await page.screenshot({ path: path.join(__dirname, `catalog-${state}.png`), fullPage: true }); await nav('Configurações');
    }
    await root.getByRole('combobox', { name: 'Prévia do catálogo local', exact: true }).selectOption('ready'); await nav('Explorador de ferramentas'); check('Explorer apresenta schema identificado como ilustrativo', (await inspector.locator('pre.mcp-json-code').innerText()).includes('não verificado no servidor MCP'));
    await nav('Visão geral'); check('Overview não inventa capabilities ou versão do servidor', (await root.innerText()).includes('Não negociados') && (await root.innerText()).includes('Não consultadas'));
    for (const width of [1440, 1024, 768, 390, 320]) for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: 1000 }); await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' });
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) { await page.getByRole('switch', { name: 'Tema escuro', exact: true }).click(); await wait(750); }
      check(`${width}px ${theme}: sem overflow ou perda de semântica`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await page.locator('main').count() === 1);
      await page.screenshot({ path: path.join(__dirname, `${width}-${theme}-initial.png`), fullPage: true }); await run(); await page.screenshot({ path: path.join(__dirname, `${width}-${theme}-result.png`), fullPage: true });
      if (width < 1280) { await choose('listSkills'); check(`${width}px ${theme}: seleção mobile continua acessível`, await inspector.getByRole('heading', { name: 'listSkills', exact: true }).isVisible()); }
    }
    await page.setViewportSize({ width: 1440, height: 1000 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await choose('findProjectsByTechnology'); await run(); check('Movimento reduzido preserva resultado sem transforms ativos', await root.locator('[data-console-motion]').evaluateAll(elements => elements.every(element => ['none','matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(element).transform))));
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true }).click(); await page.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click(); await page.keyboard.press('Escape'); await run(); check('Preferência manual compartilhada também reduz o console', await page.evaluate(() => document.documentElement.dataset.reducedMotion === 'true') && await root.locator('[data-console-motion]').evaluateAll(elements => elements.every(element => getComputedStyle(element).transform === 'none')));
    await page.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true }).click(); await page.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click(); await page.keyboard.press('Escape');
    for (const route of ['/', '/portfolio-ai', '/portfolio-knowledge-service', '/mcp-portfolio-server']) { await page.goto('http://localhost:3000' + route, { waitUntil: 'networkidle' }); check(`Rota preservada: ${route}`, await page.locator('main').count() === 1 && await page.getByRole('heading', { level: 1 }).count() === 1); }
    check('Nenhuma requisição de negócio ou host externo partiu da aplicação', results.requests.every(request => request.method === 'GET' && new URL(request.url).origin === 'http://localhost:3000'));
  } catch (error) { results.errors.push(error.stack || String(error)); console.error(error); }
  finally { await context.close(); await browser.close(); await fs.writeFile(path.join(__dirname, 'validation-results.json'), JSON.stringify(results, null, 2) + '\n'); console.log(JSON.stringify({ checks: results.checks.length, failures: results.checks.filter(check => !check.pass), errors: results.errors, resources: results.resources })); if (results.checks.some(check => !check.pass) || results.errors.length) process.exitCode = 1; }
})();
