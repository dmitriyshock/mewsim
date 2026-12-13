const V2_LEVELS=20;
const V2_SIZE=7;
const V2_TYPES=6;

function v2ClampNumber(value,min,max,fallback=min){
  const n=Number(value);
  return Number.isFinite(n)?Math.max(min,Math.min(max,Math.floor(n))):fallback;
}
export function arcadeLevel(raw){return v2ClampNumber(raw,1,V2_LEVELS);}
export function createArcadeRandom(seed){
  let x=seed>>>0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
}
function v2Shuffle(list,rng){
  for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
  return list;
}
export function findArcadeRuns(board,size=V2_SIZE){
  const matched=new Set();
  for(let r=0;r<size;r++)for(let c=0;c<size;c++){
    const i=r*size+c, k=board[i];
    if(k==null||k<0)continue;
    if(c===0||board[i-1]!==k){
      let end=c+1;
      while(end<size&&board[r*size+end]===k)end++;
      if(end-c>=3)for(let j=c;j<end;j++)matched.add(r*size+j);
    }
    if(r===0||board[i-size]!==k){
      let end=r+1;
      while(end<size&&board[end*size+c]===k)end++;
      if(end-r>=3)for(let j=r;j<end;j++)matched.add(j*size+c);
    }
  }
  return matched;
}
export function arcadeAdjacent(a,b,size=V2_SIZE){
  return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<size*size&&b<size*size&&
    Math.abs(Math.floor(a/size)-Math.floor(b/size))+Math.abs(a%size-b%size)===1;
}
export function findArcadeMove(board,size=V2_SIZE){
  for(let a=0;a<board.length;a++){
    for(const b of [a+1,a+size]){
      if(!arcadeAdjacent(a,b,size)||board[a]===board[b])continue;
      const test=board.slice();
      [test[a],test[b]]=[test[b],test[a]];
      const result=findArcadeRuns(test,size);
      if(result.has(a)||result.has(b))return [a,b];
    }
  }
  return null;
}
function v2InitialBoard(size,types,rng){
  for(let trial=0;trial<80;trial++){
    const board=[];
    for(let i=0;i<size*size;i++){
      const c=i%size,r=Math.floor(i/size), blocked=new Set();
      if(c>=2&&board[i-1]===board[i-2])blocked.add(board[i-1]);
      if(r>=2&&board[i-size]===board[i-2*size])blocked.add(board[i-size]);
      const allowed=Array.from({length:types},(_,j)=>j).filter(j=>!blocked.has(j));
      board.push(allowed[Math.floor(rng()*allowed.length)]);
    }
    if(findArcadeMove(board,size))return board;
  }
  // Deterministic fallback: the first two rows expose one legal swap.
  const b=Array.from({length:size*size},(_,i)=>(i%size+Math.floor(i/size)*2)%types);
  b[0]=0;b[1]=0;b[2]=2;b[size+2]=0;b[size]=2;b[size+1]=3;
  return b;
}
export function createMatchArcade(level,seed=Date.now(),size=V2_SIZE){
  level=arcadeLevel(level);
  const rng=createArcadeRandom(seed);
  const positions=v2Shuffle(Array.from({length:size*size},(_,i)=>i),rng);
  return {level,size,rng,types:V2_TYPES,board:v2InitialBoard(size,V2_TYPES,rng),
    gold:new Set(positions.slice(0,Math.min(size*size,6+Math.floor((level-1)*.84)))),
    score:0,turns:0};
}
export function playMatchArcade(state,a,b){
  const {board,size,types,rng,gold}=state;
  if(!arcadeAdjacent(a,b,size)||board[a]===board[b])return {valid:false,cleared:0,chains:0};
  [board[a],board[b]]=[board[b],board[a]];
  let runs=findArcadeRuns(board,size);
  if(!runs.has(a)&&!runs.has(b)){[board[a],board[b]]=[board[b],board[a]];return {valid:false,cleared:0,chains:0};}
  let cleared=0,chains=0;
  const popped=new Set();
  while(runs.size&&chains<48){
    chains++;cleared+=runs.size;
    for(const i of runs){board[i]=-1;gold.delete(i);popped.add(i);}
    for(let c=0;c<size;c++){
      let down=size-1;
      for(let r=size-1;r>=0;r--)if(board[r*size+c]>=0){board[down*size+c]=board[r*size+c];down--;}
      while(down>=0){board[down*size+c]=Math.floor(rng()*types);down--;}
    }
    runs=findArcadeRuns(board,size);
  }
  let reshuffled=false;
  if(runs.size||(!findArcadeMove(board,size)&&gold.size)){
    state.board=v2InitialBoard(size,types,rng);reshuffled=true;
  }
  state.score+=cleared*10+Math.max(0,chains-1)*15;
  state.turns++;
  return {valid:true,cleared,chains,popped,reshuffled};
}
export function createMemoryArcade(level,seed=Date.now()){
  level=arcadeLevel(level);
  const pairs=[6,8,10,12,15][Math.floor((level-1)/4)];
  const rng=createArcadeRandom(seed);
  const order=v2Shuffle(Array.from({length:15},(_,i)=>i),rng).slice(0,pairs);
  return {level,pairs,cards:v2Shuffle([...order,...order],rng),matched:new Set(),opened:[],turns:0,score:0,locked:false};
}
export function flipMemoryArcade(state,index){
  if(state.locked||!Number.isInteger(index)||index<0||index>=state.cards.length||state.matched.has(index)||state.opened.includes(index))return 'ignored';
  state.opened.push(index);
  if(state.opened.length===1)return 'first';
  state.turns++;
  const [a,b]=state.opened;
  if(state.cards[a]===state.cards[b]){
    state.matched.add(a);state.matched.add(b);state.opened=[];state.score+=20;
    return state.matched.size===state.cards.length?'won':'pair';
  }
  state.locked=true;
  return 'mismatch';
}
export function closeMemoryArcade(state){state.opened=[];state.locked=false;}
export function createFlightArcade(level,seed=Date.now()){
  level=arcadeLevel(level);
  return {level,rng:createArcadeRandom(seed),goal:4+Math.floor((level-1)*.72),x:26,y:51,vy:0,elapsed:0,due:.62,center:50,obstacles:[],score:0,phase:'playing'};
}
export function boostFlightArcade(state){if(state.phase==='playing')state.vy=-42;}
export function stepFlightArcade(state,seconds){
  if(state.phase!=='playing'||!Number.isFinite(seconds)||seconds<=0)return state.phase;
  const cap=state.level, velocity=29+cap*.65, gap=Math.max(36,53-cap*.87), radius=3.1;
  let left=Math.min(seconds,.25);
  while(left>0&&state.phase==='playing'){
    const dt=Math.min(.012,left);left-=dt;
    state.elapsed+=dt;state.due-=dt;
    state.vy=Math.min(62,state.vy+(89+cap*.72)*dt);state.y+=state.vy*dt;
    if(state.y<radius||state.y>100-radius){state.phase='lost';break;}
    if(state.due<=0){
      const margin=gap/2+8,shift=12+cap*.3;
      const min=Math.max(margin,state.center-shift),max=Math.min(100-margin,state.center+shift);
      const c=min+state.rng()*(max-min);state.center=c;
      state.obstacles.push({x:110,c,gap,scored:false});state.due+=Math.max(1.02,1.58-cap*.022);
    }
    for(const o of state.obstacles){
      o.x-=velocity*dt;
      if(state.x+radius>o.x&&state.x-radius<o.x+10&&(state.y-radius<o.c-o.gap/2||state.y+radius>o.c+o.gap/2)){state.phase='lost';break;}
      if(!o.scored&&o.x+10<state.x-radius){o.scored=true;state.score++;if(state.score>=state.goal){state.phase='won';break;}}
    }
    state.obstacles=state.obstacles.filter(o=>o.x>-16);
  }
  return state.phase;
}
const V2_WORDS={
  ru:{match:'Аквамарин',flight:'Flappy Cat',memory:'Печеньки',time:'Время',score:'Очки',level:'Уровень',exit:'Выйти',
      starter:'Играть',retry:'Ещё раз',won:'Уровень пройден',lost:'Попробуй ещё раз',gold:'Золотые клетки',
      pairs:'Пары',gates:'Пройдено ворот',hint:'Подсказка · 1',add:'Ещё 12 с · 1',offer:'Разблокировка наград: 4 / 8 / 12 / 16 / 20',
      matchHow:'Меняй соседние фишки местами. Собери три в ряд на золотых клетках, пока не вышло время.',
      flightHow:'Тап или пробел поднимает вертолёт. Пролетай между препятствиями.',
      memoryHow:'Открывай по две карточки и собирай одинаковые пары.',
      tap:'Тапни для подъёма',wrong:'Нужны три одинаковые фишки в ряд',shuffle:'Поле перемешано',
      card:'Карточка',part:'Фишка'},
  en:{match:'Aquaphone',flight:'Flappy Cat',memory:'Cookies',time:'Time',score:'Score',level:'Level',exit:'Leave',
      starter:'Play',retry:'Try again',won:'Level complete',lost:'Give it another try',gold:'Golden cells',
      pairs:'Pairs',gates:'Gates cleared',hint:'Hint · 1',add:'Add 12 s · 1',offer:'Milestone rewards: 4 / 8 / 12 / 16 / 20',
      matchHow:'Swap adjacent pieces. Make rows of three on golden cells before time runs out.',
      flightHow:'Tap or press Space to lift the helicopter. Fly through the gaps.',
      memoryHow:'Flip two cards at a time and find identical pairs.',
      tap:'Tap to lift',wrong:'Line up at least three matching pieces',shuffle:'Board reshuffled',
      card:'Card',part:'Piece'}
};
const V2_MATCH_ART=['●','◆','✿','▲','★','⬢'];
const V2_MATCH_NAMES={ru:['круг','ромб','цветок','треугольник','звезда','шестиугольник'],en:['circle','diamond','flower','triangle','star','hexagon']};
const V2_CARDS=['🍪','🥨','🧁','🍓','🍩','🍐','🍇','🍬','🥝','🥕','🍒','🧀','🥥','🍎','🍞'];
function v2Element(d,name,cls,content){
  const el=d.createElement(name);if(cls)el.className=cls;if(content!=null)el.textContent=content;return el;
}
function v2Button(d,title,action,cls='mew-arc-button'){
  const b=v2Element(d,'button',cls,title);b.type='button';b.addEventListener('click',action);return b;
}
function v2SafeCall(fn,...args){
  if(typeof fn==='function')return fn(...args);
}

