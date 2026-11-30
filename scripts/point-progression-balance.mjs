import { BASE_KILLZONE_COVERAGE, BOT_PROFILES, LiveMatch, MAX_WAVES, offenseUltimateCost, ULTIMATE_POINT_COST } from '../dist/live.mjs';
import { RULES } from '../dist/core.mjs';

const seedCount = Number(process.argv[2] ?? 6);
if (!Number.isInteger(seedCount) || seedCount < 1) throw new Error('Specify a positive number of seeds.');

const root = (branch, id, ranks = 1) => Array.from({ length:ranks }, () => match => match.buy(branch, id));
const spec = (id, choice, ranks = 1) => Array.from({ length:ranks }, () => match => match.buyTier2(id, choice));
const ultimate = (id, choice) => match => match.buyTier3(id, choice);
const offensePlans = {
  standard: {
    rush: [...root('tower', 'damage', 3), ...root('tower', 'attackSpeed', 3), ...spec('damage', 'reaper', 3), ...spec('attackSpeed', 'burn')],
    opening: [
      ...root('tower', 'damage', 2), ...root('tower', 'attackSpeed'), ...root('tower', 'damage'),
      ...root('tower', 'attackSpeed', 2), ...spec('damage', 'reaper', 3), ...spec('attackSpeed', 'burn', 3)
    ],
    development: [...root('tower', 'damage', 2), ...root('tower', 'attackSpeed'), ...root('tower', 'crit')],
    finale: ultimate('damage', 'cullingEdict')
  },
  precision: {
    rush: [...root('tower', 'damage', 3), ...root('tower', 'crit', 3), ...spec('damage', 'multishot', 3), ...spec('crit', 'critChance')],
    opening: [
      ...root('tower', 'damage', 2), ...root('tower', 'crit'), ...root('tower', 'damage'),
      ...root('tower', 'crit', 2), ...spec('damage', 'multishot', 3), ...spec('crit', 'critChance', 3)
    ],
    development: [...root('tower', 'attackSpeed', 2), ...root('tower', 'damage'), ...root('tower', 'crit')],
    finale: ultimate('damage', 'vectorReversal')
  },
  cadencePrecision: {
    rush: [...root('tower', 'attackSpeed', 3), ...root('tower', 'crit', 3), ...spec('attackSpeed', 'rhythm', 3), ...spec('crit', 'staticCharge')],
    opening: [
      ...root('tower', 'attackSpeed', 2), ...root('tower', 'crit'), ...root('tower', 'attackSpeed'),
      ...root('tower', 'crit', 2), ...spec('attackSpeed', 'rhythm', 3), ...spec('crit', 'staticCharge', 3)
    ],
    development: [...root('tower', 'attackSpeed', 2), ...root('tower', 'crit'), ...root('tower', 'damage')],
    finale: ultimate('attackSpeed', 'overclockProtocol')
  }
};
const offenseKey = process.argv[3] ?? 'standard';
if (!Object.hasOwn(offensePlans, offenseKey)) throw new Error('Unknown Offense plan: ' + offenseKey);
const { rush, opening, development, finale } = offensePlans[offenseKey];
const sidePlans = {
  rush: [
    ...root('tower', 'rewardFloor', 2), ...spec('rewardFloor', 'expandedField', 3),
    ...root('tower', 'overdrive'), ...root('tower', 'interest', 2),
    ...spec('interest', 'echo', 3), ultimate('rewardFloor', 'commandOverride')
  ],
  mutation: [
    ...root('mutation', 'maxHp'), ...root('mutation', 'armor', 2),
    ...spec('armor', 'swarm', 3), ultimate('armor', 'broodFracture'),
    ...root('mutation', 'maxHp', 2), ...root('tower', 'rewardFloor', 3)
  ],
  utility: [
    ...root('tower', 'rewardFloor'), ...root('tower', 'interest', 2),
    ...spec('interest', 'echo', 3), ultimate('interest', 'avariceEngine'),
    ...root('tower', 'rewardFloor', 2), ...root('tower', 'interest', 2), ...spec('rewardFloor', 'expandedField', 3)
  ],
  mixed: [
    ...root('tower', 'rewardFloor', 2), ...root('mutation', 'maxHp'),
    ...spec('rewardFloor', 'expandedField', 3), ultimate('rewardFloor', 'commandOverride'),
    ...root('mutation', 'armor'), ...root('tower', 'rewardFloor'), ...root('tower', 'interest', 2)
  ]
};
const builds = [
  { name:'rush', offense:[...rush, finale], ultimateIndex:rush.length, side:sidePlans.rush },
  { name:'standard', offense:[...opening, ...development, finale], ultimateIndex:opening.length + development.length, side:sidePlans.mixed },
  { name:'mutation', offense:[...opening, ...development, finale], ultimateIndex:opening.length + development.length, side:sidePlans.mutation },
  { name:'utility', offense:[...opening, ...development, finale], ultimateIndex:opening.length + development.length, side:sidePlans.utility }
];

