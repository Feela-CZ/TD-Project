import { BOT_PROFILES, LiveMatch, ULTIMATE_POINT_COST, UPGRADE_POINT_THRESHOLD } from '../dist/live.mjs';

const seedCount = Number(process.argv[2] ?? 6);
if (!Number.isInteger(seedCount) || seedCount < 1) throw new Error('Specify a positive number of seeds.');

const root = (branch, id, ranks = 1) => Array.from({ length:ranks }, () => match => match.buy(branch, id));
const spec = (id, choice, ranks = 1) => Array.from({ length:ranks }, () => match => match.buyTier2(id, choice));
const ultimate = (id, choice) => match => match.buyTier3(id, choice);
const standardOffense = [
  ...root('tower', 'damage', 3), ...root('tower', 'attackSpeed', 2),
  ...root('tower', 'damage', 3), ...root('tower', 'attackSpeed', 4),
  ...spec('damage', 'reaper', 5), ...spec('attackSpeed', 'burn', 5),
  ...root('tower', 'damage', 3), ...root('tower', 'attackSpeed', 3)
];
const precisionOffense = [
  ...root('tower', 'damage', 3), ...root('tower', 'crit', 2), ...spec('damage', 'multishot', 2),
  ...root('tower', 'damage', 3), ...root('tower', 'crit', 4), ...spec('damage', 'multishot', 3),
  ...spec('crit', 'critChance', 5), ...root('tower', 'damage', 3), ...root('tower', 'crit', 3)
];
const offensePlans = { standard:standardOffense, precision:precisionOffense };
const offenseKey = process.argv[3] ?? 'standard';
if (!Object.hasOwn(offensePlans, offenseKey)) throw new Error('Unknown Offense plan: ' + offenseKey);
const offense = offensePlans[offenseKey];
const builds = {
  hold: [],
  offenseUltimate: [
    ultimate('damage', offenseKey === 'standard' ? 'cullingEdict' : 'vectorReversal'),
    ...root('mutation', 'maxHp'), ...root('tower', 'rewardFloor', 3), ...root('mutation', 'maxHp', 2)
  ],
  mutation: [
    ...root('mutation', 'maxHp'), ...root('mutation', 'armor'),
    ...spec('armor', 'swarm', 3), ultimate('armor', 'broodFracture'),
    ...root('mutation', 'maxHp', 2), ...root('mutation', 'armor', 2),
    ...spec('maxHp', 'biomass', 3), ...root('tower', 'rewardFloor', 3)
  ],
  utility: [
    ...root('tower', 'rewardFloor'), ...root('tower', 'interest'),
    ...spec('interest', 'echo', 3), ultimate('interest', 'avariceEngine'),
    ...root('tower', 'rewardFloor', 2), ...root('tower', 'interest', 2),
    ...spec('rewardFloor', 'expandedField', 3), ...root('mutation', 'maxHp', 3)
  ],
  mixed: [
    ...root('mutation', 'maxHp'), ...root('tower', 'rewardFloor'), ...root('mutation', 'armor'),
    ...root('tower', 'rewardFloor'), ...root('mutation', 'maxHp', 2),
    ...spec('maxHp', 'biomass', 3), ...root('tower', 'rewardFloor'), ...spec('rewardFloor', 'expandedField', 3),
    ultimate('maxHp', 'scavengerInstinct'), ...root('tower', 'interest', 3), ...spec('interest', 'echo', 3)
  ]
};

function play(seed, botProfile, side) {
  const match = new LiveMatch(seed, { botProfile });
  const player = match.players.human;
  let offenseIndex = 0;
  let pointIndex = 0;
  let firstPointWave = null;
  let ultimateWave = null;
  let pointsSpent = 0;
  let firstBotPointWave = null;
  let wave10 = null;
  for (let tick = 0; tick < 36_000 && !match.result; tick++) {
    match.step(.1);
    const wave = 1 + Math.floor((match.time + 1e-6) / 45);
    if (player.upgradePoints && firstPointWave === null) firstPointWave = wave;
    if (firstBotPointWave === null && match.botIndex.point > 0) firstBotPointWave = wave;
    if (tick % 10 !== 0) continue;
    if (wave === 10 && !wave10) {
      const { human, bot } = match.snapshot().players;
      wave10 = { human:human.load / human.overloadCap, bot:bot.load / bot.overloadCap };
    }
    if (match.result) continue;
    const beforeOffense = player.purchaseLog.length;
    offense[offenseIndex]?.(match);
    if (player.purchaseLog.length > beforeOffense) offenseIndex++;
    const beforePoints = player.upgradePoints;
    if (beforePoints) side[pointIndex]?.(match);
    const spent = beforePoints - player.upgradePoints;
    if (spent) {
      pointIndex++;
      pointsSpent += spent;
      if (spent === ULTIMATE_POINT_COST) ultimateWave ??= wave;
    }
    if (player.tempoCharge) match.activateTempoCharge();
  }
  return { firstPointWave, firstBotPointWave, ultimateWave, pointsSpent, bank:player.upgradePoints, wave10, result:match.result?.split(' ')[0] ?? 'timeout', wave:match.snapshot().wave };
}

const median = values => {
  const sorted = values.filter(value => value !== null && value !== undefined).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
};
const rows = [];
const bots = process.argv[4] ? [process.argv[4]] : Object.keys(BOT_PROFILES);
for (const bot of bots) {
  if (!Object.hasOwn(BOT_PROFILES, bot)) throw new Error('Unknown bot profile: ' + bot);
  for (const [build, plan] of Object.entries(builds)) {
    const runs = Array.from({ length:seedCount }, (_, index) => play(20260825 + index, bot, plan));
    rows.push({ bot, build, wins:runs.filter(run => run.result === 'victory').length,
      draws:runs.filter(run => run.result === 'draw').length, timeouts:runs.filter(run => run.result === 'timeout').length,
      wave:median(runs.map(run => run.wave)), firstPoint:median(runs.map(run => run.firstPointWave)),
      firstBot:median(runs.map(run => run.firstBotPointWave)), spent:median(runs.map(run => run.pointsSpent)),
      bank:median(runs.map(run => run.bank)), ultCount:runs.filter(run => run.ultimateWave !== null).length, ultWave:median(runs.map(run => run.ultimateWave)), at10:runs.filter(run => run.wave10).length,
      player10:median(runs.map(run => run.wave10 && Math.round(run.wave10.human * 100))),
      bot10:median(runs.map(run => run.wave10 && Math.round(run.wave10.bot * 100))) });
  }
}
console.log('Point threshold:', UPGRADE_POINT_THRESHOLD, 'Ultimate cost:', ULTIMATE_POINT_COST, 'Seeds per scenario:', seedCount, 'Offense:', offenseKey);
console.table(rows);
