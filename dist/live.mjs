// @ts-check
import { RULES as CORE_RULES, SeededRandom, authoredCreepHp, bossIncursionForWave, controlNexusRewardFloor, interestRate, killFluxForCreep as killFluxByBand, tierValue } from './core.mjs';
import { TIER2_FAMILIES, tier2Choice, tier2Choices } from './tier2.mjs';
import { OVERCLOCK_ROUND_DAMAGE, TIER3_FAMILIES, tier3Choice } from './tier3.mjs';
export { authoredCreepHp, bossIncursionForWave, controlNexusRewardFloor, OVERCLOCK_ROUND_DAMAGE, TIER2_FAMILIES, TIER3_FAMILIES };

function killzoneCoverage(player) {
  const rank = lvl(player, 'rewardFloor', 'expandedField');
  return rankedValue(rank, KILLZONE_APERTURE);
}

const EPS = 1e-8; export const MAX_WAVES = 60;
const matchWave = (time) => Math.min(MAX_WAVES, Math.floor((time + EPS) / RULES.waveSeconds) + 1);
const ULTIMATE_FLUX_BASE_COST = 3000;
const ULTIMATE_FLUX_RANK_STEP = 125;
const ULTIMATE_FLUX_INCLUDED_RANKS = 3;
export const offenseUltimateCost = (tier2Ranks) => ULTIMATE_FLUX_BASE_COST +
  Math.max(0, tier2Ranks - ULTIMATE_FLUX_INCLUDED_RANKS) * ULTIMATE_FLUX_RANK_STEP;
export const ULTIMATE_POINT_COST = 3;
export const UPGRADE_POINT_REQUIREMENTS = Object.freeze([27, 32, 39, 47, 54, 60, 66, 72]);
const LIVE_KILL_FLUX_BY_WAVE_BAND = Object.freeze([7, 7, 10, 22, 24, 26]);
const INTEREST_BALANCE_LIMIT = 500;
export const TIER1_MAX_LEVEL = 5;
export const TIER2_MAX_LEVEL = 3;
export const UPGRADE_TIER_LIMITS = Object.freeze([10, 2, 1]);
const TIER1_FAMILY_LIMIT = 2;
export const TIER1_FAMILY_LOCK = 'You can upgrade only two Tier I families per category.';
const FREE_OFFENSE_RANKS = 3;
export const DAMAGE_OUTPUT_SCALE = .92;
export const OFFENSE_DAMAGE_PER_RANK = 2;
export const BASE_KILLZONE_COVERAGE = .375;
const ORDNANCE_DAMAGE_PER_RANK = .09;

export function damageRange(rank, flatDamage = 0) {
  const level = Math.max(0, Math.min(TIER1_MAX_LEVEL, rank));
  const baseAverage = (CORE_RULES.baseDamageMin + CORE_RULES.baseDamageMax) / 2;
  const average = Math.round(baseAverage * (1 + ORDNANCE_DAMAGE_PER_RANK * level) + flatDamage);
  const spread = Math.round(average * (.22 + .018 * level));
  return [Math.round((average - spread) * DAMAGE_OUTPUT_SCALE), Math.round((average + spread) * DAMAGE_OUTPUT_SCALE)];
}
const [baseDamageMin, baseDamageMax] = damageRange(0);
const RULES = Object.freeze({
  ...CORE_RULES, startingEnergy:0, baseDamageMin, baseDamageMax,
  sectorStart:(1 - BASE_KILLZONE_COVERAGE) / 2, sectorEnd:(1 + BASE_KILLZONE_COVERAGE) / 2,
  spawnWindowSeconds:6.9
});
const SPAWN_INTERVAL = RULES.spawnWindowSeconds / (RULES.creepsPerWave - 1);
const OFFENSE_ROOTS = ['damage', 'attackSpeed', 'crit'];
export const upgradeCurrency = (root) => OFFENSE_ROOTS.includes(root) ? 'flux' : 'point';
export const upgradePointCost = (tier) => tier === 3 ? ULTIMATE_POINT_COST : 1;
export const killFluxForCreep = (wave, completedLaps) => killFluxByBand(wave, completedLaps, 0, LIVE_KILL_FLUX_BY_WAVE_BAND);
const upgradePointTarget = (earned) => UPGRADE_POINT_REQUIREMENTS[Math.min(earned, UPGRADE_POINT_REQUIREMENTS.length - 1)];
export const tier2RequiredRank = (root) => upgradeCurrency(root) === 'flux' ? 3 : 2;
export function upgradeMaxRank(root, tier) {
  if (tier === 3) return 1;
  return tier === 1 ? TIER1_MAX_LEVEL : TIER2_MAX_LEVEL;
}
export const SIDE_ROOT_RANK_STATS = Object.freeze({
  armor: Object.freeze([0, 1, 1.5, 2, 2.5, 3.5]),
  speed: Object.freeze([0, .08, .14, .21, .28, .36]),
  maxHp: Object.freeze([0, .08, .14, .21, .28, .36]),
  interest: Object.freeze([0, 6, 10, 14, 19, 25]),
  rewardFloor: Object.freeze([0, .08, .11, .14, .17, .21]),
  overdriveSpeed: Object.freeze([1, 1.5, 1.75, 2, 2.25, 2.5]),
  overdriveTargets: Object.freeze([1, 2, 2, 3, 3, 4])
});
export const BIOFORGE_CONTRACTS = Object.freeze({
  chimera: ['Chimera', 1], abomination: ['Abomination', 2],
  hp: ['+20% health', 1], armor: ['+2 armor', 1], speed: ['+15% speed', 1]
});
// Tier-II ranks are purchased from 1 to 3. Returning zero for rank 0 makes
// an unpurchased specialization inert by construction instead of relying on
// every caller to remember an extra guard.
export const tier2Value = (level, first, last) => level <= 0 ? 0 : tierValue(level - 1, first, last, TIER2_MAX_LEVEL - 1);

const rankedValue = (level, values) => values[Math.max(0, Math.min(level, values.length - 1))] ?? 0;
const SPLIT_VOLLEY_EXTRA_CHANCES = Object.freeze([Object.freeze([]), Object.freeze([.22,.06]), Object.freeze([.29,.13,.05]), Object.freeze([.36,.20,.10])]);
const DEADEYE_CHANCE = Object.freeze([0, .08, .16, .24]);
const COMBAT_RHYTHM_PER_STACK = Object.freeze([0, .008, .014, .02]);
const TERMINAL_VECTOR_MULTIPLIER = Object.freeze([0, 2.4, 2.7, 3]);
const STATIC_DISCHARGE_RANGE = Object.freeze([0, .0275, .0375, .05]);
const STATIC_DISCHARGE_DAMAGE = Object.freeze([0, .25, .48, .70]);
const STATIC_DISCHARGE_HOPS = Object.freeze([0, 1, 2, 3]);
export const STATIC_DISCHARGE_FALLOFF = .5;
const DISTRIBUTED_SHELL_SHARE = Object.freeze([0, .10, .30, .50]);
const DISTRIBUTED_SHELL_RECIPIENT_CAP = Object.freeze([0, .06, .12, .18]);
const FAILSAFE_COCOON_CHANCE = Object.freeze([0, .15, .50, 1]);
const MOMENTUM_PLATING_PER_SPEED = Object.freeze([0, .0005, .0015, .0025]);
const MOMENTUM_PLATING_CAP = Object.freeze([0, .04, .11, .18]);
const BIO_TAR_SLOW = Object.freeze([0, .08, .16, .24]);
const BIO_TAR_DURATION = Object.freeze([0, 1.25, 1.6, 2]);
const BIO_TAR_THERMITE_TICKS = Object.freeze([0, 1, 2, 3]);
const THERMITE_TICK_DAMAGE = Object.freeze([0, .06, .11, .16]);
const REQUIEM_TRANSFER = Object.freeze([0, .30, .65, 1]);
const IMPACT_DYNAMO_THRESHOLD = Object.freeze([0, 60, 45, 35]);
const IMPACT_DYNAMO_SPEED = Object.freeze([0, .10, .27, .45]);
const IMPACT_DYNAMO_DURATION = Object.freeze([0, 2, 3, 4]);
const PHASE_CURL_CHANCE = Object.freeze([0, .005, .015, .03]);
const PHASE_CURL_DISTANCE = Object.freeze([0, .01, .03, .06]);
const REGROWTH_RESTORE = Object.freeze([0, .03, .10, .18]);
const BIOMASS_POOL_SHARE = Object.freeze([0, .03, .10, .16]);
const HIVE_EQUILIBRIUM_CADENCE = Object.freeze([0, 8, 5, 3]);
const ECHO_RESERVE_RELIEF = Object.freeze([0, .10, .20, .30]);
const STRAIN_BATTERY_SHOTS = Object.freeze([0, 1, 2, 3]);
const EXCESS_RECLAMATION_CAP = Object.freeze([0, 2, 4, 6]);
const PAIN_TOLERANCE_CAP = Object.freeze([0, 7, 16, 28]);
const KILLZONE_APERTURE = Object.freeze([0, .04, .08, .12].map(bonus => BASE_KILLZONE_COVERAGE + bonus));
const ADRENALINE_SURGE_SPEED = Object.freeze([0, .30, .45, .60]);
const ADRENALINE_SURGE_DURATION = Object.freeze([0, 3, 3.5, 4]);
const SATURATION_BURST_MULTIPLIER = Object.freeze([0, 1.25, 1.375, 1.5]);
const PHASE_SHIFT_MISS = Object.freeze([0, .35, .525, .70]);
const PHASE_SHIFT_DURATION = Object.freeze([0, 4, 4.5, 5]);
export const splitVolleyChances = (level) => SPLIT_VOLLEY_EXTRA_CHANCES[Math.max(0, Math.min(level, SPLIT_VOLLEY_EXTRA_CHANCES.length - 1))] ?? [];
export const splitVolleyChance = (level) => splitVolleyChances(level)[0] ?? 0;
export const deadeyeChance = (level) => rankedValue(level, DEADEYE_CHANCE);
export const combatRhythmPerStack = (level) => rankedValue(level, COMBAT_RHYTHM_PER_STACK);
export const terminalVectorMultiplier = (level) => rankedValue(level, TERMINAL_VECTOR_MULTIPLIER);
export const staticDischargeRange = (level) => rankedValue(level, STATIC_DISCHARGE_RANGE);
export const staticDischargeDamage = (level) => rankedValue(level, STATIC_DISCHARGE_DAMAGE);
export const distributedShellShare = (level) => rankedValue(level, DISTRIBUTED_SHELL_SHARE);
export const distributedShellRecipientCap = (level) => rankedValue(level, DISTRIBUTED_SHELL_RECIPIENT_CAP);
export const failsafeCocoonChance = (level) => rankedValue(level, FAILSAFE_COCOON_CHANCE);
export const momentumPlatingPerSpeed = (level) => rankedValue(level, MOMENTUM_PLATING_PER_SPEED);
export const momentumPlatingCap = (level) => rankedValue(level, MOMENTUM_PLATING_CAP);
// Ranked values shared by combat and the in-game detail tables.
export const TIER2_RANK_STATS = Object.freeze({
  multishot: [SPLIT_VOLLEY_EXTRA_CHANCES],
  reaper: [[0, ...Array.from({ length: TIER2_MAX_LEVEL }, (_, i) => tier2Value(i + 1, .03, .05))]],
  cryo: [BIO_TAR_SLOW, BIO_TAR_DURATION, BIO_TAR_THERMITE_TICKS],
  requiem: [REQUIEM_TRANSFER],
  burn: [THERMITE_TICK_DAMAGE],
  rhythm: [COMBAT_RHYTHM_PER_STACK],
  critChance: [DEADEYE_CHANCE],
  critMultiplier: [TERMINAL_VECTOR_MULTIPLIER],
  staticCharge: [STATIC_DISCHARGE_RANGE, STATIC_DISCHARGE_DAMAGE, STATIC_DISCHARGE_HOPS],
  armorNet: [DISTRIBUTED_SHELL_SHARE, DISTRIBUTED_SHELL_RECIPIENT_CAP],
  emergency: [FAILSAFE_COCOON_CHANCE],
  swarm: [[0, ...Array.from({ length: TIER2_MAX_LEVEL }, (_, i) => tier2Value(i + 1, .06, .12))]],
  inertial: [MOMENTUM_PLATING_PER_SPEED, MOMENTUM_PLATING_CAP],
  kinetic: [IMPACT_DYNAMO_THRESHOLD, IMPACT_DYNAMO_SPEED, IMPACT_DYNAMO_DURATION],
  phaseSkip: [PHASE_CURL_CHANCE, PHASE_CURL_DISTANCE],
  reconstruction: [REGROWTH_RESTORE],
  biomass: [BIOMASS_POOL_SHARE],
  homeostasis: [HIVE_EQUILIBRIUM_CADENCE],
  echo: [ECHO_RESERVE_RELIEF],
  battery: [STRAIN_BATTERY_SHOTS],
  recovery: [EXCESS_RECLAMATION_CAP],
  painTolerance: [PAIN_TOLERANCE_CAP],
  expandedField: [KILLZONE_APERTURE],
  adrenaline: [ADRENALINE_SURGE_SPEED, ADRENALINE_SURGE_DURATION],
  salvo: [SATURATION_BURST_MULTIPLIER],
  phaseShield: [PHASE_SHIFT_MISS, PHASE_SHIFT_DURATION]
});
export const ENTROPY_VECTOR_ODDS = Object.freeze([[3, .502], [4, .246], [5, .124], [6, .062], [7, .031], [8, .016], [9, .011], [10, .008]]);

