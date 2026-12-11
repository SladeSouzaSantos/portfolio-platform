const fs=require('node:fs/promises');const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_PATH);
const references=[
['theme-interactive','https://www.rive.app/marketplace/24681-46129-interactive-light-and-dark-mode-toggle/'],
['theme-mode','https://www.rive.app/marketplace/10912-20877-mode-switch/'],
['nav-bar','https://www.rive.app/marketplace/5907-11482-nav-bar/'],
['menu-animation','https://www.rive.app/marketplace/5224-10453-menu-animation/'],
['home-menu','https://www.rive.app/marketplace/19898-37951-home-menu-ui/'],
['remix','https://www.rive.app/marketplace/24214-45240-remix/'],
['cards-awwwards','https://www.awwwards.com/inspiration/design-with-swagger-cards-black-design'],
['black-design','https://designwithblack.com/'],
['pricing','https://www.awwwards.com/inspiration/pricing-animation-neutomni']];
(async()=>{const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});const page=await browser.newPage({viewport:{width:1440,height:1000}});const results=[];
for(const [name,url]of references){const errors=[];const handler=error=>errors.push(error.message);page.on('pageerror',handler);try{const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(2000);await page.screenshot({path:path.join(__dirname,`reference-${name}-before.png`)});const canvas=page.locator('canvas').first();let interacted=false;if(await canvas.count()){const box=await canvas.boundingBox();if(box){await page.mouse.move(box.x+box.width*.25,box.y+box.height*.5);await page.mouse.click(box.x+box.width*.25,box.y+box.height*.5);await page.waitForTimeout(350);await page.mouse.click(box.x+box.width*.75,box.y+box.height*.5);await page.waitForTimeout(600);interacted=true;}}else{await page.mouse.move(700,500);await page.mouse.wheel(0,450);await page.waitForTimeout(800);}await page.screenshot({path:path.join(__dirname,`reference-${name}-after.png`)});results.push({name,url,status:response.status(),title:await page.title(),canvas:await page.locator('canvas').count(),interacted,text:(await page.locator('body').innerText()).slice(0,1800),errors});console.log(name,response.status(),await page.title());}catch(error){results.push({name,url,error:String(error)});console.error(name,String(error));}page.off('pageerror',handler);}
await browser.close();await fs.writeFile(path.join(__dirname,'reference-inspection.json'),JSON.stringify(results,null,2)+'\n');})();
