// @ts-check
import assert from 'node:assert/strict';
import { BOT_PROFILES, LiveMatch, authoredCreepHp, damageRange, deadeyeChance, splitVolleyChance, splitVolleyChances, tier2Value, TIER1_MAX_LEVEL, TIER2_MAX_LEVEL, offenseUltimateCost, ULTIMATE_POINT_COST, UPGRADE_POINT_REQUIREMENTS, killFluxForCreep as liveKillFluxForCreep, upgradeMaxRank, visualLaneForCreep } from './live.mjs';
import { RULES, TIER1_MAX_LEVEL as HEADLESS_MAX_LEVEL, bossIncursionForWave, interestRate, killFluxForCreep } from './core.mjs';

function advance(match, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.05) match.step(0.05);
}

const spawnSpacing = new LiveMatch(73, { botEnabled:false });
function stepTo(match, targetTime) {
  while (match.time + .1 < targetTime) match.step(.1);
  match.step(targetTime - match.time);
}
const slotInterval = 6.9 / (RULES.creepsPerWave - 1);
for (const [at, count] of [[slotInterval - .001, 1], [slotInterval + .001, 2], [6.899, 19], [6.901, 20]]) {
  stepTo(spawnSpacing, at);
  assert.equal(spawnSpacing.waveSpawns.human[1], count);
  assert.equal(spawnSpacing.waveSpawns.bot[1], count);
}

for (const [position, inRange] of [[.3124, false], [.3125, true], [.6875, true], [.6876, false]]) {
  const match = new LiveMatch(74, { botEnabled:false });
  match.step(.05);
  const player = match.players.human;
  Object.assign(player.creeps[0], { progress:position, baseSpeed:0 });
  assert.equal(match.snapshot().players.human.hasTargetInRange, inRange);
  match.step(.05);
  assert.equal(player.shots, inRange ? 1 : 0, 'the expanded sector bounds govern actual firing');
}

const meteor = new LiveMatch(75, { botEnabled:false });
meteor.players.human.tier2.overdrive.salvo = TIER2_MAX_LEVEL;
meteor.players.human.tier3.overdrive.orbitalBreach = 1;
meteor.activateUltimate('orbitalBreach');
assert.ok(Math.abs(meteor.snapshot().players.human.pendingMeteors[0].damage - 108.56) < 1e-8, 'meteor damage is reduced by the same factor as shots');

