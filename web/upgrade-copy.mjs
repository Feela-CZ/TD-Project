import { tierValue } from '../dist/core.mjs';
import { ENTROPY_VECTOR_ODDS, BASE_KILLZONE_COVERAGE, OFFENSE_DAMAGE_PER_RANK, OVERCLOCK_ROUND_DAMAGE, DAMAGE_OUTPUT_SCALE, damageRange, TIER1_MAX_LEVEL, TIER2_MAX_LEVEL, TIER2_RANK_STATS, SIDE_ROOT_RANK_STATS, upgradeMaxRank } from '../dist/live.mjs';

const ranks = (count, row) => Array.from({ length: count }, (_, index) => [index + 1, ...row(index + 1)]);
const decimal = value => Number(value.toFixed(2));
const percent = value => decimal(value * 100) + '%';
const seconds = value => value + ' s';
const multiplier = value => decimal(value) + '×';
const identity = value => value;

function basic(label, value, facts = [], count = TIER1_MAX_LEVEL) {
  return { columns: ['Rank', label], rows: ranks(count, rank => [value(rank)]), facts };
}

function specialization(id, columns, facts = []) {
  const stats = TIER2_RANK_STATS[id];
  return {
    columns: ['Rank', ...columns.map(([label]) => label)],
    rows: ranks(stats[0].length - 1, rank => columns.map(([, format], index) => format(stats[index][rank]))),
    facts
  };
}

