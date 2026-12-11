const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addInitScript(() => {
    window.__themeEvents = [];
    new MutationObserver(() => {
      if (document.documentElement.dataset.themeTransition) window.__themeEvents.push(document.documentElement.dataset.themeTransition);
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-theme-transition'] });
  });
  const page = await context.newPage();
  const results = { checks: [], errors: [], resourceNotes: [] };
  const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name); };
  page.on('pageerror', error => results.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') (message.location().url.endsWith('/favicon.ico') ? results.resourceNotes : results.errors).push(message.text()); });
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  await page.bringToFront();
  await page.waitForTimeout(800);
  const preferences = page.locator('[data-motion-preferences]');
  const summary = preferences.locator('summary');
  check('Rodapé não contém controles de movimento', await page.locator('footer button').count() === 0);
  check('Preferências começam recolhidas e têm nome acessível', !(await preferences.evaluate(element => element.open)) && await summary.innerText() === 'Preferências de movimento');
  await summary.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  check('Teclado abre preferências e alcança a pausa', await page.getByRole('button', { name: 'Pausar movimento do fundo', exact: true }).evaluate(element => element === document.activeElement));
  const focus = await page.evaluate(() => { const style = getComputedStyle(document.activeElement); return { width: style.outlineWidth, style: style.outlineStyle }; });
  check('Foco do controle é visível', parseFloat(focus.width) > 0 && focus.style !== 'none', focus);
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  check('Pausa manual persiste e interrompe o renderer', await page.evaluate(() => localStorage.getItem('portfolio-platform-ambient-paused') === 'true' && document.querySelector('[data-ambient-background]').dataset.ambientState !== 'running'));
  await page.reload({ waitUntil: 'networkidle' });
  await summary.click();
  check('Preferência de pausa sobrevive ao reload', await page.getByRole('button', { name: 'Retomar movimento do fundo', exact: true }).isVisible());
  await page.getByRole('button', { name: 'Retomar movimento do fundo', exact: true }).click();
  await page.waitForTimeout(200);
  check('Retomar limpa a pausa manual', await page.evaluate(() => localStorage.getItem('portfolio-platform-ambient-paused') === 'false'));
  await page.evaluate(() => { window.__ambientCanvas = document.querySelector('[data-ambient-background] canvas'); });
  const oldTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.getByRole('switch').click();
  await page.waitForTimeout(850);
  check('Troca de tema preserva revelação nativa e canvas', await page.evaluate(old => document.documentElement.dataset.theme !== old && window.__themeEvents.includes('reveal') && !document.documentElement.dataset.themeTransition && window.__ambientCanvas === document.querySelector('[data-ambient-background] canvas'), oldTheme));
  await summary.click();
  await page.locator('.ds-desktop-nav a[href="/portfolio-ai"]').click();
  await page.waitForURL('**/portfolio-ai');
  await page.waitForTimeout(750);
  await page.evaluate(() => {
    window.__homeY = [];
    window.__sampling = true;
    const sample = () => {
      if (!window.__sampling) return;
      const title = document.querySelector('[data-home-intro] h1');
      const y = title?.getBoundingClientRect().y;
      if (location.pathname === '/' && y > 0 && document.querySelector('[data-route-shell]').dataset.routeState) window.__homeY.push(y);
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.locator('.ds-desktop-nav a[href="/"]').click();
  await page.waitForURL('http://localhost:3000/');
  await page.waitForTimeout(1400);
  const home = await page.evaluate(() => { window.__sampling = false; return { min: Math.min(...window.__homeY), max: Math.max(...window.__homeY), sameCanvas: window.__ambientCanvas === document.querySelector('[data-ambient-background] canvas'), route: document.querySelector('[data-route-shell]').dataset.routeState, nav: document.querySelector('.ds-desktop-nav').dataset.navState }; });
  check('Navegação preserva Home estável, indicador e canvas', home.max - home.min < .6 && home.sameCanvas && home.route === 'ready' && home.nav === 'ready', home);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await summary.click();
    const geometry = await preferences.locator('div').evaluate(element => { const box = element.getBoundingClientRect(); return { left: box.left, right: box.right, viewport: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth }; });
    check(`${width}px: painel cabe na tela e não gera overflow`, geometry.left >= 0 && geometry.right <= geometry.viewport && !geometry.overflow, geometry);
    await page.screenshot({ path: path.join(__dirname, `preferences-${width}.png`) });
    await summary.focus();
    await page.keyboard.press('Space');
    check(`${width}px: teclado recolhe o disclosure`, !(await preferences.evaluate(element => element.open)));
  }
  await summary.click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(200);
  check('Movimento reduzido mantém pausa do renderer e controle desabilitado', await page.getByRole('button', { name: 'Movimento do fundo reduzido', exact: true }).isDisabled() && await page.evaluate(() => document.querySelector('[data-ambient-background]').dataset.ambientState !== 'running'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForTimeout(200);
  check('Alteração da preferência do sistema não altera pausa manual', await page.getByRole('button', { name: 'Pausar movimento do fundo', exact: true }).isEnabled());
  await context.close();
  await browser.close();
  await fs.writeFile(path.join(__dirname, 'preferences-results.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify({ checks: results.checks.length, failures: results.checks.filter(check => !check.pass), errors: results.errors, resourceNotes: results.resourceNotes }));
  if (results.checks.some(check => !check.pass) || results.errors.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
