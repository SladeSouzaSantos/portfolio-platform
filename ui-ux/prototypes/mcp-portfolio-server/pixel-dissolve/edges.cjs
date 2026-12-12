const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const result = { checks: [], errors: [], phases: [] };
const check = (name, pass, detail) => { result.checks.push({name,pass:!!pass,detail}); console.log(pass?'OK:':'FALHOU:',name,JSON.stringify(detail||'')); };
(async()=>{
  const outputDir=path.resolve(process.env.MCP_PIXEL_EVIDENCE_DIR||__dirname);await fs.mkdir(outputDir,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',error=>result.errors.push(error.message));
  const idle=()=>page.waitForFunction(()=>document.querySelector('[data-pixel-state]')?.dataset.pixelState==='idle');
  const click=async(area)=>{await page.locator('.mcp-desktop-areas [data-area="'+area+'"]').click();await idle();};
  try{
    await page.goto('http://localhost:3000/mcp-portfolio-server',{waitUntil:'networkidle'});await page.bringToFront();
    for(let i=0;i<20;i++)await page.getByRole('button',{name:'Executar demonstração',exact:true}).click();
    await click('history');
    check('Histórico real das ações mantém o limite e tabela',await page.locator('.mcp-history-table tbody tr').count()===20);
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);
    const measure=await page.evaluate(async()=>{
      const region=document.querySelector('[data-pixel-state]'),grid=document.querySelector('[data-pixel-cells]');
      const start=performance.now(),phases=[];let revealSample=null;
      const observer=new MutationObserver(()=>{phases.push({time:performance.now()-start,phase:region.dataset.pixelState,height:region.getBoundingClientRect().height});if(region.dataset.pixelState==='reveal')setTimeout(()=>{const values=[...grid.children].map(tile=>Number(getComputedStyle(tile).opacity));revealSample={hidden:values.filter(value=>value<=.001).length,visible:values.filter(value=>value>=.999).length,partial:values.filter(value=>value>.001&&value<.999).length};},240);});
      observer.observe(region,{attributes:true,attributeFilter:['data-pixel-state']});
      document.querySelector('.mcp-desktop-areas [data-area="settings"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
      await new Promise(resolve=>setTimeout(resolve,100));
      const coverage=['before','cells','after'].map(name=>{const box=document.querySelector('[data-pixel-'+name+']').getBoundingClientRect();return{top:box.top,bottom:box.bottom,left:box.left,right:box.right};});
      const old=region.getBoundingClientRect(),cell=parseFloat(getComputedStyle(grid).gridAutoRows),count=grid.children.length;
      await new Promise(resolve=>{const sample=()=>{if(region.dataset.pixelState==='idle')resolve();else requestAnimationFrame(sample);};sample();});observer.disconnect();
      return{phases,revealSample,oldHeight:old.height,cell,count,coverage,region:{top:old.top,bottom:old.bottom,left:old.left,right:old.right}};
    });result.phases=measure.phases;
    check('Histórico extenso usa células pequenas com orçamento limitado',measure.oldHeight>1000&&measure.cell>=20&&measure.cell<=40&&measure.count<=2048,measure);
    check('Superfícies fora do viewport completam a cobertura integral',measure.coverage[0].top<=measure.region.top&&measure.coverage[0].bottom>=measure.coverage[1].top&&measure.coverage[1].bottom>=measure.coverage[2].top&&measure.coverage[2].bottom>=measure.region.bottom);
    const end=measure.phases.find(phase=>phase.phase==='idle');
    check('Coreografia termina aproximadamente em 900ms',end&&end.time>=800&&end.time<=1200,{duration:end?.time,phases:measure.phases});
    const commit=measure.phases.find(phase=>phase.phase==='commit'),layout=measure.phases.find(phase=>phase.phase==='layout'),reveal=measure.phases.find(phase=>phase.phase==='reveal');
    check('Cobertura mantém aproximadamente 240ms',commit&&commit.time>=190&&commit.time<=360,{duration:commit?.time});
    check('Conciliação de altura mantém aproximadamente 120ms',layout&&reveal&&reveal.time-layout.time>=80&&reveal.time-layout.time<=220,{duration:reveal?.time-layout?.time});
    check('Revelação independente dura aproximadamente 540ms',reveal&&end&&end.time-reveal.time>=470&&end.time-reveal.time<=700,{duration:end?.time-reveal?.time});
    check('Saída alterna pixels ocultos, parciais e ainda visíveis',measure.revealSample&&measure.revealSample.hidden>0&&measure.revealSample.visible>0&&measure.revealSample.partial>0,measure.revealSample);
    await click('history');
    await page.evaluate(()=>document.querySelector('.mcp-desktop-areas [data-area="overview"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})));await page.waitForTimeout(60);await page.evaluate(()=>scrollBy(0,80));await idle();
    check('Scroll durante a cobertura conclui sem deixar controles inertes',await page.locator('[data-console-area]').getAttribute('data-console-area')==='overview'&&await page.locator('[data-pixel-content]').evaluate(element=>!element.inert));
    await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);
    await page.evaluate(()=>document.querySelector('.mcp-desktop-areas [data-area="playground"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})));await page.waitForTimeout(70);await page.getByRole('switch',{name:'Tema escuro',exact:true}).click();await idle();
    check('Tema durante a animação preserva resultado e cleanup',await page.locator('[data-pixel-cells] > span').count()===0&&(await page.locator('[aria-labelledby="mcp-result-title"]').innerText()).includes('demo-020'));
    await page.evaluate(()=>document.querySelector('.mcp-desktop-areas [data-area="settings"]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})));await page.waitForTimeout(70);await page.locator('a[href="/"]').first().click();await page.waitForTimeout(800);await page.goBack();await idle();
    check('Navegação de rota e retorno executam cleanup',await page.locator('[data-pixel-cells] > span').count()===0&&await page.locator('[data-pixel-content]').evaluate(element=>!element.inert));
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{scrollTo(0,0);const root=document.querySelector('[data-mcp-console]');root.style.setProperty('--ds-pixel-duration','2400ms');root.style.setProperty('--ds-pixel-tile-duration','480ms');root.style.setProperty('--ds-pixel-reveal-tile-duration','720ms');root.style.setProperty('--ds-pixel-reveal-stagger-duration','1440ms');});await page.waitForTimeout(250);
    await page.locator('.mcp-area-trigger').click();await page.locator('.mcp-mobile-areas [data-expanding-panel] button').nth(2).click();await idle();
    await page.locator('.mcp-area-trigger').click();await page.locator('.mcp-mobile-areas [data-expanding-panel] button').nth(0).evaluate(button=>button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1})));
    await page.waitForFunction(()=>document.querySelector('[data-pixel-state]').dataset.pixelState==='cover');
    check('Mobile usa células de 24px sem aumentar a geometria',await page.locator('[data-pixel-cells]').evaluate(element=>parseFloat(getComputedStyle(element).gridAutoRows)===24));await idle();
  }catch(error){result.errors.push(error.stack||String(error));console.error(error);}
  finally{await browser.close();await fs.writeFile(path.join(outputDir,'edges-results.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks:result.checks.length,failed:result.checks.filter(item=>!item.pass),errors:result.errors}));if(result.checks.some(item=>!item.pass)||result.errors.length)process.exitCode=1;}
})();
