// Evidência local: usa o Playwright já disponível, sem dependência da aplicação.
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, recordVideo: { dir: __dirname, size: { width: 1440, height: 1000 } } });
  const page = await context.newPage();
  await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
  const video = page.video();
  await page.waitForTimeout(800);
  for (const route of ['/portfolio-ai', '/mcp-portfolio-server', '/portfolio-knowledge-service', '/mcp-portfolio-server', '/portfolio-ai', '/']) {
    await page.locator(`.ds-desktop-nav a[href="${route}"]`).click();
    await page.waitForURL('http://localhost:3000' + route);
    await page.waitForTimeout(900);
  }
  await page.getByRole('switch').click();
  await page.waitForTimeout(800);
  for (const route of ['/portfolio-ai', '/']) {
    await page.locator(`.ds-desktop-nav a[href="${route}"]`).click();
    await page.waitForURL('http://localhost:3000' + route);
    await page.waitForTimeout(900);
  }
  await context.close();
  const temporary = await video.path();
  await video.saveAs(path.join(__dirname, 'directional-transitions.webm'));
  await fs.unlink(temporary);

  // Capturas de inspeção: pausa explícita de todos os participantes no mesmo ponto.
  const capture = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  for (const [from, to, name] of [['/', '/portfolio-ai', 'right'], ['/portfolio-ai', '/', 'left']]) {
    await capture.goto('http://localhost:3000' + from, { waitUntil: 'networkidle' });
    await capture.evaluate(() => {
      document.addEventListener('platform-page-arriving', () => requestAnimationFrame(() => {
        for (const animation of document.getAnimations()) {
          const effect = animation.effect;
          if (effect?.pseudoElement?.includes('platform-page') || effect?.target?.hasAttribute?.('data-navigation-indicator')) {
            animation.pause();
            animation.currentTime = 300;
          }
        }
        window.__pausedPair = true;
      }), { once: true });
    });
    await capture.locator(`.ds-desktop-nav a[href="${to}"]`).click();
    await capture.waitForFunction(() => window.__pausedPair);
    await capture.screenshot({ path: path.join(__dirname, `midpoint-${name}.png`) });
    await capture.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));
  }
  await browser.close();
  console.log('Gravação natural e duas capturas pausadas em 300 ms salvas.');
})().catch(error => { console.error(error); process.exitCode = 1; });