const first = new LiveMatch(77);
const second = new LiveMatch(77);
const defaultConfigured = new LiveMatch(77, {});
advance(first, 0.05);
advance(second, 0.05);
advance(defaultConfigured, 0.05);
assert.deepEqual(first.snapshot(), second.snapshot(), 'same seed and inputs must reproduce the live match state');
assert.deepEqual(first.snapshot(), defaultConfigured.snapshot(), 'omitted and empty test-only balance config must preserve identical alpha state');
assert.equal(first.snapshot().players.human.creeps.length, 1, 'the live match must spawn the first paired creeps at t=0');
assert.equal(first.snapshot().players.bot.tower.damage, 1, 'the bot can take a free Offense rank');
assert.equal(first.snapshot().players.bot.mutations.maxHp, 1, 'the bot can spend its starting point on Mutation');
for (const [profile, group, root] of [['balanced', 'mutations', 'maxHp'], ['aggressive', 'mutations', 'speed'], ['economy', 'tower', 'rewardFloor']]) {
  const match = new LiveMatch(77, { botProfile:profile });
  match.players.bot.energy = 0;
  match.players.bot.upgradePoints = 1;
  advance(match, .05);
  assert.equal(match.snapshot().players.bot[group][root], 1, 'the bot spends points independently of Flux');
  assert.equal(match.players.bot.upgradePoints, 0);
  assert.ok(match.players.bot.tower.damage > 0);
}
for (const [profile, {plan}] of Object.entries(BOT_PROFILES)) {
  const match = new LiveMatch(77, { botProfile:profile, botEnabled:false });
  const bot = match.players.bot;
  bot.energy = 100_000;
  bot.upgradePoints = 100;
  for (const [kind, root, choice] of plan) {
    const purchases = bot.purchaseLog.length;
    if (kind === 'r') match.buyFor('bot', root, choice);
    else if (kind === 't') match.buyTier2For('bot', root, choice);
    else match.buyTier3For('bot', root, choice);
    assert.equal(bot.purchaseLog.length, purchases + 1, [profile, root, choice, match.message].join(' '));
  }
}
const secondHumanFoundation = new LiveMatch(77, { botEnabled:false });
secondHumanFoundation.buyFor('bot', 'tower', 'damage');
assert.equal(secondHumanFoundation.snapshot().players.bot.tower.damage, 1, 'the shared match core must accept an explicit second-player purchase');
assert.deepEqual(damageRange(0), [19, 30]);
assert.deepEqual(damageRange(TIER1_MAX_LEVEL), [25, 47]);
assert.deepEqual(damageRange(TIER1_MAX_LEVEL, 20), [38, 71], 'the flat Offense bonus also increases the rolled spread');
assert.equal(authoredCreepHp(30), 379, 'the baseline headless curve is reproducible');
assert.deepEqual([1, 11, 21, 31, 41, 51].map(wave => liveKillFluxForCreep(wave, 0)), [7, 7, 10, 22, 24, 26]);
assert.deepEqual([1, 11, 21, 31, 41, 51].map((wave) => killFluxForCreep(wave, 0)), [8, 9, 11, 13, 16, 20], 'first-lap kill Flux must use the approved whole-number wave bands');
assert.deepEqual([0, 1, 2, 3].map((lap) => killFluxForCreep(1, lap)), [8, 6, 4, 3], 'early Kethra rewards must decay proportionally by completed lap');
assert.deepEqual([0, 1, 2, 3].map((lap) => killFluxForCreep(60, lap)), [20, 15, 11, 8], 'late Kethra rewards must lose meaningful Flux on every completed lap');
assert.deepEqual(
  Array.from({ length: HEADLESS_MAX_LEVEL + 1 }, (_, rank) => killFluxForCreep(60, 99, rank)),
  [2, 3, 3.25, 3.5, 3.75, 4, 4.25, 4.5, 4.75, 5],
  'every Control Nexus rank must improve the late-lap reward floor'
);
assert.deepEqual(bossIncursionForWave(5), { id: 'carapace', label: 'Carapace', armor: 1, speed: 0, hp: 0 }, 'Wave 5 must begin the Boss Incursion rotation with Carapace');
assert.deepEqual(bossIncursionForWave(60), { id: 'apex-prime', label: 'Apex Prime', armor: 4, speed: .25, hp: .40 }, 'Wave 60 must carry the final combined Boss Incursion profile');
const liveTotals = first.snapshot();
assert.ok(liveTotals.nextIncursionIn > 44.9 && liveTotals.nextIncursionIn <= 45, 'the client snapshot must expose a countdown to the next Incursion');
first.players.human.tower.damage = TIER1_MAX_LEVEL; first.players.human.tower.attackSpeed = 4; first.players.human.tower.crit = 1;
const maxTotals = first.snapshot().players.human.combat;
assert.deepEqual(maxTotals.damage, [38, 71], 'the HUD shows the reduced range with all ten Offense basics bought');
assert.equal(maxTotals.attackRate, 1.48, 'the client snapshot must expose final permanent attack speed for the PC HUD');
assert.equal(maxTotals.criticalChance, .06, 'the client snapshot must expose final permanent critical chance for the PC HUD');
first.players.human.tower.damage = 0; first.players.human.tower.attackSpeed = 0; first.players.human.tower.crit = 0;
first.players.human.mutations.armor = 1;
first.players.human.tier2.damage.multishot = 1;
first.players.human.tier3.damage.vectorReversal = 1;
assert.deepEqual(first.snapshot().players.human.combat.damage, [22, 35], 'only Offense ranks contribute average damage');
first.players.human.mutations.armor = 0;
first.players.human.tier2.damage.multishot = 0;
first.players.human.tier3.damage.vectorReversal = 0;
assert.deepEqual([0, 1, 2, 3].map((rank) => tier2Value(rank, .03, .05)), [0, .03, .04, .05]);
assert.deepEqual([0, 1, 2, 3].map(splitVolleyChance), [0, .22, .29, .36], 'Split Volley must expose the primary extra-Round chance at every rank');
assert.deepEqual(splitVolleyChances(TIER2_MAX_LEVEL), [.36, .20, .10], 'Split Volley max rank must independently roll up to three extra Rounds');
assert.deepEqual([0, 1, 2, 3].map(deadeyeChance), [0, .08, .16, .24]);
for (const [rank, expected] of [[0, 0], [1, .08], [2, .16], [3, .24]]) {
  first.players.human.tier2.crit.critChance = rank;
  assert.equal(first.snapshot().players.human.combat.criticalChance, expected, `Deadeye Protocol rank ${rank} must expose its declared critical chance`);
}

for (const [roll, endpoint] of [[0, 0], [.999999, 1]]) {
  const match = new LiveMatch(79, { botEnabled:false });
  match.step(.05);
  const player = match.players.human;
  match.buy('tower', 'damage');
  match.buy('tower', 'damage');
  match.buy('tower', 'damage');
  Object.assign(player.creeps[0], { progress:.5, baseSpeed:0 });
  match.random.next = () => roll;
  match.step(.05);
  assert.equal(player.projectiles[0].damage, match.snapshot().players.human.combat.damage[endpoint],
    'ordinary shots use the same range that the HUD publishes');
}

const bossWave = new LiveMatch(78, { botEnabled: false });
bossWave.time = 180; bossWave.step(.05);
const waveFiveKethra = bossWave.snapshot().players.human.creeps.find((creep) => creep.wave === 5);
assert.equal(waveFiveKethra?.boss, 'carapace', 'every fifth-wave Kethra must expose its Boss Incursion identity to the client');
assert.equal(waveFiveKethra?.traits.armor, 1, 'the Carapace Boss Incursion must add one armor above the base Kethra');

const beforeVisualLane = first.snapshot();
assert.deepEqual([1, 2, 3].map(visualLaneForCreep), [0, 1, -1], 'visual lanes must be a stable three-lane id mapping');
for (const creep of beforeVisualLane.players.human.creeps) visualLaneForCreep(creep.id);
assert.deepEqual(first.snapshot(), beforeVisualLane, 'deriving visual lanes must not alter live game state');

first.buy('tower', 'damage');
assert.equal(first.snapshot().players.human.tower.damage, 1, 'a valid human purchase must be applied');
first.buy('tower', 'damage');
assert.equal(first.snapshot().players.human.tower.damage, 2, 'a sequential upgrade level must be purchasable');
for (let level = 3; level <= TIER1_MAX_LEVEL; level += 1) { first.players.human.energy = 5000; first.buy('tower', 'damage'); }
assert.equal(first.snapshot().players.human.tower.damage, TIER1_MAX_LEVEL, 'Tier I must reach its five-rank maximum');
first.buy('tower', 'damage');
assert.equal(first.snapshot().players.human.tower.damage, TIER1_MAX_LEVEL, 'a purchase beyond the Tier I maximum must be safely rejected');

