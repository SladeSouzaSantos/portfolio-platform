const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const results = { checks: [], errors: [] };
const check = (name, pass, detail) => { results.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name); };
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, recordVideo: { dir: __dirname, size: { width: 1440, height: 1000 } } });
  const page = await context.newPage();
  page.on('pageerror', error => results.errors.push(error.message));
  const button = page.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true });
  const theme = page.getByRole('switch', { name: 'Tema escuro', exact: true });
  try {
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
    await button.hover(); await page.waitForTimeout(250);
    await page.evaluate(() => {
      window.__frames = []; window.__sampling = true;
      const frame = () => {
        if (!window.__sampling) return;
        const root = document.querySelector('[data-appearance-preferences]'), content = root.querySelector('[data-expanding-content]'), surface = root.querySelector('[data-expanding-surface]');
        const clip = getComputedStyle(content).clipPath, values = (clip.match(/[-\d.]+px/g) || []).map(parseFloat);
        if (values.length === 4 && ['opening', 'closing'].includes(root.dataset.preferencesState)) {
          const box = content.getBoundingClientRect(), shape = surface.getBoundingClientRect();
          window.__frames.push({ clip, state: root.dataset.preferencesState, leftError: Math.abs(box.x + values[3] - shape.x), bottomError: Math.abs(box.bottom - values[2] - shape.bottom) });
        }
        requestAnimationFrame(frame);
      }; requestAnimationFrame(frame);
    });
    await button.click(); await page.waitForTimeout(650); await button.click(); await page.waitForTimeout(350);
    const frames = await page.evaluate(() => { window.__sampling = false; return window.__frames; });
    results.frames = frames;
    check('Máscara acompanha a superfície nos dois sentidos', frames.some(frame => frame.state === 'opening') && frames.some(frame => frame.state === 'closing') && frames.every(frame => frame.leftError < 1 && frame.bottomError < 1), { samples: frames.length, maxLeft: Math.max(...frames.map(frame => frame.leftError)), maxBottom: Math.max(...frames.map(frame => frame.bottomError)) });
    for (const mode of ['light', 'dark']) {
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== mode) { await theme.click(); await page.waitForTimeout(750); }
      await button.click(); await page.waitForTimeout(450);
      const contrast = await page.locator('[data-appearance-preferences]').evaluate(root => {
        const luminance = value => { const channels = value.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => { const channel = value / 255; return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4; }); return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722; };
        const ratio = (a, b) => { const values = [luminance(a), luminance(b)].sort((a, b) => b - a); return (values[0] + .05) / (values[1] + .05); };
        const background = getComputedStyle(root.querySelector('[data-expanding-surface]')).backgroundColor;
        return { text: [...root.querySelectorAll('h2, [id$="-subtitle"], [id$="-help"]')].map(element => ratio(getComputedStyle(element).color, background)), control: ratio(getComputedStyle(root.querySelector('.ds-preference-track')).backgroundColor, background), border: ratio(getComputedStyle(root.querySelector('button')).borderTopColor, getComputedStyle(document.body).backgroundColor) };
      });
      check(`${mode}: contraste de texto e controles`, contrast.text.every(value => value >= 4.5) && contrast.control >= 3 && contrast.border >= 3, contrast);
      await page.waitForTimeout(300); await button.click(); await page.waitForTimeout(350);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await button.click(); await page.waitForTimeout(600);
    await page.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click(); await page.waitForTimeout(400);
    check('A máscara não esconde controles quando movimento é reduzido', await page.getByRole('dialog').locator('[data-expanding-content]').evaluate(element => getComputedStyle(element).clipPath === 'none'));
    await page.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click(); await page.waitForTimeout(400);
    await button.click(); await page.waitForTimeout(300); await theme.click(); await page.waitForTimeout(750); await button.click(); await page.waitForTimeout(500); await button.click(); await page.waitForTimeout(400);
    const blocked = await browser.newContext();
    await blocked.addInitScript(() => { for (const method of ['getItem', 'setItem']) Object.defineProperty(Storage.prototype, method, { value() { throw new DOMException('Blocked', 'SecurityError'); } }); });
    const blockedPage = await blocked.newPage(); blockedPage.on('pageerror', error => results.errors.push(error.message));
    await blockedPage.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
    await blockedPage.getByRole('button', { name: 'Preferências de aparência e acessibilidade', exact: true }).click();
    await blockedPage.getByRole('switch', { name: 'Reduzir movimento', exact: true }).click();
    check('Armazenamento bloqueado mantém preferência na sessão', await blockedPage.evaluate(() => document.documentElement.dataset.reducedMotion === 'true') && await blockedPage.getByRole('switch', { name: 'Fundo animado', exact: true }).isDisabled());
    await blocked.close();
  } catch (error) { results.errors.push(error.stack || String(error)); }
  finally {
    const video = page.video(); await context.close(); const temporary = await video.path(); await video.saveAs(path.join(__dirname, 'appearance-preferences.webm')); await fs.unlink(temporary); await browser.close();
    await fs.writeFile(path.join(__dirname, 'polish-results.json'), JSON.stringify(results, null, 2) + '\n');
    console.log(JSON.stringify(results)); if (results.errors.length || results.checks.some(check => !check.pass)) process.exitCode = 1;
  }
})();
