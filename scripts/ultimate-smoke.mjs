import assert from 'node:assert/strict';
import { LiveMatch, TIER2_FAMILIES, TIER3_FAMILIES, offenseUltimateCost, ULTIMATE_POINT_COST, ultimateUnlockWave, upgradeCurrency, upgradeMaxRank } from '../dist/live.mjs';
import { RULES } from '../dist/core.mjs';

const active = new Set(['signalCorruption','nullifyingPurge','orbitalBreach','conjunctionSpheres']);
const results = [];
for (const [root, ultimates] of Object.entries(TIER3_FAMILIES)) {
  for (const [index, ultimate] of ultimates.entries()) {
    const parent = TIER2_FAMILIES[root][index].id;
    const match = new LiveMatch(20260831 + results.length, { botEnabled:true });
    match.players.human.energy = 20_000;
    match.players.human.upgradePoints = 20;
    match.buy(root === 'armor' || root === 'speed' || root === 'maxHp' ? 'mutation' : 'tower', root);
    for (let rank=1; rank<=upgradeMaxRank(root, 2); rank+=1) match.buyTier2(root,parent);
    const wave = ultimateUnlockWave(root);
    match.time = (wave - 1) * RULES.waveSeconds;
    for (const spawns of Object.values(match.waveSpawns)) spawns.fill(RULES.creepsPerWave, 1, wave);
    const player = match.players.human;
    const currency = upgradeCurrency(root);
    const field = currency === 'flux' ? 'energy' : 'upgradePoints';
    const other = currency === 'flux' ? 'upgradePoints' : 'energy';
    const cost = currency === 'flux' ? offenseUltimateCost(upgradeMaxRank(root, 2)) : ULTIMATE_POINT_COST;
    const otherBalance = player[other];
    player[field] = cost - 1;
    match.buyTier3(root, ultimate.id);
    assert.equal(player.tier3[root][ultimate.id], 0);
    assert.equal(player[field], cost - 1);
    player[field] = cost;
    match.buyTier3(root, ultimate.id);
    assert.equal(player[field], 0);
    assert.equal(player[other], otherBalance);
    const before = match.snapshot().players.human;
    assert.equal(before.tier3[root][ultimate.id], 1, `${ultimate.id} did not unlock`);
    if (ultimate.id === 'bioforgeProgram') {
      player.upgradePoints = 6;
      for (const kind of ['chimera','abomination','hp','armor','speed']) match.buyBioforgeContract(kind);
      assert.equal(player.upgradePoints, 0);
    }
    if (ultimate.id === 'commandOverride') { match.setPriority('manual'); }
    if (active.has(ultimate.id)) match.activateUltimate(ultimate.id,.5,'right');
    for (let tick=0; tick<320; tick+=1) match.step(.1);
    const after = match.snapshot().players.human;
    assert.ok(Number.isFinite(after.energy), `${ultimate.id} produced invalid Flux`);
    assert.ok(after.creeps.every((creep) => Number.isFinite(creep.hp) && Number.isFinite(creep.progress)), `${ultimate.id} produced invalid creep state`);
    results.push({ id:ultimate.id, root, active:active.has(ultimate.id), creeps:after.creeps.length, flux:Math.round(after.energy) });
  }
}
console.log(`PASS: ${results.length} Tier III Ultimates unlocked, activated where applicable, and simulated.`);
