const assert=require('node:assert/strict');

const dep=n=>require(require.resolve(n,{paths:[process.env.BROWSER_DEPS||__dirname]}));
(async()=>{
 const chrome=dep('@sparticuz/chromium').default;
 const browser=await dep('puppeteer-core').launch({executablePath:await chrome.executablePath(),args:chrome.args,headless:true,acceptInsecureCerts:true});
 try {
  const page=await browser.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const target=process.env.YANDEX_DEV_URL||'https://localhost:8080/';
  assert.match(target,/^https:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//);
  await page.goto(target+'?sdk=1',{waitUntil:'networkidle0'});
  await page.waitForSelector('#adopt');
  const info=await page.evaluate(()=>({status:typeof window.YaGames, ready:!!document.querySelector('#pet-name')?.textContent, modal:document.querySelector('dialog')?.open}));
  console.log(info,errors);
  assert.equal(info.status,'object');assert.equal(info.ready,true);
  await page.waitForSelector('#adopt');
  await page.click('#adopt');
  await page.waitForFunction(()=>!document.querySelector('#modal').open);
  await page.click('#currency');
  await page.waitForFunction(()=>document.querySelectorAll('#panel>button').length===2, {timeout:14000});
  const options=await page.$$eval('#panel>button',b=>b.map(x=>x.textContent));
  assert.equal(options.length,2);
  console.log('Official SDK dev mode initialized; SDK offered rewarded ad:',options.at(-1));
  await page.click('#panel>button:last-of-type');
  await page.waitForSelector('.webgames-adv-cross:not(.webgames-adv-timer)');
  assert.equal(await page.$eval('#modal',e=>e.open),false);
  await page.click('.webgames-adv-cross:not(.webgames-adv-timer)');
  await page.waitForSelector('#modal[open]');
  const checkCoins=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mewsim-web-v2.save')).coins);
  assert.equal(await checkCoins(),150);
  await page.click('#panel>button:last-of-type');
  await page.waitForSelector('.webgames-adv-timer',{visible:true});
  await page.waitForSelector('.webgames-adv-timer',{hidden:true});
  await page.click('.webgames-adv-cross:not(.webgames-adv-timer)');
  await page.waitForSelector('#modal[open]');
  assert.equal(await checkCoins(),160);
  assert.equal(await page.$eval('#panel>button:last-of-type',b=>b.disabled),true);
  assert.deepEqual(errors,[]);
  console.log('Official SDK dev: early close kept 150 coins; completed sample awarded +10 once; shop restored. No real ad inventory used.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