const tierTree = new LiveMatch(91, { botEnabled:false });
const shopper = tierTree.players.human;
assert.equal(shopper.energy, 0);
assert.equal(shopper.upgradePoints, 1);
for (const root of ['damage', 'attackSpeed', 'damage']) {
  assert.equal(tierTree.snapshot().players.human.nextTier1Cost, 0);
  tierTree.buy('tower', root);
}
assert.deepEqual([shopper.tower.damage, shopper.tower.attackSpeed, shopper.tower.crit], [2, 1, 0]);
assert.equal(shopper.energy, 0, 'the first three Offense ranks are free across the chosen families');
const paidRank = tierTree.snapshot().players.human.nextTier1Cost;
assert.ok(paidRank > 0);
tierTree.buy('tower', 'damage');
assert.equal(shopper.tower.damage, 2, 'the fourth rank must cost Flux');
shopper.energy = 100_000;
tierTree.buyTier2('interest', 'echo');
assert.equal(shopper.tier2.interest.echo, 0, 'a matching Utility root is required');
const beforeLockedTier2 = shopper.energy;
tierTree.buy('tower', 'crit');
assert.equal(shopper.tower.crit, 0, 'the third Offense family is locked before the total rank cap');
assert.match(tierTree.message, /only two Offense families/);
tierTree.buyTier2('damage', 'multishot');
assert.equal(shopper.tier2.damage.multishot, 0, 'the matching Offense root at rank 2 stays locked');
assert.equal(shopper.energy, beforeLockedTier2);
tierTree.buy('tower', 'damage');
tierTree.buyTier2('damage', 'multishot');
assert.equal(shopper.tier2.damage.multishot, 1, 'Tier II unlocks at rank 3 in its Offense root');
for (let rank = 1; rank < 3; rank++) tierTree.buy('tower', 'attackSpeed');
tierTree.buyTier2('attackSpeed', 'burn');
assert.equal(shopper.tier2.attackSpeed.burn, 1);
tierTree.buyTier2('damage', 'cryo');
assert.equal(shopper.tier2.damage.cryo, 0, 'two specializations across different roots exhaust the family limit');
tierTree.buyTier2('damage', 'multishot');
assert.equal(shopper.tier2.damage.multishot, 2, 'an owned specialization can still rank up');
for (const root of ['damage', 'damage', 'attackSpeed', 'attackSpeed']) tierTree.buy('tower', root);
assert.deepEqual([shopper.tower.damage, shopper.tower.attackSpeed, shopper.tower.crit], [5, 5, 0]);

const ultimateTree = new LiveMatch(88);
advance(ultimateTree, 0.05);
ultimateTree.players.human.energy = 5000;
for (let rank = 0; rank < 5; rank++) ultimateTree.buy('tower', 'damage');
for (let level = 1; level <= TIER2_MAX_LEVEL; level += 1) ultimateTree.buyTier2('damage', 'multishot');
const ultimatePlayer = ultimateTree.players.human;
const earlyUltimateCost = offenseUltimateCost(TIER2_MAX_LEVEL);
assert.equal(offenseUltimateCost(6) - earlyUltimateCost, 3 * 125);
assert.equal(ultimateTree.snapshot().wave, 1);
ultimatePlayer.energy = earlyUltimateCost;
ultimatePlayer.upgradePoints = ULTIMATE_POINT_COST;
const ultimateBot = ultimateTree.players.bot;
ultimateBot.tower.damage = 5;
ultimateBot.tier2.damage.multishot = TIER2_MAX_LEVEL;
ultimateBot.energy = earlyUltimateCost;
ultimateTree.buyTier3For('bot', 'damage', 'vectorReversal');
assert.equal(ultimateBot.tier3.damage.vectorReversal, 1, 'balance and specialization determine availability for the bot');
assert.equal(ultimateBot.energy, 0);
ultimatePlayer.energy--;
ultimateTree.buyTier3('damage', 'vectorReversal');
assert.equal(ultimatePlayer.tier3.damage.vectorReversal, 0, 'a point balance cannot cover missing Flux');
assert.equal(ultimatePlayer.upgradePoints, ULTIMATE_POINT_COST);
ultimatePlayer.energy++;
ultimateTree.buyTier3('damage', 'vectorReversal');
assert.equal(ultimatePlayer.upgradePoints, ULTIMATE_POINT_COST);
assert.equal(ultimatePlayer.energy, 0);
assert.equal(ultimateTree.snapshot().players.human.tier3.damage.vectorReversal, 1, 'the exact Tier-II rank 3 must unlock its matching Ultimate');
ultimatePlayer.energy = earlyUltimateCost + 1000;
for (let level = 1; level <= TIER2_MAX_LEVEL; level += 1) ultimateTree.buyTier2('damage', 'reaper');
const beforeBlockedUltimate = ultimatePlayer.energy;
ultimateTree.buyTier3('damage', 'cullingEdict');
assert.equal(ultimatePlayer.energy, beforeBlockedUltimate);
assert.equal(ultimateTree.snapshot().players.human.tier3.damage.cullingEdict, 0, 'one acquired Ultimate must lock all other Ultimates in its top-level branch');

