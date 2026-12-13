import {COLORS,NEEDS,ROOMS,ROOM_ITEMS,CATEGORIES,CATALOG,ITEMS,GAMES,PRIZES,MILESTONES,itemName} from './catalog-v2.js';
import {PET_KEY,DAY,TUTOR,GOALS,age,level,getPet,putPet,freshPet,createProfile,rename,recolor,exportPet,importPet,quote,buyItem,serve,emptyBowl,goRoom,purchaseGarden,place,useItem,interact,simulate,finishNap,claimDaily,claimMail,exchange,buyPrizeUnlock,pay,adBonus,startArcade,cancelArcade,finishArcade} from './pet-v2.js';
import {openArcade} from './arcade-v2.js';
import {connect,platform} from './platform.js';

const $=id=>document.getElementById(id);
const getStorage=()=>{try{return localStorage}catch{return null}};
let state=getPet(getStorage());
const modal=$('modal'),panel=$('panel'),scene=$('scene'),cat=$('cat'),host=$('arcade');
const reasons=new Set(document.hidden?['hidden']:[]);
const ROOM_ICON=['⌂','☾','◒','≈','✿'];
const NEED_COLOR=['#eeb17b','#81cee1','#d6e48e','#e8a4c4','#b9acff','#a6c8fb','#a5d9bb'];
const SWATCH={ginger:'#ffba78',cream:'#fff0c8',slate:'#a3b6ce',ink:'#666086',pink:'#f0a8c9',mint:'#a6ddb6'};
const ROOM_SPOTS=[[19,56],[81,29],[81,58],[27,82]];
const ARR={
 ru:{title:'Дом с котом',subtitle:'УЮТНЫЙ СИМУЛЯТОР',room:['Гостиная','Спальня','Кухня','Ванная','Двор'],needs:['Сытость','Вода','Здоровье','Настроение','Красота','Бодрость','Туалет'], roomK:'ТВОЙ ДОМ',petK:'ТВОЙ ПИТОМЕЦ',noteK:'ЖИЗНЬ ДОМА',days:'дн.',lv:'Ур.',coins:'Монеты',gems:'Кристаллы',sound:'Звук',settings:'Настройки',close:'Закрыть',back:'Назад',open:'Открыть',help:'Как играть',pet:'Погладить кота',confirm:'Да, продолжить',cancel:'Отмена',choose:'Выбрать',level:'Уровень',store:'Магазин',bag:'Запасы',arcade:'Мини-игры',daily:'Календарь',trophies:'Достижения',salon:'Салон',profile:'Настройки кота',newcat:'Новый кот',reset:'Сбросить всё',name:'Имя кота',female:'Кошка',male:'Кот',body:'Окрас',stripe:'Полоски',adopt:'Поселиться',adoptIntro:'Дай котёнку имя и выбери окрас. Дома уже есть корм, шампунь и любимая игрушка.',pick:'Создай питомца',emptyBag:'Здесь пока пусто.',chooseRoom:'Перейти в комнату',format:'Сохранение на этом устройстве',nosave:'Браузер блокирует сохранение',
 props:{photo:'Альбом',tablet:'Планшет',sofa:'Диван',scratch:'Когтеточка',bed:'Лежанка',wardrobe:'Салон',toybox:'Игрушки',mirror:'Зеркало',fridge:'Холодильник',food:'Кормушка',water:'Поилка',awards:'Достижения',bath:'Ванна',litter:'Лоток',wc:'Унитаз',cabinet:'Гигиена',mail:'Почта',pond:'Пруд',berries:'Ягоды',cage:'Попугай'},
 category:['Еда','Напитки','Лакомства','Аптечка','Уход','Игрушки','Мебель','Ремонт','Для двора'],game:['Аквамарин','Вертолётик','Печеньки'],
 gameInfo:['Меняй соседние фишки и собирай тройки. Очисти золотые клетки до конца времени.','Удерживай вертолётик в воздухе нажатием или пробелом. Лети между препятствиями.','Переворачивай печеньки и находи одинаковые пары.'],
 initial:'Котёнок осматривается. С чего начнём?',feed:'Насыпать корм',drink:'Налить воды',wash:'Помыть кота',litter:'Приучить к лотку',wc:'Приучить к унитазу',use:'Использовать',place:'Поставить',bought:'Купить',unlock:'Открыть',owned:'В запасах',prize:'Награда мини-игры',numbers:'Доступные уровни',next:'Следующий уровень',well:'Уровень пройден',rescue:'Помочь коту',sick:'Недомогание',coma:'Нужна помощь',sleeping:'Кот спит',healthy:'Всё хорошо',
 today:'Забрать подарок',series:'Дней подряд',claim:'Получить',checkGarden:'Открыть двор за 45 монет',gardenGate:'Двор открывается после первых уроков ухода или через три дня. Затем нужно 45 монет.',emptyMail:'Новых писем нет.',mail:'Почтовый ящик',mailKind:{gift:'Садовое украшение',money:'Монеты за ухоженного кота',food:'Пакет корма',treat:'Пакет лакомств'},exchange:'Обменять 1 кристалл на 17 монет',rewardAd:'Смотреть ролик: +10 монет',adNo:'Реклама не показалась. Монеты не списаны.',adYes:'Плюс 10 монет.',
 changeLang:'Язык',automatic:'Как в браузере',vibration:'Вибрация',reminder:'Напоминание внутри игры',export:'Скачать сохранение',import:'Загрузить сохранение',confirmImport:'Заменить текущий прогресс сохранением из файла?',confirmNew:'Начать с новым питомцем? Купленные вещи и игровая валюта останутся.',confirmReset:'Удалить прогресс в этом браузере? Перед этим можно скачать резервную копию.',fileBad:'Не удалось прочитать сохранение этой версии.',fileOk:'Сохранение загружено.',recolor:'Смена каждого цвета: 12 монет.',
 tutorial:['Перейди в другую комнату через вкладки.','На кухне наполни кормушку и позови кота к ней.','Налей воду в поилку и напои котёнка.','Погладь кота нажатием или движением пальца.','Отнеси котёнка в ванную и покажи лоток.','Купи что-нибудь в магазине.','Открой любую мини-игру.','Следи за котом, обставляй комнаты и собирай награды.'],
 goalNames:{birthday:'Коту два месяца',litter:'Лоток освоен',wc:'Большой туалет',happy:'Две недели счастья',play:'Лучший друг',parrot:'Знакомство с попугаем',match20:'Мастер Аквамарина',flight20:'Первый пилот',memory20:'Мастер печенек',garden:'Свежий воздух',stylish:'Дизайнер дома',clean:'Чистюля',recovery:'Кот поправился'},
 msg:{adopted:'Осваиваюсь в новом доме!',trained:'Уроки пройдены. Подарок: 20 монет и кристалл.',bought:'Покупка в запасах.',owned:'Это уже куплено.',notEnough:'Не хватает монет или кристаллов.',gardenLocked:'Двор пока закрыт.',gardenOpen:'Теперь у кота есть двор!',prizeLocked:'Открой предмет в мини-игре или за кристаллы.',bagFull:'Запасы полны.',needItem:'Сначала купи это в магазине.',needShampoo:'Для ванны нужен шампунь.',needBrush:'Нужна расчёска.',needSpray:'Нужен спрей.',needScratch:'Когтеточку можно открыть в Аквамарине.',needBird:'Укрась двор клеткой с попугаем.',needMirror:'Зеркало открывается в Печеньках.',needLitter:'Нужен наполнитель.',wcLocked:'Сначала обучи кота лотку до 5 занятий.',needRescue:'Нажми на кота, чтобы помочь.',unknown:'Действие недоступно.',unavailable:'Сейчас не получится.',served:'Миска наполнена. Позови кота покушать.',placed:'Предмет на месте.',played:'Кот рад новой игрушке.',medicine:'Здоровье восстановилось.',bowlBusy:'В миске уже есть еда или питьё.',emptyFood:'Кормушка пока пуста.',emptyWater:'Поилка пока пуста.',ate:'Кот доволен, миска пуста.',petted:'Мур-р-р.',bathed:'Кот снова чистый.',brushed:'Какая мягкая шерсть!',sprayed:'Блохи больше не беспокоят.',nap:'Котёнок засыпает.',littered:'Кот понял урок.',pondDrink:'Кот выпил воды из пруда.',berry:'Кот полакомился ягодами.',bird:'Попугай громко возмутился!',groom:'Кот осмотрелся в зеркале.',sofa:'Кот устроился на диване.',rescued:'Кот поправился, можно продолжать.',claimed:'Ежедневный подарок получен.',already:'Сегодня подарок уже получен.',coma:'Коту срочно нужна помощь.',accident:'Кот не успел до лотка. Пора его помыть.',ill:'Кот заболел, загляни в аптечку.',fleas:'Появились блохи. Поможет спрей.',ateAlone:'Кот сам нашёл еду в миске.',drankAlone:'Кот сам попил.',plantDown:'Цветочный горшок опрокинут.',wcDrink:'Кот выпил из унитаза.',fridgeRaid:'Кот стащил еду из холодильника.',repaired:'Следы на диване исчезли.',scratched:'Кот поцарапал мебель.',wantsPets:'Кот просит внимания.'}
 },
 en:{title:'A House With a Cat',subtitle:'A COZY PET SIMULATOR',room:['Living room','Bedroom','Kitchen','Bathroom','Garden'],needs:['Food','Water','Health','Mood','Grooming','Energy','Litter'],roomK:'YOUR HOME',petK:'YOUR PET',noteK:'LIFE AT HOME',days:'d',lv:'Lv.',coins:'Coins',gems:'Gems',sound:'Sound',settings:'Settings',close:'Close',back:'Back',open:'Open',help:'How to play',pet:'Pet the cat',confirm:'Yes, continue',cancel:'Cancel',choose:'Choose',level:'Level',store:'Shop',bag:'Inventory',arcade:'Minigames',daily:'Calendar',trophies:'Trophies',salon:'Salon',profile:'Cat profile',newcat:'New cat',reset:'Erase all',name:'Cat’s name',female:'Female',male:'Male',body:'Coat',stripe:'Stripes',adopt:'Move in',adoptIntro:'Name your kitten and choose its coat. There is food, shampoo and a favorite toy at home.',pick:'Adopt a kitten',emptyBag:'Nothing here yet.',chooseRoom:'Go to room',format:'Progress saved on this device',nosave:'Saving is unavailable',
 props:{photo:'Album',tablet:'Tablet',sofa:'Sofa',scratch:'Scratcher',bed:'Bed',wardrobe:'Salon',toybox:'Toys',mirror:'Mirror',fridge:'Fridge',food:'Food bowl',water:'Water bowl',awards:'Trophies',bath:'Bath',litter:'Litter box',wc:'Toilet',cabinet:'Care cabinet',mail:'Mailbox',pond:'Pond',berries:'Berries',cage:'Parrot'},
 category:['Food','Drinks','Treats','Medicine','Care','Toys','Furniture','Renovation','Garden'],game:['Aquaphone','Flappy Cat','Cookies'],gameInfo:['Swap neighbors to make matches of three. Clear the gold tiles before time runs out.','Tap or use Space to lift the helicopter. Avoid the obstacles.','Flip cookies and find matching pairs.'],
 initial:'Kitten is looking around. What first?',feed:'Fill the food bowl',drink:'Fill the water bowl',wash:'Bathe the cat',litter:'Train the litter box',wc:'Train the toilet',use:'Use',place:'Place',bought:'Buy',unlock:'Unlock',owned:'Owned',prize:'Minigame reward',numbers:'Available levels',next:'Next level',well:'Level complete',rescue:'Help the cat',sick:'Feeling sick',coma:'Needs help',sleeping:'Sleeping',healthy:'Doing great',
 today:'Claim today’s gift',series:'Day streak',claim:'Claim',checkGarden:'Open the garden for 45 coins',gardenGate:'Finish the first care lessons or grow for three days, then spend 45 coins.',emptyMail:'No new mail.',mail:'Mailbox',mailKind:{gift:'Garden decoration',money:'Grooming reward',food:'Supply of food',treat:'Pack of treats'},exchange:'Exchange 1 gem for 17 coins',rewardAd:'Watch an ad: +10 coins',adNo:'No ad was shown. Keep playing.',adYes:'10 coins added.',
 changeLang:'Language',automatic:'Browser default',vibration:'Vibration',reminder:'In-game reminder',export:'Download save',import:'Import save',confirmImport:'Replace progress with the selected save?',confirmNew:'Adopt a new pet and keep purchases and currency?',confirmReset:'Erase your progress in this browser? You can export your save first.',fileBad:'This save is invalid or incompatible.',fileOk:'Save imported.',recolor:'Each color change costs 12 coins.',
 tutorial:['Switch rooms using the room tabs.','Fill a bowl in the kitchen and call your cat to eat.','Fill the water bowl and offer your kitten a drink.','Tap or stroke the cat to pet it.','Take your kitten to the bathroom and show it the litter box.','Buy something from the shop.','Open any minigame.','Care for your cat, decorate your home and earn trophies.'],
 goalNames:{birthday:'Two months together',litter:'Litter trained',wc:'Toilet trained',happy:'Two happy weeks',play:'Best friend',parrot:'Meet the parrot',match20:'Aquaphone master',flight20:'Pilot',memory20:'Cookie master',garden:'Fresh air',stylish:'Decorator',clean:'Squeaky clean',recovery:'Feeling better'},
 msg:{adopted:'I’m settling in!',trained:'Lessons done! 20 coins and a gem.',bought:'Added to your inventory.',owned:'Already owned.',notEnough:'Not enough coins or gems.',gardenLocked:'The garden is still locked.',gardenOpen:'The garden is open!',prizeLocked:'Earn it in a minigame or unlock it with gems.',bagFull:'Too many supplies.',needItem:'Buy the item in the shop first.',needShampoo:'A bath requires shampoo.',needBrush:'A brush is needed.',needSpray:'Flea spray is needed.',needScratch:'Unlock the scratching post in Aquaphone.',needBird:'Put a parrot cage in the garden.',needMirror:'Unlock the mirror in Cookies.',needLitter:'More litter is needed.',wcLocked:'Finish 5 litter lessons first.',needRescue:'Tap the cat to help.',unknown:'Action unavailable.',unavailable:'Not available right now.',served:'The bowl is ready. Call your cat.',placed:'Placed.',played:'The cat likes its toy.',medicine:'Your cat is feeling better.',bowlBusy:'There is already something in the bowl.',emptyFood:'The food bowl is empty.',emptyWater:'The water bowl is empty.',ate:'Nothing left in the bowl!',petted:'Purr.',bathed:'Squeaky clean.',brushed:'So soft!',sprayed:'No fleas now.',nap:'The kitten is falling asleep.',littered:'Lesson learned.',pondDrink:'Your cat drank pond water.',berry:'Your cat ate some berries.',bird:'The parrot put up a fuss!',groom:'A moment at the mirror.',sofa:'The cat is on the sofa.',rescued:'Your cat is up and about again.',claimed:'Daily gift received.',already:'Already claimed today.',coma:'Your cat needs urgent care.',accident:'The cat didn’t make it to the litter box.',ill:'The kitten is ill. Check the medicine cabinet.',fleas:'Fleas! Try the spray.',ateAlone:'The kitten ate on its own.',drankAlone:'The kitten drank on its own.',plantDown:'The plant pot tipped over.',wcDrink:'The cat drank from the toilet.',fridgeRaid:'The cat took food from the fridge.',repaired:'The scratches are gone.',scratched:'The cat scratched the furniture.',wantsPets:'The cat wants your attention.'}
 }
};
let lang='ru',tr=ARR.ru,api=null,controller=null,lastView='',tab='food',arcadePick='match',viewArgs={},feedback='',toastUntil=0,liveSave=false,audio=null,lastRender=0,catMoveAt=Date.now(),drag=null,ignoreClick=0,brushMode=false,sdkAvailable=false,sdkPending=false,lastSdkCheck=0;
const el=(tag,val,cls)=>{const n=document.createElement(tag);if(val!=null)n.textContent=val;if(cls)n.className=cls;return n};
const btn=(label,fn,cls)=>{const n=el('button',label,cls);n.type='button';n.onclick=fn;return n};
const group=(children,cls='row')=>{const n=el('div',null,cls);n.append(...children);return n};
const disable=(b,disabled)=>{b.disabled=!!disabled;return b};
const globalPaused=()=>reasons.size>0;
const available=()=>!!state.profile&&!globalPaused();
function pause(reason){reasons.add(reason);audio?.suspend().catch(()=>{});sync();}
function resume(reason){reasons.delete(reason);if(!globalPaused()&&state.preferences.sound)audio?.resume().catch(()=>{});sync();}
function sync(){controller?.pause(globalPaused());api?.playing(!!state.profile&&!globalPaused());}
function save(){liveSave=putPet(getStorage(),state)}
function ping(freq=480){
 if(!state.preferences.sound||['hidden','blur','platform','advert','ad-transition'].some(x=>reasons.has(x)))return;
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audio??=new Audio();const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;
  audio.resume().catch(()=>{});o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.055,now);g.gain.exponentialRampToValueAtTime(.001,now+.20);o.connect(g);g.connect(audio.destination);o.start(now);o.stop(now+.21);
 }catch{}
}
function flash(key,animate=false){feedback=key;toastUntil=Date.now()+4200;if(animate){cat.classList.remove('pop');void cat.offsetWidth;cat.classList.add('pop');if(state.preferences.vibration)try{navigator.vibrate?.(16)}catch{}}}
function popup(message){flash(message);render();}
function changed(message,animate=false){if(message)flash(message,animate);save();render();}
function message(key){if(!key)return '';if(key.startsWith('trophy:'))return '✦ '+(tr.goalNames[key.split(':')[1]]||key);return tr.msg[key]||key;}
function status(){return state.coma?tr.coma:state.napUntil>Date.now()?tr.sleeping:state.illness||state.fleas?tr.sick:tr.healthy}
function currency(){return '◉ '+state.coins+'   ◈ '+state.gems;}
function currentLang(){
 lang=(state.preferences.lang||(/^ru(?:[-_]|$)/i.test(api?.lang||navigator.language||'ru')?'ru':'en'));tr=ARR[lang];
 document.documentElement.lang=lang;document.title=tr.title;
}
function nameBy(id){return itemName(id,lang)}
function render(){
 $('title').textContent=tr.title;$('subtitle').textContent=tr.subtitle;$('currency').textContent=currency();
 $('currency').setAttribute('aria-label',tr.coins+' '+state.coins+', '+tr.gems+' '+state.gems);
 $('sound').textContent=state.preferences.sound?'♫':'♪';$('sound').title=tr.sound;$('sound').setAttribute('aria-label',tr.sound);$('sound').setAttribute('aria-pressed',String(state.preferences.sound));
 $('settings').textContent='⚙';$('settings').title=tr.settings;$('settings').setAttribute('aria-label',tr.settings);
 $('room-kicker').textContent=tr.roomK;$('room-title').textContent=tr.room[ROOMS.indexOf(state.room)];
 $('pet-kicker').textContent=tr.petK;$('pet-name').textContent=state.profile?.name||tr.pick;$('condition').textContent=status();
 $('note-kicker').textContent=tr.noteK;
 $('guide').textContent=(state.preferences.reminder&&state.lastDaily!==Math.floor(Date.now()/DAY)?'✧ '+tr.today+' · ':'')+(state.profile?tr.tutorial[state.tutorial]:tr.adoptIntro);
 $('guide').title=liveSave?tr.format:tr.nosave;
 $('caption').textContent=Date.now()<toastUntil?message(feedback):state.coma?tr.coma:state.log.length?message(state.log.at(-1)):tr.initial;
 cat.dataset.body=state.profile?.body||'ginger';cat.dataset.stripe=state.profile?.stripe||'slate';cat.dataset.low=state.coma||state.napUntil>Date.now()?'y':'n';
 cat.setAttribute('aria-label',state.coma?tr.rescue:tr.pet);
 scene.dataset.room=state.room;scene.dataset.scratched=String(state.scratched);
 for(const k of ['wall','floor','curtain']){
  const paint=ITEMS[state.furnish[state.room+'_'+k]]?.paint;
  if(paint)scene.dataset[k]=paint;else delete scene.dataset[k];
 }
 const view=JSON.stringify([lang,state.room,state.garden,state.furnish,state.scratched]);
 if(view!==lastView){lastView=view;renderRoom();}
 NEEDS.forEach((k,i)=>{const r=$('meter-'+k);r.firstChild.firstChild.textContent=tr.needs[i];r.firstChild.lastChild.textContent=state.needs[k]+'%';r.lastChild.setAttribute('aria-valuenow',state.needs[k]);r.lastChild.setAttribute('aria-label',tr.needs[i]);r.lastChild.firstChild.style.width=state.needs[k]+'%';});
}
function renderRoom(){
 $('rooms').setAttribute('aria-label',tr.chooseRoom);
 $('rooms').replaceChildren(...ROOMS.map((r,i)=>{const b=btn(ROOM_ICON[i]+' '+tr.room[i]+(r==='garden'&&!state.garden?' · 🔒':''),()=>changeRoom(r));b.dataset.room=r;b.setAttribute('aria-pressed',String(state.room===r));return b;}));
 $('props').replaceChildren(...ROOM_ITEMS[state.room].map(([key,icon],i)=>{
  const fix=key==='sofa'&&state.scratched;const b=btn(icon+' '+(fix?(lang==='ru'?'Починить · 6 ◉':'Repair · 6 ◉'):tr.props[key]),()=>prop(fix?'repair':key),'world-action');
  b.dataset.prop=key;b.style.left=ROOM_SPOTS[i][0]+'%';b.style.top=ROOM_SPOTS[i][1]+'%';return b;
 }));
 $('placed').replaceChildren(...Object.entries(state.furnish).filter(([k,id])=>k.startsWith(state.room+'_')&&!ITEMS[id].paint).slice(-5).map(([,id])=>el('span',ITEMS[id].icon)));
 const tools=[[tr.store,'▤','shop'],[tr.bag,'◈','bag'],[tr.arcade,'✦','arcade'],[tr.daily,'◴','daily'],[tr.trophies,'★','trophies'],[tr.salon,'✧','salon']];
 $('toolbar').replaceChildren(...tools.map(([label,icon,to],i)=>{const b=btn(null,()=>{if(available()&&!controller)open(to);});b.dataset.primary=String(i===2);b.dataset.view=to;b.append(el('strong',icon),el('span',label));return b;}));
}
function changeRoom(room){
 if(!available()||controller)return;
 if(room==='garden'&&!state.garden){open('garden');return;}
 if(goRoom(state,room)){brushMode=false;cat.style.setProperty('--cat-x','52%');ping(390);changed(); }
}
function inRoomAction(key){
 if(!available()||controller)return;
 const result=interact(state,key);ping(key==='pet'?670:460);changed(result,true);return result;
}
function prop(key){
 if(!available()||controller)return;
 if(key==='tablet'){open('shop');return;}
 if(key==='wardrobe'){open('salon');return;}
 if(key==='fridge'){open('shop',{cat:'food'});return;}
 if(key==='cabinet'){open('groom');return;}
 if(key==='toybox'){open('bag',{cat:'toy'});return;}
 if(key==='awards'||key==='photo'){open('trophies');return;}
 if(key==='mail'){open('mail');return;}
 if(key==='food'||key==='water'){open('bowl',{kind:key==='water'?'drink':'food'});return;}
 if(key==='bath'){open('groom');return;}
 inRoomAction(key);
}
function showTitle(title,closeable=true){
 const top=el('div',null,'modal-head');top.append(el('h2',title));
 if(closeable)top.append(btn('×',hide));
 panel.replaceChildren(top);
}
function open(view,args={}){
 viewArgs=args;modal.dataset.mode=view;
 if(!modal.open){pause('dialog');modal.showModal();}
 drawModal(view,args);
}
function reviveDialog(){if(modal.open)drawModal(modal.dataset.mode,viewArgs)}
function hide(){if(modal.open)modal.close();}
function afterClose(fn){
 if(!modal.open){fn();return;}
 modal.addEventListener('close',fn,{once:true});hide();
}
modal.addEventListener('close',()=>resume('dialog'));
modal.addEventListener('cancel',e=>{if(!state.profile||api?.busy)e.preventDefault()});
function mStatus(key){const a=$('panel-status');if(a)a.textContent=message(key);}
function mBase(title,closeable=true){
 showTitle(title,closeable);const a=el('p',null,'status');a.id='panel-status';a.setAttribute('role','status');panel.append(a);
}
function chooseColor(target,part,value,fn){
 const options=group(COLORS.map(c=>{
  const b=btn(c===value?'✓':'',()=>fn(c),'swatch');b.style.setProperty('--swatch',SWATCH[c]);b.setAttribute('aria-label',c);b.setAttribute('aria-pressed',String(c===value));b.dataset.color=c;b.dataset.part=part;return b;
 }));
 target.append(options);return options;
}
function adoption(){
 mBase(tr.pick,false);panel.append(el('p',tr.adoptIntro));
 const form=el('form');const id=el('input');id.id='adoption-name';id.maxLength=20;id.autocomplete='off';id.required=true;
 id.value=lang==='ru'?'Кекс':'Milo';const label=el('label',tr.name);label.htmlFor=id.id;
 const sex=el('select');sex.id='adoption-sex';for(const [v,s] of [['m',tr.male],['f',tr.female]]){const o=el('option',s);o.value=v;sex.append(o);}
 const draft={body:'ginger',stripe:'slate'};form.append(label,group([id,sex]),el('small',tr.body));
 for(const part of ['body','stripe']){
  if(part==='stripe')form.append(el('small',tr.stripe));
  const opt=chooseColor(form,part,draft[part],v=>{draft[part]=v;for(const b of opt.children){b.textContent=b.dataset.color===v?'✓':'';b.setAttribute('aria-pressed',String(b.dataset.color===v));}cat.dataset[part]=v;});
 }
 const submit=btn(tr.adopt,()=>{});submit.type='submit';submit.id='adopt';
 form.append(submit);form.onsubmit=e=>{e.preventDefault();if(createProfile(state,{name:id.value,sex:sex.value,...draft})){hide();changed('adopted');sync();}};
 panel.append(form);
}
function storeOrBag(isBag,args){
 mBase(isBag?tr.bag:tr.store);
 const chosen=args.cat||tab;
 panel.append(group(CATEGORIES.map((k,i)=>{
  const b=btn(tr.category[i],()=>{tab=k;open(isBag?'bag':'shop',{cat:k});});b.dataset.category=k;b.setAttribute('aria-pressed',String(k===chosen));return b;
 }),'tabs'));
 const catalog=CATALOG.filter(x=>x.category===chosen&&(!isBag||state.inventory[x.id]));
 if(!catalog.length)panel.append(el('p',tr.emptyBag));
 const cards=catalog.map(x=>{
  const node=el('div',null,'slot');node.dataset.item=x.id;
  const price=quote(state,x.id),owned=state.inventory[x.id]||0;
  node.append(el('strong',x.icon+' '+nameBy(x.id)),el('small',isBag?String(owned):(x.currency==='coins'?'◉ ':'◈ ')+price+(owned?' · '+tr.owned+': '+owned:'')));
  const action=isBag?btn(x.room?tr.place:tr.use,()=>{const result=useItem(state,x.id);changed(result);reviveDialog();mStatus(result);})
   :x.prize&&!state.unlocked[x.id]?btn(tr.unlock+' · 3 ◈',()=>{const ok=buyPrizeUnlock(state,x.id);changed(ok?'bought':'notEnough');reviveDialog();mStatus(ok?'bought':'notEnough');})
   :btn(tr.bought,()=>{const result=buyItem(state,x.id);changed(result);reviveDialog();mStatus(result);});
  node.append(action);
  return node;
 });
 panel.append(group(cards,'layout-cards'));
}
function bowl({kind}){
 const k=kind==='drink'?'drink':'food';mBase(k==='drink'?tr.props.water:tr.props.food);
 if(state.bowls[k]){
  panel.append(el('p',nameBy(state.bowls[k])));
  panel.append(group([btn(k==='drink'?tr.drink:tr.feed,()=>{afterClose(()=>inRoomAction(k==='drink'?'water':'food'));}),btn(lang==='ru'?'Опустошить':'Empty bowl',()=>{emptyBowl(state,k);changed();reviveDialog();})]));
  return;
 }
 const list=CATALOG.filter(x=>state.inventory[x.id]&&(k==='drink'?x.category==='drink':['food','treat'].includes(x.category)));
 const stockBtns=list.map(x=>btn(nameBy(x.id)+' · '+state.inventory[x.id],()=>{if(serve(state,x.id)){changed('served');reviveDialog();mStatus('served');}}));
 if(!list.length)panel.append(el('p',tr.emptyBag));
 panel.append(group(stockBtns),btn(tr.store,()=>open('shop',{cat:k==='drink'?'drink':'food'})));
}
function grooming(){
 mBase(tr.props.cabinet);
 panel.append(group([btn(tr.wash,()=>afterClose(()=>inRoomAction('bath'))),
  btn(lang==='ru'?'Расчесать свайпом':'Brush with a swipe',()=>{brushMode=true;hide();popup(lang==='ru'?'Проведи пальцем по шерсти.':'Stroke the fur to brush it.');}),
  btn(lang==='ru'?'Обработать от блох':'Treat fleas',()=>afterClose(()=>inRoomAction('spray'))),
  btn(tr.litter,()=>afterClose(()=>inRoomAction('litter'))),btn(tr.wc,()=>afterClose(()=>inRoomAction('wc'))),
  btn(tr.store,()=>open('shop',{cat:'care'}))]));
 panel.append(el('p',tr.props.litter+' '+state.training.litter+'/5 · '+tr.props.wc+' '+state.training.wc+'/8'));
}
function salon(){
 mBase(tr.salon);panel.append(el('p',tr.recolor));
 if(!state.profile)return;
 const n=el('input');n.id='new-name';n.value=state.profile.name;n.maxLength=20;
 panel.append(group([n,btn(tr.choose,()=>{rename(state,n.value);changed();})]));
 for(const part of ['body','stripe']){
  panel.append(el('small',tr[part]));
  chooseColor(panel,part,state.profile[part],v=>{const ok=recolor(state,part,v);changed(ok?null:'notEnough');reviveDialog();mStatus(ok?'placed':'notEnough');});
 }
}
function arcadeMenu({game=arcadePick}={}){
 mBase(tr.arcade);arcadePick=game;
 panel.append(group(GAMES.map((g,i)=>{const b=btn(tr.game[i],()=>open('arcade',{game:g}));b.dataset.game=g;b.setAttribute('aria-pressed',String(g===game));return b;}),'tabs'));
 panel.append(el('p',tr.gameInfo[GAMES.indexOf(game)]));
 const u=state.arcade[game].unlocked;
 panel.append(group(Array.from({length:20},(_,i)=>{
   const lv=i+1,b=btn(String(lv)+(MILESTONES.includes(lv)?' ✦':''),()=>launch(game,lv));b.dataset.level=String(lv);b.disabled=lv>u;return b;
 }), 'levels'));
 panel.append(el('p',MILESTONES.map((lv,i)=>lv+': '+nameBy(PRIZES[game][i])).join('  ·  ')));
}
function launch(game,lv){
 if(!startArcade(state,game,lv)){mStatus('needRescue');return;}
 save();
 afterClose(()=>{
  host.hidden=false;controller=openArcade(host,{
    game,level:lv,lang,canPlay:()=>!globalPaused(),
    onSpend:n=>{const ok=pay(state,n);if(ok)changed();return ok;},canSpend:n=>state.coins>=n,
    onWin:results=>{
     const done=finishArcade(state,game,lv,results.score);
     controller?.destroy();controller=null;host.hidden=true;host.replaceChildren();
     changed();open('results',{game,lv,done,score:results.score});
    },
    onExit:()=>{cancelArcade(state);controller=null;host.hidden=true;host.replaceChildren();sync();open('arcade',{game});}
  });sync();
 });
}
function calendar(){
 mBase(tr.daily);panel.append(el('p',tr.series+': '+state.streak+' · '+currency()),group([btn(tr.today,()=>{const result=claimDaily(state);changed(result);reviveDialog();mStatus(result);}),btn(tr.mail,()=>open('mail'))]));
}
function mail(){
 mBase(tr.mail);
 const letters=state.inbox.map((m,i)=>({m,i})).filter(x=>!x.m.taken);
 if(!letters.length)panel.append(el('p',tr.emptyMail));
 else panel.append(group(letters.map(({m,i})=>group([el('span',tr.mailKind[m.kind]+' × '+m.amount),btn(tr.claim,()=>{claimMail(state,i);changed('claimed');reviveDialog();})],'slot')),'layout-cards'));
}
function trophies(){
 mBase(tr.trophies);
 panel.append(group(Object.keys(GOALS).map(k=>{const a=el('div',null,'slot');a.append(el('strong',(state.awards[k]?'★ ':'☆ ')+tr.goalNames[k]));return a;}),'layout-cards'));
}
function settings(){
 mBase(tr.settings);const choices=el('select');
 for(const [k,name] of [['',tr.automatic],['ru','Русский'],['en','English']]){const opt=el('option',name);opt.value=k;choices.append(opt);}
 choices.value=state.preferences.lang||'';choices.onchange=()=>{state.preferences.lang=choices.value||null;currentLang();changed();reviveDialog();};
 const label=el('label',tr.changeLang);label.append(' ',choices);panel.append(label);
 for(const k of ['sound','vibration','reminder']){
  const b=btn((state.preferences[k]?'✓ ':'○ ')+tr[k],()=>{state.preferences[k]=!state.preferences[k];if(k==='sound'&&!state.preferences.sound)audio?.suspend().catch(()=>{});changed();reviveDialog();});
  panel.append(b,' ');
 }
 panel.append(group([
  btn(tr.export,()=>{
   const blob=URL.createObjectURL(new Blob([exportPet(state)],{type:'application/json'}));const a=el('a');a.href=blob;a.download='mewsim-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(blob),1500);
  }),
  btn(tr.import,()=>$('import-save').click()),
  btn(tr.newcat,()=>open('confirm',{text:tr.confirmNew,task:()=>{
   const replacement=freshPet();replacement.coins=state.coins;replacement.gems=state.gems;replacement.inventory={...replacement.inventory,...state.inventory};replacement.unlocked={...state.unlocked};replacement.preferences={...state.preferences};replacement.furnish={...state.furnish};replacement.garden=state.garden;state=replacement;changed();open('adopt');
  }})),
  btn(tr.reset,()=>open('confirm',{text:tr.confirmReset,task:()=>{
   try{getStorage()?.removeItem(PET_KEY);}catch{}state=freshPet();changed();open('adopt');
  }}))
 ]));
}
function money(){
 mBase(tr.coins+' / '+tr.gems);panel.append(el('p',currency()));
 const b=disable(btn(tr.exchange,()=>{const ok=exchange(state);changed(ok?'bought':'notEnough');reviveDialog();}),state.gems<1);panel.append(b);
 if(api?.available){
  const ad=btn(tr.rewardAd,async()=>{
   if(api.busy)return;pause('ad-transition');
   const closed=new Promise(resolve=>modal.addEventListener('close',resolve,{once:true}));hide();await closed;
   try{
    const showing=api.reward(()=>{if(adBonus(state))changed(tr.adYes);});resume('ad-transition');
    const outcome=await showing;changed(outcome?tr.adYes:tr.adNo);if(!modal.open&&!reasons.has('hidden'))open('money');
   }finally{if(reasons.has('ad-transition'))resume('ad-transition');}
  });ad.disabled=api.busy||state.lastAd===Math.floor(Date.now()/DAY)||state.coma;panel.append(' ',ad);
 }
}
function drawModal(view,args){
 switch(view){
  case 'adopt':adoption();break;
  case 'shop':storeOrBag(false,args);break;
  case 'bag':storeOrBag(true,args);break;
  case 'bowl':bowl(args);break;
  case 'groom':grooming();break;
  case 'salon':salon();break;
  case 'arcade':arcadeMenu(args);break;
  case 'calendar':case 'daily':calendar();break;
  case 'mail':mail();break;
  case 'trophies':trophies();break;
  case 'settings':settings();break;
  case 'money':money();break;
  case 'garden':mBase(tr.room[4]);panel.append(el('p',tr.gardenGate),btn(tr.checkGarden,()=>{
    const result=purchaseGarden(state);changed(result);
    if(result==='gardenOpen')afterClose(()=>changeRoom('garden'));else mStatus(result);
  }));break;
  case 'rescue':mBase(tr.coma);panel.append(btn(tr.rescue,()=>afterClose(()=>inRoomAction('rescue'))));break;
  case 'results':mBase(tr.well);panel.append(el('p',tr.level+' '+args.lv+' · ◉ +'+(args.done?.coins??0)+(args.done?.prize?' · ✦ '+nameBy(args.done.prize):'')),group([
   ...(args.lv<20?[btn(tr.next,()=>launch(args.game,args.lv+1))]:[]),btn(tr.arcade,()=>open('arcade',{game:args.game}))
  ]));break;
  case 'confirm':mBase(tr.settings);panel.append(el('p',args.text),group([btn(tr.confirm,args.task),btn(tr.cancel,()=>open('settings'))]));break;
 }
}
function attachSdk(sdk){
 api?.dispose();api=platform(sdk,{pause,resume,changed:render});sdkAvailable=!!sdk;
 currentLang();
}
async function recoverSdk(now){
 if(sdkAvailable||sdkPending||!window.YaGames?.init||now-lastSdkCheck<4000||api?.busy)return;
 lastSdkCheck=now;sdkPending=true;
 try{
  const sdk=await connect();
  if(sdk){
   attachSdk(sdk);api.ready();render();if(modal.open)reviveDialog();sync();
  }
 }finally{sdkPending=false;}
}
function loop(){
 const now=Date.now();void recoverSdk(now);
 if(!globalPaused()&&state.profile){
  const event=simulate(state,now);
  if(event){flash(event,true);save();
    if(['ateAlone','drankAlone','fridgeRaid'].includes(event)&&state.room==='kitchen')cat.style.setProperty('--cat-x',event==='ateAlone'?'68%':'41%');
  }
  if(!controller&&!state.coma&&!drag&&now-catMoveAt>34000&&state.napUntil<=now){
   catMoveAt=now;cat.style.setProperty('--cat-x',String(40+Math.floor(Math.random()*22))+'%');
  }
  if(now-lastRender>1000){lastRender=now;save();render();}
 }
}
function init(){
 NEEDS.forEach((k,i)=>{const row=el('div');row.id='meter-'+k;const line=group([el('span'),el('span')],'meter-text');const track=el('div',null,'bar'),f=el('i');track.setAttribute('role','progressbar');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');f.style.setProperty('--tone',NEED_COLOR[i]);track.append(f);row.append(line,track);$('meters').append(row);});
 $('currency').onclick=()=>{if(state.profile&&!controller)open('money');};
 $('settings').onclick=()=>{if(state.profile&&!controller)open('settings');};
 $('sound').onclick=()=>{state.preferences.sound=!state.preferences.sound;if(state.preferences.sound)ping(530);else audio?.suspend().catch(()=>{});changed();};
 cat.onclick=()=>{if(Date.now()<ignoreClick||!available()||controller)return;if(state.coma){open('rescue');return;}inRoomAction('pet');};
 cat.onpointerdown=e=>{
  if(!available()||controller||state.coma||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,t:performance.now(),distance:0,lift:false,maxX:0,maxY:0};
  cat.setPointerCapture?.(e.pointerId);
 };
 cat.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  drag.distance+=Math.hypot(e.clientX-drag.lastX,e.clientY-drag.lastY);
  drag.lastX=e.clientX;drag.lastY=e.clientY;drag.maxX=Math.max(drag.maxX,Math.abs(e.clientX-drag.x));drag.maxY=Math.max(drag.maxY,Math.abs(e.clientY-drag.y));
  if(!brushMode&&e.clientY<drag.y-42)drag.lift=true;
  if(drag.lift){
   cat.classList.add('dragging');const r=scene.getBoundingClientRect();const percent=Math.max(26,Math.min(74,(e.clientX-r.left)/r.width*100));cat.style.setProperty('--cat-x',percent+'%');
  }
 };
 cat.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const q=drag;drag=null;cat.classList.remove('dragging');
  if(q.distance<13)return;
  ignoreClick=Date.now()+400;
  if(brushMode){brushMode=false;inRoomAction('brush');return;}
  if(q.lift){
   const nodes=document.elementsFromPoint(e.clientX,e.clientY);
   const target=nodes.find(x=>x.dataset?.room&&ROOMS.includes(x.dataset.room)&&x.tagName==='BUTTON');
   const careTarget=nodes.find(x=>['litter','wc','bed'].includes(x.dataset?.prop));
   if(target){changeRoom(target.dataset.room);return;}
   if(careTarget){inRoomAction(careTarget.dataset.prop);return;}
  }
  if(q.distance>22||performance.now()-q.t>=1000)inRoomAction('pet');
 };
 cat.onpointercancel=()=>{drag=null;cat.classList.remove('dragging');};
 $('import-save').onchange=async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  try{if(f.size>250000)throw Error('size');const recovered=importPet(await f.text());open('confirm',{text:tr.confirmImport,task:()=>{state=recovered;currentLang();changed(tr.fileOk);if(!state.profile)open('adopt');else hide();}});}
  catch{popup(tr.fileBad);}
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden){save();pause('hidden');}else{resume('hidden');if(!reasons.has('advert')&&!reasons.has('ad-transition')){const event=simulate(state);if(event)changed(event);}render();}});
 window.addEventListener('blur',()=>pause('blur'));window.addEventListener('focus',()=>resume('blur'));
 window.addEventListener('pagehide',save);
 $('home').addEventListener('contextmenu',e=>e.preventDefault());
 changed();if(!state.profile)open('adopt');setInterval(loop,250);api?.ready();sync();
}
const sdk=await connect();
attachSdk(sdk);init();