export const UPGRADE_GROUPS = Object.freeze([
  { title: 'Offense', branch: 'tower', nodes: [['damage', 'Ordnance'], ['attackSpeed', 'Cadence'], ['crit', 'Precision']] },
  { title: 'Mutation', branch: 'mutation', nodes: [['armor', 'Carapace'], ['speed', 'Kinesis'], ['maxHp', 'Vital Mass']] },
  { title: 'Utility', branch: 'tower', nodes: [['interest', 'Reserves'], ['overdrive', 'Surge Core'], ['rewardFloor', 'Control Nexus']] }
]);
const botRoots = (branch, node, count) => Array.from({ length: count }, () => ['r', branch, node]);
const botTiers = (root, choice, count = TIER2_MAX_LEVEL) => Array.from({ length: count }, () => ['t', root, choice]);
const botUltimate = (root, choice) => ['u', root, choice];
export const BOT_PROFILES = Object.freeze({
  balanced: Object.freeze({ label:'Balanced', plan:Object.freeze([
    ...botRoots('tower','damage',1), ...botRoots('tower','attackSpeed',2),
    ...botRoots('tower','damage',2), ...botRoots('tower','attackSpeed',1), ...botTiers('damage','reaper'), ...botTiers('attackSpeed','burn'),
    ...botRoots('tower','damage',2), ...botRoots('tower','attackSpeed',2), botUltimate('damage','cullingEdict'),
    ...botRoots('mutation','maxHp',1), ...botRoots('tower','rewardFloor',2), ...botTiers('rewardFloor','expandedField',1),
    ...botRoots('mutation','maxHp',1), ...botTiers('maxHp','biomass'), botUltimate('maxHp','scavengerInstinct'),
    ...botRoots('tower','overdrive',2), ...botTiers('overdrive','salvo'), ...botTiers('rewardFloor','expandedField',2),
    ...botRoots('mutation','armor',2), ...botTiers('armor','swarm')
  ]) }),
  aggressive: Object.freeze({ label:'Aggressive', plan:Object.freeze([
    ...botRoots('tower','damage',2), ...botRoots('tower','crit',1), ...botRoots('tower','damage',1), ...botRoots('tower','crit',2),
    ...botTiers('damage','multishot'), ...botTiers('crit','critChance'),
    ...botRoots('tower','damage',2), ...botRoots('tower','crit',2), botUltimate('damage','vectorReversal'),
    ...botRoots('mutation','speed',2), ...botRoots('mutation','maxHp',1), ...botTiers('speed','phaseSkip'),
    ...botRoots('tower','overdrive',2), ...botTiers('overdrive','adrenaline',1), botUltimate('speed','fractalBrood'),
    ...botRoots('mutation','maxHp',2), ...botTiers('maxHp','reconstruction'), ...botTiers('overdrive','adrenaline',2)
  ]) }),
  economy: Object.freeze({ label:'Fortified', plan:Object.freeze([
    ...botRoots('tower','damage',1), ...botRoots('tower','attackSpeed',2), ...botRoots('tower','damage',2), ...botRoots('tower','attackSpeed',1),
    ...botTiers('damage','reaper'), ...botTiers('attackSpeed','rhythm'), ...botRoots('tower','damage',2),
    ...botRoots('tower','attackSpeed',2), botUltimate('damage','cullingEdict'),
    ...botRoots('tower','rewardFloor',2), ...botTiers('rewardFloor','expandedField'), ...botRoots('tower','interest',2),
    ...botTiers('interest','echo'), botUltimate('interest','avariceEngine'), ...botRoots('mutation','maxHp',2), ...botTiers('maxHp','biomass'),
    ...botRoots('tower','interest',3), ...botRoots('tower','rewardFloor',3)
  ]) }),
  mutation: Object.freeze({ label:'Mutation-heavy', plan:Object.freeze([
    ...botRoots('tower','damage',2), ...botRoots('tower','attackSpeed',1), ...botRoots('tower','attackSpeed',2), ...botRoots('tower','damage',1),
    ...botTiers('damage','cryo'), ...botTiers('attackSpeed','burn'), ...botRoots('tower','damage',1),
    ...botRoots('tower','attackSpeed',2), ...botRoots('tower','damage',1), botUltimate('damage','bioTarHalo'),
    ...botRoots('mutation','maxHp',1), ...botRoots('mutation','armor',2), ...botTiers('armor','swarm'),
    ...botRoots('mutation','maxHp',1), botUltimate('armor','broodFracture'), ...botTiers('maxHp','biomass'),
    ...botRoots('tower','overdrive',2), ...botTiers('overdrive','phaseShield'), ...botRoots('tower','rewardFloor',2), ...botTiers('rewardFloor','expandedField')
  ]) })
});
export function visualLaneForCreep(id) { return id % 3 - 1; }
const emptyTier = () => Object.fromEntries(Object.entries(TIER2_FAMILIES).map(([root, choices]) => [root, Object.fromEntries(choices.map((choice) => [choice.id, 0]))]));
const emptyTier3 = () => Object.fromEntries(Object.entries(TIER3_FAMILIES).map(([root, choices]) => [root, Object.fromEntries(choices.map((choice) => [choice.id, 0]))]));
const lvl = (p, root, choice) => p.tier2[root]?.[choice] ?? 0;
const ult = (p, root, choice) => p.tier3[root]?.[choice] ?? 0;
const rootLvl = (p, root) => root in p.tower ? p.tower[root] : p.mutations[root];
const tier1Purchases = (p) => OFFENSE_ROOTS.reduce((total, root) => total + p.tower[root], 0);
const tier2Purchases = (p) => OFFENSE_ROOTS.reduce((total, root) => total + Object.values(p.tier2[root]).reduce((sum, rank) => sum + rank, 0), 0);
const tier3Purchases = (p) => OFFENSE_ROOTS.filter((root) => Object.values(p.tier3[root]).some(Boolean)).length;
const hasUltimate = (p, id) => Object.values(p.tier3).some((choices) => choices[id] > 0);
const overclockDamageMultiplier = (p) => hasUltimate(p, 'overclockProtocol') ? OVERCLOCK_ROUND_DAMAGE : 1;
const upgradeGroupByRoot = new Map(UPGRADE_GROUPS.flatMap(group => group.nodes.map(([root]) => [root, group])));
export function isTier1FamilyLocked(player, root) {
  const group = upgradeGroupByRoot.get(root);
  return group !== undefined && rootLvl(player, root) === 0 &&
    group.nodes.filter(([id]) => rootLvl(player, id) > 0).length >= TIER1_FAMILY_LIMIT;
}
export function upgradeTierUsage(player, group) {
  const roots = group.nodes.map(([root]) => root);
  return [
    roots.reduce((total, root) => total + rootLvl(player, root), 0),
    roots.reduce((total, root) => total + Object.values(player.tier2[root]).filter(Boolean).length, 0),
    roots.filter(root => Object.values(player.tier3[root]).some(Boolean)).length
  ];
}
function strongestCompanion(player, root) {
  return upgradeGroupByRoot.get(root).nodes.map(([id]) => id)
    .filter(id => id !== root && rootLvl(player, id) > 0)
    .sort((a, b) => rootLvl(player, b) - rootLvl(player, a) ||
      (player.familyFirstAt[a] ?? Infinity) - (player.familyFirstAt[b] ?? Infinity))[0] ?? null;
}
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const formationRoll = (random, chance, slots) => random.next() < 1 - Math.pow(1 - chance, 1 / slots);

