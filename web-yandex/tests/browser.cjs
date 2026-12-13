const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const dep=n=>require(require.resolve(n,{paths:[process.env.BROWSER_DEPS||__dirname]}));
const root=process.env.GAME_DIR?path.resolve(process.env.GAME_DIR):path.resolve(__dirname,'..');
const promotion=path.resolve(process.env.PROMO_DIR||path.join(__dirname,'..','dist','v2-promo'));
const dims=[[1280,720,false],[844,422,true],[840,360,true],[1024,768,false],[390,844,true],[360,640,true],[667,375,true],[320,568,true]];
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const fake=`window.__events=[];
window.__admode='good';
const yh={};window.__sdkEvent=k=>yh[k]?.();
window.YaGames={init:async()=>({environment:{i18n:{lang:'ru'}},features:{LoadingAPI:{ready:()=>__events.push('ready')},GameplayAPI:{start:()=>__events.push('start'),stop:()=>__events.push('stop')}},
adv:{showRewardedVideo:({callbacks:c})=>{__events.push('ad');c.onOpen();setTimeout(()=>{if(__admode==='error')return c.onError();if(__admode==='good'){c.onRewarded();c.onRewarded()}c.onClose();},120)}},on:(k,f)=>yh[k]=f})};`;
async function main(){
 await fs.mkdir(promotion,{recursive:true});
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
  if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return}
  try{const b=await fs.readFile(p);res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}).end(b);}
  catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const loc='http://127.0.0.1:'+server.address().port;
 const chrome=dep('@sparticuz/chromium').default;
 const browser=await dep('puppeteer-core').launch({executablePath:await chrome.executablePath(),args:chrome.args,headless:true});
 try {
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.evaluateOnNewDocument(fake);
  await page.setViewport({width:1280,height:720});
  await page.goto(loc,{waitUntil:'networkidle0'});
  const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mewsim-web-v2.save')));
  const closed=()=>page.waitForFunction(()=>!document.querySelector('#modal').open);
  const close=async()=>{await page.click('#modal .modal-head button');await closed();};
  await page.waitForSelector('#adopt');
  await page.click('[data-part=body][data-color=mint]');
  await page.click('#adopt');await closed();
  await page.waitForFunction(()=>window.__events.includes('ready')&&window.__events.includes('start'));
  assert.equal((await data()).profile.body,'mint');
  for(const [w,h,mobile] of dims){
   await page.setViewport({width:w,height:h,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
   await page.waitForFunction((w,h)=>innerWidth===w&&innerHeight===h,{},w,h);
   const full=await page.evaluate(()=>{
     const within=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5};
     return [...document.querySelectorAll('.mast,.rooms button,.scene,.dashboard,.toolbar button')].every(within)&&document.documentElement.scrollWidth===innerWidth&&document.documentElement.scrollHeight===innerHeight;
   });
   assert.equal(full,true,'viewport bounds and no scroll '+w+'x'+h);
   const next=(await data()).room==='bath'?'kitchen':'bath';
   const sel='#rooms [data-room='+next+']';
   if(mobile)await page.tap(sel);else await page.click(sel);
   await page.waitForFunction(room=>document.querySelector('#scene').dataset.room===room,{},next);
   console.log('viewport and actual navigation:',w,h,mobile?'touch':'mouse');
  }
  await page.setViewport({width:1280,height:720,deviceScaleFactor:1});
  await page.click('#rooms [data-room=kitchen]');
  await page.click('[data-prop=food]');
  await page.waitForSelector('#modal[open]');
  await page.click('#panel button:not(.modal-head button)');
  assert.equal((await data()).bowls.food,'kibble');
  await page.click('#panel .row button:first-child');await closed();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mewsim-web-v2.save')).needs.food>=70);
  await page.click('[data-prop=water]');
  await page.click('#panel button:not(.modal-head button)');
  await page.click('#panel .row button:first-child');await closed();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mewsim-web-v2.save')).needs.water>=75);
  await page.click('#cat');
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('mewsim-web-v2.save')).tutorial>=4);
  // Drag the cat from the room towards the bathtub-room tab.
  const dragStart=await page.$eval('#cat',e=>{const r=e.getBoundingClientRect();return[r.x+r.width*.5,r.y+r.height*.66]});
  const dragEnd=await page.$eval('#rooms [data-room=bath]',e=>{const r=e.getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]});
  await page.mouse.move(...dragStart);await page.mouse.down();await page.mouse.move(...dragEnd,{steps:10});await page.mouse.up();
  await page.waitForFunction(()=>document.querySelector('#scene').dataset.room==='bath');
  await page.click('[data-prop=litter]');
  assert.equal((await data()).training.litter,1);
  await page.click('[data-view=shop]');await page.click('[data-category=care]');await page.click('[data-item=brush] button');await close();
  assert.equal((await data()).inventory.brush,1);
  await page.click('[data-prop=cabinet]');
  await page.click('#panel .row button:nth-child(2)');await closed();
  const oldBeauty=(await data()).needs.beauty;
  const rect=await page.$eval('#cat',e=>{const r=e.getBoundingClientRect();return [r.x+r.width*.35,r.y+r.height*.52,r.width*.25]});
  await page.mouse.move(rect[0],rect[1]);await page.mouse.down();await page.mouse.move(rect[0]+rect[2],rect[1],{steps:6});await page.mouse.up();
  assert.ok((await data()).needs.beauty>oldBeauty);
  await page.click('#rooms [data-room=garden]');await page.click('#panel button:not(.modal-head button)');await closed();
  await page.waitForFunction(()=>document.querySelector('#scene').dataset.room==='garden');
  assert.equal((await data()).garden,true);
  await page.screenshot({path:path.join(promotion,'desktop-garden.png')});
  for(const game of ['match','flight','memory']){
   await page.click('[data-view=arcade]');
   await page.click('[data-game='+game+']');
   await page.click('[data-level="1"]');await closed();
   await page.waitForSelector('.mew-arc-primary',{visible:true});
   await page.click('.mew-arc-primary');
   if(game==='flight'){
    await page.waitForSelector('#arcade canvas',{visible:true});await page.keyboard.press('Space');
   }else{
    await page.waitForSelector('.mew-arc-tile',{visible:true});
    if(game==='match')await page.click('.mew-arc-tile:first-child');
   }
   if(game==='match')await page.screenshot({path:path.join(promotion,'desktop-match.png')});
   if(game==='memory'){
    const cards=await page.$$eval('.mew-arc-tile',xs=>xs.length);
    const known=new Map();
    const card=i=>'.mew-arc-tile[data-i="'+i+'"]';
    for(let i=0;i<cards;i+=2){
     const x=card(i),y=card(i+1);
     if(!await page.$(x))break;
     await page.click(x);const a=await page.$eval(x,n=>n.textContent);
     // Keep the second value before the whole board is removed on victory.
     await page.click(y);
     if(!await page.$(y))break;
     const b=await page.$eval(y,n=>n.textContent);
     if(a!==b){for(const [val,j] of [[a,i],[b,i+1]])known.set(val,[...(known.get(val)||[]),j]);await page.waitForFunction(()=>!document.querySelector('.mew-arc-face:not(.mew-arc-done)'));}
    }
    for(const pair of known.values())if(pair.length===2){
     await page.click(card(pair[0]));await page.click(card(pair[1]));
    }
    await page.waitForSelector('dialog[data-mode=results][open]');
    assert.equal((await data()).arcade.memory.unlocked,2);
    console.log('memory: won through actual DOM cards and unlocked the next level');
   }else{
    await page.keyboard.press('Escape');
    await page.waitForSelector('#modal[open]');
   }
   await close();
   console.log('browser opened and played:',game);
  }
  assert.equal((await data()).tutorial,7);
  const coins=(await data()).coins;
  await page.click('#currency');
  await page.evaluate(()=>window.__admode='error');
  await page.click('#panel>button:last-of-type');
  await page.waitForFunction(()=>document.querySelector('#caption').textContent.includes('не показалась'));
  assert.equal((await data()).coins,coins);
  await page.evaluate(()=>window.__admode='good');
  await page.click('#panel>button:last-of-type');
  await page.waitForFunction(()=>document.querySelector('#caption').textContent.includes('10 монет'));
  assert.equal((await data()).coins,coins+10);
  assert.equal(await page.$eval('#panel>button:last-of-type',b=>b.disabled),true);
  await close();await page.reload({waitUntil:'networkidle0'});assert.equal((await data()).coins,coins+10);assert.equal((await data()).garden,true);
  await page.setViewport({width:360,height:640,isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await page.tap('#rooms [data-room=living]');
  await page.screenshot({path:path.join(promotion,'mobile-living.png')});
  await page.tap('[data-view=arcade]');await page.tap('[data-game=memory]');await page.tap('[data-level="1"]');await closed();
  await page.waitForSelector('.mew-arc-primary',{visible:true});await page.tap('.mew-arc-primary');await page.waitForSelector('.mew-arc-tile');await page.screenshot({path:path.join(promotion,'mobile-memory.png')});
  assert.deepEqual(errors,[]);
  if(process.env.OFFLINE_HTML){
   const standalone=await browser.newPage();const offErrors=[];
   standalone.on('pageerror',e=>offErrors.push(String(e)));
   await standalone.goto(require('node:url').pathToFileURL(process.env.OFFLINE_HTML).href);
   await standalone.waitForSelector('#adopt');await standalone.click('#adopt');await standalone.waitForFunction(()=>!document.querySelector('#modal').open);
   await standalone.click('#rooms [data-room=kitchen]');
   assert.equal(await standalone.$eval('#scene',e=>e.dataset.room),'kitchen');assert.deepEqual(offErrors,[]);
   console.log('standalone file: adopted and switched rooms with no server');
  }
  console.log('browser: adoption, meals, drag training, swipe grooming, yard, three games, persistence, SDK mock ad, and duplicate grant guard passed');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exit(1)});
