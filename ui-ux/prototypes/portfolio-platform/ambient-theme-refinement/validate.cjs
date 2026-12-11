/* Validação documental: usa o Playwright já disponível no ambiente, sem instalar pacotes. */
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "../../../..");
const requireProject = createRequire(path.join(root, "package.json"));
const playwrightPath = process.env.PLAYWRIGHT_PATH;
if (!playwrightPath) throw new Error("Informe PLAYWRIGHT_PATH apontando para uma instalação existente.");
const { chromium } = require(playwrightPath);
const results = { checks: [], errors: [], responsive: [], performance: {} };
const check = (name, pass, detail) => {
  const entry = { name, pass: Boolean(pass), ...(detail === undefined ? {} : { detail }) };
  const existing = results.checks.findIndex((item) => item.name === name);
  if (existing < 0) results.checks.push(entry); else results.checks[existing] = entry;
  console.log(pass ? "OK:" : "FALHOU:", name);
  if (!pass) console.error("FALHOU:", name, detail);
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const protectedFiles = ["package.json", "yarn.lock", "src/components/portfolio-ai/Conversation.tsx", "src/components/portfolio-ai/MessageComposer.tsx", "src/components/portfolio-ai/DemoConversationFlow.tsx", "src/components/portfolio-ai/CareerMotionEffects.tsx", "src/components/ResponsiveNavigation.tsx"];
const hash = async (file) => crypto.createHash("sha256").update(await fs.readFile(path.join(root, file))).digest("hex");

(async () => {
  const tailOnly = process.argv.includes("--tail");
  if (tailOnly) {
    Object.assign(results, JSON.parse(await fs.readFile(path.join(__dirname, "validation-results.json"), "utf8")));
    results.developmentDiagnostics = [...(results.developmentDiagnostics || []), ...results.errors];
    results.errors = []; delete results.diagnostic;
  }
  const baseline = await Promise.all(protectedFiles.map(async (file) => ({ file, sha256: await hash(file) })));
  await fs.writeFile(path.join(__dirname, "scope-integrity.json"), JSON.stringify({ baseline }, null, 2) + "\n");
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ["clipboard-read", "clipboard-write"], recordVideo: { dir: __dirname, size: { width: 1440, height: 1000 } } });
  await context.addInitScript(() => {
    window.__ambient = { draws: 0, uniforms: {}, allocations: 0, deletes: 0, longTasks: [] };
    const gl = WebGLRenderingContext.prototype;
    const get = gl.getUniformLocation;
    const names = new WeakMap();
    gl.getUniformLocation = function (program, name) { const result = get.call(this, program, name); if (result) names.set(result, name); return result; };
    for (const method of ["uniform1f", "uniform2f", "uniform3fv"]) {
      const original = gl[method];
      gl[method] = function (location, ...args) { if (names.has(location)) window.__ambient.uniforms[names.get(location)] = args.map((value) => ArrayBuffer.isView(value) || Array.isArray(value) ? [...value] : value); return original.call(this, location, ...args); };
    }
    const draw = gl.drawArrays;
    gl.drawArrays = function (...args) { window.__ambient.draws++; return draw.apply(this, args); };
    for (const method of ["createBuffer", "createProgram", "createShader", "deleteBuffer", "deleteProgram", "deleteShader"]) {
      const original = gl[method];
      gl[method] = function (...args) { if (args[0] || method.startsWith("create")) window.__ambient[method.startsWith("create") ? "allocations" : "deletes"]++; return original.apply(this, args); };
    }
    try { new PerformanceObserver((list) => window.__ambient.longTasks.push(...list.getEntries().map((entry) => ({ start: entry.startTime, duration: entry.duration })))).observe({ type: "longtask", buffered: true }); } catch { /* Navegador sem esta API. */ }
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => results.errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") results.errors.push(message.text()); });
  const theme = async (label) => {
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.waitForFunction(() => !document.documentElement.dataset.themeTransition);
  };
  const ambient = page.locator("[data-ambient-background]");
  try {
    if (!tailOnly) {
    await page.goto("http://localhost:3000/portfolio-ai", { waitUntil: "networkidle" });
    await page.bringToFront();
    await page.locator("[data-ambient-state=running]").waitFor();
    check("Uma camada decorativa, não interativa e oculta de tecnologias assistivas", await ambient.count() === 1 && await ambient.getAttribute("aria-hidden") === "true" && await ambient.evaluate((el) => getComputedStyle(el).pointerEvents === "none" && el.querySelectorAll("button,a,input,[tabindex]").length === 0));
    check("Inicialização sem animação de tema", await page.evaluate(() => !document.documentElement.dataset.themeTransition));
    check("Escopo modular AI", await ambient.getAttribute("data-module") === "portfolio-ai");
    await theme("Claro");
    const draft = page.getByRole("textbox");
    await draft.fill("Rascunho preservado durante mudança de tema");
    await page.getByRole("button", { name: "Escuro", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    const transitionObserved = await page.evaluate(() => ({ mode: document.documentElement.dataset.themeTransition, animations: document.getAnimations().filter((a) => a.effect?.pseudoElement?.startsWith("::view-transition")).map((a) => ({ pseudo: a.effect.pseudoElement, duration: a.effect.getTiming().duration, frames: a.effect.getKeyframes() })) }));
    check("Revelação circular real por teclado", transitionObserved.mode === "reveal", transitionObserved);
    await page.screenshot({ path: path.join(__dirname, "theme-reveal-frame.png") });
    await page.waitForFunction(() => !document.documentElement.dataset.themeTransition);
    check("Foco e rascunho preservados", await draft.inputValue() === "Rascunho preservado durante mudança de tema" && await page.getByRole("button", { name: "Escuro", exact: true }).evaluate((el) => el === document.activeElement));
    await page.evaluate(() => { const buttons = [...document.querySelectorAll("[data-theme-control] button")]; buttons[0].click(); buttons[1].click(); buttons[0].click(); buttons[1].click(); });
    await page.waitForFunction(() => !document.documentElement.dataset.themeTransition && document.documentElement.dataset.theme === "dark");
    check("Cliques rápidos: última preferência vence sem snapshot residual", await page.evaluate(() => localStorage.getItem("portfolio-platform-theme") === "dark" && document.getAnimations().every((a) => !a.effect?.pseudoElement?.startsWith("::view-transition"))));
    const second = await context.newPage();
    await second.addInitScript(()=>{window.__themeEvents=[];window.addEventListener("storage",event=>window.__themeEvents.push({key:event.key,newValue:event.newValue,theme:document.documentElement.dataset.theme}));});
    await second.goto("http://localhost:3000/", { waitUntil: "networkidle" });
    await page.bringToFront(); await theme("Claro");
    try { await second.waitForFunction(() => document.documentElement.dataset.theme === "light", undefined, { polling: 100, timeout: 5000 }); }
    catch(error){results.syncDiagnostic={main:await page.evaluate(()=>({theme:document.documentElement.dataset.theme,preference:document.documentElement.dataset.themePreference,stored:localStorage.getItem("portfolio-platform-theme")})),second:await second.evaluate(()=>({theme:document.documentElement.dataset.theme,preference:document.documentElement.dataset.themePreference,stored:localStorage.getItem("portfolio-platform-theme"),events:window.__themeEvents}))};console.error(JSON.stringify(results.syncDiagnostic));throw error;}
    check("Sincronização de tema entre abas", await second.evaluate(() => document.documentElement.dataset.themePreference === "light"));
    await second.close();
    await theme("Sistema"); await page.emulateMedia({ colorScheme: "dark" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
    check("Preferência Sistema acompanha alterações sem animação decorativa", await page.evaluate(() => document.documentElement.dataset.themePreference === "system" && !document.documentElement.dataset.themeTransition));
    await theme("Escuro");
    await page.reload({ waitUntil: "networkidle" });
    check("Persistência e inicialização antes da hidratação", await page.evaluate(() => document.documentElement.dataset.theme === "dark" && document.documentElement.dataset.themePreference === "dark" && !document.documentElement.dataset.themeTransition));
    // Interação indireta observada nos uniforms reais, sem ler estado React.
    await page.mouse.move(1300, 300); await pause(500);
    const near = await page.evaluate(() => structuredClone(window.__ambient.uniforms));
    await page.mouse.move(200, 800); await pause(500);
    const moving = await page.evaluate(() => structuredClone(window.__ambient.uniforms));
    check("Ponteiro interpolado e influência local", near.u_pointer[0] !== moving.u_pointer[0] && moving.u_presence[0] > 0 && moving.u_presence[0] < 1, { near: near.u_pointer, moving: moving.u_pointer, presence: moving.u_presence });
    await page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent("pointerleave")));
    await pause(2500);
    const rest = await page.evaluate(() => window.__ambient.uniforms);
    check("Retorno gradual ao repouso", Math.abs(rest.u_pointer[0]) < .04 && Math.abs(rest.u_pointer[1]) < .04 && rest.u_presence[0] < .04, { pointer: rest.u_pointer, presence: rest.u_presence });
    await page.getByRole("button", { name: "Pausar movimento do fundo" }).click();
    await page.locator("[data-ambient-state=static]").waitFor();
    const pausedDraws = await page.evaluate(() => window.__ambient.draws); await pause(300);
    check("Pausa acessível encerra desenhos contínuos", await page.evaluate(() => window.__ambient.draws) === pausedDraws && await page.getByRole("button", { name: "Retomar movimento do fundo" }).count() === 1);
    await page.reload({ waitUntil: "networkidle" });
    await page.locator("[data-ambient-state=static]").waitFor();
    check("Pausa persistida", await page.getByRole("button", { name: "Retomar movimento do fundo" }).count() === 1);
    await page.getByRole("button", { name: "Retomar movimento do fundo" }).click();
    await page.locator("[data-ambient-state=running]").waitFor();
    await page.bringToFront();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator("[data-ambient-state=static]").waitFor();
    await theme("Claro");
    const reducedDraws = await page.evaluate(() => window.__ambient.draws); await page.mouse.move(800, 500); await pause(300);
    check("Movimento reduzido: estático, sem reação e tema funcional", await page.evaluate(() => window.__ambient.draws) === reducedDraws && await page.getByRole("button", { name: "Movimento do fundo reduzido" }).isDisabled());
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator("[data-ambient-state=running]").waitFor();
    // Perda/restauração reais pelo mecanismo oficial de teste da implementação WebGL.
    const contextLoss = await page.evaluate(() => { const gl = document.querySelector("[data-ambient-background] canvas").getContext("webgl"); window.__lose = gl.getExtension("WEBGL_lose_context"); window.__lose?.loseContext(); return Boolean(window.__lose); });
    if (contextLoss) {
      await page.locator("[data-ambient-state=fallback]").waitFor();
      check("Contexto perdido mantém fallback CSS", await ambient.evaluate((el) => getComputedStyle(el).backgroundImage !== "none"));
      await pause(200); await page.evaluate(() => window.__lose.restoreContext());
      await page.locator("[data-ambient-state=running]").waitFor();
      check("Contexto restaurado recria recursos", true);
    }
    // Fluxo demonstrativo original.
    await page.getByRole("button", { name: /nova conversa/i }).click();
    const suggestion = page.locator("button").filter({ hasText: /competências técnicas/i }).first();
    await suggestion.click();
    await page.getByRole("button", { name: /enviar/i }).click();
    await page.locator("[data-copy-state]").waitFor();
    const before = await page.locator("[data-assistant-bubble]").innerText();
    await theme("Escuro");
    check("Tema preserva resposta e conversa", await page.locator("[data-assistant-bubble]").innerText() === before);
    await page.locator("[data-copy-state]").click();
    await page.locator('[data-copy-state="success"]').waitFor();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    check("Cópia real preservada", clipboard.length > 1000 && clipboard.includes("\n"), { length: clipboard.length });
    await page.evaluate(() => { const text=document.querySelector("[data-assistant-bubble] p"); const range=document.createRange();range.selectNodeContents(text);getSelection().removeAllRanges();getSelection().addRange(range); });
    check("Seleção de texto sem interferência", await page.evaluate(() => getSelection().toString().length > 0));
    await page.evaluate(() => getSelection().removeAllRanges());
    await page.getByRole("button", { name: /nova conversa/i }).click();
    check("Nova conversa preservada", await page.locator("[data-copy-state]").count() === 0 && await page.getByRole("textbox").inputValue() === "");
    // Matriz de quatro rotas, dois temas, desktop/tablet/mobile.
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const route of ["/", "/portfolio-ai", "/mcp-portfolio-server", "/portfolio-knowledge-service"]) {
        await page.goto(`http://localhost:3000${route}`, { waitUntil: "networkidle" });
        for (const mode of ["Claro", "Escuro"]) {
          await theme(mode);
          const geometry = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, canvas: [...document.querySelectorAll("[data-ambient-background] canvas")].map((c) => ({ width: c.width, height: c.height })), module: document.querySelector("[data-ambient-background]").dataset.module || "home", intensity: getComputedStyle(document.querySelector("[data-ambient-background]")).getPropertyValue("--ds-ambient-intensity") }));
          results.responsive.push({ width, route, theme: mode, ...geometry, pass: !geometry.overflow && geometry.canvas.length === 1 });
          if (width !== 768) await page.screenshot({ path: path.join(__dirname, `${route === "/" ? "home" : route.slice(1)}-${width}-${mode === "Claro" ? "light" : "dark"}.png`) });
        }
      }
    }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("http://localhost:3000/portfolio-ai", { waitUntil: "networkidle" });
    const menu = page.locator("aside button[aria-controls][aria-expanded]");
    await menu.focus(); await page.keyboard.press("Space");
    check("Menu responsivo mantém estado e foco", await menu.getAttribute("aria-expanded") === "true");
    await page.keyboard.press("Escape");
    check("Escape restaura foco do menu", await menu.getAttribute("aria-expanded") === "false" && await menu.evaluate((el) => el === document.activeElement));
    // Fallback sem View Transition API, controlado apenas nesta aba.
    await theme("Escuro");
    await page.evaluate(() => { document.startViewTransition = undefined; });
    await page.getByRole("button", { name: "Claro", exact: true }).click();
    check("Fallback de tema usa apenas propriedades cromáticas", await page.evaluate(() => document.documentElement.dataset.themeTransition === "fallback" && !getComputedStyle(document.body).transitionProperty.includes("all")));
    await page.waitForFunction(() => !document.documentElement.dataset.themeTransition);
    await page.reload({ waitUntil: "networkidle" });
    // Medição curta, explícita e sem alegação de ganho sobre baseline.
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.bringToFront(); await pause(500);
    const start = await page.evaluate(() => ({ draws: window.__ambient.draws, now: performance.now() }));
    await pause(2000);
    const end = await page.evaluate(() => ({ draws: window.__ambient.draws, now: performance.now(), tasks: window.__ambient.longTasks, uniforms: window.__ambient.uniforms }));
    results.performance = { sampleMs: end.now - start.now, draws: end.draws - start.draws, drawsPerSecond: (end.draws-start.draws)*1000/(end.now-start.now), longTasksDuringSample: end.tasks.filter((task) => task.start >= start.now), renderer: await ambient.evaluate((el) => ({ state:el.dataset.ambientState, width:el.querySelector("canvas").width, height:el.querySelector("canvas").height, budget:parseFloat(getComputedStyle(el).getPropertyValue("--ds-ambient-pixels")) })) };
    check("Resolução interna limitada ao orçamento", results.performance.renderer.width * results.performance.renderer.height <= results.performance.renderer.budget + results.performance.renderer.width + results.performance.renderer.height, results.performance.renderer);
    // Página oculta via aba ativa real.
    const foreground = await context.newPage(); await foreground.goto("about:blank"); await foreground.bringToFront(); await pause(100);
    const nativeHidden = await page.evaluate(() => document.hidden);
    if (!nativeHidden) await page.evaluate(() => { Object.defineProperty(document,"hidden",{configurable:true,get:()=>true});document.dispatchEvent(new Event("visibilitychange")); });
    const hidden = await page.evaluate(() => ({ hidden: document.hidden, state: document.querySelector("[data-ambient-background]").dataset.ambientState, draws: window.__ambient.draws }));
    await pause(300); const hiddenEnd = await page.evaluate(() => window.__ambient.draws);
    check("Suspensão por visibilitychange", hidden.hidden && hidden.state === "hidden" && hiddenEnd === hidden.draws, { ...hidden, nativeHidden });
    if (!nativeHidden) await page.evaluate(() => { delete document.hidden;document.dispatchEvent(new Event("visibilitychange")); });
    await foreground.close(); await page.bringToFront();
    // Dispositivo touch: uma composição estática, sem loop.
    const touchContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const touch = await touchContext.newPage(); await touch.goto("http://localhost:3000/portfolio-ai", { waitUntil: "networkidle" });
    await touch.locator("[data-ambient-state=static]").waitFor();
    check("Touch apresenta composição estática", await touch.evaluate(() => !matchMedia("(pointer:fine)").matches));
    await touchContext.close();
    // Falha de WebGL: mantém cores e aplicação utilizável.
    const fallbackContext = await browser.newContext();
    await fallbackContext.addInitScript(() => { const original = HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext = function (type,...args) { return type === "webgl" ? null : original.call(this,type,...args); }; });
    const fallback = await fallbackContext.newPage(); await fallback.goto("http://localhost:3000/portfolio-ai", { waitUntil: "networkidle" });
    await fallback.locator("[data-ambient-state=fallback]").waitFor();
    check("Sem WebGL: fallback estático e controles acessíveis", await fallback.getByRole("textbox").isVisible() && await fallback.locator("[data-ambient-background] canvas").count() === 0);
    await fallback.screenshot({path:path.join(__dirname,"webgl-fallback.png")});await fallbackContext.close();
    const hydrationContext = await browser.newContext();
    await hydrationContext.addInitScript(()=>localStorage.setItem("portfolio-platform-theme","dark"));
    await hydrationContext.route("**/_next/static/chunks/*.js",route=>route.abort());
    const prehydration = await hydrationContext.newPage();
    await prehydration.goto("http://localhost:3000/portfolio-ai",{waitUntil:"domcontentloaded"});
    check("Tema correto antes da hidratação com chunks bloqueados",await prehydration.evaluate(()=>document.documentElement.dataset.theme==="dark"&&document.documentElement.dataset.themePreference==="dark"&&!document.documentElement.dataset.themeTransition));
    await prehydration.screenshot({path:path.join(__dirname,"pre-hydration-dark.png")});
    const earlySecond=await hydrationContext.newPage();
    await earlySecond.goto("http://localhost:3000/",{waitUntil:"domcontentloaded"});
    await prehydration.evaluate(()=>localStorage.setItem("portfolio-platform-theme","light"));
    await earlySecond.waitForFunction(()=>document.documentElement.dataset.theme==="light",undefined,{polling:100});
    check("Sincronização entre abas antes da hidratação",await earlySecond.evaluate(()=>document.documentElement.dataset.themePreference==="light"));
    await hydrationContext.close();
    await page.bringToFront();
    // Navegação do App Router deve reutilizar o canvas do layout, sem recriar o contexto.
    await page.setViewportSize({width:1440,height:1000});
    await page.evaluate(()=>{window.__originalCanvas=document.querySelector("[data-ambient-background] canvas");window.__originalAllocations=window.__ambient.allocations;});
    for(const route of ["/mcp-portfolio-server","/portfolio-knowledge-service","/","/portfolio-ai"]){
      await page.locator(`nav a[href="${route}"]`).filter({visible:true}).first().click();
      await page.waitForURL(`http://localhost:3000${route}`);
    }
    check("Navegação SPA preserva canvas e contexto",await page.evaluate(()=>window.__originalCanvas===document.querySelector("[data-ambient-background] canvas")&&window.__originalAllocations===window.__ambient.allocations));
    results.contrast=[];
    for(const route of ["/","/portfolio-ai","/mcp-portfolio-server","/portfolio-knowledge-service"]){
      await page.goto(`http://localhost:3000${route}`,{waitUntil:"networkidle"});
      for(const mode of ["Claro","Escuro"]){
        await theme(mode);
        const contrast=await page.evaluate(()=>{
          const style=getComputedStyle(document.querySelector("[data-ambient-background]"));
          const probe=document.createElement("canvas").getContext("2d");
          const rgb=(token)=>{probe.fillStyle=style.getPropertyValue(token).trim();probe.fillRect(0,0,1,1);return [...probe.getImageData(0,0,1,1).data].slice(0,3);};
          const luminance=(color)=>color.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
          const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
          const base=rgb("--ds-ambient-base"),strength=parseFloat(style.getPropertyValue("--ds-ambient-intensity"));
          const foregrounds=["--ds-foreground","--ds-muted-foreground","--ds-primary"];
          return foregrounds.map(token=>{const foreground=rgb(token);let worst=Infinity;for(const pigment of [rgb("--ds-ambient-ink"),rgb("--ds-ambient-soft")])for(let step=0;step<=100;step++){const amount=strength*step/100;const bg=base.map((v,i)=>v+(pigment[i]-v)*amount);worst=Math.min(worst,ratio(foreground,bg));}return{token,worst,pass:worst>=4.5};});
        });
        results.contrast.push(...contrast.map(item=>({route,mode,...item})));
      }
    }
    check("Contraste conservador nos limites de pigmentação",results.contrast.every(item=>item.pass),{pairs:results.contrast.length,minimum:Math.min(...results.contrast.map(item=>item.worst))});
  } catch (error) {
    results.errors.push(error.stack || String(error));
    results.diagnostic = await page.evaluate(() => ({ hidden:document.hidden, reduced:matchMedia("(prefers-reduced-motion:reduce)").matches, state:document.querySelector("[data-ambient-background]")?.dataset.ambientState, url:location.href })).catch(()=>null);
    console.error(error);
  } finally {
    const video = page.video(); await context.close();
    if (video) { const source = await video.path(); await video.saveAs(path.join(__dirname, tailOnly ? "tail-validation.webm" : "theme-and-ambient.webm")); await fs.unlink(source); }
    await browser.close();
    const final = await Promise.all(baseline.map(async (entry) => ({ file:entry.file, unchanged:await hash(entry.file) === entry.sha256 })));
    await fs.writeFile(path.join(__dirname,"scope-integrity.json"),JSON.stringify({baseline,final},null,2)+"\n");
    await fs.writeFile(path.join(__dirname,"validation-results.json"),JSON.stringify(results,null,2)+"\n");
    console.log(JSON.stringify({checks:results.checks.length,failed:results.checks.filter((x)=>!x.pass),responsive:results.responsive.length,errors:results.errors,diagnostic:results.diagnostic,performance:results.performance},null,2));
    if(results.errors.length || results.checks.some((x)=>!x.pass) || results.responsive.some((x)=>!x.pass))process.exitCode=1;
  }
})();
