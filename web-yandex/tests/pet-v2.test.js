import assert from 'node:assert/strict';
import test from 'node:test';
import { GAMES, ITEMS, MILESTONES, PRIZES, NEEDS } from '../src/catalog-v2.js';
import * as p from '../src/pet-v2.js';

const NOW = 2_000 * p.DAY;
const profile = { name: 'Мия', sex: 'f', body: 'cream', stripe: 'slate' };
const adopted = () => p.freshPet(NOW, profile);

test('adoption through house tutorial, garden and first arcade win', () => {
  const s = p.freshPet(NOW);
  assert.equal(p.interact(s, 'pet', NOW), 'unavailable');
  assert.equal(p.createProfile(s, profile, NOW), true);
  assert.equal(p.createProfile(s, { ...profile, name: 'Другой' }, NOW), false);
  assert.deepEqual(s.profile, profile);
  assert.equal(p.goRoom(s, 'garden'), false);
  assert.equal(p.purchaseGarden(s, NOW), 'gardenLocked');
  assert.equal(p.buyItem(s, 'gnome', NOW), 'gardenLocked');
  assert.equal(p.goRoom(s, 'kitchen'), true);
  assert.equal(p.interact(s, 'food', NOW), 'emptyFood');
  assert.equal(p.serve(s, 'kibble'), true);
  assert.equal(p.serve(s, 'kibble'), false);
  assert.equal(s.inventory.kibble, 2);
  assert.equal(p.interact(s, 'food', NOW), 'ate');
  assert.ok(s.needs.food > 55);
  assert.equal(p.useItem(s, 'water', NOW), 'served');
  assert.equal(p.interact(s, 'water', NOW), 'ate');
  assert.equal(p.interact(s, 'pet', NOW + 100), 'petted');
  const xp = s.experience;
  assert.equal(p.interact(s, 'pet', NOW + 200), 'petted');
  assert.equal(s.experience, xp);
  assert.equal(p.goRoom(s, 'bath'), true);
  assert.equal(p.interact(s, 'litter', NOW), 'littered');
  assert.equal(p.buyItem(s, 'shampoo', NOW), 'bought');
  assert.equal(s.tutorial, 6);
  assert.equal(p.purchaseGarden(s, NOW), 'gardenOpen');
  assert.equal(p.goRoom(s, 'garden'), true);
  assert.equal(p.buyItem(s, 'gnome', NOW), 'bought');
  assert.equal(p.useItem(s, 'gnome', NOW), 'placed');
  assert.equal(s.furnish.garden_gnome, 'gnome');
  assert.equal(p.startArcade(s, 'memory', 2), false);
  assert.equal(p.startArcade(s, 'memory', 1), true);
  assert.equal(s.tutorial, p.TUTOR.length);
  assert.equal(s.gems, 1);
  assert.deepEqual(p.finishArcade(s, 'memory', 1, 120, NOW), { coins: 7, prize: null });
  assert.equal(s.arcade.memory.best[1], 120);
});

test('lottery-free toilet training has explicit thresholds and uses litter', () => {
  const s = adopted();
  p.goRoom(s, 'bath');
  assert.equal(p.interact(s, 'wc', NOW), 'wcLocked');
  assert.equal(p.buyItem(s, 'catLitter', NOW), 'bought');
  for (let i = 0; i < 5; i++) {
    assert.equal(p.interact(s, 'litter', NOW), 'littered');
    if (i < 4) assert.equal(p.interact(s, 'wc', NOW), 'wcLocked');
  }
  assert.equal(s.inventory.catLitter, 5);
  assert.equal(s.inventory.litterfill, 3);
  assert.equal(s.awards.litter, true);
  for (let i = 0; i < 8; i++) assert.equal(p.interact(s, 'wc', NOW), 'littered');
  assert.equal(s.training.wc, 8);
  assert.equal(s.awards.wc, true);
});

test('shop enforces stock, currency, durable ownership and placement slots', () => {
  const s = adopted();
  const cash = s.coins;
  assert.equal(p.buyItem(s, 'shampoo', NOW), 'bought');
  assert.equal(s.inventory.shampoo, 36);
  assert.equal(s.coins, cash - ITEMS.shampoo.price);
  assert.equal(p.useItem(s, 'shampoo', NOW), 'bathed');
  assert.equal(s.inventory.shampoo, 35);
  assert.equal(p.buyItem(s, 'goldball', NOW), 'notEnough');
  assert.equal(p.buyItem(s, 'piratebed', NOW), 'prizeLocked');
  assert.equal(p.buyItem(s, 'mouse', NOW), 'owned');
  assert.equal(p.buyItem(s, 'bed2', NOW), 'bought');
  assert.equal(p.useItem(s, 'bed2', NOW), 'placed');
  assert.equal(s.furnish.bedroom_bed, 'bed2');
  p.goRoom(s, 'bedroom');
  assert.equal(p.interact(s, 'bed', NOW), 'nap');
  assert.equal(p.finishNap(s, NOW + 5000), false);
  assert.equal(p.finishNap(s, NOW + 10000), true);
  assert.equal(s.needs.sleep, 100);
  assert.equal(p.finishNap(s, NOW + 11000), false);
  assert.equal(p.buyItem(s, 'toString', NOW), 'unknown');
  assert.equal(p.pay(s, -7), false);
  assert.equal(p.pay(s, 1.5), false);
  assert.equal(p.exchange(s), false);
});