export const UPGRADE_DETAILS = {
  damage: basic('Base damage range', rank => damageRange(rank).join('–'), [
    ['Offense upgrades', '+' + decimal(OFFENSE_DAMAGE_PER_RANK * DAMAGE_OUTPUT_SCALE) + ' average damage each'],
    ['Spread', 'Grows with average damage and Ordnance rank']
  ]),
  attackSpeed: basic('Shots per second', rank => tierValue(rank, 1, 1.6, TIER1_MAX_LEVEL).toFixed(2)),
  crit: basic('Critical chance', rank => percent(tierValue(rank, 0, .30, TIER1_MAX_LEVEL))),
  armor: basic('Damage reduction', rank => percent(SIDE_ROOT_RANK_STATS.armor[rank] * .05), [], upgradeMaxRank('armor', 1)),
  speed: basic('Movement speed', rank => '+' + percent(SIDE_ROOT_RANK_STATS.speed[rank]), [], upgradeMaxRank('speed', 1)),
  maxHp: basic('Base health', rank => '+' + percent(SIDE_ROOT_RANK_STATS.maxHp[rank]), [], upgradeMaxRank('maxHp', 1)),
  interest: basic('Strain capacity', rank => '+' + SIDE_ROOT_RANK_STATS.interest[rank], [], upgradeMaxRank('interest', 1)),
  rewardFloor: basic('Movement slow', rank => percent(SIDE_ROOT_RANK_STATS.rewardFloor[rank]), [['Affects', 'Kethra inside the firing sector']], upgradeMaxRank('rewardFloor', 1)),
  overdrive: {
    columns: ['Rank', 'Targets', 'Fire rate'],
    rows: ranks(upgradeMaxRank('overdrive', 1), rank => [SIDE_ROOT_RANK_STATS.overdriveTargets[rank], multiplier(SIDE_ROOT_RANK_STATS.overdriveSpeed[rank])]),
    facts: [['Duration', '4 s'], ['Cooldown', '120 s']]
  },
  multishot: {
    columns: ['Rank', '1st extra', '2nd extra', '3rd extra'],
    rows: ranks(TIER2_MAX_LEVEL, rank => {
      const chances = TIER2_RANK_STATS.multishot[0][rank];
      return [0, 1, 2].map(index => chances[index] ? percent(chances[index]) : '—');
    }),
    facts: [['Rolls', 'Independent chances per shot']]
  },
  reaper: specialization('reaper', [['Extra damage', value => '+' + percent(value)]], [['Per step', 'Each 10% of missing health']]),
  cryo: specialization('cryo', [['Slow', percent], ['Duration', seconds], ['Burn ticks¹', identity]], [['¹ With Thermite', 'Extra burn ticks']]),
  requiem: specialization('requiem', [['Overkill transferred', percent]], [['Cooldown', '2 s'], ['Max rank', 'Can continue to a second target']]),
  burn: specialization('burn', [['Damage per tick', percent]], [['Ticks', '3 at 0.5 s intervals'], ['Based on', 'Damage dealt by the triggering hit'], ['Auto-targeting', 'Prioritizes unburned Kethra'], ['Repeat hits', 'Refresh the burn and keep the next tick']]),
  rhythm: specialization('rhythm', [['Fire rate per stack', value => '+' + percent(value)]], [['Stack limit', '20'], ['Expires after', 'More than 2 s without firing']]),
  critChance: specialization('critChance', [['Critical chance', value => '+' + decimal(value * 100) + ' pp']]),
  critMultiplier: specialization('critMultiplier', [['Critical damage', multiplier]]),
  staticCharge: specialization('staticCharge', [['Jump range', percent], ['Arc damage', percent], ['Max jumps', identity]], [['First arc', 'Based on shot damage before the critical multiplier'], ['Further arcs', 'Half damage per jump']]),
  armorNet: specialization('armorNet', [['Damage shared', percent], ['Cap per ally', percent]], [['Recipients', 'Allies in the Killzone'], ['Cap based on', 'Each recipient’s maximum health. Excess is absorbed.']]),
  emergency: specialization('emergency', [['Survival chance', percent]], [['Trigger', 'Lethal damage, once per lap'], ['Survivor', '1 HP. Lower automatic priority until it leaves the Killzone.']]),
  swarm: specialization('swarm', [['Fusion chance', percent]], [['Group size', '4 newly spawned Kethra'], ['Chimera', 'Combined health and reward; +10% HP'], ['Speed and armor', 'Unchanged']]),
  inertial: specialization('inertial', [['Reduction per +1% speed', percent], ['Reduction cap', percent]], [['Speed baseline', 'The Kethra’s native speed']]),
  kinetic: specialization('kinetic', [['Damage blocked', identity], ['Speed bonus', value => '+' + percent(value)], ['Duration', seconds]]),
  phaseSkip: specialization('phaseSkip', [['Chance', percent], ['Track skipped', percent]], [['Roll interval', '3 s']]),
  reconstruction: specialization('reconstruction', [['Max HP restored', percent]], [['Trigger', 'Completing a lap']]),
  biomass: specialization('biomass', [['Max HP shared', percent]], [['Trigger', 'Death in the Killzone'], ['Recipients', 'Nearby allies in the Killzone']]),
  homeostasis: specialization('homeostasis', [['Interval', seconds]], [['Effect', 'Equalizes the health percentage of Kethra in the Killzone']]),
  echo: specialization('echo', [['Strain reduction', percent]], [['Applies to', 'Kethra that have completed a lap']]),
  battery: specialization('battery', [['Extra shots', identity]], [['Required strain', '70% of capacity'], ['Interval', '6 s']]),
  recovery: specialization('recovery', [['Capacity bonus', value => '+' + value]], [['Trigger', 'At least 30 overkill damage'], ['Duration', '8 s, refreshes on a new trigger']]),
  painTolerance: specialization('painTolerance', [['Strain capacity', value => '+' + value]]),
  expandedField: specialization('expandedField', [['Track in range', percent]], [['Base coverage', percent(BASE_KILLZONE_COVERAGE)]]),
  recon: {
    columns: ['Rank', 'Intel revealed'],
    rows: ranks(upgradeMaxRank('rewardFloor', 2), rank => [[
      'Purchases and Core strain', 'Tier I and Tier II upgrades', 'Live battlefield, cooldowns and full tree'
    ][rank - 1]])
  },
  adrenaline: specialization('adrenaline', [['Speed bonus', value => '+' + percent(value)], ['Duration', seconds]], [['Cooldown', '42 s']]),
  salvo: specialization('salvo', [['Shot damage', percent]], [['Targets', 'All enemies in range'], ['Cooldown', '48 s']]),
  phaseShield: specialization('phaseShield', [['Miss chance', percent], ['Duration', seconds]], [['Cooldown', '60 s']]),

  vectorReversal: { facts: [['Targets', 'Leading enemies hit by extra Split Volley rounds'], ['Pushback', '5% of the track'], ['Per-target cooldown', '4 s']] },
  cullingEdict: { facts: [['Base execute chance', '0.1%'], ['Bonus', '+0.1 pp per 10% missing HP after the hit'], ['Trigger', 'Direct physical hit']] },
  bioTarHalo: { facts: [['Direct slow', '36%'], ['Nearby slow', '24%'], ['Duration', '2 s'], ['Radius', '3% of the track']] },
  funeralCircuit: { facts: [['Precision companion', 'Lethal crits deal 1.5× damage after armor'], ['Overkill transfer', 'Requiem reaches up to 3 further targets with Precision']] },
  thermalRupture: { facts: [['Trigger', 'A direct hit kills a burning Kethra'], ['Nearby damage', '75% of a base shot'], ['Burning field', '3 s']] },
  overclockProtocol: { facts: [['Fire rate', '3×'], ['Direct damage', `${percent(OVERCLOCK_ROUND_DAMAGE)} per hit`], ['Combat Rhythm', 'One-third of the normal stack gain per shot']] },
  focusCascade: { facts: [['Trigger', '20 critical hits'], ['Critical rounds', '5'], ['Extra rounds', 'If fewer than five targets are available, the first takes the remaining damage']] },
  entropyVector: {
    columns: ['Multiplier', 'Chance'],
    rows: ENTROPY_VECTOR_ODDS.map(([value, chance]) => [multiplier(value), percent(chance)])
  },
  arcStagger: { facts: [['Target', 'Primary hit and the arc target'], ['Stop', '0.15 s, then gradual recovery'], ['Per-target cooldown', '2 s']] },
  burdenMatrix: { facts: [['Eligible carriers', 'Kethra at 25% health or more'], ['Below 25% health', '3% damage reduction per nearby carrier'], ['Reduction cap', '15%']] },
  chrysalisRebirth: { facts: [['Trigger', 'Failsafe Cocoon saves a Kethra'], ['Untargetable', '4 s'], ['Healing', 'Up to 40% health'], ['Shared cooldown', '20 s']] },
  broodFracture: { facts: [['Offspring', '4 at the site of the kill'], ['Completed laps', 'Inherited from the Chimera'], ['Kill rewards', 'No Flux or upgrade progress']] },
  inertiaBuffer: { facts: [['Peak reduction held', '4 s'], ['Fade', '1 s']] },
  pressureDrive: { facts: [['Each damaging hit', '+2.5% movement speed'], ['Duration', '2 s'], ['Stack limit', '10'], ['Minimum time between gains', '0.35 s']] },
  fractalBrood: { facts: [['Spawn chance', '12%'], ['Fragments', '2 or 3 faster units'], ['Health and reward', 'Split among the fragments']] },
  apexAscension: { facts: [['Health per lap', '+10%, up to 5 laps'], ['Carapace companion', '+0.6 armor each of those laps'], ['Kinesis companion', '+7.5% speed each of those laps']] },
  scavengerInstinct: { facts: [['Stored healing', 'Unused Biomass Pool at the death site'], ['Duration', '4 s'], ['Recipients', 'Injured Kethra passing nearby']] },
  aberrantGenesis: { facts: [['Health', '10 Kethra combined'], ['Movement speed', '85% of base'], ['Armor', '+3'], ['Regeneration', 'Inside the firing zone']] },
  avariceEngine: { facts: [['First lap', '15% less Core strain from Kethra'], ['Later laps', '30% less Core strain from Kethra']] },
  bioforgeProgram: { facts: [['Unit contracts', 'Chimera or Abomination'], ['Stat contracts', 'Health, armor or speed'], ['Applies to', 'One eligible wave'], ['Cost', '1 point per contract; Abomination costs 2']] },
  capitalPunishment: { facts: [['Reclamation bonus', '+12 strain capacity'], ['Duration', '12 s']] },
  redlineProtocol: { facts: [['Direct damage', '+1% per point of Core strain above 80'], ['At 90 strain', '+10%']] },
  commandOverride: { facts: [['Priority modes', 'Most laps, lowest health, highest health'], ['Manual', 'Select a specific enemy on the battlefield']] },
  signalCorruption: { facts: [['Duration', '6 s'], ['Targeting', 'Opponent switches targets when possible'], ['Protection', 'Each attacking Kethra can redirect one lethal hit to an ally'], ['Cooldown', '70 s']] },
  nullifyingPurge: { facts: [['Strips', 'Health, armor and speed bonuses in the target area'], ['Slow', '95% for 1.25 s'], ['Cooldown', '80 s']] },
  orbitalBreach: {
    columns: ['Rank', 'Ordnance', 'Cadence¹', 'Precision'],
    rows: [['1–2', '+' + decimal(20 * DAMAGE_OUTPUT_SCALE), '35%', '1.5×'], ['3–4', '+' + decimal(45 * DAMAGE_OUTPUT_SCALE), '50%', '1.75×'], ['5', '+' + decimal(75 * DAMAGE_OUTPUT_SCALE), '50% + 35%', '2×']],
    facts: [['First impact', 'After 0.65 s'], ['Base damage', decimal(110 * DAMAGE_OUTPUT_SCALE) + ' + ' + decimal(8 * DAMAGE_OUTPUT_SCALE) + ' per maxed Tier II specialization'], ['¹ Cadence', 'Follow-up meteors as a fraction of the first impact'], ['Cooldown', '75 s']]
  },
  conjunctionSpheres: { facts: [['Sector', 'Choose the Breach or Loop Gate side'], ['Duration', '5 s'], ['Firing', 'Both sectors fire independently'], ['Cooldown', '90 s']] }
};