const pointMatch = new LiveMatch(92, { botEnabled:false });
advance(pointMatch, .05);
const pointPlayer = pointMatch.players.human;
const initialOffensePrice = pointMatch.snapshot().players.human.nextTier1Cost;
assert.equal(initialOffensePrice, 0);
pointMatch.buy('mutation', 'armor');
pointMatch.buy('tower', 'interest');
assert.equal(pointPlayer.mutations.armor, 1);
assert.equal(pointPlayer.tower.interest, 0);
const pattern = structuredClone(pointPlayer.creeps[0]);
pointPlayer.upgradeProgress = UPGRADE_POINT_REQUIREMENTS[0] - 3;
pointPlayer.creeps = [
  { ...pattern, id:21, hp:0, weight:4, reward:4, completedLaps:2 },
  { ...pattern, id:22, hp:0, weight:1, reward:1, boss:'carapace' },
  { ...pattern, id:23, hp:0, weight:1, reward:0, noReward:true }
];
advance(pointMatch, .05);
assert.equal(pointPlayer.upgradePoints, 1);
assert.equal(pointPlayer.upgradeProgress, 2.5, 'fusion and boss rewards carry over; spawned extras give no points');
assert.equal(pointMatch.snapshot().players.human.upgradePointTarget, UPGRADE_POINT_REQUIREMENTS[1]);
const fluxBefore = pointPlayer.energy;
pointMatch.buy('mutation', 'armor');
assert.equal(pointPlayer.mutations.armor, 2);
assert.equal(pointPlayer.upgradePoints, 0);
assert.equal(pointPlayer.energy, fluxBefore);
assert.equal(pointMatch.snapshot().players.human.nextTier1Cost, initialOffensePrice, 'points do not raise the Flux ladder');
pointMatch.buy('tower', 'damage');
assert.equal(pointPlayer.upgradePoints, 0);
assert.equal(pointPlayer.energy, fluxBefore - initialOffensePrice);
pointPlayer.upgradeProgress = UPGRADE_POINT_REQUIREMENTS[1] - .5;
pointPlayer.creeps = [{...pattern, hp:0}];
advance(pointMatch, .05);
assert.equal(pointPlayer.upgradePoints, 1);
assert.equal(pointPlayer.upgradeProgress, .5);
assert.equal(pointMatch.snapshot().players.human.upgradePointTarget, UPGRADE_POINT_REQUIREMENTS[2], 'spending points does not reset the earning curve');
pointPlayer.upgradePoints = 8 + ULTIMATE_POINT_COST;
pointMatch.buy('tower', 'interest');
pointMatch.buy('tower', 'interest');
assert.equal(pointMatch.snapshot().players.human.overloadCap, 110);
pointMatch.buyTier2('interest', 'echo');
pointMatch.buyTier3('interest', 'avariceEngine');
assert.equal(pointPlayer.tier3.interest.avariceEngine, 0, 'the Ultimate needs the full matching specialization');
for (let rank = 1; rank < upgradeMaxRank('interest', 2); rank++) pointMatch.buyTier2('interest', 'echo');
pointMatch.buyTier2('interest', 'echo');
assert.equal(pointPlayer.tier2.interest.echo, 3);
assert.equal(pointPlayer.upgradePoints, 3 + ULTIMATE_POINT_COST, 'invalid purchases leave the point balance intact');
pointMatch.buyTier3('interest', 'avariceEngine');
assert.equal(pointPlayer.tier3.interest.avariceEngine, 1);
assert.equal(pointPlayer.upgradePoints, 3);
pointPlayer.creeps = [{ ...pattern, weight:20 }, { ...pattern, id:22, weight:10, completedLaps:1 }];
assert.equal(pointMatch.snapshot().players.human.load, 24, 'reserve effects apply to first and subsequent laps');
pointMatch.buy('tower', 'rewardFloor');
pointMatch.buy('tower', 'rewardFloor');
assert.equal(pointMatch.snapshot().players.human.killzoneCoverage, .375);
pointMatch.buyTier2('rewardFloor', 'expandedField');
assert.ok(Math.abs(pointMatch.snapshot().players.human.killzoneCoverage - .415) < 1e-8);
pointMatch.restart();
assert.equal(pointMatch.players.human.upgradePoints, 1);
assert.equal(pointMatch.players.human.upgradeProgress, 0);
assert.equal(pointMatch.snapshot().players.human.upgradePointTarget, UPGRADE_POINT_REQUIREMENTS[0]);

const nexus = new LiveMatch(541, { botEnabled:false });
advance(nexus, .05);
const nexusPlayer = nexus.players.human;
const fresh = nexusPlayer.creeps[0];
Object.assign(fresh, {progress:.5, baseSpeed:.02});
const returning = {...structuredClone(fresh), id:101, completedLaps:1};
const outside = {...structuredClone(returning), id:102, progress:.1};
nexusPlayer.creeps.push(returning, outside);
nexusPlayer.tower.rewardFloor = 3;
nexus.step(.1);
assert.ok(Math.abs(fresh.progress - .50172) < 1e-8);
assert.ok(Math.abs(returning.progress - .50172) < 1e-8, 'Nexus slows Kethra inside the firing sector');
assert.ok(Math.abs(outside.progress - .102) < 1e-8);
assert.equal(nexus.snapshot().players.human.killzoneCoverage, .375);

