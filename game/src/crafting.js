// Crafting and building. Every recipe spends the same inventory the player
// gathered by hand, so each build is a choice: a wall tonight, or a spear
// for the deer tomorrow.
import { RECIPES } from './config.js';

export const EVENT_CRAFT = 'craft';
export const EVENT_BUILD = 'build';

export function createCrafting(player, world) {
  // Build a campfire or a wall at the player's feet, if the ground allows it.
  function build(kind, events) {
    const recipe = RECIPES[kind];
    if (!recipe || !player.canAfford(recipe)) return false;
    const p = player.state;
    if (world.isWater(p.x, p.y)) return false;
    if (kind === 'campfire') {
      if (world.litFireNear(p.x, p.y, 90)) return false; // one fire is enough here
      player.pay(recipe);
      world.addFire(p.x, p.y + 26);
      events.push(EVENT_BUILD);
      return true;
    }
    if (kind === 'wall') {
      player.pay(recipe);
      world.addWall(p.x + p.face * 40, p.y);
      events.push(EVENT_BUILD);
      return true;
    }
    return false;
  }

  function craft(kind, events) {
    const recipe = RECIPES[kind];
    if (!recipe || !player.canAfford(recipe)) return false;
    if (kind === 'torch') {
      if (player.state.hasTorch) return false;
      player.pay(recipe);
      player.state.hasTorch = true;
      events.push(EVENT_CRAFT);
      return true;
    }
    if (kind === 'spear') {
      if (player.state.hasSpear) return false;
      player.pay(recipe);
      player.state.hasSpear = true;
      events.push(EVENT_CRAFT);
      return true;
    }
    return false;
  }

  function list() {
    return Object.entries(RECIPES).map(([kind, r]) => ({
      kind,
      name: r.name,
      key: r.key,
      blurb: r.blurb,
      cost: Object.entries(r).filter(([k]) => k !== 'name' && k !== 'key' && k !== 'blurb'),
      affordable: player.canAfford(r),
      owned: (kind === 'torch' && player.state.hasTorch) || (kind === 'spear' && player.state.hasSpear),
    }));
  }

  return { build, craft, list };
}
