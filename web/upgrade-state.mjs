import { UPGRADE_GROUPS, tier2RequiredRank, upgradeCurrency, upgradeMaxRank, upgradePointCost } from '../dist/live.mjs';

export function upgradeCost(player, tier, root) {
  const currency = upgradeCurrency(root);
  const price = currency === 'point' ? upgradePointCost(tier) : tier === 1 ? player.nextTier1Cost : tier === 2 ? player.nextTier2Cost : player.nextUltimateFluxCost;
  return { currency, price };
}

export function pointLabel(count) {
  return count + (count === 1 ? ' point' : ' points');
}

function upgradeLock(state, { tier, root, choice, groupIndex, item, running }) {
  const p=state.players.human, group=UPGRADE_GROUPS[groupIndex];
  if (item.level >= item.max) return 'Maximum rank';
  if (tier===1 && !item.level && group.nodes.filter(([id])=>(id in p.tower?p.tower:p.mutations)[id]>0).length>=2) return 'You can unlock two basic upgrades per category.';
  if (tier===2) {
    const requiredRank = tier2RequiredRank(root);
    if ((root in p.tower ? p.tower : p.mutations)[root] < requiredRank) {
      return requiredRank === 1 ? 'Unlock the basic upgrade first.' : 'Reach rank ' + requiredRank + ' in the basic upgrade first.';
    }
    if (!item.level && Object.values(p.tier2[root]).filter(Boolean).length>=2) return 'You can unlock two specializations per basic upgrade.';
  }
  if (tier===3) {
    const required = upgradeMaxRank(root, 2);
    if (p.tier2[root][choice] < required) return `Reach rank ${required} in this specialization first.`;
    if(group.nodes.some(([id])=>Object.values(p.tier3[id]).some(Boolean))) return 'You can unlock one Ultimate per category.';
  }
  if(state.result) return 'Match finished';
  if(!running) return 'Start the match to buy upgrades.';
  return '';
}

export function upgradeAvailability(state, offer) {
  const player = state.players.human;
  const { price, currency } = upgradeCost(player, offer.tier, offer.root);
  const lock = upgradeLock(state, offer);
  const balance = currency === 'point' ? player.upgradePoints : player.energy;
  const missing = lock ? 0 : Math.max(0, Math.ceil(price - balance));
  const amount = currency === 'point' ? pointLabel(missing) : missing + ' Flux';
  const reason = lock || (missing ? 'Need ' + amount + '.' : '');
  return { price, currency, missing, locked: Boolean(lock), reason };
}

export function upgradeBlock(state, offer) {
  return upgradeAvailability(state, offer).reason;
}
