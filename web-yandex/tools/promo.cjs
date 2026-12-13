const fs=require('node:fs/promises'),http=require('node:http'),path=require('node:path');
const os=require('node:os');const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'), destination=path.join(root,'dist','v2-promo');
const dep=name=>require(require.resolve(name,{paths:[process.env.BROWSER_DEPS||__dirname]}));
const contentTypes={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
async function main(){
 await fs.mkdir(destination,{recursive:true});
 const server=http.createServer(async(req,res)=>{
   const u=new URL(req.url,'http://127.0.0.1');
   const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}
   try{res.writeHead(200,{'Content-Type':contentTypes[path.extname(p)]||'application/octet-stream'}).end(await fs.readFile(p))}
   catch{res.end()}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const puppeteer=dep('puppeteer-core'),chrome=dep('@sparticuz/chromium').default;
 const browser=await puppeteer.launch({executablePath:await chrome.executablePath(),args:chrome.args,headless:true});
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'attic-promo-'));
 try{
   const page=await browser.newPage();
   await page.setViewport({width:512,height:512});
   await page.setContent('<style>html,body{margin:0;width:100%;height:100%;background:#ffd690}svg{width:100%;height:100%;display:block}</style>'+await fs.readFile(path.join(root,'src','icon.svg'),'utf8'));
   await page.screenshot({path:path.join(destination,'icon-512.png')});
   for(const lang of ['ru','en']){
     await page.setViewport({width:800,height:470});
     await page.setContent('<style>html,body{margin:0;width:100%;height:100%}svg{display:block}</style>'+await fs.readFile(path.join(root,'promo-source','cover-'+lang+'.svg'),'utf8'));
     await page.screenshot({path:path.join(destination,'cover-'+lang+'-800x470.png')});
   }
   await page.evaluateOnNewDocument(()=>{
     Object.defineProperty(navigator,'language',{get:()=> 'ru'});
     try{localStorage.removeItem('mewsim-web-v2.save')}catch{}
   });
   for(const [kind,w,h] of [['desktop',960,540],['mobile',540,960]]){
     await page.setViewport({width:w,height:h,isMobile:kind==='mobile',hasTouch:kind==='mobile'});
     await page.goto(origin,{waitUntil:'networkidle0'});
     await page.waitForSelector('#adopt');
     await page.click('#adopt');
     await page.waitForFunction(()=>!document.querySelector('#modal').open);
     const dir=path.join(temp,kind);await fs.mkdir(dir);
     for(let i=0;i<120;i++){
       if(i===11)await page.click('#rooms [data-room=kitchen]');
       if(i===23)await page.click('[data-prop=food]');
       if(i===31)await page.click('#panel button:not(.modal-head button)');
       if(i===39)await page.click('#panel .row button:first-child');
       if(i===51)await page.click('#cat');
       if(i===63)await page.click('[data-view=arcade]');
       if(i===72)await page.click('[data-level="1"]');
       if(i===79){await page.waitForSelector('.mew-arc-primary',{visible:true});await page.click('.mew-arc-primary');}
       if([93,111].includes(i))await page.click('.mew-arc-tile:first-child');
       await page.screenshot({path:path.join(dir,String(i).padStart(3,'0')+'.jpg'),quality:83});
     }
     const out=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','12','-i',path.join(dir,'%03d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','21','-movflags','+faststart',path.join(destination,'gameplay-'+kind+'.mp4')],{encoding:'utf8'});
     if(out.status!==0)throw Error(out.stderr||'ffmpeg failure');
     console.log(kind+' 10-second gameplay clip');
   }
 }finally{
   await browser.close();await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error(e);process.exit(1)});