test('autonomous illness, medicine, fleas, coma and recovery', () => {
  const s = adopted();
  s.needs.health = 24;
  assert.equal(p.simulate(s, NOW + 180000, () => .1), 'ill');
  assert.equal(s.illness, 'fever');
  assert.equal(p.useItem(s, 'vitamins', NOW + 180000), 'medicine');
  assert.equal(s.illness, 'fever');
  assert.equal(p.buyItem(s, 'tablets', NOW + 180000), 'bought');
  assert.equal(p.useItem(s, 'tablets', NOW + 180000), 'medicine');
  assert.equal(s.illness, null);
  s.needs.beauty = 23;
  assert.equal(p.simulate(s, NOW + 360000, () => .1), 'fleas');
  assert.equal(p.buyItem(s, 'spray', NOW + 360000), 'bought');
  assert.equal(p.useItem(s, 'spray', NOW + 360000), 'sprayed');
  assert.equal(s.fleas, false);
  assert.equal(s.inventory.spray, 9);
  assert.equal(p.buyItem(s, 'panacea', NOW + 360000), 'bought');
  s.needs.food = 2;
  s.needs.health = 1;
  assert.equal(p.simulate(s, NOW + 420000, () => .9), 'coma');
  assert.equal(p.interact(s, 'bath', NOW + 420000), 'needRescue');
  assert.equal(p.claimDaily(s, NOW + 420000), 'needRescue');
  assert.equal(p.startArcade(s, 'flight', 1), false);
  assert.equal(p.useItem(s, 'panacea', NOW + 420000), 'rescued');
  assert.equal(s.coma, false);
  assert.equal(s.illness, null);
  assert.equal(s.needs.health, 62);
  assert.ok(NEEDS.every(k => s.needs[k] >= 45));
  assert.equal(s.awards.recovery, true);
});

test('five daily claims yield gift, discount, mail and a reset on a skipped day', () => {
  const s = adopted();
  s.needs.beauty = 91;
  for (let i = 0; i < 5; i++) {
    assert.equal(p.claimDaily(s, NOW + i * p.DAY), 'claimed');
    assert.equal(p.claimDaily(s, NOW + i * p.DAY + 1000), 'already');
  }
  assert.equal(s.streak, 5);
  assert.equal(s.gems, 2);
  assert.equal(s.awards.streak, true);
  const index = s.inbox.findIndex(x => x.kind === 'gift');
  assert.equal(p.claimMail(s, index), true);
  assert.equal(p.claimMail(s, index), false);
  assert.equal(s.inventory.gnome, 1);
  assert.equal(p.quote(s, 'tablets', NOW + 4 * p.DAY), Math.ceil(ITEMS.tablets.price * .85));
  assert.equal(p.quote(s, 'tablets', NOW + 5 * p.DAY), ITEMS.tablets.price);
  assert.equal(p.claimDaily(s, NOW + 6 * p.DAY), 'claimed');
  assert.equal(s.streak, 1);
});

test('happy-day streak and 60-day age use the simulation clock', () => {
  const s = adopted();
  for (let i = 0; i < 14; i++) {
    const t = NOW + i * p.DAY;
    s.last = t; // care occurred before this check; no offline penalties
    s.lastEvent = t;
    s.needs.mood = 92;
    p.simulate(s, t);
    p.simulate(s, t + 5);
    assert.equal(s.records.happyDays, i + 1);
  }
  assert.equal(s.awards.happy, true);
  assert.equal(s.awards.birthday, undefined);
  p.awardCheck(s, NOW + 60 * p.DAY);
  assert.equal(s.awards.birthday, true);
});

