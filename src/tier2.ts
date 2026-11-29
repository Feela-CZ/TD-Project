// @ts-check

/** Tier-II catalogue. These values mirror DEC-TD-007's approved test baseline. */
export const TIER2_FAMILIES = Object.freeze({
  damage: Object.freeze([
    { id: 'multishot', label: 'Split Volley', kind: 'passive', detail: 'Independent chances for extra Rounds. Rank 1: 18% for one; rank 2: 22% / 6% for up to two; rank 3: 26% / 10% / 3% for up to three; rank 4: 30% / 14% / 6%; rank 5: 34% / 18% / 9%.' },
    { id: 'reaper', label: 'Reaper’s Gaze', kind: 'passive', detail: 'Ranks 1–5: +3% → +5% damage per 10% missing HP.' },
    { id: 'cryo', label: 'Bio-Tar Rounds', kind: 'passive', detail: 'Ranks 1–5 slow by 4% / 8% / 12% / 18% / 24% for 1 / 1.25 / 1.5 / 1.75 / 2 s. With Thermite, adds 1 / 1 / 2 / 2 / 3 burn ticks.' }
  ]),
  attackSpeed: Object.freeze([
    { id: 'requiem', label: 'Shrapnel Requiem', kind: 'passive', detail: 'Ranks 1–5 transfer 15% / 30% / 50% / 75% / 100% of final overkill. Only rank 5 can continue to a second Kethra; cooldown 2 s.' },
    { id: 'burn', label: 'Thermite Trace', kind: 'passive', detail: 'Three 0.5 s ticks, each dealing 3% / 6% / 9% / 12% / 16% of the triggering hit. Default targeting prioritizes unburned Kethra. Repeat hits refresh the burn and keep the next tick.' },
    { id: 'rhythm', label: 'Combat Rhythm', kind: 'passive', detail: '20 stacks; ranks 1–5 scale from +1.25% → +2% APS per stack.' }
  ]),
  crit: Object.freeze([
    { id: 'critChance', label: 'Deadeye Protocol', kind: 'passive', detail: 'Ranks 1–5: +4 / +8 / +13 / +18 / +24 critical percentage points.' },
    { id: 'critMultiplier', label: 'Terminal Vector', kind: 'passive', detail: 'Ranks 1–5 set critical multiplier to 2.2× / 2.4× / 2.6× / 2.8× / 3.0×.' },
    { id: 'staticCharge', label: 'Static Discharge', kind: 'passive', detail: 'A critical hit sends an arc to nearby Kethra. Higher ranks increase the jump range, damage and number of jumps.' }
  ]),
  armor: Object.freeze([
    { id: 'armorNet', label: 'Distributed Shell', kind: 'passive', detail: 'Shares part of incoming damage among Kethra in the Killzone.' },
    { id: 'emergency', label: 'Failsafe Cocoon', kind: 'passive', detail: 'Once per lap, may survive a lethal hit at 1 HP.' },
    { id: 'swarm', label: 'Swarm Synthesis', kind: 'passive', detail: 'Groups of four newly spawned Kethra can fuse into a Chimera.' }
  ]),
  speed: Object.freeze([
    { id: 'inertial', label: 'Momentum Plating', kind: 'passive', detail: 'Extra speed can reduce the damage Kethra take.' },
    { id: 'kinetic', label: 'Impact Dynamo', kind: 'passive', detail: 'After blocking enough damage, a Kethra briefly speeds up.' },
    { id: 'phaseSkip', label: 'Phase Curl', kind: 'passive', detail: 'Every 3 s, Kethra may jump ahead along the track.' }
  ]),
  maxHp: Object.freeze([
    { id: 'reconstruction', label: 'Regrowth Node', kind: 'passive', detail: 'Kethra regain health on completing a lap.' },
    { id: 'biomass', label: 'Biomass Pool', kind: 'passive', detail: 'Dying Kethra heal allies in the Killzone.' },
    { id: 'homeostasis', label: 'Hive Equilibrium', kind: 'passive', detail: 'Periodically equalizes the health percentage of Kethra in the Killzone.' }
  ]),
  interest: Object.freeze([
    { id: 'echo', label: 'Echo Reserve', kind: 'passive', detail: 'Kethra past their first lap contribute 10% / 20% / 30% less Core Strain.' },
    { id: 'battery', label: 'Strain Battery', kind: 'passive', detail: 'Fires 1 / 2 / 3 extra rounds every 6 s when Core Strain reaches 70% of capacity.' },
    { id: 'recovery', label: 'Excess Reclamation', kind: 'passive', detail: 'An overkill of 30 or more grants +2 / +4 / +6 strain capacity for 8 s.' }
  ]),
  rewardFloor: Object.freeze([
    { id: 'painTolerance', label: 'Pain Tolerance', kind: 'passive', detail: 'Adds 7 / 16 / 28 Core Strain capacity.' },
    { id: 'expandedField', label: 'Killzone Aperture', kind: 'passive', detail: 'Widens the firing sector to 34% / 38% / 42% of the track.' },
    { id: 'recon', label: 'Spectral Relay', kind: 'passive', detail: 'Rank 1 reveals purchases and strain. Rank 2 reveals Tier I and II. Rank 3 reveals the live battlefield and full tree.' }
  ]),
  overdrive: Object.freeze([
    { id: 'adrenaline', label: 'Adrenaline Surge', kind: 'active', detail: 'Temporarily speeds up your attacking Kethra. Recharges in 42 s.' },
    { id: 'salvo', label: 'Saturation Burst', kind: 'active', detail: 'Fires a high-damage round at every Kethra in range. Recharges in 48 s.' },
    { id: 'phaseShield', label: 'Phase Shift', kind: 'active', detail: 'Your attacking Kethra can avoid hits for a short time. Recharges in 60 s.' }
  ])
});

/** @param {string} root @param {string} choice */
export function tier2Choice(root, choice) { return TIER2_FAMILIES[root]?.find((entry) => entry.id === choice) ?? null; }
/** @param {string} root */
export function tier2Choices(root) { return TIER2_FAMILIES[root] ?? []; }