export function openArcade(host,{game,level:rawLevel=1,lang='ru',canPlay,onWin,onExit,onSpend,canSpend,onState}={}){
  if(!host?.ownerDocument)throw new TypeError('Expected arcade host element');
  if(!['match','flight','memory'].includes(game))throw new RangeError('Unknown arcade game');
  const d=host.ownerDocument,w=d.defaultView||window,locale=/^ru/i.test(lang)?'ru':'en',t=V2_WORDS[locale],level=arcadeLevel(rawLevel);
  const root=v2Element(d,'section','mew-arcade mew-arcade-'+game);
  root.setAttribute('aria-label',t[game]);
  const top=v2Element(d,'header','mew-arc-top'),heading=v2Element(d,'div','mew-arc-heading');
  heading.append(v2Element(d,'small','mew-arc-kicker',t.level+' '+level+' / '+V2_LEVELS),
    v2Element(d,'h2','mew-arc-title',t[game]));
  const close=v2Button(d,'×',()=>exit(),'mew-arc-x');
  close.setAttribute('aria-label',t.exit);top.append(heading,close);
  const hud=v2Element(d,'div','mew-arc-hud');
  const content=v2Element(d,'div','mew-arc-content');
  const footer=v2Element(d,'div','mew-arc-footer');footer.setAttribute('aria-live','polite');
  root.append(top,hud,content,footer);host.replaceChildren(root);
  let frame=0,last=null,dead=false,suspended=false,reported=false,phase='ready',state=null,remain=0,first=null,
    hint=[],notice='',previous='',memoryDelay=0,canvas=null,ctx=null,drag=null,suppressClick=false;
  const ratio=()=>Math.min(2,w.devicePixelRatio||1);
  const rngSeed=()=>((Date.now()&0xffffffff)^Math.floor(Math.random()*4294967295)^(level*173))>>>0;
  const active=()=>!dead&&!suspended&&!d.hidden&&(typeof canPlay!=='function'||canPlay());
  const board=v2Element(d,'div','mew-arc-board'),controls=v2Element(d,'div','mew-arc-controls');
  let scoreNode,timeNode,targetNode;
  const digits=()=>game==='match'?state?.gold?.size??0:game==='memory'?(state?.matched?.size??0)/2:state?.score??0;
  const maxTarget=()=>game==='match'?0:game==='memory'?state?.pairs??0:state?.goal??0;
  const points=()=>game==='flight'?(state?.score??0)*10:state?.score??0;
  function notify(){
    const snapshot={game,level,phase,score:points(),remaining:game==='flight'?null:Math.ceil(remain),target:digits()};
    const now=JSON.stringify(snapshot);
    if(now!==previous){previous=now;v2SafeCall(onState,snapshot);}
  }
  function indicator(label){
    const row=v2Element(d,'div','mew-arc-indicator'), value=v2Element(d,'strong',null,'0');
    row.append(v2Element(d,'small',null,label),value);hud.append(row);return value;
  }
  function prepHud(){
    hud.replaceChildren();scoreNode=indicator(t.score);
    targetNode=indicator(game==='match'?t.gold:game==='flight'?t.gates:t.pairs);
    timeNode=game==='flight'?null:indicator(t.time);
  }
  function stats(){
    if(scoreNode){const score=String(points());if(scoreNode.textContent!==score)scoreNode.textContent=score;}
    if(targetNode){
      const val=game==='match'?String(digits()):digits()+' / '+maxTarget();
      if(targetNode.textContent!==val)targetNode.textContent=val;
    }
    if(timeNode){
      const val=Math.ceil(Math.max(0,remain))+(locale==='ru'?' с':' s');if(timeNode.textContent!==val)timeNode.textContent=val;
      timeNode.classList.toggle('mew-arc-hurry',remain<=12);
    }
    notify();
  }
  function destroy(){
    if(dead)return;dead=true;w.cancelAnimationFrame(frame);w.removeEventListener('keydown',keys,true);
    d.removeEventListener('visibilitychange',visibility);w.removeEventListener('resize',drawFlight);root.remove();
  }
  function exit(){if(dead)return;destroy();v2SafeCall(onExit,{game,level,score:points()});}
  function visibility(){last=null;}
  function result(won){
    if(phase!=='playing')return;
    phase=won?'won':'lost';stats();
    const card=v2Element(d,'div','mew-arc-result');
    card.append(v2Element(d,'div','mew-arc-emblem',won?'★':'✦'),
      v2Element(d,'h3',null,won?t.won:t.lost),
      v2Element(d,'p',null,t.score+': '+points()));
    const next=v2Element(d,'div','mew-arc-result-actions');
    if(!won)next.append(v2Button(d,t.retry,start,'mew-arc-button mew-arc-primary'));
    next.append(v2Button(d,t.exit,exit));
    card.append(next);content.replaceChildren(card);footer.textContent='';
    if(won&&!reported){reported=true;v2SafeCall(onWin,{score:points(),level,game});}
  }
  function drawBoard(){
    const oldFocus=board.contains(d.activeElement)?Number(d.activeElement?.dataset.i):NaN;
    const length=game==='match'?state.board.length:state.cards.length;
    const cols=game==='match'?state.size:state.pairs<8?4:state.pairs<=12?6:6;
    board.style.setProperty('--mew-arc-cols',String(cols));
    board.style.setProperty('--mew-arc-rows',String(Math.ceil(length/cols)));
    board.replaceChildren();
    for(let i=0;i<length;i++){
      const b=v2Button(d,'',()=>choose(i),'mew-arc-tile');
      b.dataset.i=i;b.setAttribute('aria-label',(game==='match'?t.part:t.card)+' '+(i+1));
      if(game==='match'){
        const v=state.board[i];
        b.textContent=V2_MATCH_ART[v];b.dataset.kind=v;
        b.setAttribute('aria-label',t.part+' '+(i+1)+': '+V2_MATCH_NAMES[locale][v]+(state.gold.has(i)?' · '+t.gold:''));
        if(state.gold.has(i))b.classList.add('mew-arc-gold');
        if(first===i)b.classList.add('mew-arc-selected');
        if(hint.includes(i))b.classList.add('mew-arc-hint');
        b.setAttribute('aria-pressed',String(first===i));
      }else{
        const done=state.matched.has(i),flipped=state.opened.includes(i);
        b.textContent=flipped||done?V2_CARDS[state.cards[i]]:'✧';
        b.classList.toggle('mew-arc-face',done||flipped);b.classList.toggle('mew-arc-done',done);
        b.disabled=done;
        if(flipped||done)b.setAttribute('aria-label',b.getAttribute('aria-label')+' '+V2_CARDS[state.cards[i]]);
      }
      board.append(b);
    }
    if(Number.isFinite(oldFocus)&&!board.children[oldFocus]?.disabled)board.children[oldFocus]?.focus({preventScroll:true});
  }
  function updateSpend(){
    if(game!=='match')return;
    for(const b of controls.querySelectorAll('button')){
      const blocked=b.dataset.kind==='hint'&&hint.length>0;
      b.disabled=phase!=='playing'||blocked||typeof onSpend!=='function'||(typeof canSpend==='function'&&!canSpend(1));
    }
  }
  function choose(i){
    if(!active()||phase!=='playing')return;
    if(game==='match'){
      if(suppressClick)return;
      if(first===i){first=null;drawBoard();return;}
      if(first===null||!arcadeAdjacent(first,i,state.size)){first=i;drawBoard();return;}
      swap(first,i);
    }else if(game==='memory'){
      const change=flipMemoryArcade(state,i);
      if(change==='ignored')return;
      if(change==='mismatch')memoryDelay=.67;
      drawBoard();stats();
      if(change==='won')result(true);
    }
  }
  function swap(a,b){
    first=null;hint=[];
    const step=playMatchArcade(state,a,b);
    notice=step.valid?(step.reshuffled?t.shuffle:step.chains>1?'×'+step.chains:''):t.wrong;
    footer.textContent=notice;drawBoard();updateSpend();stats();
    if(step.valid&&!state.gold.size)result(true);
  }
  function start(){
    if(!active()||phase==='playing'||phase==='won')return;
    const seed=rngSeed();
    phase='playing';reported=false;first=null;hint=[];notice='';footer.textContent='';last=null;memoryDelay=0;
    prepHud();
    if(game==='match'||game==='memory'){
      state=game==='match'?createMatchArcade(level,seed):createMemoryArcade(level,seed);
      remain=game==='match'?Math.round(138-level*2.7):Math.round(44+state.pairs*6-level);
      board.className='mew-arc-board '+(game==='match'?'mew-arc-match-grid':'mew-arc-memory-grid');
      content.replaceChildren(board);
      if(game==='match'){
        controls.replaceChildren();
        const hintB=v2Button(d,t.hint,()=>{
          if(!active()||phase!=='playing'||hint.length)return;
          const move=findArcadeMove(state.board,state.size);
          if(!move||v2SafeCall(onSpend,1)!==true)return;
          hint=move;first=null;drawBoard();updateSpend();
        });
        hintB.dataset.kind='hint';
        const add=v2Button(d,t.add,()=>{
          if(!active()||phase!=='playing'||v2SafeCall(onSpend,1)!==true)return;
          remain+=12;stats();updateSpend();
        });
        controls.append(hintB,add);content.append(controls);updateSpend();
      }
      drawBoard();
    }else{
      remain=0;state=createFlightArcade(level,seed);boostFlightArcade(state);
      const flight=v2Element(d,'div','mew-arc-flight');
      canvas=v2Element(d,'canvas','mew-arc-canvas');ctx=canvas.getContext('2d');
      canvas.setAttribute('aria-hidden','true');
      const surface=v2Button(d,t.tap,()=>{if(active()&&phase==='playing')boostFlightArcade(state);},'mew-arc-flight-tap');
      flight.append(canvas,surface);content.replaceChildren(flight);drawFlight();
    }
    stats();
  }
  board.addEventListener('pointerdown',e=>{
    if(game!=='match'||!active()||phase!=='playing')return;
    const b=e.target.closest('button[data-i]');
    drag=b?{i:Number(b.dataset.i),x:e.clientX,y:e.clientY}:null;
  });
  board.addEventListener('pointerup',e=>{
    if(!drag||game!=='match'||!active()||phase!=='playing'){drag=null;return;}
    const orig=drag;drag=null;if(Math.hypot(e.clientX-orig.x,e.clientY-orig.y)<14)return;
    const end=d.elementFromPoint(e.clientX,e.clientY)?.closest('button[data-i]');
    const i=Number(end?.dataset.i);
    if(!board.contains(end)||!arcadeAdjacent(orig.i,i,state.size))return;
    suppressClick=true;swap(orig.i,i);w.setTimeout(()=>{suppressClick=false;},0);
  });
  board.addEventListener('pointercancel',()=>{drag=null;});
  function keys(e){
    if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();exit();return;
    }
    if(game==='flight'&&phase==='playing'&&['Space','ArrowUp'].includes(e.code)){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)boostFlightArcade(state);
    }
    if((game==='memory'||game==='match')&&phase==='playing'&&e.target?.closest('.mew-arc-board')&&e.code.startsWith('Arrow')){
      const index=Number(e.target.dataset.i), cols=Number(board.style.getPropertyValue('--mew-arc-cols'));
      const offsets={ArrowDown:cols,ArrowUp:-cols,ArrowLeft:-1,ArrowRight:1};
      const next=Math.max(0,Math.min(board.children.length-1,index+offsets[e.code]));
      e.preventDefault();e.stopPropagation();board.children[next]?.focus({preventScroll:true});
    }
  }
  function drawFlight(){
    if(!ctx||!state||!canvas.isConnected)return;
    const rect=canvas.getBoundingClientRect();
    const cw=Math.max(1,Math.round(rect.width*ratio())),ch=Math.max(1,Math.round(rect.height*ratio()));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    const g=ctx, sx=cw/100,sy=ch/100;
    g.setTransform(sx,0,0,sy,0,0);
    const sky=g.createLinearGradient(0,0,0,100);sky.addColorStop(0,'#242145');sky.addColorStop(1,'#75516d');
    g.fillStyle=sky;g.fillRect(0,0,100,100);
    g.fillStyle='#ffe0a2';g.beginPath();g.ellipse(82,20,6,6*sx/sy,0,0,Math.PI*2);g.fill();
    g.fillStyle='#a885b7';g.globalAlpha=.5;
    for(let i=0;i<8;i++){
      const x=((24*i+250-state.elapsed*7)%105+105)%105,y=12+i%4*11;
      g.beginPath();g.ellipse(x,y,7,3,0,0,Math.PI*2);g.fill();
    }
    g.globalAlpha=1;
    g.fillStyle='#2d4056';g.beginPath();g.moveTo(0,100);g.lineTo(0,88);
    for(let i=0;i<=100;i+=4)g.lineTo(i,86+7*Math.sin((i+state.elapsed*9)/13));
    g.lineTo(100,100);g.fill();
    for(const o of state.obstacles){
      const upper=o.c-o.gap/2,lower=o.c+o.gap/2;
      g.fillStyle='#396971';g.fillRect(o.x,0,10,upper);g.fillRect(o.x,lower,10,100-lower);
      g.fillStyle='#86c7b9';g.fillRect(o.x-1,upper-4,12,4);g.fillRect(o.x-1,lower,12,4);
      g.fillStyle='#528c8c';g.fillRect(o.x+1,0,2,Math.max(0,upper-4));g.fillRect(o.x+1,lower+4,2,100-lower-4);
    }
    g.save();g.translate(state.x,state.y);
    g.fillStyle='#f9c881';g.beginPath();g.ellipse(0,0,4.2,3.8,0,0,7);g.fill();
    g.fillStyle='#a95755';g.fillRect(-6,0,4,1.4);g.fillRect(-1,-5,2,2);
    g.fillStyle='#d9fff3';g.fillRect(-5.4,-5.7,10.8,1.1);g.fillRect(1,-2,2.1,2.3);
    g.fillStyle='#3b354b';g.fillRect(-3,4,6,1);
    g.restore();
  }
  function loop(now){
    if(dead)return;
    const dt=last===null?0:Math.min(.2,Math.max(0,(now-last)/1000));
    last=now;
    if(phase==='playing'&&active()){
      if(game==='flight'){
        const next=stepFlightArcade(state,dt);
        drawFlight();
        if(next!=='playing')result(next==='won');
      }else{
        remain-=dt;
        if(memoryDelay>0&&(memoryDelay-=dt)<=0){closeMemoryArcade(state);drawBoard();}
        if(remain<=0){remain=0;result(false);}
      }
      if(phase==='playing')stats();
    }
    if(!dead)frame=w.requestAnimationFrame(loop);
  }
  const intro=v2Element(d,'div','mew-arc-result');
  intro.append(v2Element(d,'div','mew-arc-emblem',game==='match'?'◆':game==='memory'?'✧':'▲'),
    v2Element(d,'h3',null,t[game]),
    v2Element(d,'p',null,t[game+'How']),
    v2Element(d,'small','mew-arc-offer',t.offer),
    v2Button(d,t.starter,start,'mew-arc-button mew-arc-primary'));
  content.append(intro);w.addEventListener('keydown',keys,true);d.addEventListener('visibilitychange',visibility);
  if(game==='flight')w.addEventListener('resize',drawFlight);
  notify();
  frame=w.requestAnimationFrame(loop);
  return {destroy,pause(on){suspended=!!on;last=null;}};
}
