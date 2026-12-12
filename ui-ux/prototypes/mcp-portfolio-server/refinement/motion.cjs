// Executar com PLAYWRIGHT_PATH apontando para a instalação já disponível no ambiente.
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const result = { checks: [], errors: [], samples: [], performance: {} };
const check = (name, pass, detail) => { result.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name, pass ? '' : JSON.stringify(detail)); };
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage(); page.on('pageerror', error => result.errors.push(error.message));
  const root = page.locator('[data-mcp-console]');
  const inspector = root.locator('[aria-labelledby="mcp-tool-title"]'), output = root.locator('[aria-labelledby="mcp-result-title"]');
  const idle = () => page.waitForFunction(() => document.querySelector('[data-pixel-state]')?.dataset.pixelState === 'idle');
  async function nav(area) {
    const button = root.locator(`.mcp-desktop-areas [data-area="${area}"]`);
    if (await button.isVisible()) await button.click();
    else { await root.locator('.mcp-area-trigger').click(); await root.locator('[data-expanding-panel] button').filter({ hasText: ({ overview: 'Visão geral', explorer: 'Explorador de ferramentas', playground: 'Playground', history: 'Histórico de execuções', settings: 'Configurações' })[area] }).click(); }
    await idle();
  }
  try {
    await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' });
    await page.bringToFront(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
    await nav('overview'); await nav('playground');
    await page.evaluate(() => {
      window.motionLongTasks = [];
      window.motionObserver = new PerformanceObserver(list => list.getEntries().forEach(entry => window.motionLongTasks.push({ start: entry.startTime, duration: entry.duration })));
      window.motionObserver.observe({ type: 'longtask', buffered: false });
    });
    // Uma seleção por ponteiro: acompanha o indicador e a malha no mesmo relógio.
    const samples = await page.evaluate(async () => {
      const region = document.querySelector('[data-pixel-state]'), view = document.querySelector('[data-console-area]'), header = document.querySelector('body > header') || document.querySelector('header'), status = document.querySelector('.mcp-status');
      const start = performance.now(), frames = [], commits = [];
      const observer = new MutationObserver(() => {
        const cells = [...document.querySelectorAll('[data-pixel-overlay] > span:not([hidden])')];
        commits.push({ area: view.dataset.consoleArea, opacity: Math.min(...cells.map(cell => Number(getComputedStyle(cell).opacity))), inert: document.querySelector('[data-pixel-content]').inert });
      });
      observer.observe(view, { attributes: true, attributeFilter: ['data-console-area'] });
      document.querySelector('.mcp-desktop-areas [data-area="overview"]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      await new Promise(resolve => {
        function frame() {
          const cells = [...document.querySelectorAll('[data-pixel-overlay] > span:not([hidden])')];
          const values = cells.map(cell => Number(getComputedStyle(cell).opacity));
          frames.push({ time: performance.now() - start, state: region.dataset.pixelState, area: view.dataset.consoleArea, min: Math.min(...values), max: Math.max(...values), cells: cells.length, indicator: getComputedStyle(document.querySelector('[data-console-indicator]')).transform, headerY: header.getBoundingClientRect().top, statusY: status.getBoundingClientRect().top, scrollY });
          if (performance.now() - start < 950 || (region.dataset.pixelState !== 'idle' && performance.now() - start < 4000)) requestAnimationFrame(frame); else resolve();
        } requestAnimationFrame(frame);
      }); observer.disconnect(); return { frames, commits };
    });
    result.samples = samples;
    check('Cobertura em stagger e revelação em pixels ocorrem antes/depois do commit', samples.frames.some(frame => frame.state === 'cover' && frame.max > frame.min + .1) && samples.frames.some(frame => frame.state === 'reveal' && frame.max > frame.min + .1) && samples.commits.every(commit => commit.opacity >= .999 && commit.inert));
    check('Indicador se desloca junto da malha', new Set(samples.frames.filter(frame => frame.state === 'cover').map(frame => frame.indicator)).size > 3);
    check('Header, status e scroll permanecem imóveis', new Set(samples.frames.map(frame => frame.headerY)).size === 1 && new Set(samples.frames.map(frame => frame.statusY)).size === 1 && new Set(samples.frames.map(frame => frame.scrollY)).size === 1);
    const active = samples.frames.filter(frame => frame.state !== 'idle');
    check('Transição completa perto de 600ms e malha limitada a 240 células', active.at(-1).time < 750 && active.at(-1).time > 450 && Math.max(...samples.frames.map(frame => frame.cells)) <= 240, { lastActiveMs: active.at(-1).time, frames: active.length });
    check('Após a revelação não há overlay ou controles inertes', await root.locator('[data-pixel-overlay]').evaluate(element => getComputedStyle(element).visibility === 'hidden') && await root.locator('[data-pixel-content]').evaluate(element => !element.inert));
    // Última intenção vence nas duas fases, inclusive ao retornar à área atual.
    for (const delay of [70, 330, 470]) {
      await page.evaluate(async delay => {
        const click = area => document.querySelector(`.mcp-desktop-areas [data-area="${area}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
        click('playground'); await new Promise(resolve => setTimeout(resolve, delay)); click('settings'); click('history'); click('explorer');
      }, delay); await idle();
      check(`Cliques consecutivos em ${delay}ms mantêm a última seleção`, await root.locator('[data-console-area]').getAttribute('data-console-area') === 'explorer');
      await nav('overview');
    }
    await nav('playground');
    await inspector.getByRole('textbox', { name: /Tecnologia/ }).fill('TypeScript');
    await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).click();
    const tool = await root.locator('#mcp-tool-title').textContent();
    await nav('settings'); await nav('explorer'); await nav('playground');
    check('Rascunho, seleção, resultado e histórico sobrevivem às áreas', await inspector.getByRole('textbox', { name: /Tecnologia/ }).inputValue() === 'TypeScript' && await root.locator('#mcp-tool-title').textContent() === tool && (await output.innerText()).includes('demo-001'));
    await output.getByRole('button', { name: 'JSON do resultado' }).click();
    const json = await output.locator('.mcp-json-code').textContent();
    await output.getByRole('button', { name: 'Copiar JSON', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-console-copy]')?.dataset.consoleCopy === 'success');
    check('Linhas numeradas não contaminam a cópia', JSON.stringify(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))) === JSON.stringify(JSON.parse(json)));
    await output.locator('.mcp-json-code').evaluate(element => { const range = document.createRange(); range.selectNodeContents(element); getSelection().removeAllRanges(); getSelection().addRange(range); });
    check('JSON completo continua selecionável', JSON.stringify(JSON.parse(await page.evaluate(() => getSelection().toString()))) === JSON.stringify(JSON.parse(json)));
    await output.getByRole('button', { name: 'Formatado', exact: true }).click();
    const summary = output.locator('summary').first();
    await summary.click(); await page.waitForTimeout(250);
    check('Árvore recolhe com cleanup', !(await output.locator('details').first().getAttribute('open') !== null) && await output.locator('[data-tree-content]').first().evaluate(element => !element.style.height));
    await summary.press('Enter'); check('Árvore expande imediatamente por teclado', await output.locator('details').first().getAttribute('open') !== null);
    await nav('history'); await root.getByRole('combobox', { name: 'Filtrar histórico por estado' }).selectOption('tool-error');
    check('Filtro de histórico tem vazio específico', await root.getByText('Nenhuma execução corresponde aos filtros.', { exact: true }).isVisible());
    await root.getByRole('combobox', { name: 'Filtrar histórico por estado' }).selectOption('');
    check('Histórico desktop usa tabela com cabeçalhos', await root.getByRole('table').count() === 1 && await root.getByRole('columnheader').count() === 5);
    await root.getByRole('button', { name: 'Limpar histórico', exact: true }).click(); check('Confirmação focaliza cancelamento', await root.getByRole('button', { name: 'Cancelar', exact: true }).evaluate(element => element === document.activeElement));
    await root.getByRole('button', { name: 'Cancelar', exact: true }).click();
    // Desktop e telefone: cinco áreas em ambos os temas.
    for (const width of [1440, 390]) for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: 1000 });
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) { await page.getByRole('switch', { name: 'Tema escuro', exact: true }).click(); await page.waitForTimeout(650); }
      for (const area of ['overview', 'explorer', 'playground', 'history', 'settings']) { await nav(area); check(`${width} ${theme} ${area}: sem overflow ou overlay preso`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await root.locator('[data-pixel-content]').evaluate(element => !element.inert)); await page.screenshot({ path: path.join(__dirname, `${width}-${theme}-${area}.png`), fullPage: true }); }
    }
    await page.setViewportSize({ width: 390, height: 844 }); await nav('playground');
    const parameters = root.getByRole('tab', { name: 'Parâmetros', exact: true }); await parameters.click();
    await parameters.press('ArrowLeft');
    check('Abas mobile têm foco roving e setas', await root.getByRole('tab', { name: 'Ferramentas', exact: true }).evaluate(element => element === document.activeElement && element.getAttribute('aria-selected') === 'true'));
    await root.getByRole('button', { name: /^listSkills / }).click();
    check('Selecionar ferramenta abre parâmetros sem deslocar scroll', await parameters.getAttribute('aria-selected') === 'true' && await root.locator('#mcp-tool-title').evaluate(element => element === document.activeElement));
    const beforeY = await page.evaluate(() => scrollY); await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).click();
    const afterY = await page.evaluate(() => scrollY);
    check('Execução abre resultado mobile e mantém foco visível', await root.getByRole('tab', { name: 'Resultado', exact: true }).getAttribute('aria-selected') === 'true' && await root.locator('#mcp-result-title').evaluate(element => element === document.activeElement), { beforeY, afterY });
    const trigger = root.locator('.mcp-area-trigger'); await trigger.click(); await page.keyboard.press('Tab');
    check('Menu mobile revela superfície com controle de foco', await trigger.getAttribute('aria-expanded') === 'true' && await root.locator('[data-expanding-panel]').evaluate(element => !element.inert && element.contains(document.activeElement)));
    await page.keyboard.press('Escape'); check('Escape fecha e devolve foco', await trigger.getAttribute('aria-expanded') === 'false' && await trigger.evaluate(element => element === document.activeElement));
    await trigger.click(); await root.locator('[data-expanding-panel] button').first().focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    check('Tab para fora fecha sem armadilha', await trigger.getAttribute('aria-expanded') === 'false');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.evaluate(() => document.querySelector('.mcp-desktop-areas [data-area="overview"]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
    await page.waitForTimeout(70); await page.emulateMedia({ reducedMotion: 'reduce' }); await idle();
    check('Ativar redução no meio da cobertura conclui sem overlay', await root.locator('[data-console-area]').getAttribute('data-console-area') === 'overview' && await root.locator('[data-pixel-content]').evaluate(element => !element.inert));
    await page.emulateMedia({ reducedMotion: 'reduce' }); await nav('settings');
    check('Preferência do sistema troca áreas sem pixelização', await root.locator('[data-pixel-state]').getAttribute('data-pixel-state') === 'idle');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true }).click(); await page.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click(); await page.keyboard.press('Escape');
    await nav('overview'); check('Preferência manual elimina malha e movimento', await page.evaluate(() => document.documentElement.dataset.reducedMotion === 'true') && await root.locator('[data-pixel-state]').getAttribute('data-pixel-state') === 'idle');
    await page.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true }).click(); await page.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click(); await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('.mcp-desktop-areas [data-area="playground"]').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
    await page.waitForTimeout(90); await page.setViewportSize({ width: 1024, height: 900 }); await idle();
    check('Resize conclui com segurança a seleção pendente', await root.locator('[data-console-area]').getAttribute('data-console-area') === 'playground');
    await page.setViewportSize({ width: 1440, height: 1000 }); await nav('settings');
    const keyButton = root.locator('.mcp-desktop-areas [data-area="history"]'); await keyButton.focus(); await keyButton.press('Enter');
    check('Navegação por teclado troca a área imediatamente', await root.locator('[data-console-area]').getAttribute('data-console-area') === 'history' && await root.locator('[data-pixel-state]').getAttribute('data-pixel-state') === 'idle');
    await page.setViewportSize({ width: 667, height: 375 }); await root.locator('.mcp-area-trigger').scrollIntoViewIfNeeded(); await root.locator('.mcp-area-trigger').click(); await page.waitForTimeout(250);
    check('Menu em paisagem cabe no viewport e mantém rolagem interna', await root.locator('[data-expanding-content]').evaluate(element => { const box = element.getBoundingClientRect(); return box.top >= -1 && box.bottom <= innerHeight + 1; })); await page.keyboard.press('Escape');
    result.performance = await page.evaluate(() => ({ longTasks: window.motionLongTasks, domNodes: document.querySelectorAll('*').length, pixels: document.querySelectorAll('[data-pixel-overlay] > span').length }));
  } catch (error) { result.errors.push(error.stack || String(error)); console.error(error); await page.screenshot({ path: path.join(__dirname, 'motion-diagnostic.png'), fullPage: true }); }
  finally { await context.close(); await browser.close(); await fs.writeFile(path.join(__dirname, 'motion-results.json'), JSON.stringify(result, null, 2) + '\n'); console.log(JSON.stringify({ checks: result.checks.length, failures: result.checks.filter(item => !item.pass), errors: result.errors })); if (result.checks.some(item => !item.pass) || result.errors.length) process.exitCode = 1; }
})();
