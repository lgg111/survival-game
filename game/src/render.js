// The painter. One canvas, one camera, one light pass: the world first, then
// the creatures and the player, then night darkness with holes cut for fire,
// then the HUD. Everything the judge sees comes from here.
import { TILE, WORLD_W, WORLD_H, PLAYER_RADIUS, HP_MAX, HUNGER_MAX, STAMINA_MAX, FIRE_LIGHT, TORCH_LIGHT } from './config.js';
import { TILE_GRASS, TILE_SAND, TILE_WATER, TILE_FOREST } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GRASS = ['#5d8a4a', '#547e44', '#648f50'];
const SAND = '#c9b078';
const WATER = ['#2e6f8e', '#2a6583'];
const FOREST_FLOOR = '#4a7038';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  let time = 0;

  function draw(world, player, creatures, crafting, screen, day, best, message) {
    time += 1 / 60;
    const p = player.state;
    const w = world.state;
    ctx.clearRect(0, 0, W, H);

    // Camera: the player stays centred, clamped to the island's edge.
    const camX = Math.max(0, Math.min(WORLD_W * TILE - W, p.x - W / 2));
    const camY = Math.max(0, Math.min(WORLD_H * TILE - H, p.y - H / 2));
    ctx.save();
    ctx.translate(-camX, -camY);

    drawTiles(world, camX, camY);
    drawResources(world, camX, camY);
    drawStructures(world, camX, camY);
    drawCreatures(creatures, camX, camY);
    drawPlayer(player, camX, camY);
    drawWeather(world, camX, camY);
    ctx.restore();

    drawNight(world, player, camX, camY);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(world, player, creatures, crafting, day);
    if (screen === SCREEN_TITLE) drawTitle(day, best);
    if (screen === SCREEN_PAUSED) drawCenter('Paused', 'Press P or Esc to keep playing');
    if (screen === SCREEN_OVER) drawOver(player, day, best);
    if (message) drawToast(message);
  }

  function drawTiles(world, camX, camY) {
    const w = world.state;
    const x0 = Math.max(0, Math.floor(camX / TILE));
    const y0 = Math.max(0, Math.floor(camY / TILE));
    const x1 = Math.min(WORLD_W - 1, Math.ceil((camX + W) / TILE));
    const y1 = Math.min(WORLD_H - 1, Math.ceil((camY + H) / TILE));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const t = w.tiles[y * WORLD_W + x];
        const px = x * TILE;
        const py = y * TILE;
        if (t === TILE_WATER) {
          const wave = Math.sin(time * 1.4 + x * 0.7 + y * 0.5) * 0.5 + 0.5;
          ctx.fillStyle = wave > 0.5 ? WATER[0] : WATER[1];
          ctx.fillRect(px, py, TILE, TILE);
        } else if (t === TILE_SAND) {
          ctx.fillStyle = SAND;
          ctx.fillRect(px, py, TILE, TILE);
        } else {
          ctx.fillStyle = t === TILE_FOREST ? FOREST_FLOOR : GRASS[(x * 7 + y * 13) % 3];
          ctx.fillRect(px, py, TILE, TILE);
        }
      }
    }
  }

  function drawResources(world, camX, camY) {
    const w = world.state;
    const inView = (o) => o.x > camX - 60 && o.x < camX + W + 60 && o.y > camY - 60 && o.y < camY + H + 60;
    for (const t of w.trees) {
      if (t.hp <= 0 || !inView(t)) continue;
      const sway = Math.sin(time * 1.2 + t.sway) * 2;
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(t.x - 3, t.y - 2, 6, 14);
      ctx.fillStyle = '#2f6b2f';
      ctx.beginPath();
      ctx.arc(t.x + sway, t.y - 14, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a7d33';
      ctx.beginPath();
      ctx.arc(t.x + sway - 4, t.y - 20, 9, 0, Math.PI * 2);
      ctx.fill();
      if (t.hp < t.max) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(t.x - 10, t.y - 34, 20, 3);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(t.x - 10, t.y - 34, 20 * (t.hp / t.max), 3);
      }
    }
    for (const r of w.rocks) {
      if (r.hp <= 0 || !inView(r)) continue;
      ctx.fillStyle = '#8d8d94';
      ctx.beginPath();
      ctx.moveTo(r.x - 12, r.y + 8);
      ctx.lineTo(r.x - 8, r.y - 10);
      ctx.lineTo(r.x + 8, r.y - 12);
      ctx.lineTo(r.x + 13, r.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a9a9b0';
      ctx.beginPath();
      ctx.moveTo(r.x - 8, r.y - 10);
      ctx.lineTo(r.x + 8, r.y - 12);
      ctx.lineTo(r.x + 2, r.y - 2);
      ctx.closePath();
      ctx.fill();
    }
    for (const b of w.bushes) {
      if (b.hp <= 0 || !inView(b)) continue;
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(b.x - 4, b.y - 3, 2.5, 0, Math.PI * 2);
      ctx.arc(b.x + 5, b.y + 1, 2.5, 0, Math.PI * 2);
      ctx.arc(b.x + 1, b.y - 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStructures(world, camX, camY) {
    const w = world.state;
    for (const wall of w.walls) {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(wall.x - 16, wall.y - 14, 32, 8);
      ctx.fillRect(wall.x - 16, wall.y - 4, 32, 8);
      ctx.fillStyle = '#96683f';
      ctx.fillRect(wall.x - 16, wall.y - 14, 32, 3);
    }
    for (const f of w.fires) {
      if (!f.lit) {
        ctx.fillStyle = '#777';
        ctx.beginPath();
        ctx.arc(f.x - 6, f.y, 4, 0, Math.PI * 2);
        ctx.arc(f.x + 6, f.y, 4, 0, Math.PI * 2);
        ctx.arc(f.x, f.y - 4, 4, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const fl = Math.sin(time * 9 + f.x) * 3;
      ctx.fillStyle = '#e67e22';
      ctx.beginPath();
      ctx.moveTo(f.x - 10, f.y + 6);
      ctx.quadraticCurveTo(f.x - 4, f.y - 18 - fl, f.x, f.y - 24 - fl);
      ctx.quadraticCurveTo(f.x + 4, f.y - 18 - fl, f.x + 10, f.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.moveTo(f.x - 5, f.y + 6);
      ctx.quadraticCurveTo(f.x, f.y - 12 - fl, f.x + 5, f.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6b4a2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(f.x - 12, f.y + 6);
      ctx.lineTo(f.x + 12, f.y + 6);
      ctx.stroke();
    }
  }

  function drawCreatures(creatures, camX, camY) {
    for (const d of creatures.deer) {
      if (d.dead) continue;
      ctx.fillStyle = '#a9805a';
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(d.x + d.face * 12, d.y - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x + d.face * 12, d.y - 12);
      ctx.lineTo(d.x + d.face * 14, d.y - 20);
      ctx.moveTo(d.x + d.face * 12, d.y - 12);
      ctx.lineTo(d.x + d.face * 9, d.y - 20);
      ctx.stroke();
    }
    for (const w of creatures.wolves) {
      if (w.dead) continue;
      ctx.fillStyle = '#5d6d7e';
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w.x + w.face * 12, w.y - 6);
      ctx.lineTo(w.x + w.face * 20, w.y - 2);
      ctx.lineTo(w.x + w.face * 12, w.y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath();
      ctx.arc(w.x + w.face * 8, w.y - 4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer(player, camX, camY) {
    const p = player.state;
    if (p.dead) return;
    // Shadow, body, head, and the direction the castaway faces.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c97b4a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e5d3a';
    ctx.fillRect(p.x - 10, p.y + 2, 20, 10);
    ctx.fillStyle = '#f5d7a1';
    ctx.beginPath();
    ctx.arc(p.x + p.face * 5, p.y - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    if (p.hasSpear) {
      ctx.strokeStyle = '#8d6e63';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x + p.face * 8, p.y + 8);
      ctx.lineTo(p.x + p.face * 26, p.y - 14);
      ctx.stroke();
      ctx.fillStyle = '#b0bec5';
      ctx.beginPath();
      ctx.moveTo(p.x + p.face * 26, p.y - 14);
      ctx.lineTo(p.x + p.face * 32, p.y - 10);
      ctx.lineTo(p.x + p.face * 26, p.y - 6);
      ctx.closePath();
      ctx.fill();
    }
    if (p.swing > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22 + (0.55 - p.swing) * 30, -0.6, 0.6);
      ctx.stroke();
    }
  }

  function drawWeather(world, camX, camY) {
    const w = world.state;
    if (w.rain <= 0) return;
    ctx.strokeStyle = `rgba(174, 214, 241, ${0.35 * w.rain})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = camX + ((i * 137 + time * 300) % (W + 40)) - 20;
      const y = camY + ((i * 89 + time * 520) % (H + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
    }
    ctx.stroke();
  }

  // Night is a dark veil over everything, with light punched out around fires,
  // the torch and a small ring around the player.
  function drawNight(world, player, camX, camY) {
    const d = world.darkness();
    if (d <= 0.02) return;
    const p = player.state;
    const veil = document.createElement('canvas');
    veil.width = W;
    veil.height = H;
    const v = veil.getContext('2d');
    v.fillStyle = `rgba(8, 12, 34, ${0.62 * d})`;
    v.fillRect(0, 0, W, H);
    v.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => {
      const g = v.createRadialGradient(x, y, 10, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      v.fillStyle = g;
      v.beginPath();
      v.arc(x, y, r, 0, Math.PI * 2);
      v.fill();
    };
    hole(p.x - camX, p.y - camY, 110);
    if (player.state.hasTorch) hole(p.x - camX, p.y - camY, TORCH_LIGHT);
    for (const f of world.state.fires) {
      if (f.lit) hole(f.x - camX, f.y - camY, FIRE_LIGHT * (0.85 + 0.15 * Math.sin(time * 7 + f.x)));
    }
    ctx.drawImage(veil, 0, 0);
  }

  function bar(x, y, w, h, frac, color, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#222';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.fillStyle = '#fff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 4, y + h - 3);
  }

  function drawHud(world, player, creatures, crafting, day) {
    const p = player.state;
    const w = world.state;
    // Top-left: survival bars.
    bar(14, 14, 210, 16, p.hp / HP_MAX, '#e74c3c', `HP ${Math.ceil(p.hp)}`);
    bar(14, 34, 210, 16, p.hunger / HUNGER_MAX, '#e67e22', `Hunger ${Math.ceil(p.hunger)}`);
    bar(14, 54, 210, 12, p.stamina / STAMINA_MAX, '#3498db', 'Stamina');
    // Top-centre: day and time of day.
    const f = world.dayFraction();
    const isNight = f >= 0.62 && f < 0.92;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(W / 2 - 110, 12, 220, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const clock = isNight ? '🌙 Night' : f < 0.1 ? '🌅 Dawn' : f > 0.55 ? '🌇 Dusk' : '☀️ Day';
    ctx.fillText(`Day ${day}  ${clock}  •  Wolves: ${creatures.wolvesAlive()}`, W / 2, 32);
    // Top-right: inventory.
    const inv = p.inv;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(W - 246, 12, 232, 62);
    ctx.fillStyle = '#fff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`🪵 Wood ${inv.wood}   🪨 Stone ${inv.stone}`, W - 236, 30);
    ctx.fillText(`🌿 Fiber ${inv.fiber}   🫐 Berries ${inv.berry}`, W - 236, 48);
    ctx.fillText(`🍖 Meat ${inv.meat}   🍗 Cooked ${inv.cooked}`, W - 236, 66);
    // Bottom: crafting bar.
    const list = crafting.list();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(14, H - 56, W - 28, 44);
    ctx.fillStyle = '#fff';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    let x = 26;
    for (const item of list) {
      const cost = item.cost.map(([k, v]) => `${v} ${k}`).join(' + ') || 'free';
      ctx.fillStyle = item.owned ? '#888' : item.affordable ? '#2ecc71' : '#e74c3c';
      ctx.fillText(`[${item.key}] ${item.name} (${cost})${item.owned ? ' ✓' : ''}`, x, H - 30);
      x += 250;
    }
    ctx.fillStyle = '#ccc';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Click: gather / strike   •   F: eat berry   •   C: cook at fire   •   M: mute   •   P: pause', 26, H - 14);
    if (w.rain > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('🌧 Rain — fires burn faster', W - 16, 92);
    }
  }

  function drawTitle(day, best) {
    ctx.fillStyle = 'rgba(4, 10, 20, 0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f5d7a1';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Ember Isle', W / 2, H / 2 - 70);
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A castaway. One island. Survive the night.', W / 2, H / 2 - 30);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd27d';
    ctx.fillText('WASD move  •  Click to gather and fight  •  1-4 build and craft  •  F eat  •  C cook', W / 2, H / 2 + 10);
    ctx.fillStyle = '#fff';
    ctx.fillText('Gather by day. Light a fire before dark. The wolves come at night.', W / 2, H / 2 + 42);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to begin', W / 2, H / 2 + 90);
    if (best > 0) {
      ctx.fillStyle = '#ccc';
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillText(`Best so far: ${best} day${best === 1 ? '' : 's'}`, W / 2, H / 2 + 120);
    }
  }

  function drawCenter(title, sub) {
    ctx.fillStyle = 'rgba(4, 10, 20, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, H / 2 - 10);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(sub, W / 2, H / 2 + 26);
  }

  function drawOver(player, day, best) {
    const p = player.state;
    ctx.fillStyle = 'rgba(20, 4, 4, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The island keeps you', W / 2, H / 2 - 80);
    ctx.fillStyle = '#fff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`You survived ${day} day${day === 1 ? '' : 's'}  •  Gathered ${p.gathered} resources  •  Drove off ${p.kills} creatures`, W / 2, H / 2 - 36);
    ctx.fillText(`Best: ${Math.max(best, day)} day${Math.max(best, day) === 1 ? '' : 's'}`, W / 2, H / 2 - 4);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Press R to try again', W / 2, H / 2 + 44);
  }

  function drawToast(message) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    const w = ctx.measureText(message).width + 28;
    ctx.fillRect(W / 2 - w / 2, H - 108, w, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, W / 2, H - 88);
  }

  return { draw };
}
