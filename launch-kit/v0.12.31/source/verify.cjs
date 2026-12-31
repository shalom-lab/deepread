(async()=>{
 const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
 const count=require('../../../build/launch-tools/node_modules/twitter-text').parseTweet;
 const browser=await require("./browser.cjs")();
 const result=[];
 for(const lang of ['en','zh-CN']){
 const folder='site/'+lang+'/';
 const posts=[fs.readFileSync(folder+'x-post.txt','utf8'),...fs.readFileSync(folder+'x-thread.md','utf8').split('\n---\n')].map(t=>count(t.trim()));
 assert(posts.every(t=>t.valid));console.log(lang,posts.map(t=>t.weightedLength));
 for(const width of [1440,390]){
 const p=await browser.newPage({reducedMotion:'reduce',viewport:{width,height:width>600?930:844}});
 const failures=[];
 p.on('pageerror',err=>failures.push(err.message));
 const url=pathToFileURL(path.resolve(lang==='en'?'site/index.html':folder+'index.html')).href;
 await p.goto(url);
 const check=async()=>{
 await p.evaluate(async()=>{
   await document.fonts.ready;
   await Promise.all([...document.images].map(img=>{img.loading="eager";return img.decode()}));
 });
 const errors=await p.evaluate(()=>[...document.images].filter(el=>!el.naturalWidth).map(el=>el.src));
 assert.deepEqual(errors,[]);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflow '+p.url()+' '+width);
 const links=await p.locator('a[href],video,track,img').evaluateAll(nodes=>nodes.map(el=>el.href||el.src));
 for(const url of links)if(url.startsWith('file:'))assert(fs.existsSync(require('node:url').fileURLToPath(url)),url);
 };
 await check();
 await p.screenshot({path:`build/${lang}/web${width}.png`});
 await p.locator('.share').click();assert(await p.locator('dialog').isVisible());
 assert.equal(await p.locator('dialog input').inputValue(),await p.locator('link[rel="canonical"]').getAttribute('href'));
 await p.keyboard.press('Escape');
 for(let i=0;i<5;i++){await p.locator('.steps button').nth(i).click();await p.locator('#shot').evaluate(el=>el.decode());assert.equal(await p.locator('.steps [aria-pressed=true]').count(),1)}
 for(const task of await p.locator('.workflows details').all()){
   if(!await task.evaluate(el=>el.open))await task.locator('summary').click();
   assert(await task.locator('.copy-prompt').isVisible());
 }
 await p.locator('#install summary').first().click();assert.equal(await p.locator('#install details[open]').count(),1);
 await p.locator('video').evaluate(async el=>{el.muted=true;await el.play();el.pause();if(!el.duration)throw Error('empty video')});
 await p.locator('#study a').first().click();await p.waitForLoadState();await check();
 await p.locator('a[hreflang]').click();await p.waitForLoadState();await check();assert.notEqual(await p.locator("html").getAttribute("lang"),lang);
 await p.goto(url);await p.locator('a[hreflang]').click();await p.waitForLoadState();assert.notEqual(await p.locator("html").getAttribute("lang"),lang);
 assert.deepEqual(failures,[]);
 await p.close();result.push({lang,width,xCounts:posts.map(t=>t.weightedLength),passed:true})
 }
 }
 await browser.close();fs.writeFileSync('build/web.json',JSON.stringify(result,null,2));console.log("4 browser checks passed")
})().catch(e=>{console.error(e);process.exit(1)})