test('export/import round-trips and validates player-visible saved state', () => {
  const s = adopted();
  p.purchaseGarden(s, NOW + 3 * p.DAY);
  p.goRoom(s, 'garden');
  p.serve(s, 'water');
  p.startArcade(s, 'match', 1);p.finishArcade(s, 'match', 1, 70, NOW);
  p.claimDaily(s, NOW);
  assert.deepEqual(p.importPet(p.exportPet(s), NOW), s);
  const data = new Map();
  const storage = { getItem: data.get.bind(data), setItem: data.set.bind(data) };
  assert.equal(p.putPet(storage, s), true);
  assert.deepEqual(p.getPet(storage, NOW), s);
  data.set(p.PET_KEY, '<not json>');
  assert.equal(p.getPet(storage, NOW).profile, null);
  assert.equal(p.putPet({ setItem() { throw new Error('quota'); } }, s), false);
  for (const raw of ['null', '{}', '{"v":1}', 'x'.repeat(250001)]) {
    assert.throws(() => p.importPet(raw, NOW));
  }
  const dirty = p.importPet(JSON.stringify({
    ...s, garden: false, coins: -12, name: '<x>',
    profile: { ...profile, name: ' <Мия> ' },
    needs: { food: 150, mood: -1 }, inventory: { water: 1111, invented: 42, bed1: 1 },
    bowls: { drink: 'shampoo', food: 'kibble' }
  }), NOW);
  assert.equal(dirty.room, 'living');
  assert.equal(dirty.coins, 0);
  assert.equal(dirty.profile.name, 'Мия');
  assert.equal(dirty.needs.food, 100);
  assert.equal(dirty.needs.mood, 0);
  assert.deepEqual(dirty.inventory, { water: 999, bed1: 1 });
  assert.equal(dirty.bowls.drink, null);
  assert.equal(dirty.bowls.food, 'kibble');
});

for (const game of GAMES) {
  test(`${game}: each first victory advances one level, with unique rewards at 4/8/12/16/20`, () => {
    const s = adopted();
    const seen = [];
    assert.equal(p.finishArcade(s, game, 2, 501, NOW), null);
    for (let level = 1; level <= 20; level++) {
      assert.equal(p.startArcade(s, game, level), true);
      const result = p.finishArcade(s, game, level, level * 100, NOW);
      assert.equal(result.coins, 5 + level * 2);
      assert.equal(s.arcade[game].unlocked, level + 1);
      const marker = MILESTONES.indexOf(level);
      assert.equal(result.prize, marker === -1 ? null : PRIZES[game][marker]);
      if (result.prize) {
        seen.push(result.prize);
        assert.equal(s.unlocked[result.prize], true);
        assert.equal(s.inventory[result.prize], 1);
        assert.equal(p.startArcade(s, game, level),true);
        assert.deepEqual(p.finishArcade(s, game, level, 1, NOW), { coins: 2, prize: null });
        assert.equal(s.arcade[game].best[level], level * 100);
        assert.equal(s.inventory[result.prize], 1);
      }
    }
    assert.deepEqual(seen, PRIZES[game]);
    assert.equal(s.gems, 5);
    assert.equal(s.awards[game + '20'], true);
    assert.equal(p.startArcade(s, game, 21), false);
  });
}


test('nothing can be purchased and no arcade can start before adoption',()=>{
 const s=p.freshPet(NOW);
 assert.equal(p.buyItem(s,'shampoo',NOW),'unavailable');
 assert.equal(p.serve(s,'water'),false);
 assert.equal(p.purchaseGarden(s,NOW),'unavailable');
 assert.equal(p.startArcade(s,'match',1),false);
});
test('garden actions need an open garden and the cat in it',()=>{
 const s=adopted();
 assert.equal(p.interact(s,'pond',NOW),'gardenLocked');
 assert.equal(p.purchaseGarden(s,NOW+3*p.DAY),'gardenOpen');
 assert.equal(p.interact(s,'berries',NOW),'gardenLocked');
 assert.equal(p.goRoom(s,'garden'),true);
 assert.equal(p.interact(s,'pond',NOW),'pondDrink');
});
test('a victory requires an open session and valid score; duplicates are rejected',()=>{
 const s=adopted();
 assert.equal(p.finishArcade(s,'match',1,5,NOW),null);
 assert.equal(p.startArcade(s,'match',1),true);
 assert.equal(p.finishArcade(s,'match',1,0,NOW),null);
 assert.equal(p.finishArcade(s,'match',1,NaN,NOW),null);
 assert.equal(p.finishArcade(s,'match',1,50,NOW).coins,7);
 assert.equal(p.finishArcade(s,'match',1,50,NOW),null);
});
test('elapsed and incremental decay agree over ten minutes',()=>{
 const s=adopted(), t=adopted();
 for(let i=1;i<=10;i++)p.simulate(s,NOW+i*60000,()=>.99);
 p.simulate(t,NOW+10*60000,()=>.99);
 assert.deepEqual(t.needs,s.needs);
});
