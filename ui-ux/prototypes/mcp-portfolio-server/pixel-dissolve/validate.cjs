const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const result = { checks: [], errors: [], traces: [] };
const check = (name, pass, detail) => { result.checks.push({ name, pass: !!pass, detail }); console.log(pass ? 'OK:' : 'FALHOU:', name, pass ? '' : JSON.stringify(detail)); };
(async () => {
  const outputDir = path.resolve(process.env.MCP_PIXEL_EVIDENCE_DIR || __dirname);
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'], recordVideo: { dir: outputDir, size: { width: 1440, height: 1000 } } });
  const page = await context.newPage(); page.on('pageerror', error => result.errors.push(error.message));
  const root = page.locator('[data-mcp-console]');
  const idle = () => page.waitForFunction(() => document.querySelector('[data-pixel-state]')?.dataset.pixelState === 'idle');
  async function select(area, keyboard = false) {
    const desktop = root.locator(`.mcp-desktop-areas [data-area="${area}"]`);
    if (await desktop.isVisible()) { if (keyboard) await desktop.press('Enter'); else await desktop.click(); }
    else { await root.locator('.mcp-area-trigger').click(); await root.locator('[data-expanding-panel] button').nth(['overview','explorer','playground','history','settings'].indexOf(area)).click(); }
    await idle();
  }
  async function trace(area) {
    return page.evaluate(async area => {
      const region = document.querySelector('[data-pixel-state]'), content = document.querySelector('[data-console-area]'), header = document.querySelector('.mcp-heading'), status = document.querySelector('.mcp-status');
      const frames = [], commits = [], start = performance.now();
      const observer = new MutationObserver(() => { const tiles = [...document.querySelectorAll('[data-pixel-cells] > span')]; commits.push({ area: content.dataset.consoleArea, veil: getComputedStyle(document.querySelector('[data-pixel-veil]')).visibility, inert: document.querySelector('[data-pixel-content]').inert, minOpacity: Math.min(...tiles.map(tile => Number(getComputedStyle(tile).opacity))), minScale: Math.min(...tiles.map(tile => Number(getComputedStyle(tile).transform.match(/matrix\(([^,]+)/)?.[1] || 0))) }); });
      observer.observe(content, { attributes: true, attributeFilter: ['data-console-area'] });
      document.querySelector(`.mcp-desktop-areas [data-area="${area}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      await new Promise(resolve => {
        const sample = () => {
          const tiles = [...document.querySelectorAll('[data-pixel-cells] > span')], box = region.getBoundingClientRect();
          const sampled = tiles.filter((_, index) => index % Math.max(1, Math.floor(tiles.length / 40)) === 0);
          const styles = sampled.map(tile => getComputedStyle(tile)), opacity = styles.map(style => Number(style.opacity)), scales = styles.map(style => Number(style.transform.match(/matrix\(([^,]+)/)?.[1] || 0));
          const grid = document.querySelector('[data-pixel-cells]'), gridStyle = getComputedStyle(grid), cell = parseFloat(gridStyle.gridAutoRows);
          frames.push({ time: performance.now() - start, phase: region.dataset.pixelState, area: content.dataset.consoleArea, height: box.height, header: header.getBoundingClientRect().top, status: status.getBoundingClientRect().top, scrollY, cell, count: tiles.length, min: Math.min(...opacity), max: Math.max(...opacity), minScale: Math.min(...scales), maxScale: Math.max(...scales), colors: [...new Set(styles.map(style => style.backgroundColor))], indicator: getComputedStyle(document.querySelector('[data-console-indicator]')).transform, gridWidth: grid.getBoundingClientRect().width, veil: getComputedStyle(document.querySelector('[data-pixel-veil]')).visibility });
          if (performance.now() - start < 900 || (region.dataset.pixelState !== 'idle' && performance.now() - start < 5000)) requestAnimationFrame(sample); else resolve();
        }; requestAnimationFrame(sample);
      }); observer.disconnect(); return { area, frames, commits };
    }, area);
  }
  try {
    await page.goto('http://localhost:3000/mcp-portfolio-server', { waitUntil: 'networkidle' }); await page.bringToFront(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(600);
    await select('overview'); await select('playground');
    for (const area of ['overview','explorer','playground','history','settings']) {
      const sample = await trace(area); result.traces.push(sample);
      const cover = sample.frames.filter(frame => frame.phase === 'cover'), layout = sample.frames.filter(frame => frame.phase === 'layout'), reveal = sample.frames.filter(frame => frame.phase === 'reveal');
      check(`${area}: pixels pequenos, três tonalidades e orçamento preservado`, sample.frames.filter(frame => frame.count).every(frame => frame.cell >= 20 && frame.cell <= 40 && frame.count <= 2048 && frame.colors.length === 3));
      check(`${area}: cobertura completa e opaca antes do commit`, sample.commits.length > 0 && sample.commits.every(commit => commit.veil === 'visible' && commit.inert && commit.minOpacity >= .999 && commit.minScale >= .999));
      check(`${area}: escala e opacidade variam nas duas fases`, cover.some(frame => frame.minScale < .7 && frame.maxScale > .7 && frame.min < frame.max) && reveal.some(frame => frame.minScale < .7 && frame.maxScale > .7 && frame.min < frame.max));
      check(`${area}: layout opaco, malha sem deformação na revelação`, layout.length > 0 && layout.every(frame => frame.veil === 'visible') && new Set(reveal.map(frame => frame.height)).size === 1 && new Set(reveal.map(frame => frame.cell)).size === 1);
      check(`${area}: menu sincronizado, topo/status/scroll imóveis`, new Set(cover.map(frame => frame.indicator)).size > 2 && new Set(sample.frames.map(frame => frame.header)).size === 1 && new Set(sample.frames.map(frame => frame.status)).size === 1 && new Set(sample.frames.map(frame => frame.scrollY)).size === 1, { indicatorFrames: new Set(cover.map(frame => frame.indicator)).size, firstFrame: sample.frames[0]?.time });
      check(`${area}: cleanup remove as células`, await root.locator('[data-pixel-cells] > span').count() === 0 && await root.locator('[data-pixel-content]').evaluate(element => !element.inert));
    }
    // O último pedido prevalece durante cobertura, conciliação de altura e revelação.
    for (const delay of [60,260,430]) {
      await page.evaluate(async delay => { const click = area => document.querySelector(`.mcp-desktop-areas [data-area="${area}"]`).dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})); click('overview'); await new Promise(resolve => setTimeout(resolve,delay)); click('playground'); click('history'); click('explorer'); },delay); await idle();
      check(`Última seleção preservada em ${delay}ms`, await root.locator('[data-console-area]').getAttribute('data-console-area') === 'explorer'); await select('settings');
    }
    await select('playground'); await root.locator('input[name="technology"]').fill('TypeScript'); await root.getByRole('button',{name:'Executar demonstração',exact:true}).click();
    await select('history'); await select('explorer'); await select('playground');
    check('Rascunho e resultado sobrevivem às áreas', await root.locator('input[name="technology"]').inputValue() === 'TypeScript' && (await root.locator('[aria-labelledby="mcp-result-title"]').innerText()).includes('demo-001'));
    // A mesma coreografia, oito vezes mais lenta, exclusivamente no contexto de teste.
    await page.evaluate(() => { const root = document.querySelector('[data-mcp-console]'); root.style.setProperty('--ds-pixel-duration','4800ms'); root.style.setProperty('--ds-pixel-tile-duration','960ms');root.style.setProperty('--ds-pixel-reveal-tile-duration','1440ms');root.style.setProperty('--ds-pixel-reveal-stagger-duration','2880ms'); root.style.setProperty('--ds-nav-duration','4800ms'); document.querySelector('.mcp-desktop-areas [data-area="overview"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})); });
    await page.waitForFunction(() => document.querySelector('[data-pixel-state]').dataset.pixelState === 'cover'); await page.waitForTimeout(350); await page.screenshot({path:path.join(outputDir,'slow-cover.png')});
    await page.waitForFunction(() => document.querySelector('[data-pixel-state]').dataset.pixelState === 'layout'); await page.screenshot({path:path.join(outputDir,'slow-covered.png')});
    await page.waitForFunction(() => document.querySelector('[data-pixel-state]').dataset.pixelState === 'reveal'); await page.waitForTimeout(300); await page.screenshot({path:path.join(outputDir,'slow-reveal.png')}); await idle();
    await page.evaluate(() => { const root = document.querySelector('[data-mcp-console]'); ['--ds-pixel-duration','--ds-pixel-tile-duration','--ds-nav-duration','--ds-pixel-reveal-tile-duration','--ds-pixel-reveal-stagger-duration'].forEach(name => root.style.removeProperty(name)); });
    for (const width of [1920,1440,1024,390,320]) for (const theme of ['light','dark']) {
      await page.setViewportSize({width,height:1000});
      if (await page.evaluate(() => document.documentElement.dataset.theme) !== theme) { await page.getByRole('switch',{name:'Tema escuro',exact:true}).click(); await page.waitForTimeout(650); }
      await select('playground'); await select('overview');
      check(`${width} ${theme}: sem overflow ou resíduos`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await root.locator('[data-pixel-cells] > span').count() === 0);
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.evaluate(() => document.querySelector('.mcp-desktop-areas [data-area="settings"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))); await page.waitForTimeout(70); await page.emulateMedia({reducedMotion:'reduce'}); await idle();
    check('Redução do sistema interrompe e remove a malha', await root.locator('[data-pixel-cells] > span').count() === 0 && await root.locator('[data-console-area]').getAttribute('data-console-area') === 'settings');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.getByRole('button',{name:'Preferências de aparência e acessibilidade',exact:true}).click(); await page.getByRole('switch',{name:'Reduzir movimento',exact:true}).click(); await page.keyboard.press('Escape'); await select('overview');
    check('Preferência manual mantém troca imediata', await root.locator('[data-pixel-state]').getAttribute('data-pixel-state') === 'idle' && await root.locator('[data-pixel-cells] > span').count() === 0);
    await page.getByRole('button',{name:'Preferências de aparência e acessibilidade',exact:true}).click(); await page.getByRole('switch',{name:'Reduzir movimento',exact:true}).click(); await page.keyboard.press('Escape');
    await select('history',true); check('Teclado mantém troca imediata e foco', await root.locator('[data-pixel-state]').getAttribute('data-pixel-state') === 'idle' && await root.locator('.mcp-desktop-areas [data-area="history"]').evaluate(element => element === document.activeElement));
    await page.evaluate(() => document.querySelector('.mcp-desktop-areas [data-area="settings"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))); await page.waitForTimeout(80); await page.setViewportSize({width:1024,height:900}); await idle();
    check('Resize resolve a intenção pendente e libera o conteúdo', await root.locator('[data-console-area]').getAttribute('data-console-area') === 'settings' && await root.locator('[data-pixel-content]').evaluate(element=>!element.inert));
  } catch(error) { result.errors.push(error.stack || String(error)); console.error(error); }
  finally { const video=page.video(); await context.close(); await video.saveAs(path.join(outputDir,'pixel-dissolve.webm')); await video.delete(); await browser.close(); await fs.writeFile(path.join(outputDir,'results.json'),JSON.stringify(result,null,2)+'\n'); console.log(JSON.stringify({checks:result.checks.length,failed:result.checks.filter(item=>!item.pass),errors:result.errors})); if(result.checks.some(item=>!item.pass)||result.errors.length)process.exitCode=1; }
})();
