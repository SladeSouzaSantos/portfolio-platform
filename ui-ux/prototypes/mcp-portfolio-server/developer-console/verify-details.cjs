const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const result = { checks: [], errors: [] };
const check = (name, pass, detail) => { result.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name); };
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage(); page.on('pageerror', error => result.errors.push(error.message));
  const root = page.locator('[data-mcp-console]'), inspector = root.locator('[aria-labelledby="mcp-tool-title"]'), output = root.locator('[aria-labelledby="mcp-result-title"]');
  try {
    await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' }); await page.bringToFront();
    const radius = await inspector.locator('input[name=technology]').evaluate(element => getComputedStyle(element).borderRadius);
    check('Controles usam o raio existente do Design System', parseFloat(radius) > 0, radius);
    await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).click(); await page.waitForTimeout(350);
    await output.getByRole('button', { name: 'JSON do resultado', exact: true }).click();
    const visible = await output.locator('pre').textContent();
    await output.getByRole('button', { name: 'Copiar JSON', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[aria-labelledby="mcp-result-title"] [data-console-copy]')?.dataset.consoleCopy === 'success');
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    check('Cópia integral preserva todos os dados do JSON', JSON.stringify(JSON.parse(visible)) === JSON.stringify(JSON.parse(copied)), { visibleLength: visible.length, clipboardLength: copied.length, equalNormalizingNewlines: visible.replace(/\r\n/g, '\n') === copied.replace(/\r\n/g, '\n') });
    await page.setViewportSize({ width: 320, height: 844 });
    await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError'); }; });
    await output.locator('[data-console-copy]').click(); await page.waitForTimeout(350);
    check('Falha de cópia é anunciada e permite seleção sem overflow', await output.locator('[data-console-copy]').getAttribute('data-console-copy') === 'error' && await output.getByText('Não foi possível copiar o conteúdo. Selecione o texto e copie manualmente.', { exact: true }).count() > 0 && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: path.join(__dirname, '320-copy-error.png'), fullPage: true });
    await page.evaluate(() => { const range = document.createRange(); range.selectNodeContents(document.querySelector('[aria-labelledby="mcp-result-title"] pre')); getSelection().removeAllRanges(); getSelection().addRange(range); });
    check('Texto integral permanece selecionável', JSON.stringify(JSON.parse(await page.evaluate(() => getSelection().toString()))) === JSON.stringify(JSON.parse(visible)));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await inspector.getByRole('button', { name: 'Executar demonstração', exact: true }).dblclick(); await page.waitForTimeout(350);
    await root.getByRole('navigation').getByRole('button', { name: /^Histórico de execuções/ }).click();
    check('Duplo clique não duplica execução', await root.locator('ol > li').count() === 2);
    await root.getByRole('button', { name: 'Limpar histórico', exact: true }).click(); await root.getByRole('button', { name: 'Cancelar', exact: true }).click();
    check('Cancelar limpeza restaura o foco ao acionador', await root.getByRole('button', { name: 'Limpar histórico', exact: true }).evaluate(element => element === document.activeElement));
    await root.getByRole('button', { name: 'Limpar histórico', exact: true }).click(); await root.getByRole('button', { name: 'Confirmar limpeza', exact: true }).click();
    check('Confirmar limpeza focaliza o título preservado', await page.locator('#mcp-history-title').evaluate(element => element === document.activeElement));
    await root.getByRole('navigation').getByRole('button', { name: 'Playground', exact: true }).click();
    for (const mode of ['light', 'dark']) {
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== mode) { await page.getByRole('switch', { name: 'Tema escuro', exact: true }).click(); await page.waitForTimeout(750); }
      const contrast = await inspector.evaluate(element => {
        const luminance = color => { const values = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => { const c = value / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return values[0] * .2126 + values[1] * .7152 + values[2] * .0722; };
        const ratio = (a, b) => { const pair = [luminance(a), luminance(b)].sort((a,b) => b-a); return (pair[0]+.05)/(pair[1]+.05); };
        const background = getComputedStyle(element).backgroundColor, body = getComputedStyle(element.querySelector('p')).color, button = getComputedStyle(element.querySelector('.mcp-primary'));
        return { text: ratio(body, background), primary: ratio(button.color, button.backgroundColor) };
      });
      check(`${mode}: contraste do texto e da ação principal`, contrast.text >= 4.5 && contrast.primary >= 4.5, contrast);
    }
  } catch(error) { result.errors.push(error.stack || String(error)); result.diagnostic = await page.evaluate(() => ({ url: location.href, ready: document.readyState, hidden: document.hidden, busy: document.querySelector('[aria-labelledby="mcp-tool-title"]')?.getAttribute('aria-busy'), buttons: [...document.querySelectorAll('[data-mcp-console] form button')].map(button => ({ text: button.textContent, disabled: button.disabled })), text: document.querySelector('[aria-labelledby="mcp-result-title"]')?.textContent })); await page.screenshot({ path: path.join(__dirname, 'details-diagnostic.png'), fullPage: true }); }
  finally { await context.close(); await browser.close(); await fs.writeFile(path.join(__dirname,'details-results.json'),JSON.stringify(result,null,2)+'\n'); console.log(JSON.stringify(result)); if(result.errors.length||result.checks.some(check=>!check.pass))process.exitCode=1; }
})();
