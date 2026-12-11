const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const results = { interruptions: [], history: {}, favicon: [] };
  for (const native of [true, false]) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    if (!native) await context.addInitScript(() => document.startViewTransition = undefined);
    const page = await context.newPage();
    page.on('response', response => { if (response.status() >= 400) results.favicon.push({ native, url: response.url(), status: response.status() }); });
    await page.goto('http://localhost:3000/portfolio-ai', { waitUntil: 'networkidle' });
    for (const to of ['/mcp-portfolio-server', '/portfolio-knowledge-service', '/']) {
      await page.locator(`.ds-desktop-nav a[href="${to}"]`).click();
      await page.waitForURL('http://localhost:3000' + to);
      await page.waitForTimeout(75);
    }
    await page.waitForTimeout(900);
    results.interruptions.push(await page.evaluate(native => ({ native, url: location.pathname, route: document.querySelector('[data-route-shell]').dataset.routeState, nav: document.querySelector('.ds-desktop-nav').dataset.navState, active: document.querySelector('.ds-desktop-nav a[aria-current=page]').getAttribute('href'), vars: document.documentElement.style.cssText, overflow: document.documentElement.scrollWidth > innerWidth }), native));
    await page.locator('.ds-desktop-nav a[href="/portfolio-ai"]').click();
    await page.waitForURL('**/portfolio-ai');
    await page.locator('button').filter({ hasText: /competências técnicas/i }).first().click();
    await page.getByRole('button', { name: /enviar/i }).click();
    await page.locator('[data-copy-state]').waitFor();
    await page.waitForTimeout(800);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const before = await page.evaluate(() => scrollY);
    await page.evaluate(() => document.querySelector('.ds-desktop-nav a[href="/"]').click());
    await page.waitForURL('http://localhost:3000/');
    await page.waitForTimeout(800);
    await page.goBack();
    await page.waitForURL('**/portfolio-ai');
    await page.waitForTimeout(800);
    results.history[native ? 'native' : 'fallback'] = { before, after: await page.evaluate(() => scrollY), conversation: await page.locator('[data-copy-state]').count() };
    await page.goForward();
    await page.waitForTimeout(800);
    await page.locator('.ds-desktop-nav a[href="/mcp-portfolio-server"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForURL('**/mcp-portfolio-server');
    await page.goBack();
    await page.goForward();
    const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('.ds-desktop-nav a[href="/portfolio-ai"]').click({ modifiers: ['Control'] })]);
    await popup.waitForLoadState('networkidle');
    await popup.close();
    await context.close();
  }
  await browser.close();
  await fs.writeFile(path.join(__dirname, 'edge-case-results.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
  if (results.interruptions.some(result => result.url !== '/' || result.active !== '/' || result.nav !== 'ready' || result.route !== 'ready' || result.overflow || result.vars.includes('--ds-route-')) || Object.values(results.history).some(result => Math.abs(result.before - result.after) > 2 || !result.conversation)) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
