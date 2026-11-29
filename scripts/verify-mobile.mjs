import assert from 'node:assert/strict';
import { LiveMatch, UPGRADE_GROUPS, TIER2_FAMILIES, TIER3_FAMILIES, tier2RequiredRank, upgradeMaxRank } from '../dist/live.mjs';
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
  const m=new LiveMatch(81,{botEnabled:false});m.players.human.energy=100000;
  m.players.human.upgradePoints=100;
  for (const [index, [root]] of group.nodes.entries()) {
    for (let rank = 0; rank < [5, 4, 1][index]; rank++) m.buy(group.branch, root);
  }
  const root = group.nodes[2][0];
  const levels = group.branch === 'tower' ? m.players.human.tower : m.players.human.mutations;
  assert.equal(levels[root], 1, 'all three Tier I choices can be purchased');
  assert.match(upgradeBlock(m.snapshot(), {tier:1, root, groupIndex, item:{id:root, level:1, max:upgradeMaxRank(root, 1)}, running:true}), /rank budget spent/);
  m.buy(group.branch, root);
  assert.equal(levels[root], 1, 'the eleventh rank is rejected');
}
console.log(`PASS: mobile upgrade availability, all 27 Tier II paths and Ultimates, ${purchases} purchases, live prices and branch locks.`);