const reclamation = new LiveMatch(543, { botEnabled:false });
advance(reclamation, .05);
const reservePlayer = reclamation.players.human;
Object.assign(reservePlayer.tower, { damage:TIER1_MAX_LEVEL, interest:1, rewardFloor:1 });
reservePlayer.tier2.interest.recovery = 3;
reservePlayer.tier2.rewardFloor.painTolerance = 1;
Object.assign(reservePlayer.creeps[0], { hp:1, progress:.5, baseSpeed:0 });
assert.equal(reclamation.snapshot().players.human.overloadCap, 113);
advance(reclamation, .4);
assert.equal(reclamation.snapshot().players.human.overloadCap, 119, 'overkill grants temporary capacity above the permanent bonuses');
advance(reclamation, 8);
assert.equal(reclamation.snapshot().players.human.overloadCap, 113, 'temporary capacity expires');

const forge = new LiveMatch(544, { botEnabled:false });
const forgePlayer = forge.players.human;
forgePlayer.upgradePoints = 7 + ULTIMATE_POINT_COST;
forge.buy('tower', 'interest');
forge.buy('tower', 'interest');
for (let rank = 0; rank < 3; rank++) forge.buyTier2('interest', 'battery');
forge.buyTier3('interest', 'bioforgeProgram');
forge.buyBioforgeContract('abomination');
forge.buyBioforgeContract('abomination');
assert.equal(forgePlayer.upgradePoints, 0, 'one Abomination contract costs two points exactly once');
assert.equal(forgePlayer.energy, 0);
assert.equal(forgePlayer.bioforgeContracts[1].abomination, true);

const tempo = new LiveMatch(101);
advance(tempo, 0.05);
tempo.waveSpawns.human[1] = 20;
tempo.players.human.creeps.forEach((creep) => { creep.hp = 0; });
tempo.step(0.05);
assert.equal(tempo.snapshot().players.human.tempoCharge, true, 'clearing a fully deployed field must store one Tempo Charge');
tempo.activateTempoCharge();
assert.equal(tempo.snapshot().players.human.tempoQueued, true, 'releasing Tempo Charge must queue the bot’s next Incursion');
tempo.waveSpawns.bot[1] = 20;
tempo.step(0.05);
assert.ok(tempo.waveSpawns.bot[2] >= 1, 'the queued bot Incursion must begin as soon as its current deployment completes');
assert.equal(tempo.waveSpawns.human[2], 0, 'Tempo Charge must not add an extra Incursion to the player’s field');

const tracking = new LiveMatch(108, { botEnabled: false });
advance(tracking, .05);
tracking.waveSpawns.human[1] = RULES.creepsPerWave;
const tracker = tracking.players.human;
const lead = tracker.creeps[0];
Object.assign(lead, { progress: .48, hp: 1000, maxHp: 1000, baseSpeed: 0 });
const challenger = structuredClone(lead);
Object.assign(challenger, { id: 2, progress: .41 });
tracker.creeps.push(challenger);
tracker.tower.attackSpeed = 1;
tracker.tier2.attackSpeed.rhythm = TIER2_MAX_LEVEL;
const standingRate = tracking.snapshot().players.human.combat.attackRate;

function nextTrackingShot(match = tracking, step = .05) {
  const player = match.players.human;
  const fired = player.shots;
  for (let i = 0; i < 40 && player.shots === fired; i++) match.step(step);
  assert.ok(player.shots > fired, 'the cannon must fire at an eligible target');
  return player.projectiles.at(-1).targetId;
}

const overclock = new LiveMatch(108, { botEnabled:false });
overclock.step(.05);
const overclockPlayer = overclock.players.human;
Object.assign(overclockPlayer.creeps[0], { progress:.5, hp:1000, maxHp:1000, baseSpeed:0 });
overclockPlayer.tower.attackSpeed = 3;
overclockPlayer.tier2.attackSpeed.rhythm = TIER2_MAX_LEVEL;
const normalRate = overclock.snapshot().players.human.combat.attackRate;
overclockPlayer.tier3.attackSpeed.overclockProtocol = 1;
const damageWithoutPenalty = damageRange(0, 14);
const overclockStats = overclock.snapshot().players.human.combat;
assert.equal(overclockStats.attackRate, normalRate * 3);
assert.deepEqual(overclockStats.damage, damageWithoutPenalty.map(value => Math.round(value * .35)));
overclock.random.integer = (_min, max) => max;
nextTrackingShot(overclock);
assert.equal(overclockPlayer.projectiles.at(-1).damage, damageWithoutPenalty[1] * .35);
assert.equal(overclock.snapshot().players.human.combat.rhythmStacks, 1 / 3);

assert.equal(nextTrackingShot(), lead.id, 'automatic targeting acquires the enemy nearest the sector center');
challenger.progress = .5;
assert.equal(nextTrackingShot(), lead.id, 'a new enemy nearer the center cannot steal an eligible target');
assert.equal(tracker.rhythmStacks, 2, 'consecutive shots build Combat Rhythm');
assert.equal(tracking.snapshot().players.human.combat.rhythmStacks, 2);
lead.progress = .8;
assert.equal(nextTrackingShot(), challenger.id, 'leaving the sector ends the target lock');
assert.equal(tracker.rhythmStacks, 3, 'changing target while firing retains Combat Rhythm');
challenger.hp = 0;
lead.progress = .49;
assert.equal(nextTrackingShot(), lead.id, 'a killed enemy is replaced on the next shot');

const alternate = { ...structuredClone(lead), id: 3, progress: .51 };
tracker.creeps.push(alternate);
tracker.signalUntil = tracking.time + 6;
assert.equal(nextTrackingShot(), alternate.id, 'Signal Corruption can still force an alternate target');
assert.equal(nextTrackingShot(), lead.id, 'Signal Corruption still alternates valid targets');

