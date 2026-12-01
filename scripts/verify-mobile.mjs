import assert from 'node:assert/strict';
import { LiveMatch, TIER1_FAMILY_LOCK, UPGRADE_GROUPS, TIER2_FAMILIES, TIER3_FAMILIES, tier2RequiredRank, upgradeMaxRank } from '../dist/live.mjs';
import { upgradeBlock, upgradeCost } from '../web/upgrade-state.mjs';

let purchases=0;
for(const [groupIndex,group] of UPGRADE_GROUPS.entries()) {
  for(const [root] of group.nodes) {
    for(const [index,skill] of TIER2_FAMILIES[root].entries()) {
      const match=new LiveMatch(71,{botEnabled:false});
      match.players.human.energy=1000000;
      match.players.human.upgradePoints=100;
      const max = upgradeMaxRank(root, 2);
      const check=(tier,item,choice=skill.id)=>upgradeBlock(match.snapshot(),{tier,root,choice,groupIndex,item,running:true});
      const required = tier2RequiredRank(root);
      const p = match.players.human;
      const branch = root in p.tower ? 'tower' : 'mutation';
      for (let rank = 0; rank < required; rank++) {
        assert.match(check(2, {...skill, level:0, max}), /basic upgrade/);
        match.buy(branch, root);
      }
      const balance = currency => currency === 'point' ? p.upgradePoints : p.energy;
      for(let rank=0;rank<max;rank++) {
        assert.equal(check(2,{...skill,level:rank,max}), '');
        const { currency, price } = upgradeCost(match.snapshot().players.human, 2, root);
        const before = balance(currency);
        match.buyTier2(root,skill.id);
        assert.equal(p.tier2[root][skill.id],rank+1);
        assert.equal(before - balance(currency), price);purchases++;
      }
      const ultimate=TIER3_FAMILIES[root][index];
      const { currency, price } = upgradeCost(match.snapshot().players.human, 3, root);
      assert.equal(check(3,{...ultimate,level:0,max:1}),'');
      const before = balance(currency);
      match.buyTier3(root,ultimate.id);
      assert.equal(p.tier3[root][ultimate.id],1);
      assert.equal(before - balance(currency), price);purchases++;
      assert.equal(check(3,{...ultimate,level:1,max:1}),'Maximum rank');
      const other=TIER2_FAMILIES[root][(index+1)%3];
      for(let r=0;r<max;r++)match.buyTier2(root,other.id);
      const blocked=TIER2_FAMILIES[root][(index+2)%3];
      assert.match(check(2,{...blocked,level:0,max}),/two specializations/);
      const otherUltimate=TIER3_FAMILIES[root][(index+1)%3];
      assert.match(check(3,{...otherUltimate,level:0,max:1},other.id),/one Ultimate per category/);
    }
  }
  for (const [third] of group.nodes) {
    const match = new LiveMatch(81, { botEnabled:false });
    const player = match.players.human;
    const levels = group.branch === 'tower' ? player.tower : player.mutations;
    player.upgradePoints = 6;
    player.energy = 100_000;
    const lock = (tier, root, id, level) => upgradeBlock(match.snapshot(), { tier, root, groupIndex,
      item:{ id, level, max:upgradeMaxRank(root, tier) }, running:true });
    const basicLock = root => lock(1, root, root, levels[root]);
    const [first, second] = group.nodes.map(([root]) => root).filter(root => root !== third);
    assert.equal(basicLock(third), '');
    match.buy(group.branch, first);
    assert.equal(basicLock(third), '');
    match.buy(group.branch, second);
    assert.equal(basicLock(third), TIER1_FAMILY_LOCK);
    const pointsBefore = player.upgradePoints;
    const fluxBefore = player.energy;
    match.buy(group.branch, third);
    assert.equal(match.message, TIER1_FAMILY_LOCK);
    assert.equal(levels[third], 0);
    assert.equal(player.purchaseLog.length, 2);
    assert.equal(player.upgradePoints, pointsBefore);
    assert.equal(player.energy, fluxBefore);
    for (const root of [first, second]) {
      assert.equal(basicLock(root), '');
      for (let rank = 1; rank < tier2RequiredRank(root); rank++) match.buy(group.branch, root);
      assert.equal(levels[root], tier2RequiredRank(root));
      const choice = TIER2_FAMILIES[root][0].id;
      assert.equal(lock(2, root, choice, 0), '');
      match.buyTier2(root, choice);
      assert.equal(player.tier2[root][choice], 1);
    }
    if (group.title !== 'Offense') assert.equal(player.upgradePoints, 0, 'six points cover two Tier II paths');
  }
}
console.log(`PASS: mobile upgrade availability, all 27 Tier II paths and Ultimates, ${purchases} purchases, live prices and branch locks.`);
