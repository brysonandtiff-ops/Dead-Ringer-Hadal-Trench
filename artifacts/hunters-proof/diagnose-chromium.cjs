const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const {createServer}=require(path.join(root,'server.js'));
const report={startedAt:new Date().toISOString(),scope:'Read-only real Chromium startup diagnostics; no game clock or state mutation.',source:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'js/dead-ringer.js'))).digest('hex'),runs:[]};
const output=path.join(__dirname,'chromium-initialization-diagnostic.json');
function resource(){const result={freeBytes:os.freemem(),totalBytes:os.totalmem(),parallelism:os.availableParallelism()};for(const file of ['/proc/self/limits','/proc/self/cgroup','/proc/meminfo'])try{result[file]=fs.readFileSync(file,'utf8');}catch(e){result[file]=e.message;}try{result.processes=execFileSync('ps',['-eo','pid,ppid,pgid,rss,stat,comm,args'],{encoding:'utf8'});}catch(e){result.processes=e.message;}return result;}
(async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const pw=require(require.resolve('playwright',{paths:[root,process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES].filter(Boolean)}));
report.before=resource();console.log('RESOURCE BEFORE',JSON.stringify(report.before));
for(const [name,args] of [['forced-angle',['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']],['automatic-renderer',['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']]]){
 const entry={name,args,startedAt:new Date().toISOString()};report.runs.push(entry);let browser,closing=false;
 try{browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||'/tmp/chromium',headless:true,args,timeout:20000});browser.on('disconnected',()=>entry.disconnection=closing?'cleanup':'unexpected');
 const context=await browser.newContext({viewport:{width:960,height:600},deviceScaleFactor:1});const page=await context.newPage();entry.errors=[];page.on('pageerror',e=>entry.errors.push({type:'pageerror',message:e.message}));page.on('crash',()=>entry.pageCrashed=true);
 await page.goto('data:text/html,<h1>Browser startup diagnostic</h1>',{timeout:10000});entry.blankPageStarted=true;console.log(name,'BLANK PAGE OK');entry.afterBlank=resource();
 await page.goto(url,{waitUntil:'load',timeout:20000});await page.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&renderer.info.render.calls>0,null,{timeout:20000});
 entry.solo=await page.evaluate(()=>{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),frame:renderer.info.render.frame,calls:renderer.info.render.calls,elapsed:game.elapsed,hidden:document.hidden};});console.log(name,'SOLO',JSON.stringify(entry.solo));
 await page.locator('#tier-select').selectOption('FOLD_SAFE');await page.locator('#btn-together').click({timeout:10000});await page.waitForTimeout(1000);
 entry.together=await page.evaluate(()=>({enabled:coopEnabled,frame:renderer.info.render.frame,calls:renderer.info.render.calls,elapsed:game.elapsed,hidden:document.hidden}));entry.status='started';console.log(name,'TOGETHER',JSON.stringify(entry.together));
 }catch(e){entry.status='failed';entry.error=e.stack||e.message;console.log(name,'FAILED',entry.error);}
 finally{entry.beforeClose=resource();closing=true;if(browser)await browser.close().catch(e=>{entry.closeError=e.message;});entry.afterClose=resource();entry.finishedAt=new Date().toISOString();fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(name,'CLOSED');}
}
report.after=resource();report.finishedAt=new Date().toISOString();await new Promise(r=>server.close(r));fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log('DIAGNOSTIC FINISHED');})();