lead.progress = alternate.progress = .8;
advance(tracking, 2.1);
assert.equal(tracking.snapshot().players.human.combat.attackRate, standingRate, 'expired rhythm must not inflate the HUD or next firing interval');
assert.equal(tracking.snapshot().players.human.combat.rhythmStacks, 0, 'the tower counter uses active stacks, not the last stored count');
alternate.progress = .5;
assert.equal(nextTrackingShot(), alternate.id);
assert.equal(tracker.rhythmStacks, 1, 'firing after a break starts a new rhythm');

tracker.signalUntil = -Infinity;
tracker.tier3.rewardFloor.commandOverride = 1;
tracking.setPriority('manual');
lead.progress = .49;
tracking.setManualTarget(lead.id);
assert.equal(nextTrackingShot(), lead.id, 'manual targeting overrides the prior automatic target');

const thermite = new LiveMatch(109, { botEnabled: false });
thermite.step(.05);
thermite.waveSpawns.human[1] = RULES.creepsPerWave;
const burner = thermite.players.human;
const firstTarget = burner.creeps[0];
Object.assign(firstTarget, { progress: .5, hp: 1000, maxHp: 1000, baseSpeed: 0 });
const secondTarget = { ...structuredClone(firstTarget), id: 2, progress: .51 };
const thirdTarget = { ...structuredClone(firstTarget), id: 3, progress: .53 };
burner.creeps.push(secondTarget, thirdTarget);
burner.tower.attackSpeed = TIER1_MAX_LEVEL;
burner.tier2.attackSpeed.burn = TIER2_MAX_LEVEL;
burner.tier2.attackSpeed.rhythm = TIER2_MAX_LEVEL;
burner.tier3.attackSpeed.overclockProtocol = 1;

assert.equal(nextTrackingShot(thermite, .01), firstTarget.id);
assert.equal(nextTrackingShot(thermite, .01), secondTarget.id, 'Thermite auto-aim skips a target with a shot still in flight');
assert.equal(firstTarget.burn, null, 'the second shot must leave before the first impact');
assert.equal(nextTrackingShot(thermite, .01), thirdTarget.id, 'Thermite auto-aim skips both burning and incoming targets');
assert.ok(firstTarget.burn);
assert.equal(burner.rhythmStacks, 1, 'changing target retains Combat Rhythm credit even under Overclock');
assert.equal(nextTrackingShot(thermite, .01), thirdTarget.id, 'with no fresh target the cannon keeps firing');
thermite.step(.1);
const firstTick = thirdTarget.burn.at;
const repeatedImpact = burner.projectiles.find(shot => shot.targetId === thirdTarget.id).impactAt;
while (thermite.time + 1e-8 < repeatedImpact) thermite.step(.01);
assert.equal(thirdTarget.burn.at, firstTick, 'a repeat hit cannot postpone the next burn tick');
while (thermite.time + 1e-8 < firstTick) thermite.step(.01);
assert.equal(thirdTarget.burn.left, 2, 'burn damage ticks during sustained fire on the same target');
assert.equal(firstTarget.burn.left, 2, 'switching targets gives the original burn time to tick');

burner.tier3.rewardFloor.commandOverride = 1;
thermite.setPriority('manual');
thermite.setManualTarget(thirdTarget.id);
burner.creeps.push({ ...structuredClone(firstTarget), id: 4, burn: null });
assert.equal(nextTrackingShot(thermite, .01), thirdTarget.id, 'explicit manual aim keeps the chosen burning target');

function staticFixture(seed, emergency = 0) {
  const match = new LiveMatch(seed); advance(match, 0.05);
  const player = match.players.human; const primary = player.creeps[0];
  Object.assign(primary, { progress: 0.5, hp: 1, maxHp: 1 }); primary.traits.emergency = emergency;
  const secondary = structuredClone(primary); Object.assign(secondary, { id: 2, progress: 0.51, hp: 100, maxHp: 100 }); secondary.traits.emergency = 0;
  player.creeps.push(secondary); player.tower.crit = 1; player.tier2.crit.staticCharge = 1; player.tier2.attackSpeed.rhythm = 1;
  match.random.next = () => 0; return { match, player, primary, secondary };
}
const rhythmStatic = staticFixture(98);
rhythmStatic.match.step(0.05);
assert.equal(rhythmStatic.player.rhythmStacks, 1, 'a guaranteed primary crit plus Static Discharge must add exactly one Combat Rhythm stack');
const emergencyStatic = staticFixture(99, 2);
emergencyStatic.match.step(0.05); advance(emergencyStatic.match, 0.3);
assert.equal(emergencyStatic.primary.hp, 1, 'Emergency L2 must save a lethal primary crit at 1 HP');
assert.equal(emergencyStatic.player.projectiles.length, 0, 'the arc is not a projectile');
assert.ok(emergencyStatic.secondary.hp < 100, 'a saved lethal critical hit still discharges');
assert.deepEqual(emergencyStatic.match.dischargeArcs[0].path.map(point => point.id), [emergencyStatic.primary.id, emergencyStatic.secondary.id]);
assert.equal(emergencyStatic.player.rhythmStacks, 1);
assert.equal(emergencyStatic.player.shots, 1);

