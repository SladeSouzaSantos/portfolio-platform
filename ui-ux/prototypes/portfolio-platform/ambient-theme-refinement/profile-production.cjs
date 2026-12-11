const fs = require("node:fs/promises");
const path = require("node:path");
const net = require("node:net");
const { spawn } = require("node:child_process");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname,"../../../..");
const requireProject = createRequire(path.join(root,"package.json"));
const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
  const socket=net.createServer();
  await new Promise(resolve=>socket.listen(0,"127.0.0.1",resolve));
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  const server=spawn(process.execPath,[requireProject.resolve("next/dist/bin/next"),"start","--port",String(port),"--hostname","127.0.0.1"],{cwd:root,windowsHide:true,stdio:"pipe"});
  let log="";server.stdout.on("data",data=>log+=data);server.stderr.on("data",data=>log+=data);
  let browser;
  try{
    const url=`http://127.0.0.1:${port}/portfolio-ai`;
    let ready=false;
    for(let attempt=0;attempt<100;attempt++){
      if(server.exitCode!==null)throw new Error(log);
      try{if((await fetch(url)).ok){ready=true;break;}}catch{}
      await wait(100);
    }
    if(!ready)throw new Error("Servidor de produção não iniciou: "+log);
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe"});
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    await context.addInitScript(()=>{
      window.__profile={draws:0,tasks:[]};
      const original=WebGLRenderingContext.prototype.drawArrays;
      WebGLRenderingContext.prototype.drawArrays=function(...args){window.__profile.draws++;return original.apply(this,args);};
      try{new PerformanceObserver(list=>window.__profile.tasks.push(...list.getEntries().map(task=>({start:task.startTime,duration:task.duration})))).observe({type:"longtask",buffered:true});}catch{}
    });
    const page=await context.newPage();
    const errors=[];page.on("pageerror",error=>errors.push(error.message));
    await page.goto(url,{waitUntil:"networkidle"});await page.bringToFront();
    await page.locator("[data-ambient-state=running]").waitFor();
    await wait(1000);
    const before=await page.evaluate(()=>({draws:window.__profile.draws,now:performance.now()}));
    await wait(3000);
    const result=await page.evaluate(before=>{
      const canvas=document.querySelector("[data-ambient-background] canvas"),gl=canvas.getContext("webgl"),debug=gl.getExtension("WEBGL_debug_renderer_info");
      return{sampleMs:performance.now()-before.now,draws:window.__profile.draws-before.draws,longTasks:window.__profile.tasks.filter(task=>task.start>=before.now),canvas:{width:canvas.width,height:canvas.height},renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
    },before);
    result.drawsPerSecond=result.draws*1000/result.sampleMs;
    result.context="Produção local, Chrome headless, sem gravação; amostra curta, sem baseline de CPU/GPU.";result.errors=errors;
    await fs.writeFile(path.join(__dirname,"production-performance.json"),JSON.stringify(result,null,2)+"\n");
    console.log(JSON.stringify(result,null,2));
    if(errors.length)process.exitCode=1;
  }finally{await browser?.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;});