function play(seed, botProfile, build) {
  const match = new LiveMatch(seed, { botProfile });
  const player = match.players.human;
  let offenseIndex = 0;
  let sideIndex = 0;
  let firstPointWave = null;
  let offenseAffordable = null;
  let offensePrice = null;
  let offenseUltimate = null;
  let sideUltimate = null;
  let playerStrain25 = null;
  let botStrain25 = null;
  let bankAt30 = null;
  let ranksAt15 = null;
  for (let tick = 0; tick < 36_000 && !match.result; tick++) {
    match.step(.1);
    if (tick % 10 !== 0 || match.result) continue;
    const wave = Math.min(MAX_WAVES, 1 + Math.floor((match.time + 1e-6) / RULES.waveSeconds));
    if (player.upgradePointsEarned) firstPointWave ??= wave;
    if (wave === 25 && playerStrain25 === null) {
      const { human, bot } = match.snapshot().players;
      playerStrain25 = Math.round(100 * human.load / human.overloadCap);
      botStrain25 = Math.round(100 * bot.load / bot.overloadCap);
    }
    if (wave === 15 && ranksAt15 === null) {
      const { tier1Purchases, tier2Purchases } = match.snapshot().players.human;
      ranksAt15 = tier1Purchases + tier2Purchases;
    }
    if (wave === 30) bankAt30 ??= player.energy;
    if (offenseIndex === build.ultimateIndex) {
      offensePrice ??= match.snapshot().players.human.nextUltimateFluxCost;
      if (player.energy >= offensePrice) offenseAffordable ??= wave;
    }
    const beforeOffense = player.purchaseLog.length;
    build.offense[offenseIndex]?.(match);
    if (player.purchaseLog.length > beforeOffense) {
      if (offenseIndex === build.ultimateIndex) offenseUltimate = wave;
      offenseIndex++;
    }
    const beforePoints = player.upgradePoints;
    if (beforePoints) build.side[sideIndex]?.(match);
    const spent = beforePoints - player.upgradePoints;
    if (spent) {
      sideIndex++;
      if (spent === ULTIMATE_POINT_COST) sideUltimate ??= wave;
    }
    if (player.tower.overdrive && match.time - player.lastOverdriveAt >= 120 &&
      player.creeps.filter(creep => creep.hp > 0 && Math.abs(creep.progress - .5) <= BASE_KILLZONE_COVERAGE / 2).length >= 2) {
      match.activateOverdrive();
    }
    if (player.tempoCharge) match.activateTempoCharge();
  }
  return { firstPointWave, offenseAffordable, offenseUltimate, sideUltimate, playerStrain25, botStrain25, bankAt30, ranksAt15,
    result:match.result?.split(' ')[0] ?? 'timeout', wave:match.snapshot().wave, endFlux:player.energy };
}

const median = values => {
  const sorted = values.filter(value => value !== null).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
};
const rows = [];
const bots = process.argv[4] ? [process.argv[4]] : Object.keys(BOT_PROFILES);
for (const bot of bots) {
  if (!Object.hasOwn(BOT_PROFILES, bot)) throw new Error('Unknown bot profile: ' + bot);
  for (const build of builds) {
    const runs = Array.from({ length:seedCount }, (_, index) => play(20260825 + index, bot, build));
    rows.push({ bot, build:build.name, wins:runs.filter(run => run.result === 'victory').length,
      timeouts:runs.filter(run => run.result === 'timeout').length, endWave:median(runs.map(run => run.wave)),
      point1:median(runs.map(run => run.firstPointWave)), ranks15:median(runs.map(run => run.ranksAt15)), bank30:median(runs.map(run => run.bankAt30)), funds:median(runs.map(run => run.offenseAffordable)), endFlux:median(runs.map(run => run.endFlux)),
      offenseN:runs.filter(run => run.offenseUltimate !== null).length, offense:median(runs.map(run => run.offenseUltimate)),
      sideN:runs.filter(run => run.sideUltimate !== null).length, side:median(runs.map(run => run.sideUltimate)),
      player25:median(runs.map(run => run.playerStrain25)), bot25:median(runs.map(run => run.botStrain25)) });
  }
}
console.log({ seedCount, offenseKey, offensePrice:[offenseUltimateCost(3), offenseUltimateCost(6)], sidePrice:ULTIMATE_POINT_COST });
console.table(rows);
