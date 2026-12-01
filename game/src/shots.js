// Staged screenshots. ?shot=start|day|night|end with &seed=N sets the game up
// in a fixed, photogenic state and paints it twice, so a screenshot is a real
// render of the game's own code, not a mock-up. Sets window.__shotReady.
import { DAY_LENGTH } from './config.js';

export function stageShot(name, world, player, creatures, crafting, rand) {
  const p = player.state;
  const w = world.state;
  if (name === 'start') {
    // Title over a calm morning island.
    w.time = 0.08 * DAY_LENGTH;
    return { screen: 'title', best: 3 };
  }
  if (name === 'day') {
    // Midday, pockets full, a deer grazing nearby: the gathering loop at its best.
    w.time = 0.3 * DAY_LENGTH;
    p.inv.wood = 11;
    p.inv.stone = 6;
    p.inv.berry = 4;
    p.inv.fiber = 3;
    p.hunger = 82;
    creatures.spawnDeer(4);
    const d = creatures.deer[0];
    if (d) {
      d.x = p.x + 150;
      d.y = p.y - 60;
    }
    return { screen: 'play', best: 3 };
  }
  if (name === 'night') {
    // Night, campfire lit, torch in hand, wolves closing in: the survival test.
    w.time = 0.72 * DAY_LENGTH;
    w.night = true;
    p.inv.wood = 6;
    p.inv.stone = 4;
    p.inv.berry = 2;
    p.inv.meat = 1;
    p.hasTorch = true;
    p.hasSpear = true;
    p.hunger = 64;
    world.addFire(p.x + 60, p.y + 40);
    world.addWall(p.x - 70, p.y - 30);
    creatures.spawnWolves(3, p);
    const ws = creatures.wolves;
    if (ws[0]) { ws[0].x = p.x + 150; ws[0].y = p.y - 40; }
    if (ws[1]) { ws[1].x = p.x - 130; ws[1].y = p.y + 80; }
    if (ws[2]) { ws[2].x = p.x + 40; ws[2].y = p.y + 160; }
    return { screen: 'play', best: 3 };
  }
  if (name === 'end') {
    // The morning after a long run: the game-over screen with a real tally.
    w.time = 0.1 * DAY_LENGTH;
    p.dead = true;
    p.hp = 0;
    p.gathered = 148;
    p.kills = 5;
    w.day = 4;
    return { screen: 'over', best: 3 };
  }
  return { screen: 'title', best: 0 };
}
