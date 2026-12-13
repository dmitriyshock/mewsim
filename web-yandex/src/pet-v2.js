import {COLORS,NEEDS,ROOMS,GAMES,PRIZES,MILESTONES,ITEMS} from './catalog-v2.js';
export const PET_KEY='mewsim-web-v2.save';
export const V1_KEY='attic-cat.v1';
export const DAY=864e5;
const offCap=8*3600e3;
const STEP=60000;
const arcadeSession=new WeakMap();
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(x,d=0,max=1e7,min=0)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.floor(x))):d;
const clamp=v=>int(v,0,100);
const one=(v,a,f)=>a.includes(v)?v:f;
const member=(obj,k)=>Object.hasOwn(obj,k);
const day=now=>Math.floor(now/DAY);
const cleanName=(v,def='Кекс')=>typeof v==='string'?(v.replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,20)||def):def;
export const TUTOR=['home','feed','drink','pet','litter','shop','arcade'];
export const GOALS={
 birthday:s=>age(s)>=60, litter:s=>s.training.litter>=5, wc:s=>s.training.wc>=8,
 happy:s=>s.records.happyDays>=14, play:s=>s.records.play>=30, parrot:s=>s.records.parrot,
 match20:s=>s.arcade.match.unlocked===21, flight20:s=>s.arcade.flight.unlocked===21,
 memory20:s=>s.arcade.memory.unlocked===21, garden:s=>s.garden, stylish:s=>Object.keys(s.furnish).length>=8,
 clean:s=>s.records.baths>=10, recovery:s=>s.records.rescues>0, streak:s=>s.streak>=5
};
export const baseXp=phase=>phase*25;
export function freshPet(now=Date.now(),profile=null) {
 return {v:2,profile:profile?{name:cleanName(profile.name),sex:one(profile.sex,['f','m'],'m'),body:one(profile.body,COLORS,'ginger'),stripe:one(profile.stripe,COLORS,'slate')}:null,
   room:'living',needs:{food:55,water:45,health:92,mood:66,beauty:73,sleep:80,toilet:82},
   born:now,last:now,lastEvent:now,coins:150,gems:0,experience:0,napUntil:0,illness:null,fleas:false,coma:false,
   training:{litter:0,wc:0},inventory:{kibble:3,water:3,shampoo:6,litterfill:3,mouse:1,bed1:1,vitamins:1},
   furnish:{bedroom_bed:'bed1'},unlocked:{},awards:{},garden:false,scratched:false,
   bowls:{food:null,drink:null},tutorial:0,lastDaily:-1,streak:0,lastAd:-1,
   preferences:{sound:false,vibration:false,lang:null,reminder:false},
   records:{play:0,baths:0,rescues:0,parrot:false,accidents:0,happyDays:0,lastHappy:-1,decorated:0},
   recent:{feed:null,drink:null,pet:0},arcade:Object.fromEntries(GAMES.map(k=>[k,{unlocked:1,best:{}}])),
   inbox:[],log:[]};
}
function validInventory(raw){
 if(!object(raw))return {};
 return Object.fromEntries(Object.entries(raw).filter(([id,v])=>member(ITEMS,id)&&int(v)>0).map(([id,v])=>[id,int(v,0,999)]));
}
export function normalizePet(raw,now=Date.now()){
 if(!object(raw)||raw.v!==2)throw Error('save');
 const s=freshPet(now,object(raw.profile)?raw.profile:null);
 for(const key of ['coins','gems','experience','streak','tutorial'])s[key]=int(raw[key],s[key],key==='tutorial'?TUTOR.length:1e7);
 for(const key of ['lastDaily','lastAd'])s[key]=int(raw[key],-1,day(now),-1);
 for(const key of ['born','last','lastEvent','napUntil'])s[key]=int(raw[key],s[key],now+(key==='napUntil'?15000:0));
 for(const k of NEEDS)s.needs[k]=int(raw.needs?.[k],s.needs[k],100);
 if(object(raw.inventory))s.inventory=validInventory(raw.inventory);
 s.furnish={};
 if(s.inventory.bed1)s.furnish.bedroom_bed='bed1';
 for(const k of ['litter','wc'])s.training[k]=int(raw.training?.[k],0,15);
 s.garden=raw.garden===true;s.room=one(raw.room,ROOMS,'living');if(!s.garden&&s.room==='garden')s.room='living';
 s.fleas=raw.fleas===true;s.coma=raw.coma===true;s.scratched=raw.scratched===true;
 s.illness=one(raw.illness,[null,'stomach','fever','dehydrated'],'stomach');
 if(raw.illness===undefined)s.illness=null;
 if(object(raw.furnish))for(const [k,id] of Object.entries(raw.furnish)){const x=ITEMS[id];if(x?.room&&s.inventory[id]&&(k===x.room+'_'+(x.slot||id)))s.furnish[k]=id}
 if(object(raw.unlocked))for(const id of Object.keys(raw.unlocked))if(ITEMS[id]?.prize&&raw.unlocked[id]===true)s.unlocked[id]=true;
 if(object(raw.awards))for(const k of Object.keys(GOALS))if(raw.awards[k]===true)s.awards[k]=true;
 for(const k of ['play','baths','rescues','accidents','happyDays','decorated'])s.records[k]=int(raw.records?.[k]);
 s.records.parrot=raw.records?.parrot===true;s.records.lastHappy=int(raw.records?.lastHappy,-1,day(now),-1);
 for(const k of ['sound','vibration','reminder'])s.preferences[k]=raw.preferences?.[k]===true;
 s.preferences.lang=one(raw.preferences?.lang,['ru','en'],null);
 s.recent.pet=int(raw.recent?.pet,0,now);
 for(const k of ['food','drink']){
  const id=raw.bowls?.[k];s.bowls[k]=id&&ITEMS[id]&&(k==='drink'?ITEMS[id].category==='drink':['food','treat'].includes(ITEMS[id].category))?id:null;
  const recent=raw.recent?.[k==='food'?'feed':k];s.recent[k==='food'?'feed':k]=typeof recent==='string'&&member(ITEMS,recent)?recent:null;
 }
 if(Array.isArray(raw.inbox))s.inbox=raw.inbox.slice(-12).filter(x=>object(x)&&['gift','money','food','treat'].includes(x.kind)).map(x=>({kind:x.kind,amount:int(x.amount,0,100),taken:x.taken===true}));
 if(Array.isArray(raw.log))s.log=raw.log.slice(-10).filter(x=>typeof x==='string').map(x=>x.slice(0,50));
 for(const g of GAMES){s.arcade[g].unlocked=int(raw.arcade?.[g]?.unlocked,1,21,1);for(let lv=1;lv<=20;lv++){const score=int(raw.arcade?.[g]?.best?.[lv]);if(score)s.arcade[g].best[lv]=score;}}
 return s;
}
export function getPet(storage,now=Date.now()){
 try{
  const cur=storage?.getItem(PET_KEY);
  if(cur)return normalizePet(JSON.parse(cur),now);
  const old=JSON.parse(storage?.getItem(V1_KEY)??'null');
  const s=freshPet(now);
  if(old?.version===1){
   s.coins=Math.max(s.coins,int(old.coins));s.experience=int(old.xp);
   for(const k of ['food','water','mood'])s.needs[k]=int(old.needs?.[k],s.needs[k],100);
   s.needs.beauty=int(old.needs?.hygiene,s.needs.beauty,100);s.needs.sleep=int(old.needs?.energy,s.needs.sleep,100);
   s.preferences.sound=old.sound===true;
  }
  return s;
 }catch{return freshPet(now)}
}
export function putPet(storage,s){try{if(!storage)return false;storage.setItem(PET_KEY,JSON.stringify(s));return true;}catch{return false;}}
export function exportPet(s){return JSON.stringify(s,null,2)}
export function importPet(text,now=Date.now()){
 if(typeof text!=='string'||text.length>250000)throw Error('size');
 return normalizePet(JSON.parse(text),now);
}
export const age=(s,now=Date.now())=>Math.max(0,Math.floor((now-s.born)/DAY));
export const level=s=>1+Math.floor(s.experience/100);
export function createProfile(s,{name,sex,body,stripe},now=Date.now()){
 if(s.profile)return false;
 s.profile=freshPet(now,{name,sex,body,stripe}).profile;s.born=now;s.last=now;s.lastEvent=now;
 note(s,'adopted');return true;
}
export function rename(s,name){if(!s.profile)return false;s.profile.name=cleanName(name,s.profile.name);return true;}
export function recolor(s,part,color){
 if(!s.profile||!['body','stripe'].includes(part)||!COLORS.includes(color))return false;
 if(s.profile[part]===color)return true;
 if(s.coins<12)return false;s.coins-=12;s.profile[part]=color;return true;
}
function note(s,key){s.log.push(key);if(s.log.length>10)s.log.shift();}
function gain(s,k,n){s.needs[k]=clamp(s.needs[k]+n);}
function effects(s,x,scale=1){for(let i=0;i<x.fx.length;i+=2)gain(s,x.fx[i],Math.round(x.fx[i+1]*scale));}
function hasStock(s,id){return (s.inventory[id]??0)>0;}
function take(s,id,n=1){if(!hasStock(s,id))return false;s.inventory[id]-=n;if(s.inventory[id]<=0)delete s.inventory[id];return true;}
function stock(s,id,n=1){s.inventory[id]=Math.min(999,(s.inventory[id]||0)+n);}
export function awardCheck(s,now=Date.now()){
 const achievements=[];
 for(const [id,fn] of Object.entries(GOALS))if(!s.awards[id]&&(id==='birthday'?age(s,now)>=60:fn(s))){
  s.awards[id]=true;s.coins+=12;s.experience+=20;achievements.push(id);note(s,'trophy:'+id);
 }
}
function tut(s,key){if(TUTOR[s.tutorial]===key){s.tutorial++;s.experience+=12;if(s.tutorial===TUTOR.length){s.coins+=20;s.gems+=1;note(s,'trained');}}}
export function quote(s,id,now=Date.now()){
 const it=ITEMS[id];return typeof it?.price==='number'?Math.ceil(it.price*(it.currency==='coins'&&s.streak>0&&s.streak%5===0&&s.lastDaily===day(now)?.85:1)):Infinity;
}
export function buyItem(s,id,now=Date.now()){
 if(!s.profile)return 'unavailable';
 const it=member(ITEMS,id)?ITEMS[id]:null;
 if(!it)return 'unknown';
 if(it.room==='garden'&&!s.garden)return 'gardenLocked';
 if(it.prize&&!s.unlocked[id])return 'prizeLocked';
 if((it.durable||it.room)&&hasStock(s,id))return 'owned';
 const cost=quote(s,id,now);
 if(s[it.currency]<cost)return 'notEnough';
 if((s.inventory[id]||0)>970)return 'bagFull';
 s[it.currency]-=cost;
 stock(s,id,it.charges||1);tut(s,'shop');
 return 'bought';
}
export function serve(s,id){
 const it=member(ITEMS,id)?ITEMS[id]:null;
 if(!s.profile||!it||!['food','drink','treat'].includes(it.category)||!hasStock(s,id)||s.coma)return false;
 const k=it.category==='drink'?'drink':'food';if(s.bowls[k])return false;
 take(s,id);s.bowls[k]=id;return true;
}
export function emptyBowl(s,kind){if(!['food','drink'].includes(kind)||!s.bowls[kind])return false;s.bowls[kind]=null;return true;}
function eat(s,kind){
 const id=s.bowls[kind];if(!id)return kind==='drink'?'emptyWater':'emptyFood';
 const item=ITEMS[id];s.bowls[kind]=null;
 const recent=kind==='food'?'feed':'drink';
 const liked=(s.profile?.name?.charCodeAt(0)||0)+(s.profile?.sex==='f'?1:0)+COLORS.indexOf(s.profile?.body);
 const same=s.recent[recent]===id;const treat=item.category==='treat';
 effects(s,item,same?.72:1);
 gain(s,'mood',same?-4:((id.length+liked)%3+2));
 if(treat&&s.needs.health<36)s.illness='stomach';
 if(kind==='drink')gain(s,'toilet',-14);else gain(s,'toilet',-9);
 s.recent[recent]=id;s.experience+=5;tut(s,recent);return 'ate';
}
export function goRoom(s,room){
 if(!s.profile||!ROOMS.includes(room)||room===s.room)return false;
 if(room==='garden'&&!s.garden)return false;
 s.room=room;tut(s,'home');return true;
}
export function purchaseGarden(s,now=Date.now()){
 if(!s.profile)return 'unavailable';
 if(s.garden)return 'owned';
 if(s.tutorial<5 && age(s,now)<3)return 'gardenLocked';
 if(s.coins<45)return 'notEnough';
 s.coins-=45;s.garden=true;awardCheck(s,now);return 'gardenOpen';
}
export function place(s,id,now=Date.now()){
 if(!s.profile||!member(ITEMS,id)||!hasStock(s,id))return false;
 const it=ITEMS[id];if(!it.room||it.room==='garden'&&!s.garden)return false;
 s.furnish[it.room+'_'+(it.slot||id)]=id;
 s.records.decorated++;awardCheck(s,now);return true;
}
export function useItem(s,id,now=Date.now()){
 const p=member(ITEMS,id)?ITEMS[id]:null;
 if(!s.profile)return 'unavailable';
 if(!p||!hasStock(s,id))return 'needItem';
 if(s.coma&&id!=='panacea')return 'needRescue';
 if(p.room)return place(s,id,now)?'placed':'unavailable';
 if(['food','drink','treat'].includes(p.category))return serve(s,id)?'served':'bowlBusy';
 if(p.category==='toy'){
  effects(s,p);s.records.play++;s.experience+=4;awardCheck(s,now);return 'played';
 }
 if(id==='shampoo')return interact(s,'bath',now);
 if(id==='brush')return interact(s,'brush',now);
 if(id==='spray')return interact(s,'spray',now);
 if(id==='scratch')return interact(s,'scratch',now);
 if(['litterfill','catLitter','paper','colorlitter'].includes(id)){s.room='bath';return interact(s,id==='paper'?'wc':'litter',now);}
 if(id==='belt'){gain(s,'mood',15);s.records.play++;return 'played';}
 if(p.category==='medicine'){
  take(s,id);effects(s,p);
  if(s.coma&&id==='panacea')return recovery(s,now,false);
  if(s.needs.health>=55&&id!=='catnip')s.illness=null;
  return 'medicine';
 }
 return 'unavailable';
}
function recovery(s,now,charge=true){
 if(!s.coma)return 'unavailable';
 if(charge&&s.coins>=30)s.coins-=30;
 s.coma=false;s.illness=null;s.fleas=false;s.napUntil=0;
 for(const k of NEEDS)gain(s,k,Math.max(0,45-s.needs[k]));
 s.needs.health=62;s.records.rescues++;s.last=now;awardCheck(s,now);note(s,'rescued');return 'rescued';
}
export function interact(s,action,now=Date.now()){
 if(!s.profile)return 'unavailable';
 if(action==='rescue')return recovery(s,now);
 if(s.coma)return 'needRescue';
 if(['pond','berries','cage'].includes(action)&&(!s.garden||s.room!=='garden'))return 'gardenLocked';
 if(s.napUntil>now&&action!=='bed'){s.napUntil=0;gain(s,'sleep',10);}
 switch(action){
  case 'food':return eat(s,'food');
  case 'water':return eat(s,'drink');
  case 'pet': if(s.recent.pet&&now-s.recent.pet<2200)return 'petted';
    s.recent.pet=now;s.records.play++;s.experience+=3;gain(s,'mood',11);tut(s,'pet');awardCheck(s,now);return 'petted';
  case 'bath':if(!take(s,'shampoo'))return 'needShampoo';gain(s,'beauty',41);gain(s,'mood',3);s.records.baths++;s.experience+=7;awardCheck(s,now);return 'bathed';
  case 'brush':if(!hasStock(s,'brush'))return 'needBrush';gain(s,'beauty',15);gain(s,'mood',5);return 'brushed';
  case 'spray':if(!take(s,'spray'))return 'needSpray';s.fleas=false;gain(s,'health',7);gain(s,'beauty',14);return 'sprayed';
  case 'scratch':if(!hasStock(s,'scratch'))return 'needScratch';gain(s,'mood',10);gain(s,'beauty',4);s.records.play++;return 'played';
  case 'bed': s.napUntil=now+10000;gain(s,'sleep',15);return 'nap';
  case 'litter':if(!take(s,hasStock(s,'catLitter')?'catLitter':'litterfill')&&!hasStock(s,'colorlitter'))return 'needLitter';
    gain(s,'toilet',53);s.training.litter=Math.min(15,s.training.litter+1);s.experience+=5;tut(s,'litter');awardCheck(s,now);return 'littered';
  case 'wc':if(s.training.litter<5)return 'wcLocked';
    gain(s,'toilet',63);s.training.wc=Math.min(15,s.training.wc+1);s.experience+=5;awardCheck(s,now);return 'littered';
  case 'pond':gain(s,'water',26);gain(s,'health',-6);return 'pondDrink';
  case 'berries':gain(s,'food',19);gain(s,'mood',6);return 'berry';
  case 'cage':if(!hasStock(s,'cage'))return 'needBird';
    s.records.parrot=true;gain(s,'mood',13);awardCheck(s,now);return 'bird';
  case 'mirror':if(!hasStock(s,'mirror'))return 'needMirror';gain(s,'beauty',8);gain(s,'mood',8);return 'groom';
  case 'sofa':gain(s,'mood',7);gain(s,'sleep',7);return 'sofa';
  case 'repair':if(!s.scratched)return 'unavailable';if(!pay(s,6))return 'notEnough';s.scratched=false;gain(s,'mood',3);return 'repaired';
  default:return 'unknown';
 }
}
export function finishNap(s,now=Date.now()){
 if(!s.napUntil||s.napUntil>now)return false;
 s.napUntil=0;gain(s,'sleep',43+(ITEMS[s.furnish.bedroom_bed]?.fx?.[1]||0));s.experience+=4;return true;
}
export function simulate(s,now=Date.now(),random=Math.random){
 if(!s.profile)return null;
 if(now<s.last){s.last=now;return null;}
 finishNap(s,now);
 const spent=Math.min(now-s.last,offCap),steps=Math.floor(spent/STEP);
 if(steps>0){
  const clockBase=Math.floor(s.last/STEP);
  s.last=spent===offCap?now:s.last+steps*STEP;
  const rates={food:1,water:1.35,mood:.74,beauty:.61,sleep:.61,toilet:.87};
  for(const [k,v] of Object.entries(rates))gain(s,k,-Math.min(44,Math.floor((clockBase+steps)*v)-Math.floor(clockBase*v)));
  if(['food','water','beauty'].some(k=>s.needs[k]<12))gain(s,'health',-Math.min(40,steps*3));
  if(!s.coma&&s.needs.health<=0){s.coma=true;note(s,'coma');return 'coma';}
 }
 if(!s.coma&&s.needs.mood>=85&&s.records.lastHappy!==day(now)){
  const consecutive=s.records.lastHappy===day(now)-1;
  s.records.happyDays=consecutive?s.records.happyDays+1:1;s.records.lastHappy=day(now);
 }
 awardCheck(s,now);
 if(s.coma||s.napUntil>now||now-s.lastEvent<180000)return null;
 s.lastEvent=now;
 if(s.needs.toilet<=13){s.records.accidents++;gain(s,'beauty',-17);gain(s,'toilet',50);note(s,'accident');return 'accident';}
 if(s.needs.health<=32){s.illness=s.needs.water<15?'dehydrated':(random()<.45?'fever':'stomach');note(s,'ill');return 'ill';}
 if(s.needs.beauty<24&&random()<.42){s.fleas=true;note(s,'fleas');return 'fleas';}
 if(s.needs.food<29&&s.bowls.food){eat(s,'food');note(s,'ateAlone');return 'ateAlone';}
 if(s.needs.water<25&&s.bowls.drink){eat(s,'drink');note(s,'drankAlone');return 'drankAlone';}
 if(s.furnish.living_flower&&random()<.25){delete s.furnish.living_flower;note(s,'plantDown');return 'plantDown';}
 if(s.room==='garden'&&s.needs.water<33){interact(s,'pond',now);note(s,'pondDrink');return 'pondDrink';}
 if(s.room==='bath'&&s.needs.water<23){gain(s,'water',18);gain(s,'health',-6);note(s,'wcDrink');return 'wcDrink';}
 if(s.needs.food<40&&random()<.3){gain(s,'food',22);gain(s,'beauty',-5);note(s,'fridgeRaid');return 'fridgeRaid';}
 if(!hasStock(s,'scratch')&&!s.scratched&&random()<.21){s.scratched=true;note(s,'scratched');return 'scratched';}
 if(random()<.3){note(s,'wantsPets');return 'wantsPets';}
 return null;
}
export function claimDaily(s,now=Date.now()){
 const today=day(now);if(!s.profile)return 'unavailable';if(s.coma)return 'needRescue';if(s.lastDaily===today)return 'already';
 s.streak=s.lastDaily===today-1?s.streak+1:1;s.lastDaily=today;
 s.coins+=10+s.streak%5*2;
 if(s.streak%5===0){s.gems+=2;s.inbox.push({kind:'gift',amount:1,taken:false});}
 else if(s.streak%3===0){s.inbox.push({kind:s.streak%2===0?'treat':'food',amount:3,taken:false});}
 else if(s.needs.beauty>=80){s.inbox.push({kind:'money',amount:15,taken:false});}
 while(s.inbox.length>12)s.inbox.shift();
 awardCheck(s,now);return 'claimed';
}
export function claimMail(s,index){
 const mail=s.inbox[index];if(!mail||mail.taken)return false;
 mail.taken=true;
 if(mail.kind==='money')s.coins+=mail.amount;
 if(mail.kind==='food')stock(s,'kibble',mail.amount);
 if(mail.kind==='treat')stock(s,'donut',mail.amount);
 if(mail.kind==='gift')stock(s,'gnome',mail.amount);
 return true;
}
export function exchange(s){if(s.gems<1)return false;s.gems--;s.coins+=17;return true;}
export function buyPrizeUnlock(s,id){if(!member(ITEMS,id)||!ITEMS[id].prize||s.unlocked[id]||s.gems<3)return false;s.gems-=3;s.unlocked[id]=true;return true;}
export function pay(s,cost){if(!Number.isSafeInteger(cost)||cost<0||s.coins<cost)return false;s.coins-=cost;return true;}
export function adBonus(s,now=Date.now()){if(s.lastAd===day(now)||s.coma)return false;s.lastAd=day(now);s.coins+=10;return true;}
export function startArcade(s,game,lv){if(!s.profile||!GAMES.includes(game)||!Number.isInteger(lv)||lv<1||lv>20||s.arcade[game].unlocked<lv||s.coma)return false;arcadeSession.set(s,{game,lv});tut(s,'arcade');return true;}
export function cancelArcade(s){arcadeSession.delete(s);}
export function finishArcade(s,game,lv,score,now=Date.now()){
 const session=arcadeSession.get(s);
 if(!s.profile||session?.game!==game||session.lv!==lv||!Number.isFinite(score)||score<=0||s.coma)return null;
 arcadeSession.delete(s);
 const x=s.arcade[game],ok=lv===x.unlocked;let coins=0,prize=null;
 x.best[lv]=Math.max(x.best[lv]||0,int(score,0));
 if(ok){x.unlocked++;coins=5+lv*2;s.coins+=coins;s.experience+=16+lv;gain(s,'mood',14);
   const p=MILESTONES.indexOf(lv);
   if(p!==-1){prize=PRIZES[game][p];s.unlocked[prize]=true;stock(s,prize,1);s.gems++;s.coins+=p+4;}
 }else{coins=2;s.coins+=coins;s.experience+=3;gain(s,'mood',5);}
 s.records.play++;awardCheck(s,now);return {coins,prize};
}
