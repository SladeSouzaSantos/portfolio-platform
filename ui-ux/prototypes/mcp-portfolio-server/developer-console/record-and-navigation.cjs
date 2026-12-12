const fs = require('node:fs/promises'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, recordVideo: { dir: __dirname, size: { width: 1440, height: 1000 } } });
  const page = await context.newPage(), checks = [];
  await context.addInitScript(() => {
    window.__pair = null;
    const start = document.startViewTransition;
    if (start) document.startViewTransition = function (...args) {
      const transition = start.apply(this, args);
      transition.ready.then(() => requestAnimationFrame(() => {
        const animations = document.getAnimations().filter(animation => animation.effect?.pseudoElement?.includes('platform-page'));
        if (animations.length) window.__pair = animations.map(animation => ({ pseudo: animation.effect.pseudoElement, timing: animation.effect.getTiming(), keyframes: animation.effect.getKeyframes() }));
      })).catch(() => {});
      return transition;
    };
  });
  await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' });
  const root = page.locator('[data-mcp-console]');
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== 'dark') { await page.getByRole('switch', { name: 'Tema escuro', exact: true }).click(); await page.waitForTimeout(850); }
  await root.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await page.waitForTimeout(650);
  await root.getByRole('button', { name: 'JSON do resultado', exact: true }).click(); await page.waitForTimeout(650);
  await root.getByRole('combobox', { name: 'Cenário da demonstração', exact: true }).selectOption('tool-error');
  await root.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await page.waitForTimeout(650);
  await root.getByRole('navigation').getByRole('button', { name: 'Explorador de ferramentas', exact: true }).click(); await page.waitForTimeout(650);
  await root.getByRole('button', { name: /^getCompletedCourseStatistics / }).click(); await page.waitForTimeout(650);
  await root.getByRole('navigation').getByRole('button', { name: /^Histórico de execuções/ }).click(); await page.waitForTimeout(650);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('combobox', { name: 'Área do console', exact: true }).selectOption('playground');
  await root.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await page.waitForTimeout(650);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' });
  await root.getByRole('button', { name: 'Executar demonstração', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#mcp-result-title') === document.activeElement);
  await page.evaluate(() => {
    window.__canvas = document.querySelector('[data-ambient-background] canvas'); window.__homeY = []; window.__sampling = true;
    const sample = () => { if (!window.__sampling) return; const title = document.querySelector('[data-home-intro] h1'); const y = title?.getBoundingClientRect().y; if (location.pathname === '/' && y > 0) window.__homeY.push(y); requestAnimationFrame(sample); }; requestAnimationFrame(sample);
    scrollTo(0, document.body.scrollHeight);
  });
  await page.waitForTimeout(300);
  const originalScroll = await page.evaluate(() => scrollY);
  await page.evaluate(() => document.querySelector('.ds-desktop-nav a[href="/"]').click());
  await page.waitForURL('http://localhost:3000/');
  await page.waitForFunction(() => document.querySelector('[data-route-shell]').dataset.routeState === 'ready'); await page.waitForTimeout(800);
  const proof = await page.evaluate(() => { window.__sampling = false; return { pair: window.__pair, minY: Math.min(...window.__homeY), maxY: Math.max(...window.__homeY), scrollY, canvasPreserved: window.__canvas === document.querySelector('[data-ambient-background] canvas') }; });
  const old = proof.pair?.find(animation => animation.pseudo.startsWith('::view-transition-old')), next = proof.pair?.find(animation => animation.pseudo.startsWith('::view-transition-new'));
  checks.push({ name: 'MCP extenso → Home mantém dois snapshots direcionais', pass: !!old && !!next && old.timing.duration === 600 && parseFloat(old.keyframes.at(-1).translate) < -100 && parseFloat(next.keyframes[0].translate) > 100 });
  checks.push({ name: 'Home chega sem salto vertical após o console', pass: proof.maxY - proof.minY < .6 && proof.scrollY === 0 });
  checks.push({ name: 'AmbientBackground mantém a instância entre páginas', pass: proof.canvasPreserved });
  await page.goBack(); await page.waitForURL('**/mcp-portfolio-server'); await page.waitForTimeout(800);
  const restored = await page.evaluate(() => ({ scroll: scrollY, record: document.querySelector('[aria-labelledby="mcp-result-title"]')?.textContent.includes('demo-001') }));
  checks.push({ name: 'Voltar restaura resultado e scroll sem reaplicar foco', pass: restored.record && Math.abs(restored.scroll - originalScroll) < 2, detail: { before: originalScroll, after: restored.scroll } });
  const video = page.video(); await context.close(); const temporary = await video.path(); await video.saveAs(path.join(__dirname, 'developer-console.webm')); await fs.unlink(temporary); await browser.close();
  await fs.writeFile(path.join(__dirname, 'navigation-results.json'), JSON.stringify({ checks, proof }, null, 2) + '\n'); console.log(JSON.stringify({ checks })); if (checks.some(check => !check.pass)) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
