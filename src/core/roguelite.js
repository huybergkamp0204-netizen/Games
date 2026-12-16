import { CFG, RELEASE_MODE, EV_TYPE } from '../config/constants.js';
import { CARDS } from '../config/cards.json.js';

export function rollCards(state, rng, outIds) {
  let count = 0;
  let attempts = 0;
  while (count < 3 && attempts < 60) {
    attempts++;
    const idx = rng.int(0, CARDS.length - 1);
    const card = CARDS[idx];
    if (count > 0 && outIds[0] === card.id) continue;
    if (count > 1 && outIds[1] === card.id) continue;
    if (card.group === 'evolve' && state.releaseMode !== RELEASE_MODE.NOVA) continue;
    if (card.rarity === 'rare' && state.pickedCards && state.pickedCards.indexOf(card.id) !== -1) continue;
    outIds[count++] = card.id;
  }
  for (let i = 0; i < CARDS.length && count < 3; i++) {
    const id = CARDS[i].id;
    if ((count === 0 || outIds[0] !== id) && (count < 2 || outIds[1] !== id)) {
      outIds[count++] = id;
    }
  }
  return outIds;
}

export function applyCard(state, cardId) {
  let card = null;
  for (let i = 0; i < CARDS.length; i++) {
    if (CARDS[i].id === cardId) {
      card = CARDS[i];
      break;
    }
  }
  if (!card) return;

  switch (card.id) {
    case 'reflect_barrier':
      state.releaseMode = RELEASE_MODE.BARRIER;
      break;
    case 'reflect_laser':
      state.releaseMode = RELEASE_MODE.LASER;
      break;
    case 'haste_1':
    case 'haste_2':
      state.haste = (state.haste || 0) + card.value;
      break;
    case 'spin_speed':
      state.omegaOrb = (state.omegaOrb || CFG.OMEGA_ORB) * (1 + card.value);
      break;
    case 'kill_cd_refund':
      state.cdRefundOnKill = (state.cdRefundOnKill || 0) + card.value;
      break;
    case 'capacity_10':
    case 'capacity_15':
      state.cMax = (state.cMax || CFG.C_MAX_BASE) + card.value;
      break;
    case 'overload_time':
      state.overloadT0 = (state.overloadT0 || CFG.OVERLOAD_T0) + card.value;
      break;
    case 'pierce_1':
      state.pierce = (state.pierce || 0) + card.value;
      break;
    case 'wall_bounce':
      state.wallBounce = (state.wallBounce || 0) + card.value;
      break;
    case 'chain_explosion':
      state.chainExplosion = (state.chainExplosion || 0) + card.value;
      break;
    case 'suct_radius':
      state.suctRadiusMult = (state.suctRadiusMult || 1) + card.value;
      updateMassTier(state, null);
      break;
    case 'pickup_pull':
      state.pickupMagnetMult = (state.pickupMagnetMult || 1) * card.value;
      break;
    case 'heart_up':
      state.maxHp = Math.min((state.maxHp || CFG.MAX_HP) + 1, 4);
      state.hp = Math.min((state.hp || 1) + 1, state.maxHp);
      break;
    case 'shield_wave':
      state.shield = (state.shield || 0) + 1;
      state.shieldMax = (state.shieldMax || 0) + 1;
      break;
    case 'cd_shockwave':
      state.cdShockwave = (state.cdShockwave || 0) + 1;
      break;
    case 'pickup_mass_up':
      state.pickupValueMult = (state.pickupValueMult || 1) + card.value;
      break;
  }

  if (state.pickedCards && typeof state.pickedCards.push === 'function') {
    state.pickedCards.push(cardId);
  }
}

export function updateMassTier(state, pools) {
  const mass = state.mass || 0;
  let newTier = 0;
  for (let i = CFG.MASS_XP_TIERS.length - 1; i >= 0; i--) {
    if (mass >= CFG.MASS_XP_TIERS[i]) {
      newTier = i;
      break;
    }
  }
  const oldTier = state.massTier || 0;
  if (newTier > oldTier) {
    state.massTier = newTier;
    if (pools && typeof pools.pushEvent === 'function') {
      pools.pushEvent(EV_TYPE.TIER_UP, newTier, state.rOrb, state.zoom);
    }
  } else if (state.massTier === undefined) {
    state.massTier = newTier;
  }

  const tier = state.massTier;
  state.rOrb = CFG.R_ORB_TIERS[tier];
  state.zoom = Math.max(CFG.ZOOM_MIN, Math.pow(CFG.R_ORB_0 / state.rOrb, CFG.ZOOM_EXP));
  state.rSuct = CFG.R_SUCT_0 * Math.pow(state.rOrb / CFG.R_ORB_0, CFG.SUCT_EXP) * (state.suctRadiusMult || 1);
}
