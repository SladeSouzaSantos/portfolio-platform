const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, recordVideo: { dir: __dirname, size: { width: 1440, height: 1000 } } });
  const page = await context.newPage(), measurements = { checks: [], ambient: [] };
  await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' }); await page.bringToFront(); await page.waitForTimeout(700);
  // A gravação preserva a velocidade original; não desacelera o ticker nem altera tokens.
  for (const area of ['overview', 'explorer', 'playground', 'settings', 'history', 'playground']) {
    const nav = page.locator(`.mcp-desktop-areas [data-area="${area}"]`); await nav.click();
    await page.waitForFunction(() => document.querySelector('[data-pixel-state]')?.dataset.pixelState === 'idle'); await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await page.waitForTimeout(350);
  await page.locator('.mcp-desktop-areas [data-area="overview"]').evaluate(button => button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
  await page.waitForTimeout(760);
  await page.locator('.mcp-desktop-areas [data-area="playground"]').click(); await page.waitForFunction(() => document.querySelector('[data-pixel-state]')?.dataset.pixelState === 'idle');
  const keyboardTarget = page.locator('.mcp-desktop-areas [data-area="history"]'); await keyboardTarget.focus(); await keyboardTarget.press('Enter');
  measurements.checks.push({ name: 'Indicador também posiciona imediatamente na seleção por teclado', pass: await page.locator('[data-console-indicator]').evaluate(element => { const active = element.parentElement.querySelector('[aria-current="page"]'); return Math.abs(element.getBoundingClientRect().left - active.getBoundingClientRect().left) < 1; }) });
  await page.locator('.mcp-desktop-areas [data-area="playground"]').click(); await page.waitForFunction(() => document.querySelector('[data-pixel-state]')?.dataset.pixelState === 'idle');
  for (const theme of ['light', 'dark']) {
    if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) { await page.getByRole('switch', { name: 'Tema escuro', exact: true }).click(); await page.waitForTimeout(650); }
    for (const position of ['middle', 'bottom']) {
      await page.evaluate(position => scrollTo(0, position === 'middle' ? (document.documentElement.scrollHeight - innerHeight) / 2 : document.documentElement.scrollHeight), position); await page.waitForTimeout(120);
      measurements.ambient.push(await page.locator('.ds-ambient').evaluate((element, context) => { const box = element.getBoundingClientRect(), canvas = element.querySelector('canvas'); return { ...context, top: box.top, bottom: box.bottom, width: box.width, height: box.height, viewport: innerHeight, canvas: !!canvas }; }, { theme, position }));
      await page.screenshot({ path: path.join(__dirname, `ambient-${theme}-${position}.png`) });
    }
  }
  measurements.checks.push({ name: 'Fundo mantém cobertura do viewport durante scroll real', pass: measurements.ambient.every(sample => sample.top === 0 && sample.bottom === sample.viewport) });
  // Sai da rota durante a cobertura e volta pelo histórico nativo.
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('.mcp-desktop-areas [data-area="settings"]').evaluate(button => button.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 })));
  await page.waitForTimeout(70); await page.locator('a[href="/portfolio-ai"]').first().click(); await page.waitForTimeout(800); await page.goBack(); await page.waitForTimeout(900);
  measurements.checks.push({ name: 'Sair durante cobertura e voltar não deixa overlay ou inert', pass: await page.locator('[data-pixel-state]').getAttribute('data-pixel-state') === 'idle' && await page.locator('[data-pixel-content]').evaluate(element => !element.inert) });
  const video = page.video(); await context.close(); await video.saveAs(path.join(__dirname, 'pixel-grid.webm')); await video.delete(); await browser.close();
  await fs.writeFile(path.join(__dirname, 'record-results.json'), JSON.stringify(measurements, null, 2) + '\n'); console.log(JSON.stringify(measurements));
  if (measurements.checks.some(check => !check.pass)) process.exitCode = 1;
})();
