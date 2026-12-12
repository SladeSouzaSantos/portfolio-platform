const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const result = { checks: [], errors: [], palettes: [] };
const check = (name, pass, detail) => { result.checks.push({name,pass:!!pass,detail}); console.log(pass?'OK:':'FALHOU:',name,pass?'':JSON.stringify(detail)); };
(async()=>{
  const outputDir=path.resolve(process.env.MCP_PIXEL_EVIDENCE_DIR||__dirname);await fs.mkdir(outputDir,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',error=>result.errors.push(error.message));
  const idle=()=>page.waitForFunction(()=>document.querySelector('[data-pixel-state]').dataset.pixelState==='idle');
  try {
    await page.goto('http://localhost:3000/mcp-portfolio-server',{waitUntil:'networkidle'});await page.bringToFront();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(500);
    for(const width of [1440,390])for(const theme of ['light','dark']){
      await page.setViewportSize({width,height:1000});
      if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme){await page.getByRole('switch',{name:'Tema escuro',exact:true}).click();await page.waitForTimeout(650);}
      await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);
      // Apenas no teste: oito vezes mais lento para inspecionar cada fase cromática.
      await page.evaluate(()=>{const root=document.querySelector('[data-mcp-console]');root.style.setProperty('--ds-pixel-duration','4800ms');root.style.setProperty('--ds-pixel-tile-duration','960ms');root.style.setProperty('--ds-pixel-reveal-tile-duration','1440ms');root.style.setProperty('--ds-pixel-reveal-stagger-duration','2880ms');root.style.setProperty('--ds-nav-duration','4800ms');});
      if(width<1024) await page.locator('.mcp-area-trigger').click();
      await page.evaluate(()=>{
        const region=document.querySelector('[data-pixel-state]'),grid=document.querySelector('[data-pixel-cells]');
        window.toneSamples=[];
        const snapshot=()=>{
          const style=getComputedStyle(grid),cell=parseFloat(style.gridAutoRows),columns=style.gridTemplateColumns.split(' ').length,first=Math.round(parseFloat(style.top)/cell)*columns;
          const nodes=[...grid.children];if(!nodes.length)return;
          window.toneSamples.push({phase:region.dataset.pixelState,columns,cell,gridZ:getComputedStyle(grid).zIndex,veilZ:getComputedStyle(document.querySelector('[data-pixel-veil]')).zIndex,veil:getComputedStyle(document.querySelector('[data-pixel-veil]')).visibility,tiles:nodes.map((node,index)=>({coordinate:first+index,tone:node.dataset.pixelTone,color:getComputedStyle(node).backgroundColor}))});
        };
        window.toneObserver=new MutationObserver(snapshot);window.toneObserver.observe(region,{subtree:true,childList:true,attributes:true,attributeFilter:['data-pixel-state']});
        const current=document.querySelector('[data-console-area]').dataset.consoleArea;
        const area=current==='overview'?'playground':'overview';
        const button=getComputedStyle(document.querySelector('.mcp-desktop-areas')).display!=='none'?document.querySelector('.mcp-desktop-areas [data-area="'+area+'"]'):document.querySelectorAll('.mcp-mobile-areas [data-expanding-panel] button')[area==='overview'?0:2];
        button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
      });
      await page.waitForFunction(()=>document.querySelector('[data-pixel-state]').dataset.pixelState==='cover');await page.waitForTimeout(300);
      await page.screenshot({path:path.join(outputDir,width+'-'+theme+'-cover.png')});
      await page.waitForFunction(()=>document.querySelector('[data-pixel-state]').dataset.pixelState==='layout');
      await page.screenshot({path:path.join(outputDir,width+'-'+theme+'-covered.png')});
      await page.waitForFunction(()=>document.querySelector('[data-pixel-state]').dataset.pixelState==='reveal');await page.waitForTimeout(200);
      await page.screenshot({path:path.join(outputDir,width+'-'+theme+'-reveal.png')});await idle();
      const samples=await page.evaluate(()=>{window.toneObserver.disconnect();return window.toneSamples;});
      const first=samples[0],counts=[0,1,2].map(tone=>first.tiles.filter(tile=>tile.tone===String(tone)).length);
      const colors=[...new Set(first.tiles.map(tile=>tile.color))];
      result.palettes.push({width,theme,colors,counts,samples});
      check(`${width} ${theme}: três tons equilibrados`,colors.length===3&&Math.max(...counts)-Math.min(...counts)<=16,{counts,colors});
      const baseline=new Map();let stable=true;
      for(const sample of samples)for(const tile of sample.tiles){const previous=baseline.get(tile.coordinate);if(previous&&(previous.tone!==tile.tone||previous.color!==tile.color))stable=false;baseline.set(tile.coordinate,tile);}
      check(`${width} ${theme}: cores estáveis por coordenada da cobertura à revelação`,stable&&samples.some(sample=>sample.phase==='cover')&&samples.some(sample=>sample.phase==='layout')&&samples.some(sample=>sample.phase==='reveal'));
      const correlations=[1,first.columns,first.columns*2].map(lag=>{const pairs=first.tiles.slice(lag);return pairs.filter((tile,index)=>tile.tone===first.tiles[index].tone).length/pairs.length;});
      check(`${width} ${theme}: sem alinhamento cromático por linha/coluna`,correlations.every(value=>value<.58),correlations);
      check(`${width} ${theme}: véu neutro não apaga a paleta`,samples.filter(sample=>sample.veil==='visible').every(sample=>Number(sample.gridZ)>(Number(sample.veilZ)||0)));
      check(`${width} ${theme}: geometria e cleanup preservados`,[24,32].includes(first.cell)&&await page.locator('[data-pixel-cells] > span').count()===0&&await page.locator('[data-pixel-content]').evaluate(element=>!element.inert));
      await page.evaluate(()=>{const root=document.querySelector('[data-mcp-console]');['--ds-pixel-duration','--ds-pixel-tile-duration','--ds-nav-duration','--ds-pixel-reveal-tile-duration','--ds-pixel-reveal-stagger-duration'].forEach(name=>root.style.removeProperty(name));});
    }
  }catch(error){result.errors.push(error.stack||String(error));console.error(error);}
  finally{await browser.close();await fs.writeFile(path.join(outputDir,'colors-results.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks:result.checks.length,failed:result.checks.filter(item=>!item.pass),errors:result.errors}));if(result.checks.some(item=>!item.pass)||result.errors.length)process.exitCode=1;}
})();