export const UPGRADE_EFFECTS = {
  damage: 'Each shot deals more damage.',
  attackSpeed: 'The cannon fires more often.',
  crit: 'More shots deal critical damage.',
  armor: 'New attacking Kethra take less damage.',
  speed: 'New attacking Kethra move faster.',
  maxHp: 'New attacking Kethra gain health.',
  interest: 'Raises the Core strain limit.',
  rewardFloor: 'Slows Kethra inside the firing sector.',
  overdrive: 'Temporarily fire faster and hit multiple targets.',
  multishot: 'Each shot can fire extra rounds.',
  reaper: 'Shots hit injured enemies harder.',
  cryo: 'Hits slow enemies.',
  requiem: 'Damage left over from a kill can hit another enemy.',
  burn: 'Hits set enemies on fire for extra damage.',
  rhythm: 'Keep firing to build up fire rate.',
  critChance: 'Critical hits happen more often.',
  critMultiplier: 'Critical hits deal more damage.',
  staticCharge: 'Critical hits arc to nearby Kethra.',
  armorNet: 'Kethra share part of the damage they take.',
  emergency: 'A lethal hit can leave a Kethra alive at 1 health.',
  swarm: 'Groups of four Kethra can merge into a Chimera.',
  inertial: 'Kethra take less damage while moving faster than normal.',
  kinetic: 'Kethra speed up after blocking enough damage.',
  phaseSkip: 'Kethra sometimes jump ahead on the track.',
  reconstruction: 'Kethra heal when they complete a lap.',
  biomass: 'Dying Kethra heal nearby allies in the cannon’s firing zone.',
  homeostasis: 'Kethra in the firing zone periodically share health.',
  echo: 'Kethra that have completed a lap contribute less Core strain.',
  battery: 'Fires extra shots when Core strain is high.',
  recovery: 'Heavy overkill briefly raises strain capacity.',
  painTolerance: 'Your fortress can handle more enemies before you lose.',
  expandedField: 'Widens the firing sector.',
  recon: 'Reveal more of the bot’s upgrades and battlefield with each rank.',
  adrenaline: 'Speed up the Kethra attacking the bot for a few seconds.',
  salvo: 'Fire a powerful shot at every target in your cannon’s firing zone.',
  phaseShield: 'For a few seconds, the bot has a chance to miss shots.',
  vectorReversal: 'Extra Split Volley shots push the leading enemies back.',
  cullingEdict: 'Cannon shots can instantly kill injured enemies.',
  bioTarHalo: 'Bio-Tar shots also slow enemies near the one they hit.',
  funeralCircuit: 'Shrapnel Requiem gains a bonus based on your other Cannon upgrade.',
  thermalRupture: 'Killing a burning enemy sets the area around it on fire.',
  overclockProtocol: `Fire three times as fast. Direct hits deal ${percent(OVERCLOCK_ROUND_DAMAGE)} of their usual damage.`,
  focusCascade: 'Every 20 critical hits, fire five extra critical shots.',
  entropyVector: 'Each critical hit deals between 3× and 10× damage.',
  arcStagger: 'Static Discharge briefly interrupts enemies it hits.',
  burdenMatrix: 'Healthy Kethra shield injured allies by sharing their damage.',
  chrysalisRebirth: 'Kethra saved from a lethal hit form a cocoon and heal.',
  broodFracture: 'A dying Chimera splits into four Kethra that give no Flux.',
  inertiaBuffer: 'Kethra keep their Momentum Plating briefly after slowing down.',
  pressureDrive: 'Kethra temporarily speed up when they survive a cannon hit.',
  fractalBrood: 'Some Kethra split into smaller, faster enemies.',
  apexAscension: 'Kethra grow stronger each lap based on your other Mutation upgrade.',
  scavengerInstinct: 'Unused healing from Biomass Pool is saved for later.',
  aberrantGenesis: 'Ten Kethra can merge into an Abomination.',
  avariceEngine: 'Echo Reserve also reduces strain from first-lap Kethra.',
  bioforgeProgram: 'Spend upgrade points to strengthen an upcoming attack.',
  capitalPunishment: 'Doubles the Reclamation bonus and extends its duration.',
  redlineProtocol: 'Your cannon deals more damage above 80 Core strain.',
  commandOverride: 'Choose how the cannon picks a target, or select an enemy yourself.',
  signalCorruption: 'Disrupt the bot’s targeting and give your attacking Kethra temporary protection.',
  nullifyingPurge: 'Aim at the track to strip bonuses from enemies in that area and slow them.',
  orbitalBreach: 'Aim at the track to call down a meteor.',
  conjunctionSpheres: 'Temporarily open a second firing zone toward Breach or Loop Gate.'
};
