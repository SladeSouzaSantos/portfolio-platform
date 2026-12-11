const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const results = { checks: [], errors: [], resourceNotes: [] };
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name, pass ? '' : JSON.stringify(detail)); };

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  page.on('pageerror', error => results.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') (message.location().url.endsWith('/favicon.ico') ? results.resourceNotes : results.errors).push(message.text()); });
  const wait = (ms = 550) => page.waitForTimeout(ms);
  const trigger = page.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true });
  const panel = page.getByRole('dialog', { name: 'Preferências de aparência', exact: true });
  const ambient = page.getByRole('switch', { name: 'Fundo animado', exact: true });
  const reduce = page.getByRole('switch', { name: 'Reduzir movimento', exact: true });
  const theme = page.getByRole('switch', { name: 'Tema escuro', exact: true });
  const open = async () => { if (await trigger.getAttribute('aria-expanded') !== 'true') { await trigger.hover(); await wait(150); await trigger.click(); await wait(); } };
  const close = async () => { if (await trigger.getAttribute('aria-expanded') === 'true') { await page.keyboard.press('Escape'); await wait(200); } };
  try {
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
    await page.bringToFront();
    await wait(800);
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      for (const mode of ['light', 'dark']) {
        if (await page.evaluate(() => document.documentElement.dataset.theme) !== mode) { await theme.click(); await wait(800); }
        const before = await theme.boundingBox();
        await open();
        const bounds = await panel.boundingBox(), button = await trigger.boundingBox(), after = await theme.boundingBox();
        const visuals = await panel.evaluate(element => [...element.querySelectorAll('.ds-preference-track')].map(track => { const style = getComputedStyle(track); return { width: track.getBoundingClientRect().width, height: track.getBoundingClientRect().height, background: style.backgroundColor }; }));
        check(`${width}px ${mode}: ordem, alinhamento e tema estável`, before.x + before.width < button.x && Math.abs(before.y + before.height / 2 - button.y - button.height / 2) < 1 && before.x === after.x && before.y === after.y);
        check(`${width}px ${mode}: painel ancorado sem recorte ou overflow`, bounds.x >= 15 && bounds.x + bounds.width <= width && Math.abs(bounds.x + bounds.width - button.x - button.width) < 1 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), bounds);
        check(`${width}px ${mode}: switches visíveis e semânticos`, visuals.every(track => track.width === 44 && track.height === 24) && await ambient.getAttribute('aria-checked') === 'true' && await reduce.getAttribute('aria-checked') === 'false', visuals);
        await page.screenshot({ path: path.join(__dirname, `${width}-${mode}.png`) });
        await close();
        check(`${width}px ${mode}: Escape restaura o foco`, await trigger.evaluate(element => element === document.activeElement) && await trigger.getAttribute('aria-expanded') === 'false');
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await theme.focus();
    await page.keyboard.press('Tab');
    check('Ordem do teclado acompanha ThemeToggle → preferências', await trigger.evaluate(element => element === document.activeElement));
    await page.keyboard.press('Enter');
    check('Abertura por teclado focaliza o primeiro switch', await ambient.evaluate(element => element === document.activeElement));
    const focus = await ambient.evaluate(element => { const style = getComputedStyle(element); return { width: style.outlineWidth, style: style.outlineStyle, cursor: style.cursor }; });
    check('Foco visível e cursor pointer', parseFloat(focus.width) > 0 && focus.style !== 'none' && focus.cursor === 'pointer', focus);
    await page.keyboard.press('Tab');
    check('Tab alcança Reduzir movimento', await reduce.evaluate(element => element === document.activeElement));
    await page.keyboard.press('Space');
    await wait(100);
    check('Redução manual pausa o fundo sem alterar sua preferência', await page.evaluate(() => document.documentElement.dataset.reducedMotion === 'true' && localStorage.getItem('portfolio-platform-reduced-motion') === 'true' && localStorage.getItem('portfolio-platform-ambient-paused') !== 'true' && document.querySelector('[data-ambient-background]').dataset.ambientState !== 'running') && await ambient.isDisabled() && await ambient.getAttribute('aria-checked') === 'false');
    check('Alterar preferência mantém foco no switch acionado', await reduce.evaluate(element => element === document.activeElement));
    check('Motion Tokens e CSS decorativo são desativados', await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-route-duration')) === 0) && await panel.locator('.ds-preference-thumb').first().evaluate(element => parseFloat(getComputedStyle(element).transitionDuration) === 0));
    await page.reload({ waitUntil: 'networkidle' });
    await open();
    check('Redução manual sobrevive ao reload sem hydration mismatch', await reduce.getAttribute('aria-checked') === 'true' && await ambient.isDisabled() && await page.evaluate(() => document.documentElement.dataset.reducedMotion === 'true'));
    const second = await context.newPage();
    await second.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' });
    await page.bringToFront();
    await reduce.click();
    await wait(150);
    check('Desativar redução restaura o fundo anteriormente habilitado', await ambient.getAttribute('aria-checked') === 'true' && await ambient.isEnabled());
    await second.waitForFunction(() => document.documentElement.dataset.reducedMotion === 'false');
    check('Preferência sincroniza entre abas', true);
    await second.close();
    await ambient.click();
    await reduce.click();
    await reduce.click();
    check('Fundo pausado continua pausado após ciclo de redução', await ambient.getAttribute('aria-checked') === 'false' && await page.evaluate(() => localStorage.getItem('portfolio-platform-ambient-paused') === 'true'));
    await page.reload({ waitUntil: 'networkidle' });
    await open();
    check('Pausa individual também persiste', await ambient.getAttribute('aria-checked') === 'false');
    await ambient.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await wait(150);
    check('Sistema tem prioridade sobre escolha manual desligada', await reduce.getAttribute('aria-checked') === 'true' && await reduce.isDisabled() && await ambient.isDisabled() && await page.evaluate(() => localStorage.getItem('portfolio-platform-reduced-motion') === 'false' && document.querySelector('[data-ambient-background]').dataset.ambientState !== 'running'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await wait(150);
    check('Retorno do sistema restaura a preferência individual', await reduce.getAttribute('aria-checked') === 'false' && await ambient.getAttribute('aria-checked') === 'true');
    await close();
    await trigger.hover();
    await wait(150);
    await page.evaluate(() => { window.__canvas = document.querySelector('[data-ambient-background] canvas'); window.__frames = []; window.__capture = true; const frame = () => { if (!window.__capture) return; const root = document.querySelector('[data-appearance-preferences]'), surface = root.querySelector('[data-expanding-surface]'), theme = document.querySelector('[data-theme-control]'); window.__frames.push({ state: root.dataset.preferencesState, matrix: getComputedStyle(surface).transform, icon: root.querySelector('[data-expanding-icon]').getAttribute('d'), theme: theme.getBoundingClientRect().toJSON() }); requestAnimationFrame(frame); }; requestAnimationFrame(frame); });
    await trigger.click();
    await wait();
    await trigger.click();
    await wait(250);
    const frames = await page.evaluate(() => { window.__capture = false; return window.__frames; });
    results.frames = frames;
    check('GSAP expande, contrai e transforma o ícone sem deslocar tema', frames.some(frame => frame.state === 'opening' && frame.matrix !== 'none') && frames.some(frame => frame.state === 'closing') && new Set(frames.map(frame => frame.icon)).size > 3 && new Set(frames.map(frame => frame.theme.x)).size === 1);
    await trigger.click(); await wait(60); await trigger.click(); await wait(50); await trigger.click(); await wait();
    check('Reversões rápidas terminam abertas e funcionais', await trigger.getAttribute('aria-expanded') === 'true' && await page.locator('[data-appearance-preferences]').getAttribute('data-preferences-state') === 'open');
    await page.setViewportSize({ width: 390, height: 330 }); await wait(200);
    check('Viewport baixo mantém controles acessíveis com scroll interno', await panel.locator('[data-preferences-scroll]').evaluate(element => element.clientHeight <= innerHeight && element.scrollHeight > element.clientHeight));
    await page.mouse.click(10, 10); await wait(200);
    check('Clique externo fecha sem roubar foco para o painel', await trigger.getAttribute('aria-expanded') === 'false');
    await page.setViewportSize({ width: 390, height: 844 });
    const menu = page.locator('[data-responsive-navigation] > button');
    await menu.click(); await wait(300);
    check('Menu responsivo continua usando o motor compartilhado', await page.locator('[data-responsive-navigation]').getAttribute('data-menu-state') === 'open');
    await open();
    check('Abrir preferências fecha menu responsivo por clique externo', await menu.getAttribute('aria-expanded') === 'false');
    await menu.click(); await wait(250);
    check('Abrir menu fecha preferências', await trigger.getAttribute('aria-expanded') === 'false');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 1000 });
    for (const route of ['/portfolio-ai', '/mcp-portfolio-server', '/portfolio-knowledge-service', '/mcp-portfolio-server', '/portfolio-ai', '/']) {
      await page.locator(`.ds-desktop-nav a[href="${route}"]`).click();
      await page.waitForURL('http://localhost:3000' + route);
      await page.waitForFunction(() => document.querySelector('[data-route-shell]').dataset.routeState === 'ready' && document.querySelector('.ds-desktop-nav').dataset.navState === 'ready');
      const state = await page.evaluate(() => ({ sameCanvas: window.__canvas === document.querySelector('[data-ambient-background] canvas'), overflow: document.documentElement.scrollWidth > innerWidth, route: document.querySelector('[data-route-shell]').dataset.routeState }));
      check(`Regressão de rota: ${route}`, state.sameCanvas && !state.overflow && state.route === 'ready', state);
    }
    await open(); await reduce.click(); await close();
    await page.locator('.ds-desktop-nav a[href="/portfolio-ai"]').click(); await page.waitForURL('**/portfolio-ai'); await wait(150);
    check('Navegação com redução continua funcional sem entrada decorativa', await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ds-route-duration')) === 0) && await page.locator('[data-route-shell]').getAttribute('data-route-state') === 'ready');
    await page.locator('button').filter({ hasText: /competências técnicas/i }).first().click();
    await page.getByRole('button', { name: /enviar/i }).click(); await page.locator('[data-copy-state]').waitFor();
    const conversation = await page.locator('[data-assistant-message]').innerText();
    await open(); await reduce.click(); await close(); await theme.click(); await wait(850);
    check('Tema e preferências preservam a conversa e liberam a transição', conversation === await page.locator('[data-assistant-message]').innerText() && await page.evaluate(() => !document.documentElement.dataset.themeTransition && document.documentElement.dataset.reducedMotion === 'false'));
    const systemContext = await browser.newContext({ reducedMotion: 'reduce' });
    const systemPage = await systemContext.newPage(); await systemPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
    await systemPage.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true }).focus(); await systemPage.keyboard.press('Enter');
    check('Sem preferência armazenada, sistema reduzido mantém diálogo focalizável', await systemPage.getByRole('switch', { name: 'Reduzir movimento', exact: true }).isDisabled() && await systemPage.getByRole('dialog').evaluate(element => element === document.activeElement) && await systemPage.evaluate(() => localStorage.getItem('portfolio-platform-reduced-motion') === null && document.documentElement.dataset.reducedMotion === 'true'));
    await systemContext.close();
  } catch (error) { results.errors.push(error.stack || String(error)); console.error(error); }
  finally {
    await context.close(); await browser.close();
    await fs.writeFile(path.join(__dirname, 'validation-results.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify({ checks: results.checks.length, failures: results.checks.filter(item => !item.pass), errors: results.errors, resourceNotes: results.resourceNotes }));
    if (results.errors.length || results.checks.some(item => !item.pass)) process.exitCode = 1;
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
