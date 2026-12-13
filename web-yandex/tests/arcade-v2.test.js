import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arcadeLevel,arcadeAdjacent,findArcadeRuns,findArcadeMove,createMatchArcade,playMatchArcade,
  createMemoryArcade,flipMemoryArcade,closeMemoryArcade,createFlightArcade,boostFlightArcade,stepFlightArcade
} from '../src/arcade-v2.js';

test('level domain clamps invalid and out-of-range settings',()=>{
  assert.equal(arcadeLevel('x'),1);assert.equal(arcadeLevel(-3),1);assert.equal(arcadeLevel('11.9'),11);assert.equal(arcadeLevel(99),20);
});
test('match-3 detects horizontal/vertical runs; neighbors never wrap rows',()=>{
  assert.deepEqual([...findArcadeRuns([0,0,0,1,2,1,2,0,2],3)], [0,1,2]);
  assert.deepEqual([...findArcadeRuns([0,1,2,0,2,1,0,1,2],3)], [0,3,6]);
  assert.equal(arcadeAdjacent(6,7),false);assert.equal(arcadeAdjacent(3,10),true);
  assert.equal(arcadeAdjacent(2,10),false);
});
test('all twenty match levels start with a legal move, no standing matches, and valid gold targets',()=>{
  for(let level=1;level<=20;level++)for(let seed=1;seed<=15;seed++){
    const s=createMatchArcade(level,seed);
    assert.equal(s.board.length,49);assert.equal(findArcadeRuns(s.board).size,0);
    assert.ok(findArcadeMove(s.board));assert.ok(s.gold.size>=6&&s.gold.size<=22);
    const before=s.board.slice();
    assert.equal(playMatchArcade(s,6,7).valid,false);assert.deepEqual(s.board,before);
    const move=findArcadeMove(s.board);
    const trial=before.slice();[trial[move[0]],trial[move[1]]]=[trial[move[1]],trial[move[0]]];
    for(const i of findArcadeRuns(trial))s.gold.add(i);
    const gold=s.gold.size;const swap=playMatchArcade(s,...move);
    assert.equal(swap.valid,true);assert.ok(swap.cleared>=3);assert.ok(s.gold.size<gold);
    assert.ok(s.score>=30);assert.equal(findArcadeRuns(s.board).size,0);
    assert.ok(s.gold.size===0||findArcadeMove(s.board));
  }
});
test('memory difficulty grows, duplicate cards cannot be counted, and mismatches reset',()=>{
  for(let level=1;level<=20;level++){
    const s=createMemoryArcade(level,111+level);
    const indexes=new Map();
    s.cards.forEach((v,i)=>{if(!indexes.has(v))indexes.set(v,[]);indexes.get(v).push(i);});
    assert.equal(indexes.size,s.pairs);assert.ok([...indexes.values()].every(group=>group.length===2));
    const [first,second]=indexes.values();
    assert.equal(flipMemoryArcade(s,first[0]),'first');
    assert.equal(flipMemoryArcade(s,first[0]),'ignored');
    assert.equal(flipMemoryArcade(s,second[0]),'mismatch');
    assert.equal(flipMemoryArcade(s,first[1]),'ignored');closeMemoryArcade(s);
    for(const group of indexes.values()){
      assert.equal(flipMemoryArcade(s,group[0]),'first');
      const result=flipMemoryArcade(s,group[1]);assert.ok(['pair','won'].includes(result));
    }
    assert.equal(s.matched.size,s.cards.length);assert.equal(s.score,s.pairs*20);
  }
  assert.ok(createMemoryArcade(1,1).pairs<createMemoryArcade(20,1).pairs);
});
test('flight angular response, terminal state, obstacle collisions, and exact target scoring',()=>{
  const first=createFlightArcade(1,1);const last=createFlightArcade(20,1);
  assert.ok(last.goal>first.goal);boostFlightArcade(first);stepFlightArcade(first,.1);assert.ok(first.y<51);
  const a=createFlightArcade(2,1);a.obstacles.push({x:26,c:16,gap:9,scored:false});
  assert.equal(stepFlightArcade(a,.02),'lost');assert.equal(stepFlightArcade(a,1),'lost');
  const b=createFlightArcade(2,1);b.score=b.goal-1;b.obstacles.push({x:5,c:50,gap:70,scored:false});
  assert.equal(stepFlightArcade(b,.02),'won');assert.equal(b.score,b.goal);
});
test('flight courses are traversable with normal repeated thrusts across all twenty levels',()=>{
  for(let level=1;level<=20;level++)for(let seed=1;seed<=5;seed++){
    const s=createFlightArcade(level,seed);boostFlightArcade(s);
    for(let frame=0;frame<6000&&s.phase==='playing';frame++){
      const nextGate=s.obstacles.find(o=>o.x+10>s.x-3.1);
      const target=nextGate?.c??50;
      if(s.y>target+1&&s.vy>5)boostFlightArcade(s);
      stepFlightArcade(s,1/60);
    }
    assert.equal(s.phase,'won','level '+level+' seed '+seed);
  }
});