export class LiveMatch {
  constructor(seed = 20260825, balanceConfig = {}) {
    this.balanceConfig = { hpGrowthFromWave11:5,killFluxMultiplier:1,interestRateMultiplier:1,interestBase:.0025,interestCap:.008,interestCurvePower:1,tier1PriceMultiplier:1,tier2PriceMultiplier:1,tier1PriceStep:35,tier2PriceStep:65,botEnabled:true,botProfile:'balanced',soloProgression:false, ...balanceConfig };
    this.random = new SeededRandom(seed); this.seed = seed; this.time = 0; this.nextSpawnIndex = 0; this.waveSpawns = { human:Array(MAX_WAVES+1).fill(0),bot:Array(MAX_WAVES+1).fill(0) }; this.waveStarts = { human:Array(MAX_WAVES+1).fill(null),bot:Array(MAX_WAVES+1).fill(null) }; this.morphology = { human:{},bot:{} }; this.nextPhaseAt = 3; this.botProfile = BOT_PROFILES[this.balanceConfig.botProfile] ? this.balanceConfig.botProfile : 'balanced'; this.botIndex = { flux:0, point:0 };
    this.botPlans = { flux:[], point:[] };
    for (const command of BOT_PROFILES[this.botProfile].plan) {
      const [kind, a, b] = command;
      this.botPlans[upgradeCurrency(kind === 'r' ? b : a)].push(command);
    }
    this.nextBotAt = 0;
    this.result = null; this.message = 'Ready. Start the match.'; this.critFloats = []; this.dischargeArcs = []; this.players = { human: this.#player('human'), bot: this.#player('bot') }; this.mega = { human: false, bot: false };
  }
  restart() { Object.assign(this, new LiveMatch(this.seed, this.balanceConfig)); }
  #player(id) { return { id, energy: RULES.startingEnergy, earnedEnergy: 0, interestEnergy: 0, upgradePoints: 1, upgradePointsEarned: 0, upgradeProgress: 0, reclaimUntil: -Infinity, killFluxRemainder:0, interestFluxRemainder:0, permanentSpent:0, familyFirstAt:{}, focus:0,cascades:0, thermalFields:[], biomassCaches:[], breachScars:[],  pendingMeteors:[], tower: { damage:0,attackSpeed:0,crit:0,interest:0,rewardFloor:0,overdrive:0 }, mutations: { armor:0,speed:0,maxHp:0 }, tier2: emptyTier(), tier3: emptyTier3(), projectiles: [], activeTargetId: null, trackedTargetIds: { main: null, conjunction: null }, priorityMode:'default', manualStandby:false, nextReadyAt:0,nextConjunctionReadyAt:0,nextInterestAt:6,lastOverdriveAt:-Infinity,activeUsedAt:{adrenaline:-Infinity,salvo:-Infinity,phaseShield:-Infinity},ultimateUsedAt:{signalCorruption:-Infinity,nullifyingPurge:-Infinity,orbitalBreach:-Infinity,conjunctionSpheres:-Infinity},requiemReadyAt:-Infinity,chrysalisReadyAt:-Infinity,rhythmStacks:0,rhythmLast:-Infinity,killed:0,shots:0,purchaseLog:[],bioforgeContracts:{},wave60Started:false,wave60ClearedAt:null,tempoCharge:false,tempoQueued:null,tempoLastClearWave:0, creeps: [] }; }
  step(elapsed) {
    if (this.result) return; const delta = Math.max(0, Math.min(.1, elapsed)); if (!delta) return; this.time += delta;
    // DEC/CASE W60 precedence: impacts/deaths before motion, checkpoints and overload.
    for (const p of Object.values(this.players)) this.#damageDue(p); this.#cleanup(); if (this.#w60()) return;
    this.#move(delta); while (this.nextPhaseAt <= this.time + EPS) { this.#phase(); this.nextPhaseAt += 3; }
    this.#spawnDue(); this.#resolveTempo(); this.#spawnDue();
    for (const p of Object.values(this.players)) { while (p.nextInterestAt <= this.time + EPS) { this.#incomeTick(p); p.nextInterestAt += 6; } this.#homeostasis(p); this.#fire(p); }
    this.#bot(); this.critFloats = this.critFloats.filter((x) => x.expiresAt > this.time); this.dischargeArcs = this.dischargeArcs.filter((arc) => arc.expiresAt > this.time); this.#terminal();
  }
  #waveStart(id,wave){return this.waveStarts[id][wave]??(wave-1)*RULES.waveSeconds;}
  #spawnDue(){for(const id of Object.keys(this.players)){for(let wave=1;wave<=MAX_WAVES;wave++){const start=this.#waveStart(id,wave);if(start>this.time+EPS)continue;const due=Math.min(RULES.creepsPerWave,Math.floor((this.time-start)/SPAWN_INTERVAL+EPS)+1);while(this.waveSpawns[id][wave]<due){const at=this.waveSpawns[id][wave]++;this.#spawn(id,wave,at);}}}this.nextSpawnIndex=Math.max(...Object.values(this.waveSpawns).map((waves)=>waves.reduce((sum,count)=>sum+count,0)));}
  #morphologyFor(id,wave){const existing=this.morphology[id][wave];if(existing)return existing;const source=this.#other(id),plan=Array(RULES.creepsPerWave).fill(null),abomination=hasUltimate(source,'aberrantGenesis'),swarm=lvl(source,'armor','swarm'),fission=hasUltimate(source,'fractalBrood'),signals=Array.from({length:RULES.creepsPerWave},()=>({abomination:abomination&&formationRoll(this.random,.04,10),chimera:swarm>0&&formationRoll(this.random,tier2Value(swarm,.06,.12),4),fission:fission&&this.random.next()<.12}));let cursor=0;while(cursor<RULES.creepsPerWave){const abomWindow=signals.slice(cursor,cursor+10);const chimeraWindow=signals.slice(cursor,cursor+4);if(abomination&&abomWindow.length===10&&abomWindow.some((signal)=>signal.abomination)){plan[cursor]={kind:'abomination',slots:10,parts:[{form:'abomination',hpRatio:10,speed:0.85,weight:10,reward:10,armorBonus:3,regen:.0075}]};for(let i=1;i<10;i++)plan[cursor+i]={skip:true};cursor+=10;continue;}if(swarm>0&&chimeraWindow.length===4&&chimeraWindow.some((signal)=>signal.chimera)){plan[cursor]={kind:'chimera',slots:4,parts:[{form:'chimera',hpRatio:4.4,speed:1,weight:4,reward:4}]};for(let i=1;i<4;i++)plan[cursor+i]={skip:true};cursor+=4;continue;}const signal=signals[cursor];if(signal.fission){const triple=this.random.next()>=.7,amount=triple?3:2;plan[cursor]={kind:triple?'fragment':'shard',slots:1,parts:Array.from({length:amount},()=>({form:triple?'fragment':'shard',hpRatio:1/amount,speed:triple?1.65:1.4,weight:1/amount,reward:1/amount,noMorph:true}))};}else plan[cursor]={kind:'ordinary',slots:1,parts:[{form:'kethra',hpRatio:1,speed:1,weight:1,reward:1}]};cursor++;}this.morphology[id][wave]=plan;return plan;}
  #spawn(id,wave,at) { const defender=this.players[id],source=this.#other(id),descriptor=this.#morphologyFor(id,wave)[at];if(!descriptor||descriptor.skip)return;const contracts=source.bioforgeContracts[wave]??{};if(at===0){if(contracts.chimera)this.#spawnPart(defender,source,wave,at,{form:'contract-chimera',hpRatio:4.4,speed:1,weight:0,reward:0,noReward:true,contract:'chimera'},contracts,90);if(contracts.abomination)this.#spawnPart(defender,source,wave,at,{form:'contract-abomination',hpRatio:10,speed:.85,weight:0,reward:0,noReward:true,armorBonus:3,regen:.0075,contract:'abomination'},contracts,91);}for(let index=0;index<descriptor.parts.length;index++)this.#spawnPart(defender,source,wave,at,descriptor.parts[index],contracts,index);if(wave===60)defender.wave60Started=true;}
  #spawnPart(defender,source,wave,at,part,contracts,index){const boss=bossIncursionForWave(wave),authored=wave<=10?authoredCreepHp(wave,10):authoredCreepHp(10,10)+this.balanceConfig.hpGrowthFromWave11*(wave-10),baseHp=authored*(1+rankedValue(source.mutations.maxHp,SIDE_ROOT_RANK_STATS.maxHp)),contractHp=contracts.hp?1.2:1,maxHp=baseHp*contractHp*part.hpRatio*(1+(boss?.hp??0)),nativeBaseSpeed=(1+rankedValue(source.mutations.speed,SIDE_ROOT_RANK_STATS.speed))/60*part.speed,baseSpeed=nativeBaseSpeed*(contracts.speed?1.15:1)*(1+(boss?.speed??0)),baseArmor=rankedValue(source.mutations.armor,SIDE_ROOT_RANK_STATS.armor),identityArmor=part.armorBonus??0,bossArmor=boss?.armor??0,id=(wave-1)*1000+at*20+index+1;defender.creeps.push({id,hp:maxHp,maxHp,baseMaxHp:baseHp*part.hpRatio,progress:0,baseSpeed,nativeBaseSpeed,completedLaps:0,wave,weight:part.weight,reward:part.reward,boss:boss?.id??null,form:part.form,noReward:!!part.noReward,contract:part.contract??null,contractSiege:0,traits:{armor:baseArmor+(contracts.armor?2:0)+identityArmor+bossArmor,baseArmor,identityArmor,armorBonus:(contracts.armor?2:0)+identityArmor+bossArmor,armorNet:lvl(source,'armor','armorNet'),burden:hasUltimate(source,'burdenMatrix'),emergency:lvl(source,'armor','emergency'),chrysalis:hasUltimate(source,'chrysalisRebirth'),brood:hasUltimate(source,'broodFracture'),inertial:lvl(source,'speed','inertial'),inertiaBuffer:hasUltimate(source,'inertiaBuffer'),kinetic:lvl(source,'speed','kinetic'),pressureDrive:hasUltimate(source,'pressureDrive'),phaseSkip:lvl(source,'speed','phaseSkip'),reconstruction:lvl(source,'maxHp','reconstruction'),apex:hasUltimate(source,'apexAscension'),biomass:lvl(source,'maxHp','biomass'),scavenger:hasUltimate(source,'scavengerInstinct'),homeostasis:lvl(source,'maxHp','homeostasis'),regen:part.regen??0},slowUntil:-Infinity,slow:0,kineticUntil:-Infinity,kinetic:0,kineticStored:0,phaseUntil:-Infinity,phaseMiss:0,adrenalineUntil:-Infinity,adrenaline:0,driveStacks:0,driveUntil:-Infinity,arcStopUntil:-Infinity,arcRecoverUntil:-Infinity,arcProtectedUntil:-Infinity,inertiaPeak:0,inertiaPeakUntil:-Infinity,chrysalisUntil:-Infinity,chrysalisStart:-Infinity,chrysalisFromHp:0,apexStages:0,imprintUntil:-Infinity,imprintArmor:0,imprintSpeed:0,emergencyUsed:false,failsafeDeprioritized:false,safeToken:false,safeUntil:-Infinity,burn:null});}
  #resolveTempo(){for(const p of Object.values(this.players)){const queued=p.tempoQueued;if(!queued||this.waveSpawns[queued.target][queued.wave]>0)continue;if(this.waveSpawns[queued.target][queued.wave-1]<RULES.creepsPerWave)continue;this.waveStarts[queued.target][queued.wave]=this.time;p.tempoQueued=null;if(p.id==='human')this.#set(`Tempo Charge released: Bot Incursion ${queued.wave} is incoming early.`);}}
  #speed(c) { if(c.chrysalisUntil>this.time)return 0;const drive=c.driveUntil>this.time?c.driveStacks*.025:0,imprint=c.imprintUntil>this.time?c.imprintSpeed:0,raw=c.baseSpeed*(c.slowUntil>this.time?1-c.slow:1)*(c.kineticUntil>this.time?1+c.kinetic:1)*(c.adrenalineUntil>this.time?1+c.adrenaline:1)*(1+drive+imprint);if(c.arcStopUntil>this.time)return 0;if(c.arcRecoverUntil>this.time)return raw*clamp((this.time-c.arcStopUntil)/1.35,0,1);return raw; }
  #move(d) { for (const p of Object.values(this.players)){p.breachScars=p.breachScars.filter((scar)=>scar.end>this.time);for (const c of p.creeps) { if(c.hp<=0)continue;this.#scar(p,c);if(c.imprintUntil<=this.time&&c.imprintHpBonus){const ratio=c.hp/c.maxHp;c.maxHp-=c.imprintHpBonus;c.hp=c.maxHp*ratio;c.imprintHpBonus=0;}if(c.chrysalisUntil>this.time){const progress=clamp((this.time-c.chrysalisStart)/4,0,1);c.hp=Math.max(c.hp,c.chrysalisFromHp+(c.maxHp*.4-c.chrysalisFromHp)*progress);continue;}const nexusSlow=this.#sector(p,c.progress)?rankedValue(p.tower.rewardFloor,SIDE_ROOT_RANK_STATS.rewardFloor):0,n=c.progress+this.#speed(c)*(1-nexusSlow)*d,laps=Math.floor(n+EPS),nextProgress=n-laps;if(c.failsafeDeprioritized&&!this.#sector(p,nextProgress))c.failsafeDeprioritized=false;c.progress=nextProgress;if(laps){for(let lap=0;lap<laps;lap++)this.#lap(p,c);c.completedLaps+=laps;c.emergencyUsed=false;} } }}
  #scar(defender,c){for(const scar of defender.breachScars){if(!scar.remote||Math.abs(c.progress-scar.progress)>.04)continue;const caster=this.players[scar.casterId],source=this.#other(defender.id);if(caster.id!==source.id)continue;if(c.imprintUntil<=this.time){const ratio=c.hp/c.maxHp,armor=c.traits.baseArmor*.05,speed=rankedValue(source.mutations.speed,SIDE_ROOT_RANK_STATS.speed),hp=rankedValue(source.mutations.maxHp,SIDE_ROOT_RANK_STATS.maxHp);c.imprintArmor=armor;c.imprintSpeed=speed;if(hp){c.imprintHpBonus=c.maxHp*hp;c.maxHp+=c.imprintHpBonus;c.hp=c.maxHp*ratio;}}c.imprintUntil=this.time+5;}}
  #lap(defender,c){if(c.contract){c.contractSiege=Math.min(c.contract==='abomination'?10:4,c.contractSiege+2);}if(c.traits.apex&&c.apexStages<5){c.apexStages++;const before=c.maxHp;c.maxHp*=1.1;c.hp+=before*.1;const companion=strongestCompanion(this.#other(defender.id),'maxHp');if(companion==='armor'){c.traits.armor+=.6;c.traits.armorBonus+=.6;}if(companion==='speed'){c.baseSpeed*=1.075;}}if(c.traits.reconstruction)c.hp=Math.min(c.maxHp,c.hp+c.maxHp*rankedValue(c.traits.reconstruction,REGROWTH_RESTORE));}
  #phase() { for(const p of Object.values(this.players))for(const c of p.creeps){const l=c.traits.phaseSkip;if(!l||c.hp<=0||this.random.next()>=rankedValue(l,PHASE_CURL_CHANCE))continue;const n=c.progress+rankedValue(l,PHASE_CURL_DISTANCE),laps=Math.floor(n+EPS);c.progress=n-laps;if(laps){c.completedLaps+=laps;c.emergencyUsed=false;}} }
  #interestRate() {
    const config = this.balanceConfig;
    return interestRate(0, config.interestBase, config.interestCap, config.interestCurvePower) * config.interestRateMultiplier;
  }
  #credit(p, amount, source = 'kill') {
    const remainder = source + 'FluxRemainder';
    p[remainder] += amount;
    const pay = Math.floor(p[remainder] + EPS);
    p[remainder] = Math.max(0, p[remainder] - pay);
    p.energy += pay;
    p.earnedEnergy += pay;
    if (source === 'interest') p.interestEnergy += pay;
  }
  #incomeTick(p) {
    this.#credit(p, Math.min(p.energy, INTEREST_BALANCE_LIMIT) * this.#interestRate(), 'interest');
    const battery = lvl(p, 'interest', 'battery');
    if (!battery || this.#load(p) < this.#overloadCap(p) * .7) return;
    const targets = this.#targets(p);
    for (let i = 0; i < Math.min(targets.length, rankedValue(battery, STRAIN_BATTERY_SHOTS)); i++) {
      this.#shot(p, targets[i], { battery:true });
    }
  }
  #awardUpgradeProgress(p, c) {
    if (c.noReward) return;
    p.upgradeProgress += c.weight * (c.boss ? 1.5 : 1);
    let target = upgradePointTarget(p.upgradePointsEarned);
    while (p.upgradeProgress + EPS >= target) {
      p.upgradeProgress = Math.max(0, p.upgradeProgress - target);
      p.upgradePoints++;
      p.upgradePointsEarned++;
      target = upgradePointTarget(p.upgradePointsEarned);
    }
  }
  #homeostasis(p) { const cs=p.creeps.filter((c)=>c.hp>0&&this.#sector(p,c.progress)&&c.traits.homeostasis);const l=Math.max(0,...cs.map((c)=>c.traits.homeostasis));if(!l||Math.abs(this.time%rankedValue(l,HIVE_EQUILIBRIUM_CADENCE))>.06)return;const hp=cs.reduce((n,c)=>n+c.hp,0),max=cs.reduce((n,c)=>n+c.maxHp,0);for(const c of cs)c.hp=c.maxHp*(max?hp/max:0); }
  #damageDue(p) { this.#resolveMeteors(p);for(const c of p.creeps){if(c.traits.regen&&c.hp>0&&this.#sector(p,c.progress))c.hp=Math.min(c.maxHp,c.hp+c.maxHp*c.traits.regen*.1);if(c.burn&&c.hp>0)while(c.burn&&c.burn.at<=this.time+EPS){this.#packet(p,c,{damage:c.burn.damage,final:true,physical:false});if(--c.burn.left)c.burn.at+=.5;else c.burn=null;}} for(const field of p.thermalFields){while(field.next<=this.time+EPS&&field.end>field.next-EPS){for(const c of p.creeps)if(c.hp>0&&Math.abs(c.progress-field.progress)<=.03)this.#packet(p,c,{damage:field.damage,final:true,physical:false});field.next+=.1;}}p.thermalFields=p.thermalFields.filter((field)=>field.end>this.time+EPS);for(const cache of p.biomassCaches){for(const c of p.creeps.filter((c)=>c.hp>0&&c.hp<c.maxHp&&Math.abs(c.progress-cache.progress)<=.03)){const amount=Math.min(cache.reserve,c.maxHp*.004);c.hp+=amount;cache.reserve-=amount;if(cache.reserve<=EPS)break;}}p.biomassCaches=p.biomassCaches.filter((cache)=>cache.reserve>EPS&&cache.end>this.time);for(let i=p.projectiles.length-1;i>=0;i--){const q=p.projectiles[i];if(q.impactAt>this.time+EPS)continue;const c=p.creeps.find((x)=>x.id===q.targetId);if(c?.hp>0)this.#packet(p,c,q);p.projectiles.splice(i,1);} }
  #packet(defender,target,q) { if(target.hp<=0||target.chrysalisUntil>this.time||q.forceMiss)return {dead:false,overkill:0,miss:true};if(target.phaseUntil>this.time&&this.random.next()<target.phaseMiss)return {dead:false,overkill:0,miss:true};const before=target.hp;let damage=q.damage;if(!q.final){const carriers=target.traits.armorNet?defender.creeps.filter((c)=>c.id!==target.id&&c.hp>0&&this.#sector(defender,c.progress)&&(!target.traits.burden||c.hp/c.maxHp>=.25)):[],sheltered=target.traits.burden&&target.hp/target.maxHp<.25&&carriers.length>0;target.burdenBonus=sheltered?Math.min(.15,carriers.length*.03):0;const baseAfterArmor=q.damage*(1-target.traits.armor*.05),armor=this.#armor(target),afterArmor=q.damage*(1-armor),basePrevented=q.damage-baseAfterArmor;if(basePrevented&&target.traits.kinetic){const level=target.traits.kinetic;target.kineticStored+=basePrevented;const threshold=rankedValue(level,IMPACT_DYNAMO_THRESHOLD);if(target.kineticStored+EPS>=threshold){target.kineticStored-=threshold;target.kinetic=rankedValue(level,IMPACT_DYNAMO_SPEED);target.kineticUntil=this.time+rankedValue(level,IMPACT_DYNAMO_DURATION);}}damage=afterArmor;if(q.crit&&hasUltimate(defender,'funeralCircuit')&&strongestCompanion(defender,'attackSpeed')==='crit'&&damage>target.hp)damage*=1.5;const shellLevel=target.traits.armorNet,share=distributedShellShare(shellLevel);if(share&&carriers.length){const shared=damage*share,perCarrier=shared/carriers.length,cap=distributedShellRecipientCap(shellLevel);damage-=shared;for(const carrier of carriers){const absorbed=Math.min(perCarrier,carrier.maxHp*cap);if(absorbed>EPS)this.#packet(defender,carrier,{damage:absorbed,final:true,physical:false});}}if(target.safeToken&&target.safeUntil>this.time&&q.physical&&!q.final&&!q.routed&&damage>=target.hp){target.safeToken=false;const recipient=defender.creeps.filter((c)=>c.id!==target.id&&c.hp>0&&c.chrysalisUntil<=this.time).sort((a,b)=>b.hp/b.maxHp-a.hp/a.maxHp||a.id-b.id)[0];if(recipient){this.#packet(defender,recipient,{...q,routed:true});return {dead:false,overkill:0,miss:true};}}if(q.primary&&target.traits.emergency&&!target.emergencyUsed&&damage>=target.hp&&this.random.next()<failsafeCocoonChance(target.traits.emergency)){this.#effects(defender,target,q,damage);target.emergencyUsed=true;target.failsafeDeprioritized=true;target.hp=1;if(target.traits.chrysalis&&this.time>=defender.chrysalisReadyAt){defender.chrysalisReadyAt=this.time+20;target.chrysalisStart=this.time;target.chrysalisUntil=this.time+4;target.chrysalisFromHp=1;}return {dead:false,overkill:0};}if(q.physical&&target.traits.pressureDrive&&damage>0&&this.time>=(target.driveGainAt??-Infinity)){target.driveGainAt=this.time+.35;target.driveStacks=Math.min(10,target.driveStacks+1);target.driveUntil=this.time+2;}}
    target.hp-=damage;let dead=before>0&&target.hp<=0;if(!dead&&q.physical&&!q.final&&hasUltimate(defender,'cullingEdict')){const missing=Math.floor(Math.max(0,1-target.hp/target.maxHp)*10),chance=.001*(1+missing);if(this.random.next()<chance){target.hp=0;dead=true;}}const overkill=dead?Math.max(0,-target.hp):0;if(q.crit)this.critFloats.push({player:defender.id,targetId:target.id,progress:target.progress,startedAt:this.time,expiresAt:this.time+.65,rolledCritMultiplier:q.rolledCritMultiplier??null});if(q.splitExtra&&hasUltimate(defender,'vectorReversal')&&this.time>=(target.vectorUntil??-Infinity)){target.progress=Math.max(0,target.progress-.05);target.vectorUntil=this.time+4;}if(q.primary&&!q.final)this.#effects(defender,target,q,damage);if(q.crit&&hasUltimate(defender,'focusCascade')&&!q.cascade){defender.focus++;if(defender.focus>=20){defender.focus-=20;defender.cascades++;this.#cascade(defender);}}if(dead)this.#kill(defender,target,q,overkill);return {dead,overkill}; }
  #armor(c){const base=c.traits.armor*.05,l=c.traits.inertial;if(!l)return clamp(base+(c.burdenBonus??0)+(c.imprintUntil>this.time?c.imprintArmor:0),0,.9);const above=Math.max(0,this.#speed(c)/c.baseSpeed-1)*100,current=Math.min(momentumPlatingCap(l),above*momentumPlatingPerSpeed(l));if(c.traits.inertiaBuffer){if(current>c.inertiaPeak){c.inertiaPeak=current;c.inertiaPeakUntil=this.time+4;}else if(c.inertiaPeakUntil+1>this.time&&c.inertiaPeak>current){const stored=this.time<=c.inertiaPeakUntil?c.inertiaPeak:c.inertiaPeak*(1-(this.time-c.inertiaPeakUntil));return clamp(base+Math.max(current,stored)+(c.burdenBonus??0)+(c.imprintUntil>this.time?c.imprintArmor:0),0,.9);}}return clamp(base+current+(c.burdenBonus??0)+(c.imprintUntil>this.time?c.imprintArmor:0),0,.9);}
  #applySlow(c,slow,duration){if(c.slowUntil<=this.time||slow>=c.slow)c.slow=slow;c.slowUntil=Math.max(c.slowUntil,this.time+duration);}
  #stagger(c){if(this.time<c.arcProtectedUntil)return;c.arcProtectedUntil=this.time+2;c.arcStopUntil=this.time+.15;c.arcRecoverUntil=this.time+1.5;}
  #effects(p, c, q, final) {
    const bioTar = lvl(p, 'damage', 'cryo');
    if (bioTar) {
      if (hasUltimate(p, 'bioTarHalo') && q.physical) {
        this.#applySlow(c, .36, 2);
        for (const other of p.creeps) {
          if (other.id !== c.id && other.hp > 0 && Math.abs(other.progress - c.progress) <= .03) this.#applySlow(other, .24, 2);
        }
      } else this.#applySlow(c, rankedValue(bioTar, BIO_TAR_SLOW), rankedValue(bioTar, BIO_TAR_DURATION));
    }
    const burn = lvl(p, 'attackSpeed', 'burn');
    if (burn) c.burn = {
      damage:final * rankedValue(burn, THERMITE_TICK_DAMAGE),
      left:3 + (bioTar ? rankedValue(bioTar, BIO_TAR_THERMITE_TICKS) : 0),
      at:c.burn?.at ?? this.time + .5
    };
    if (q.arc) this.#stagger(c);
    const discharge = lvl(p, 'crit', 'staticCharge');
    if (q.crit && discharge && q.static !== false) this.#discharge(p, c, q, discharge);
  }
  #discharge(p, origin, shot, rank) {
    const stagger = hasUltimate(p, 'arcStagger');
    if (stagger) this.#stagger(origin);
    const range = staticDischargeRange(rank);
    const seen = new Set([origin.id]);
    const path = [{id:origin.id, progress:origin.progress}];
    let from = origin;
    let damage = shot.damage / (shot.critMultiplier ?? shot.rolledCritMultiplier ?? 2) * staticDischargeDamage(rank);
    for (let hop = 0; hop < rankedValue(rank, STATIC_DISCHARGE_HOPS); hop++) {
      const next = p.creeps.filter(c => c.hp > 0 && c.chrysalisUntil <= this.time && !seen.has(c.id) && Math.abs(c.progress - from.progress) <= range)
        .sort((a, b) => Math.abs(a.progress - from.progress) - Math.abs(b.progress - from.progress) || a.id - b.id)[0];
      if (!next) break;
      seen.add(next.id);
      path.push({id:next.id, progress:next.progress});
      this.#packet(p, next, {damage, primary:true, physical:false, arc:stagger});
      from = next;
      damage *= STATIC_DISCHARGE_FALLOFF;
    }
    if (path.length > 1) this.dischargeArcs.push({ player:p.id, path, startedAt:this.time, expiresAt:this.time + .24 });
  }
  #kill(p,c,q,overkill){if(q.physical&&!q.final&&c.burn&&hasUltimate(p,'thermalRupture')){const damage=this.#baseRound(p)*.75;for(const other of p.creeps)if(other.id!==c.id&&other.hp>0&&Math.abs(other.progress-c.progress)<=.03)this.#packet(p,other,{damage,final:true,physical:false});const fieldDamage=this.#baseRound(p)*.02,existing=p.thermalFields.find((field)=>Math.abs(field.progress-c.progress)<=.03);if(existing){existing.damage=Math.max(existing.damage,fieldDamage);existing.end=Math.max(existing.end,this.time+3);}else p.thermalFields.push({progress:c.progress,damage:fieldDamage,next:this.time+.1,end:this.time+3});}const reclaim=lvl(p,'interest','recovery');if(reclaim&&overkill>=30)p.reclaimUntil=this.time+(hasUltimate(p,'capitalPunishment')?12:8);if(c.form==='chimera'&&c.traits.brood)this.#brood(p,c);const req=lvl(p,'attackSpeed','requiem');if(q.physical&&!q.final&&!q.noRequiem&&req&&overkill&&this.time+EPS>=p.requiemReadyAt){p.requiemReadyAt=this.time+2;let d=overkill*rankedValue(req,REQUIEM_TRANSFER),seen=new Set([c.id]),limit=hasUltimate(p,'funeralCircuit')&&strongestCompanion(p,'attackSpeed')==='crit'?3:req===TIER2_MAX_LEVEL?2:1;for(let i=0;i<limit&&d>0;i++){const next=this.#targets(p).find((x)=>!seen.has(x.id));if(!next)break;seen.add(next.id);const result=this.#packet(p,next,{damage:d,final:true,physical:false,noRequiem:true});if(!result.dead||i===limit-1)break;d=result.overkill;}}}
  #brood(defender,c){const source=this.#other(defender.id),before=defender.creeps.length;for(let i=0;i<4;i++)this.#spawnPart(defender,source,c.wave,19,{form:'brood',hpRatio:1,speed:1,weight:1,reward:0,noReward:true}, {},120+i);for(const child of defender.creeps.slice(before)){child.progress=c.progress;child.completedLaps=c.completedLaps;}}
  #cleanup(){for(const p of Object.values(this.players)){for(let i=p.creeps.length-1;i>=0;i--){const c=p.creeps[i];if(c.hp>0)continue;const reward=c.noReward?0:killFluxForCreep(c.wave,c.completedLaps)*c.reward*this.balanceConfig.killFluxMultiplier;this.#credit(p,reward);this.#awardUpgradeProgress(p,c);p.killed+=c.weight;if(p.activeTargetId===c.id)p.activeTargetId=null;const b=c.traits.biomass,targets=b?p.creeps.filter((x)=>x.id!==c.id&&x.hp>0&&this.#sector(p,x.progress)):[];if(targets.length){let pool=c.maxHp*rankedValue(b,BIOMASS_POOL_SHARE);const injured=targets.filter((x)=>x.hp<x.maxHp);const recipients=injured.length?injured:targets;for(const target of recipients){const amount=Math.min(pool/recipients.length,target.maxHp-target.hp);target.hp+=amount;pool-=amount;}if(c.traits.scavenger&&pool>EPS)p.biomassCaches.push({progress:c.progress,reserve:pool,end:this.time+4});}p.creeps.splice(i,1);}const clearedWave=this.waveSpawns[p.id].reduce((latest,count,wave)=>count===RULES.creepsPerWave?wave:latest,0);if(!p.creeps.length&&clearedWave>p.tempoLastClearWave){p.tempoLastClearWave=clearedWave;if(!p.tempoCharge&&!p.tempoQueued){p.tempoCharge=true;if(p.id==='human')this.#set('Tempo Charge acquired: your field is clear.');}}}}
  #fire(p){const od=this.#overdrive(p),rate=this.#rate(p,od),fireZone=(zone)=>{const target=this.#choose(p,zone);if(!target)return false;const targets=od.count>1?this.#targets(p,zone).filter((c)=>c.id!==target.id).slice(0,od.count-1).concat(target):[target];for(const c of targets)this.#shot(p,c,{overdrive:od.count>1});return true;};if(p.nextReadyAt<=this.time+EPS&&fireZone('main'))p.nextReadyAt=this.time+1/rate;if(p.conjunctionUntil>this.time&&p.nextConjunctionReadyAt<=this.time+EPS&&fireZone('conjunction'))p.nextConjunctionReadyAt=this.time+1/rate;}
  #universalDamage(p){return OFFENSE_DAMAGE_PER_RANK * (tier1Purchases(p)+tier2Purchases(p)+tier3Purchases(p));}
  #roundRange(p){return damageRange(p.tower.damage, this.#universalDamage(p));}
  #baseRound(p){let [min,max]=this.#roundRange(p);if(p.disturbance?.end>this.time&&p.disturbance.type==='damage'){min=0;max=Math.floor(max/2);}return this.random.integer(min,max)*this.#directMultiplier(p);}
  #directMultiplier(p){return hasUltimate(p,'redlineProtocol')?1+Math.max(0,this.#load(p)-80)*.01:1;}
  #criticalMultiplier(p) {
    if (hasUltimate(p, 'entropyVector')) {
      const roll = this.random.next();
      let edge = 0;
      for (const [multiplier, chance] of ENTROPY_VECTOR_ODDS) {
        edge += chance;
        if (roll < edge) return multiplier;
      }
      return 10;
    }
    return terminalVectorMultiplier(lvl(p, 'crit', 'critMultiplier')) || 2;
  }
  #shot(p,target,opt={}){const reaper=lvl(p,'damage','reaper'),steps=Math.min(9,Math.floor(Math.max(0,1-target.hp/target.maxHp)*10)),boost=reaper?1+steps*tier2Value(reaper,.03,.05):1,deadeye=lvl(p,'crit','critChance');let virtualPrecision=0;if(hasUltimate(p,'funeralCircuit')&&strongestCompanion(p,'attackSpeed')==='crit')virtualPrecision=.3;const chance=tierValue(p.tower.crit,0,.3,TIER1_MAX_LEVEL)+virtualPrecision+deadeyeChance(deadeye),crit=!opt.noCrit&&(opt.forceCrit||this.random.next()<chance),mult=crit?this.#criticalMultiplier(p):1,damage=opt.precomputedDamage??this.#baseRound(p)*boost*overclockDamageMultiplier(p)*(opt.multiplier??1)*mult,forceMiss=p.disturbance?.end>this.time&&p.disturbance.type==='crit'&&this.random.next()<.5;const rolledCritMultiplier=crit&&opt.precomputedDamage==null&&hasUltimate(p,'entropyVector')?mult:null;p.projectiles.push({targetId:target.id,firedAt:this.time,impactAt:this.time+.25,damage,crit,critMultiplier:mult,rolledCritMultiplier,forceMiss,overdrive:!!opt.overdrive,physical:true,primary:true,static:opt.static,arc:!!opt.arc,final:false,source:opt.battery?'battery':'tower',splitExtra:!!opt.splitExtra,cascade:!!opt.cascade});p.shots++;if(!opt.noRhythm){const credit=hasUltimate(p,'overclockProtocol')?1/3:1;p.rhythmStacks=Math.min(20,this.#rhythmStacks(p)+credit);p.rhythmLast=this.time;}const m=lvl(p,'damage','multishot');if(!opt.noMulti&&m){let candidates=this.#targets(p).filter((c)=>c.id!==target.id);if(p.signalUntil>this.time&&candidates.length>1)candidates=candidates.filter((c)=>c.id!==p.lastSelectedTarget).concat(candidates.filter((c)=>c.id===p.lastSelectedTarget));const targets=hasUltimate(p,'vectorReversal')?candidates.sort((a,b)=>b.progress-a.progress||a.id-b.id):candidates;let fired=0;for(const proc of splitVolleyChances(m))if(this.random.next()<proc)this.#shot(p,targets[fired++]??target,{noMulti:true,overdrive:opt.overdrive,splitExtra:true});}}
  #cascade(p){const targets=this.#targets(p);if(!targets.length){p.focus=20;return;}const count=Math.min(5,targets.length),mult=this.#criticalMultiplier(p),virtual=Array.from({length:5-count},()=>this.#baseRound(p)).reduce((sum,value)=>sum+value,0);for(let i=0;i<count;i++){const raw=this.#baseRound(p),damage=i===0?(raw+mult*virtual)*mult:raw*mult;this.#shot(p,targets[i],{forceCrit:true,cascade:true,noMulti:true,noRhythm:true,precomputedDamage:damage});}}
  #rhythmStacks(p){return this.time-p.rhythmLast>2?0:p.rhythmStacks;}
  #rate(p,od){const rhythm=lvl(p,'attackSpeed','rhythm'),bonus=this.#rhythmStacks(p)*combatRhythmPerStack(rhythm),overclock=hasUltimate(p,'overclockProtocol')?3:1;let disturbed=1;if(p.disturbance?.end>this.time&&p.disturbance.type==='attackSpeed')disturbed=.5;return RULES.baseShotsPerSecond*(1+tierValue(p.tower.attackSpeed,0,.6,TIER1_MAX_LEVEL)+bonus)*od.speed*overclock*disturbed;}
  #canTarget(p,c,zone='main'){return c.hp>0&&c.chrysalisUntil<=this.time&&this.#sector(p,c.progress,zone);}
  #targets(p,zone='main'){return p.creeps.filter((c)=>this.#canTarget(p,c,zone)).sort((a,b)=>Math.abs(a.progress-.5)-Math.abs(b.progress-.5)||a.id-b.id);}
  #activeTarget(p,zone='main'){return p.creeps.find((c)=>c.id===p.activeTargetId&&this.#canTarget(p,c,zone));}
  #choose(p, zone = 'main') {
    let candidates = this.#targets(p, zone);
    if (!candidates.length) {
      p.trackedTargetIds[zone] = null;
      return null;
    }
    if (p.priorityMode !== 'manual') {
      const preferred = candidates.filter(creep => !creep.failsafeDeprioritized);
      if (preferred.length) candidates = preferred;
    }
    if (p.signalUntil > this.time && candidates.length > 1) {
      const alternate = candidates.find(creep => creep.id !== p.lastSelectedTarget) ?? candidates[0];
      p.trackedTargetIds[zone] = alternate.id;
      p.lastSelectedTarget = alternate.id;
      return alternate;
    }
    if (p.priorityMode === 'manual' && p.activeTargetId !== null) return this.#activeTarget(p, zone) ?? null;
    if (p.priorityMode === 'default' && lvl(p, 'attackSpeed', 'burn')) {
      const incoming = new Set(p.projectiles
        .filter(shot => shot.primary && !shot.final && !shot.forceMiss)
        .map(shot => shot.targetId));
      const unburned = candidates.filter(creep => !creep.burn && !incoming.has(creep.id));
      if (unburned.length) candidates = unburned;
    }

    const current = candidates.find(creep => creep.id === p.trackedTargetIds[zone]);
    if (current) {
      p.lastSelectedTarget = current.id;
      return current;
    }

    if (p.priorityMode === 'veteran') candidates.sort((a, b) => b.completedLaps - a.completedLaps || b.progress - a.progress || a.id - b.id);
    if (p.priorityMode === 'lowest') candidates.sort((a, b) => a.hp - b.hp || a.id - b.id);
    if (p.priorityMode === 'highest') candidates.sort((a, b) => b.hp - a.hp || a.id - b.id);
    const target = candidates[0];
    p.trackedTargetIds[zone] = target.id;
    p.lastSelectedTarget = target.id;
    return target;
  }
  #sector(p,x,zone='main'){if(zone==='conjunction'){const z=p.conjunctionZone;if(!z||p.conjunctionUntil<=this.time)return false;return x>=z.start-EPS&&x<=z.end+EPS;}const w=killzoneCoverage(p);return x>=.5-w/2-EPS&&x<=.5+w/2+EPS;}
  #combat(p){const od=this.#overdrive(p),criticalMultiplier=hasUltimate(p,'entropyVector')?'3–10×':this.#criticalMultiplier(p),deadeye=lvl(p,'crit','critChance'),criticalChance=tierValue(p.tower.crit,0,.3,TIER1_MAX_LEVEL)+deadeyeChance(deadeye),multiplier=this.#directMultiplier(p)*overclockDamageMultiplier(p),range=this.#roundRange(p).map((value)=>Math.round(value*multiplier));return{damage:range,attackRate:this.#rate(p,od),criticalChance,criticalMultiplier,rhythmStacks:this.#rhythmStacks(p),universalDamage:this.#universalDamage(p)*DAMAGE_OUTPUT_SCALE};}
  #overdrive(p){const e=this.time-p.lastOverdriveAt;return!p.tower.overdrive||e<0||e>=4?{count:1,speed:1}:{count:rankedValue(p.tower.overdrive,SIDE_ROOT_RANK_STATS.overdriveTargets),speed:rankedValue(p.tower.overdrive,SIDE_ROOT_RANK_STATS.overdriveSpeed)};}#other(id){return this.players[id==='human'?'bot':'human'];}
  buyFor(id,branch,node){if(!this.result&&this.players[id])this.#root(id,branch,node,false);}buyTier2For(id,root,choice){if(!this.result&&this.players[id])this.#tier(id,root,choice,false);}buyTier3For(id,root,choice){if(!this.result&&this.players[id])this.#tier3(id,root,choice,false);}buy(branch,node){this.buyFor('human',branch,node);}buyTier2(root,choice){this.buyTier2For('human',root,choice);}buyTier3(root,choice){this.buyTier3For('human',root,choice);}activateTempoCharge(){if(!this.result)this.#queueTempo('human',false);}setPriority(mode){const p=this.players.human;if(!hasUltimate(p,'commandOverride'))return this.#set('Command Override is locked.');if(!['default','veteran','lowest','highest','manual'].includes(mode))return; if(p.priorityMode!==mode)p.trackedTargetIds={main:null,conjunction:null};p.priorityMode=mode;p.manualStandby=mode==='manual';if(mode!=='manual')p.activeTargetId=null;this.#set(`Target priority: ${mode}.`);}setManualTarget(id){const p=this.players.human;if(p.priorityMode!=='manual'||!hasUltimate(p,'commandOverride'))return;const target=p.creeps.find((c)=>c.id===id&&c.hp>0);if(target){p.activeTargetId=id;this.#set('Manual target marked.');}}
  buyBioforgeContract(kind) {
    const p = this.players.human;
    const contract = Object.hasOwn(BIOFORGE_CONTRACTS, kind) ? BIOFORGE_CONTRACTS[kind] : null;
    if (this.result || !contract || !hasUltimate(p, 'bioforgeProgram')) return this.#set('Bioforge Program is locked.');
    const [label, price] = contract;
    const target = this.#other(p.id);
    const current = Math.floor(this.time / RULES.waveSeconds) + 1;
    const wave = this.waveSpawns[target.id][current] === 0 ? current : current + 1;
    if (wave > MAX_WAVES || p.upgradePoints < price) return this.#set('Bioforge contract unavailable.');
    const contracts = p.bioforgeContracts[wave] ??= {};
    if (contracts[kind]) return this.#set('That contract is already assigned to this Incursion.');
    contracts[kind] = true;
    this.#purchase(p, 'Bioforge ' + label, price, 'point');
    this.#set('Bioforge contract assigned to Incursion ' + wave + '.');
  }
  #tier1Cost(p) {
    const purchases = tier1Purchases(p);
    if (purchases < FREE_OFFENSE_RANKS) return 0;
    const base = 55 + (purchases - FREE_OFFENSE_RANKS) * this.balanceConfig.tier1PriceStep;
    return Math.round(base * this.balanceConfig.tier1PriceMultiplier);
  }
  #tier2Cost(p) {
    const base = 95 + tier2Purchases(p) * this.balanceConfig.tier2PriceStep;
    return Math.round(base * this.balanceConfig.tier2PriceMultiplier);
  }
  #root(id, branch, node, quiet) {
    const p = this.players[id];
    const tree = branch === 'tower' ? p.tower : branch === 'mutation' ? p.mutations : null;
    if (!tree || !Object.hasOwn(tree, node)) return false;
    const current = tree[node];
    if (current >= upgradeMaxRank(node, 1)) return this.#reject('This upgrade is at maximum.', quiet);
    if (isTier1FamilyLocked(p, node)) return this.#reject(TIER1_FAMILY_LOCK, quiet);
    if (upgradeTierUsage(p, upgradeGroupByRoot.get(node))[0] >= UPGRADE_TIER_LIMITS[0]) return this.#reject('Tier I rank budget spent.', quiet);
    if (!this.#spendOnUpgrade(p, node, 1, quiet, node + ' L' + (current + 1))) return false;
    tree[node]++;
    return true;
  }
  #tier(id, root, choice, quiet) {
    const p = this.players[id];
    const known = tier2Choice(root, choice);
    if (!known) return false;
    const requiredRank = tier2RequiredRank(root);
    if (rootLvl(p, root) < requiredRank) return this.#reject('Tier II requires rank ' + requiredRank + ' in its matching Tier I family.', quiet);
    const current = lvl(p, root, choice);
    if (current >= upgradeMaxRank(root, 2)) return this.#reject('This Tier II choice is at maximum.', quiet);
    if (!current && upgradeTierUsage(p, upgradeGroupByRoot.get(root))[1] >= UPGRADE_TIER_LIMITS[1]) return this.#reject('Two Tier II specializations are already committed in this family.', quiet);
    if (!this.#spendOnUpgrade(p, root, 2, quiet, known.label + ' L' + (current + 1))) return false;
    p.tier2[root][choice]++;
    return true;
  }
  #tier3(id, root, choice, quiet) {
    const p = this.players[id];
    const known = tier3Choice(root, choice);
    if (!known) return false;
    const specialization = TIER2_FAMILIES[root][TIER3_FAMILIES[root].indexOf(known)].id;
    if (lvl(p, root, specialization) !== upgradeMaxRank(root, 2)) return this.#reject('This Ultimate requires the full matching specialization.', quiet);
    if (upgradeTierUsage(p, upgradeGroupByRoot.get(root))[2] >= UPGRADE_TIER_LIMITS[2]) return this.#reject('One Ultimate is already committed in this branch.', quiet);
    if (!this.#spendOnUpgrade(p, root, 3, quiet, known.label)) return false;
    p.tier3[root][choice] = 1;
    return true;
  }
  #reject(message, quiet) {
    if (!quiet) this.#set(message);
    return false;
  }
  #spendOnUpgrade(p, root, tier, quiet, label) {
    const currency = upgradeCurrency(root);
    const price = currency === 'point' ? upgradePointCost(tier) : tier === 1 ? this.#tier1Cost(p) : tier === 2 ? this.#tier2Cost(p) : offenseUltimateCost(tier2Purchases(p));
    const balance = currency === 'point' ? p.upgradePoints : p.energy;
    const costLabel = price + (currency === 'flux' ? ' Flux' : price === 1 ? ' upgrade point' : ' upgrade points');
    if (balance < price) return this.#reject('Insufficient funds · ' + costLabel, quiet);
    this.#purchase(p, label, price, currency, root);
    if (!quiet) this.#set(label + ' · ' + costLabel);
    return true;
  }
  #purchase(p, label, cost, currency, family) {
    if (currency === 'point') p.upgradePoints -= cost;
    else {
      p.energy -= cost;
      p.permanentSpent += cost;
    }
    p.purchaseLog.push({ at:this.time, label, cost, currency });
    if (!family) return;
    p.familyFirstAt[family] ??= this.time;
  }
  #queueTempo(id,quiet){const p=this.players[id],target=this.#other(id),current=Math.floor(this.time/RULES.waveSeconds)+1;if(!p.tempoCharge||p.tempoQueued||current>=MAX_WAVES||this.waveSpawns[target.id][current]===0){if(!quiet)this.#set(!p.tempoCharge?'No Tempo Charge stored.':current>=MAX_WAVES?'No future Incursion remains.':'Tempo Charge cannot be queued yet.');return false;}p.tempoCharge=false;p.tempoQueued={target:target.id,wave:current+1};if(!quiet)this.#set(`Tempo Charge queued: Bot Incursion ${current+1} will launch after the current deployment.`);return true;}
  activateOverdrive(){const p=this.players.human;if(!p.tower.overdrive)return this.#set('Unlock Surge Core first.');if(this.time-p.lastOverdriveAt<120)return this.#set(`Surge Core will be ready in ${Math.ceil(120-(this.time-p.lastOverdriveAt))} s.`);p.lastOverdriveAt=this.time;this.#set(`Surge Core L${p.tower.overdrive} active for 4 seconds.`);}
  activateUltimate(id,progress=.5,side='left'){const p=this.players.human,cd={signalCorruption:70,nullifyingPurge:80,orbitalBreach:75,conjunctionSpheres:90}[id];if(!cd||!hasUltimate(p,id))return this.#set('This Ultimate is locked.');if(this.time-p.ultimateUsedAt[id]<cd)return this.#set(`${id} will be ready in ${Math.ceil(cd-(this.time-p.ultimateUsedAt[id]))} s.`);p.ultimateUsedAt[id]=this.time;this.#ultimate(p,id,clamp(progress,0,1),side);this.#set(`${Object.values(TIER3_FAMILIES).flat().find((entry)=>entry.id===id)?.label} activated.`);}
  #tierBand(level){return level<=0?0:level<=2?1:level<=4?2:3;}
  #ultimate(p,id,progress=.5,side='left'){if(id==='nullifyingPurge'){for(const c of p.creeps)if(c.hp>0&&Math.abs(c.progress-progress)<=.05)this.#purge(c);return;}if(id==='orbitalBreach'){const runId=`${p.id}-${this.time.toFixed(2)}`,completed=Object.entries(p.tier2).reduce((sum,[root,choices])=>sum+Object.values(choices).filter((level)=>level===upgradeMaxRank(root,2)).length,0),ord=this.#tierBand(p.tower.damage),cad=this.#tierBand(p.tower.attackSpeed),prec=this.#tierBand(p.tower.crit),base=(110+completed*8+[0,20,45,75][ord])*DAMAGE_OUTPUT_SCALE,mult=[1,1.5,1.75,2][prec];p.pendingMeteors.push({at:this.time+.65,progress,damage:base*mult,runId});if(cad>=1)p.pendingMeteors.push({at:this.time+1,progress,damage:base*mult*(cad===1?.35:.5),runId});if(cad>=3)p.pendingMeteors.push({at:this.time+1.35,progress,damage:base*mult*.35,runId});p.breachScars.push({id:runId,casterId:p.id,progress,end:this.time+5,remote:false});const other=this.#other(p.id);other.breachScars.push({id:runId,casterId:p.id,progress,end:this.time+5,remote:true});this.#disturb(p);return;}if(id==='conjunctionSpheres'){const width=killzoneCoverage(p),start=.5-width/2,end=.5+width/2;p.conjunctionZone=side==='right'?{start:end,end:Math.min(1,end+.3)}:{start:Math.max(0,start-.3),end:start};p.conjunctionUntil=this.time+5;p.nextConjunctionReadyAt=this.time;p.trackedTargetIds.conjunction=null;return;}if(id==='signalCorruption'){const opponent=this.#other(p.id);opponent.signalUntil=this.time+6;for(const c of opponent.creeps)if(c.hp>0){c.safeToken=true;c.safeUntil=this.time+6;}}}
  #purge(c){const ratio=c.maxHp?c.hp/c.maxHp:0;c.maxHp=c.baseMaxHp;c.hp=c.maxHp*ratio;c.baseSpeed=c.nativeBaseSpeed??c.baseSpeed;c.traits.armor=c.traits.baseArmor+(c.traits.identityArmor??0);c.traits.armorBonus=c.traits.identityArmor??0;c.kinetic=0;c.kineticUntil=-Infinity;c.adrenaline=0;c.adrenalineUntil=-Infinity;c.driveStacks=0;c.driveUntil=-Infinity;c.imprintArmor=0;c.imprintSpeed=0;c.imprintUntil=-Infinity;this.#applySlow(c,.95,1.25);}
  #resolveMeteors(p){for(let i=p.pendingMeteors.length-1;i>=0;i--){const meteor=p.pendingMeteors[i];if(meteor.at>this.time+EPS)continue;for(const c of p.creeps)if(c.hp>0&&Math.abs(c.progress-meteor.progress)<=.04){this.#packet(p,c,{damage:meteor.damage,final:true,physical:false});}p.pendingMeteors.splice(i,1);}}
  #disturb(p){const opponent=this.#other(p.id),roots=['damage','attackSpeed','crit','interest','rewardFloor','overdrive'],selected=[...roots].sort((a,b)=>(opponent.tower[b]-opponent.tower[a])||((opponent.familyFirstAt[a]??Infinity)-(opponent.familyFirstAt[b]??Infinity))||a.localeCompare(b))[0];if(!opponent.tower[selected])return;if(selected==='rewardFloor')return;if(selected==='interest'){opponent.reclaimUntil=-Infinity;return;}if(selected==='overdrive'){const active=['adrenaline','salvo','phaseShield'].map((id)=>{const cd=id==='adrenaline'?42:id==='salvo'?48:60;return{id,cd,remaining:Math.max(0,cd-(this.time-opponent.activeUsedAt[id]))};}).filter((entry)=>entry.remaining>0).sort((a,b)=>a.remaining-b.remaining)[0];if(active)opponent.activeUsedAt[active.id]=this.time;return;}opponent.disturbance={type:selected,end:this.time+6};}
  activateTier2(root,choice){const p=this.players.human,l=lvl(p,root,choice),cd=choice==='adrenaline'?42:choice==='salvo'?48:60;if(root!=='overdrive'||!l)return this.#set('This active ability is locked.');if(this.time-p.activeUsedAt[choice]<cd)return this.#set(`${tier2Choice(root,choice).label}: cooldown ${Math.ceil(cd-(this.time-p.activeUsedAt[choice]))} s.`);this.#active(p,choice,l);this.#set(`${tier2Choice(root,choice).label}: activated.`);}
  #active(p,choice,l){p.activeUsedAt[choice]=this.time;if(choice==='salvo'){for(const c of this.#targets(p))this.#shot(p,c,{multiplier:rankedValue(l,SATURATION_BURST_MULTIPLIER)});return;}for(const c of this.#other(p.id).creeps.filter((x)=>x.hp>0)){if(choice==='adrenaline'){c.adrenaline=rankedValue(l,ADRENALINE_SURGE_SPEED);c.adrenalineUntil=this.time+rankedValue(l,ADRENALINE_SURGE_DURATION);}else{c.phaseMiss=rankedValue(l,PHASE_SHIFT_MISS);c.phaseUntil=this.time+rankedValue(l,PHASE_SHIFT_DURATION);}}}
  #botCommand(command){const [kind,a,b]=command;return kind==='r'?this.#root('bot',a,b,true):kind==='t'?this.#tier('bot',a,b,true):this.#tier3('bot',a,b,true);}
  #bot(){if(!this.balanceConfig.botEnabled)return;if(this.time+EPS<this.nextBotAt)return;this.nextBotAt+=1;for (const [currency, plan] of Object.entries(this.botPlans)) {
      const command = plan[this.botIndex[currency]];
      if (command && this.#botCommand(command)) this.botIndex[currency]++;
    }const p=this.players.bot;if(p.tempoCharge)this.#queueTempo('bot',true);if(p.tower.overdrive&&this.time-p.lastOverdriveAt>=120&&this.#targets(p).length>=rankedValue(p.tower.overdrive,SIDE_ROOT_RANK_STATS.overdriveTargets))p.lastOverdriveAt=this.time;for(const c of ['salvo','adrenaline','phaseShield'])if(lvl(p,'overdrive',c)&&this.time-p.activeUsedAt[c]>=(c==='adrenaline'?42:c==='salvo'?48:60)){this.#active(p,c,lvl(p,'overdrive',c));break;}}
  #w60(){if(this.balanceConfig.soloProgression){const p=this.players.human;if(p.wave60Started&&p.wave60ClearedAt===null&&!p.creeps.some((c)=>c.wave===60))p.wave60ClearedAt=this.time;if(p.wave60ClearedAt===this.time){this.result='victory — your fortress cleared Wave 60';this.#set(this.result);return true;}return false;}for(const p of Object.values(this.players))if(p.wave60Started&&p.wave60ClearedAt===null&&!p.creeps.some((c)=>c.wave===60))p.wave60ClearedAt=this.time;const h=this.players.human.wave60ClearedAt===this.time,b=this.players.bot.wave60ClearedAt===this.time;if(!h&&!b)return false;this.result=h&&b?'draw — both sides cleared Wave 60 simultaneously':h?'victory — your fortress cleared Wave 60 first':'defeat — the bot cleared Wave 60 first';this.#set(this.result);return true;}
  #terminal(){if(this.#w60())return;const h=this.#load(this.players.human)>=this.#overloadCap(this.players.human),b=this.#load(this.players.bot)>=this.#overloadCap(this.players.bot);if(this.balanceConfig.soloProgression){if(h){this.result='defeat — your fortress reached Core Strain';this.#set(this.result);}return;}if(h||b){this.result=h&&b?'draw — both sides reached Core Strain':h?'defeat — your fortress reached Core Strain':'victory — the bot reached Core Strain';this.#set(this.result);}}
  #overloadCap(p) {
    const reserve = rankedValue(p.tower.interest, SIDE_ROOT_RANK_STATS.interest);
    const tolerance = rankedValue(lvl(p, 'rewardFloor', 'painTolerance'), PAIN_TOLERANCE_CAP);
    const reclaim = p.reclaimUntil > this.time ? rankedValue(lvl(p, 'interest', 'recovery'), EXCESS_RECLAMATION_CAP) : 0;
    return RULES.overloadCap + reserve + tolerance + reclaim * (hasUltimate(p, 'capitalPunishment') ? 2 : 1);
  }
  #load(p) {
    const lapRelief = rankedValue(lvl(p, 'interest', 'echo'), ECHO_RESERVE_RELIEF);
    const firstLapRelief = hasUltimate(p, 'avariceEngine') ? lapRelief / 2 : 0;
    return p.creeps.reduce((total, c) => {
      const relief = c.completedLaps > 0 ? lapRelief : firstLapRelief;
      return total + c.weight * (1 - relief) + (c.contractSiege ?? 0);
    }, 0);
  }
  #set(x) { this.message = x; }
  snapshot(){const copy=(p)=>{const rate=this.#interestRate();return{id:p.id,energy:p.energy,earnedEnergy:p.earnedEnergy,interestEnergy:p.interestEnergy,upgradePoints:p.upgradePoints,upgradeProgress:p.upgradeProgress,upgradePointTarget:upgradePointTarget(p.upgradePointsEarned),permanentSpent:p.permanentSpent,focus:p.focus,cascades:p.cascades,nextInterestIn:Math.max(0,p.nextInterestAt-this.time),interestRate:rate,nextInterestEstimate:Math.min(p.energy,INTEREST_BALANCE_LIMIT)*rate,combat:this.#combat(p),killzoneCoverage:killzoneCoverage(p),tier1Purchases:tier1Purchases(p),tier2Purchases:tier2Purchases(p),nextTier1Cost:this.#tier1Cost(p),nextTier2Cost:this.#tier2Cost(p),nextUltimateFluxCost:offenseUltimateCost(tier2Purchases(p)),tower:{...p.tower},mutations:{...p.mutations},tier2:structuredClone(p.tier2),tier3:structuredClone(p.tier3),priorityMode:p.priorityMode,activeTargetId:p.activeTargetId,hasTargetInRange:p.creeps.some((c)=>this.#canTarget(p,c)||this.#canTarget(p,c,'conjunction')),conjunctionUntil:p.conjunctionUntil??-Infinity,conjunctionZone:p.conjunctionZone?{...p.conjunctionZone}:null,breachScars:p.breachScars.map((scar)=>({...scar})),pendingMeteors:p.pendingMeteors.map((meteor)=>({...meteor})),bioforgeContracts:structuredClone(p.bioforgeContracts),purchaseLog:p.purchaseLog.slice(-8),creeps:p.creeps.map((c)=>({...c,burn:c.burn?{...c.burn}:null})),projectiles:p.projectiles.map((q)=>({...q})),killed:p.killed,shots:p.shots,load:this.#load(p),overloadCap:this.#overloadCap(p),tempoCharge:p.tempoCharge,tempoQueued:!!p.tempoQueued,overdriveRemaining:Math.max(0,4-(this.time-p.lastOverdriveAt)),overdriveCooldown:Math.max(0,120-(this.time-p.lastOverdriveAt)),activeCooldowns:{adrenaline:Math.max(0,42-(this.time-p.activeUsedAt.adrenaline)),salvo:Math.max(0,48-(this.time-p.activeUsedAt.salvo)),phaseShield:Math.max(0,60-(this.time-p.activeUsedAt.phaseShield))},ultimateCooldowns:{signalCorruption:Math.max(0,70-(this.time-p.ultimateUsedAt.signalCorruption)),nullifyingPurge:Math.max(0,80-(this.time-p.ultimateUsedAt.nullifyingPurge)),orbitalBreach:Math.max(0,75-(this.time-p.ultimateUsedAt.orbitalBreach)),conjunctionSpheres:Math.max(0,90-(this.time-p.ultimateUsedAt.conjunctionSpheres))},wave60ClearedAt:p.wave60ClearedAt};};return{time:this.time,wave:matchWave(this.time),nextIncursionIn:RULES.waveSeconds-this.time%RULES.waveSeconds,nextSpawnIndex:this.nextSpawnIndex,result:this.result,message:this.message,critFloats:this.critFloats.map((x)=>({...x})),dischargeArcs:this.dischargeArcs.map(arc=>({...arc,path:arc.path.map(point=>({...point}))})),rules:RULES,maxWaves:60,players:{human:copy(this.players.human),bot:copy(this.players.bot)}};}
}