const multiArc = staticFixture(103);
multiArc.player.tier2.crit.staticCharge = TIER2_MAX_LEVEL;
const extras = [.55, .595, .640].map((progress, index) => ({...structuredClone(multiArc.secondary), id:30 + index, progress}));
multiArc.player.creeps.push(...extras);
multiArc.match.step(.05);
advance(multiArc.match, .3);
assert.deepEqual(multiArc.match.snapshot().dischargeArcs[0].path.map(point => point.id), [multiArc.primary.id, multiArc.secondary.id, 30, 31]);
const losses = [multiArc.secondary, ...extras].map(creep => 100 - creep.hp);
assert.ok(losses[0] > 0 && Math.abs(losses[0] - 2 * losses[1]) < 1e-8 && Math.abs(losses[1] - 2 * losses[2]) < 1e-8);
assert.equal(losses[3], 0, 'max rank limits the chain to three distinct targets');
assert.equal(multiArc.player.shots, 1);
advance(multiArc.match, .3);
assert.equal(multiArc.match.snapshot().dischargeArcs.length, 0);

const bioTarStatic = staticFixture(100);
bioTarStatic.player.tier2.damage.cryo = TIER2_MAX_LEVEL;
bioTarStatic.player.tier2.attackSpeed.burn = 1;
Object.assign(bioTarStatic.primary, { hp: 100, maxHp: 100 });
bioTarStatic.match.step(0.05); advance(bioTarStatic.match, 0.3);
assert.equal(bioTarStatic.primary.slow, .24, 'Bio-Tar max rank must apply its approved slow to the primary hit');
assert.equal(bioTarStatic.primary.burn.left, 6, 'Bio-Tar max rank must add three ticks to the three-tick Thermite trace');
assert.equal(bioTarStatic.secondary.slow, .24, 'Static Discharge must apply Bio-Tar to the secondary target');
assert.equal(bioTarStatic.secondary.slowUntil, bioTarStatic.primary.slowUntil, 'the primary and chain hits apply Bio-Tar on the same frame');
assert.equal(bioTarStatic.secondary.burn.left, 6, 'Static Discharge must apply a fresh Bio-Tar-extended Thermite trace');

const terminalCreep = (wave) => ({ id: 1, hp: 1, maxHp: 1, progress: 0, baseSpeed: 0, completedLaps: 0, wave, weight: 1, traits: { homeostasis: 0, phaseSkip: 0 }, slowUntil: -Infinity, kineticUntil: -Infinity, adrenalineUntil: -Infinity });
const w60Win = new LiveMatch(93);
w60Win.nextSpawnIndex = 1200; w60Win.players.human.wave60Started = true; w60Win.players.bot.wave60Started = true; w60Win.players.bot.creeps = [terminalCreep(60)]; w60Win.step(0.05);
assert.match(w60Win.snapshot().result, /victory/, 'a single Wave-60 clear must win immediately');
const w60Draw = new LiveMatch(94);
w60Draw.nextSpawnIndex = 1200; w60Draw.players.human.wave60Started = true; w60Draw.players.bot.wave60Started = true; w60Draw.step(0.05);
assert.match(w60Draw.snapshot().result, /draw/, 'simultaneous Wave-60 clears must draw');
const w60Overload = new LiveMatch(95);
w60Overload.nextSpawnIndex = 1200; w60Overload.players.human.wave60Started = true; w60Overload.players.bot.creeps = Array.from({ length: 100 }, () => terminalCreep(59)); w60Overload.step(0.05);
assert.match(w60Overload.snapshot().result, /victory/, 'a Wave-60 clear must beat an opponent overload at the same timestamp');
const priorOverload = new LiveMatch(96);
priorOverload.nextSpawnIndex = 1199; priorOverload.players.human.creeps = Array.from({ length: 100 }, () => terminalCreep(59)); priorOverload.step(0.05);
assert.match(priorOverload.snapshot().result, /defeat/, 'an overload before Wave-60 clear must defeat that side');
const overloadDraw = new LiveMatch(97);
overloadDraw.nextSpawnIndex = 1199; overloadDraw.players.human.creeps = Array.from({ length: 100 }, () => terminalCreep(59)); overloadDraw.players.bot.creeps = Array.from({ length: 100 }, () => terminalCreep(59)); overloadDraw.step(0.05);
assert.match(overloadDraw.snapshot().result, /draw/, 'simultaneous overload without a Wave-60 clear must draw');
const frozenTerminal = overloadDraw.snapshot(); overloadDraw.step(1); assert.deepEqual(overloadDraw.snapshot(), frozenTerminal, 'no actions may occur after a terminal result');

const overdrive = new LiveMatch(8);
advance(overdrive, 0.05);
overdrive.players.human.upgradePoints = 1;
overdrive.buy('tower', 'overdrive');
overdrive.activateOverdrive();
assert.ok(overdrive.snapshot().players.human.overdriveRemaining > 0, 'an unlocked Overdrive must activate');

const multiProjectile = new LiveMatch(81);
advance(multiProjectile, 0.05);
multiProjectile.players.human.upgradePoints = 1;
multiProjectile.buy('tower', 'overdrive');
advance(multiProjectile, 20.9);
multiProjectile.activateOverdrive();
const shotsBeforeOverdrive = multiProjectile.snapshot().players.human.shots;
advance(multiProjectile, 1.5);
const multiProjectileState = multiProjectile.snapshot().players.human;
assert.ok(multiProjectileState.shots >= shotsBeforeOverdrive + 2, 'Overdrive L1 must launch multiple physical projectiles while multiple valid creeps are present');

function fluxFromFirstKill(multiplier) {
  const match = new LiveMatch(10, { botEnabled: false, killFluxMultiplier: multiplier });
  advance(match, 0.05);
  match.players.human.creeps[0].hp = 0;
  advance(match, 0.05);
  return match.snapshot().players.human.earnedEnergy;
}
assert.equal(fluxFromFirstKill(1), liveKillFluxForCreep(1, 0), 'the default live reward must match the browser rules');
assert.equal(fluxFromFirstKill(2), fluxFromFirstKill(1) * 2, 'a simulation reward override must actually affect kill Flux');

function fourLateLapKills(rank) {
  const match = new LiveMatch(109, { botEnabled: false });
  advance(match, .05);
  const player = match.players.human;
  player.tower.rewardFloor = rank;
  const sample = player.creeps[0];
  player.creeps = Array.from({ length: 4 }, (_, index) =>
    ({ ...structuredClone(sample), id: index + 1, completedLaps: 99, hp: 0 }));
  advance(match, .05);
  return match.snapshot().players.human.earnedEnergy;
}
assert.deepEqual([0, 1, 2, 3].map(fourLateLapKills), [8, 8, 8, 8], 'Nexus affects coverage independently of the Flux reward');

const economy = new LiveMatch(10);
economy.players.human.energy = 150;
advance(economy, 18.05);
const economyState = economy.snapshot().players.human;
assert.equal(economyState.interestEnergy, 1, 'at 0.25% on 150 Flux, the third fractional interest tick must pay a whole Flux');
assert.equal(economyState.earnedEnergy, 1, 'cumulative earned Flux must exclude starting Flux and retain whole numbers');
assert.ok(economyState.nextInterestIn > 5.9 && economyState.nextInterestIn <= 6, 'the next-interest countdown must reset after a tick');

const savings = new LiveMatch(88, { botEnabled:false });
savings.players.human.energy = 2500;
advance(savings, 6.05);
assert.equal(savings.players.human.interestEnergy, 1, 'interest only accrues on the first 500 Flux');

const critical = new LiveMatch(11);
critical.players.human.tower.crit = 1;
critical.random.next = () => 0;
advance(critical, 21.4);
assert.ok(critical.snapshot().critFloats.some(float => float.rolledCritMultiplier === null), 'fixed crits use an unnumbered combat float');

for (const [roll, expected] of [[.1, 3], [.6, 4], [.8, 5], [.9, 6], [.95, 7], [.972, 8], [.985, 9], [.997, 10]]) {
  const match = new LiveMatch(12, { botEnabled: false });
  advance(match, .05);
  match.waveSpawns.human[1] = RULES.creepsPerWave;
  match.waveSpawns.bot[1] = RULES.creepsPerWave;
  const player = match.players.human;
  const target = player.creeps[0];
  Object.assign(target, { progress: .5, hp: 10000, maxHp: 10000, baseSpeed: 0 });
  player.tower.crit = 1;
  player.tier2.crit.critMultiplier = TIER2_MAX_LEVEL;
  player.tier3.crit.entropyVector = 1;
  const [baseDamage] = match.snapshot().players.human.combat.damage;
  const rolls = [0, roll, 0];
  match.random.next = () => rolls.shift() ?? 0;
  match.step(.05);
  assert.equal(player.projectiles[0].damage, baseDamage * expected, 'every Entropy Vector outcome must affect real damage');
  assert.equal(player.projectiles[0].rolledCritMultiplier, expected);
  advance(match, .3);
  assert.equal(target.hp, 10000 - baseDamage * expected);
  assert.equal(match.snapshot().critFloats[0].rolledCritMultiplier, expected, 'the float must retain the roll made when the projectile fired');
}

const projectile = new LiveMatch(9);
advance(projectile, projectile.snapshot().rules.sectorStart * RULES.lapSeconds + .05);
assert.ok(projectile.snapshot().players.human.projectiles.length > 0, 'the tower must fire at a creep in the fixed sector');
advance(projectile, 0.1);
assert.ok(projectile.snapshot().players.human.projectiles.length > 0, 'the projectile must remain visible before its 0.25-second impact');
advance(projectile, 0.2);
assert.ok(projectile.snapshot().players.human.shots > 0, 'the live match must continue after delayed projectile resolution');

// The alpha intentionally retains the certified overload-prone balance. This
// accelerated check drives the ordinary 0.1-second game ticks, not a separate
// balance model, until it reaches the same clear terminal state the player sees.
const fullMatch = new LiveMatch(20260825);
advance(fullMatch, 0.05);
fullMatch.buy('tower', 'damage');
fullMatch.buy('tower', 'damage');
advance(fullMatch, 12 * 60);
const terminal = fullMatch.snapshot();
assert.ok(terminal.result === 'defeat — your fortress reached Core Strain' || terminal.result === 'victory — the bot reached Core Strain', 'a deterministic full match must reach a clear victory or defeat outcome');
assert.ok(terminal.time <= 12 * 60, 'the terminal result must occur within the reproducible full-match horizon');
fullMatch.restart();
const restarted = fullMatch.snapshot();
assert.equal(restarted.result, null, 'restart after a terminal state must clear the previous result');
assert.equal(restarted.time, 0, 'restart must reset the match clock');
assert.equal(restarted.players.human.energy, 0, 'restart must restore starting energy');
assert.equal(restarted.players.human.creeps.length, 0, 'restart must clear active creeps before the new match begins');
advance(fullMatch, 0.05);
assert.equal(fullMatch.snapshot().players.human.creeps.length, 1, 'the restarted match must start normally with its opening creep');

console.log('PASS: live alpha deterministic state, visual lanes, economy totals, interest countdown, physical multi-projectile Overdrive, Crit! float, sector firing, terminal outcome, and post-terminal restart verified.');
