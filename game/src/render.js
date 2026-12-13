// Canvas rendering: hand-drawn terrain and unit silhouettes, range overlays that
// tint the board without hiding it, and floating combat text.
import { COLS, ROWS } from './terrain.js';

export const TILE = 72;
const W = COLS * TILE, H = ROWS * TILE;

// Deterministic per-tile noise so the meadow never shimmers between frames.
function noise(x, y, salt) {
  let n = (x * 374761393 + y * 668265263 + salt * 1274126177) >>> 0;
  n = (n ^ (n >> 13)) >>> 0; n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function drawTerrain(ctx, map, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = x * TILE, py = y * TILE, kind = map.grid[y][x];
    const base = (x + y) % 2 === 0 ? '#3d5a2a' : '#37522a';
    ctx.fillStyle = kind === '~' || kind === 'B' ? '#2c5a78' : kind === 'H' ? '#6b6242' : base;
    ctx.fillRect(px, py, TILE, TILE);
    // grass tufts
    ctx.strokeStyle = 'rgba(140,190,100,.35)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const gx = px + 8 + noise(x, y, i) * 54, gy = py + 12 + noise(y, x, i + 9) * 50;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 6); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 7); ctx.stroke();
    }
    if (kind === 'F') drawTree(ctx, px + 22, py + 46, 1); 
    if (kind === 'F') drawTree(ctx, px + 50, py + 40, 0.8);
    if (kind === 'H') {
      ctx.fillStyle = '#7d734e';
      ctx.beginPath(); ctx.moveTo(px + 6, py + 58); ctx.lineTo(px + 36, py + 16); ctx.lineTo(px + 66, py + 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#948a5e';
      ctx.beginPath(); ctx.moveTo(px + 36, py + 16); ctx.lineTo(px + 50, py + 36); ctx.lineTo(px + 36, py + 40); ctx.lineTo(px + 24, py + 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8b64c'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('\u25B2', px + 36, py + 15);
    }
    if (kind === 'W') {
      ctx.fillStyle = '#5a5348'; ctx.fillRect(px + 3, py + 10, TILE - 6, TILE - 16);
      ctx.fillStyle = '#6e6658'; ctx.fillRect(px + 3, py + 10, TILE - 6, 10);
      ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) { ctx.beginPath(); ctx.moveTo(px + 3, py + 28 + r * 14); ctx.lineTo(px + TILE - 3, py + 28 + r * 14); ctx.stroke(); }
      for (let c = 0; c < 3; c++) { ctx.beginPath(); ctx.moveTo(px + 20 + c * 17 + (noise(x, y, c) * 4), py + 10); ctx.lineTo(px + 20 + c * 17, py + TILE - 6); ctx.stroke(); }
      ctx.fillStyle = 'rgba(120,160,90,.5)';
      ctx.beginPath(); ctx.ellipse(px + 16, py + 16, 10, 5, 0.4, 0, 7); ctx.fill();
    }
    if (kind === '~') {
      ctx.strokeStyle = 'rgba(190,230,255,.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const wy = py + 22 + i * 26 + Math.sin(time / 700 + x + i) * 2;
        ctx.beginPath();
        for (let s = 0; s <= 4; s++) ctx.lineTo(px + 8 + s * 14, wy + Math.sin(s * 1.6 + time / 500) * 3);
        ctx.stroke();
      }
    }
    if (kind === 'B') {
      ctx.fillStyle = '#8a6a42'; ctx.fillRect(px, py + 12, TILE, TILE - 24);
      ctx.strokeStyle = 'rgba(60,40,20,.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + 8 + i * 14, py + 12); ctx.lineTo(px + 8 + i * 14, py + TILE - 12); ctx.stroke(); }
      ctx.fillStyle = '#6e5433'; ctx.fillRect(px, py + 8, TILE, 6); ctx.fillRect(px, py + TILE - 14, TILE, 6);
    }
    if (kind === 'S') {
      const glow = 0.5 + Math.sin(time / 600) * 0.18;
      ctx.fillStyle = `rgba(232,182,76,${glow * 0.35})`;
      ctx.beginPath(); ctx.arc(px + 36, py + 36, 27, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfc4a8'; ctx.fillRect(px + 28, py + 22, 16, 30);
      ctx.fillStyle = '#e8b64c'; ctx.fillRect(px + 24, py + 16, 24, 7);
      ctx.font = '16px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff2cf';
      ctx.fillText('\u271A', px + 36, py + 42);
    }
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  }
}

function drawTree(ctx, cx, baseY, s) {
  ctx.fillStyle = '#5a4028'; ctx.fillRect(cx - 3 * s, baseY - 14 * s, 6 * s, 15 * s);
  for (const [r, dy, col] of [[19, -18, '#24471f'], [15, -30, '#2d5527'], [10, -41, '#38662f']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(cx - r * s, baseY + dy * s + 12 * s);
    ctx.lineTo(cx, baseY + dy * s - 12 * s); ctx.lineTo(cx + r * s, baseY + dy * s + 12 * s);
    ctx.closePath(); ctx.fill();
  }
}

const PALETTES = {
  player: { body: '#2e5f8a', trim: '#e8b64c', skin: '#e8c39a', dark: '#1d3d59' },
  enemy: { body: '#8a3324', trim: '#d8d2c4', skin: '#c9a37e', dark: '#571f14' },
};

// One silhouette per class: shield, bow, pointed hat, cross-staff, hood, horns, skull, crown.
function drawUnitFigure(ctx, unit, cx, cy, time) {
  const p = PALETTES[unit.side];
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.6;
  const y = cy + bob;
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 19, 6, 0, 0, 7); ctx.fill();
  // cloak / body
  ctx.fillStyle = p.body;
  ctx.beginPath();
  ctx.moveTo(cx - 15, y + 24); ctx.quadraticCurveTo(cx - 14, y - 6, cx - 7, y - 12);
  ctx.lineTo(cx + 7, y - 12); ctx.quadraticCurveTo(cx + 14, y - 6, cx + 15, y + 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.trim; ctx.fillRect(cx - 8, y + 8, 16, 3);
  // head
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(cx, y - 18, 8.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#241a10';
  ctx.beginPath(); ctx.arc(cx - 3, y - 18, 1.3, 0, 7); ctx.arc(cx + 3, y - 18, 1.3, 0, 7); ctx.fill();
  ctx.strokeStyle = p.dark; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  const cls = unit.cls;
  if (cls === 'knight') {
    ctx.fillStyle = '#b9c2cc'; ctx.beginPath(); ctx.arc(cx, y - 19, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 9.5, y - 19, 19, 4);
    ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, y - 28); ctx.quadraticCurveTo(cx + 8, y - 34, cx + 12, y - 26); ctx.stroke();
    ctx.fillStyle = '#8fa3b5'; ctx.strokeStyle = p.trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 12, y - 8); ctx.lineTo(cx + 24, y - 8); ctx.lineTo(cx + 24, y + 8);
    ctx.quadraticCurveTo(cx + 24, y + 18, cx + 18, y + 23); ctx.quadraticCurveTo(cx + 12, y + 18, cx + 12, y + 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b03a2e'; ctx.fillRect(cx + 16.5, y - 4, 3, 16);
    ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 14, y + 4); ctx.lineTo(cx - 22, y - 14); ctx.stroke();
  } else if (cls === 'archer' || cls === 'raiderArcher') {
    ctx.fillStyle = cls === 'archer' ? '#38662f' : '#5a4028';
    ctx.beginPath(); ctx.moveTo(cx - 10, y - 22); ctx.lineTo(cx, y - 32); ctx.lineTo(cx + 10, y - 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + 16, y - 2, 17, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx + 21.5, y - 18); ctx.lineTo(cx + 21.5, y + 14); ctx.stroke();
  } else if (cls === 'mage' || cls === 'hexer') {
    ctx.fillStyle = cls === 'mage' ? '#5b3a8a' : '#2c2c34';
    ctx.beginPath(); ctx.moveTo(cx - 13, y - 21); ctx.lineTo(cx + 3, y - 44); ctx.lineTo(cx + 13, y - 21); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - 14, y - 23, 28, 4);
    ctx.strokeStyle = '#6e5433'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(cx + 17, y + 22); ctx.lineTo(cx + 15, y - 20); ctx.stroke();
    const glow = 0.65 + Math.sin(time / 300 + unit.id) * 0.3;
    ctx.fillStyle = cls === 'mage' ? `rgba(255,150,60,${glow})` : `rgba(150,90,255,${glow})`;
    ctx.beginPath(); ctx.arc(cx + 15, y - 25, 5.5, 0, 7); ctx.fill();
    if (cls === 'hexer') { ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(cx, y - 18, 7.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#241a10'; ctx.beginPath(); ctx.arc(cx - 3, y - 19, 2, 0, 7); ctx.arc(cx + 3, y - 19, 2, 0, 7); ctx.fill(); }
  } else if (cls === 'cleric') {
    ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.arc(cx, y - 20, 9.5, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(cx + 17, y + 22); ctx.lineTo(cx + 17, y - 26); ctx.stroke();
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + 17, y - 30); ctx.lineTo(cx + 17, y - 18);
    ctx.moveTo(cx + 11, y - 25); ctx.lineTo(cx + 23, y - 25); ctx.stroke();
  } else if (cls === 'rogue' || cls === 'skirmisher') {
    ctx.fillStyle = cls === 'rogue' ? '#2c3a34' : '#6e3a24';
    ctx.beginPath(); ctx.arc(cx, y - 17, 10.5, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(cx + 9, y - 8); ctx.lineTo(cx - 9, y - 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx - 13, y + 6); ctx.lineTo(cx - 21, y - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 13, y + 6); ctx.lineTo(cx + 21, y - 4); ctx.stroke();
    if (cls === 'skirmisher') {
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 18, y + 22); ctx.lineTo(cx + 20, y - 26); ctx.stroke();
      ctx.fillStyle = '#d8dee6'; ctx.beginPath(); ctx.moveTo(cx + 16, y - 26); ctx.lineTo(cx + 20, y - 36); ctx.lineTo(cx + 24, y - 26); ctx.closePath(); ctx.fill();
    }
  } else if (cls === 'brute' || cls === 'warden') {
    const big = cls === 'warden' ? 1.22 : 1.08;
    ctx.save(); ctx.translate(cx, y); ctx.scale(big, big); ctx.translate(-cx, -y);
    ctx.strokeStyle = '#d8d2c4'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 8, y - 24); ctx.quadraticCurveTo(cx - 18, y - 30, cx - 17, y - 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 8, y - 24); ctx.quadraticCurveTo(cx + 18, y - 30, cx + 17, y - 38); ctx.stroke();
    ctx.fillStyle = '#3a3a42'; ctx.beginPath(); ctx.arc(cx, y - 19, 10, Math.PI, 0); ctx.fill();
    if (cls === 'warden') {
      ctx.fillStyle = '#e8b64c';
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 8 - 3, y - 27); ctx.lineTo(cx + i * 8, y - 38); ctx.lineTo(cx + i * 8 + 3, y - 27); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#7c241c'; ctx.fillRect(cx - 24, y - 20, 13, 30);
      ctx.fillStyle = '#e8b64c'; ctx.font = '11px Georgia'; ctx.textAlign = 'center'; ctx.fillText('\u2620', cx - 17.5, y);
    }
    ctx.strokeStyle = '#6e5433'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(cx + 15, y + 16); ctx.lineTo(cx + 23, y - 12); ctx.stroke();
    ctx.fillStyle = '#5a5348'; ctx.fillRect(cx + 17, y - 22, 13, 12);
    ctx.restore();
  }
}

export function drawBoard(ctx, view) {
  const { map, units, moveTiles, attackTiles, healTiles, pathTiles, cursor, selected, activeUnit, floaters, projectiles, time, aoeTiles } = view;
  ctx.clearRect(0, 0, W, H);
  drawTerrain(ctx, map, time);
  const tint = (tiles, fill, stroke) => {
    for (const t of tiles || []) {
      ctx.fillStyle = fill; ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.strokeRect(t.x * TILE + 3, t.y * TILE + 3, TILE - 6, TILE - 6); }
    }
  };
  tint(moveTiles, 'rgba(87,167,232,.26)', 'rgba(160,215,255,.75)');
  tint(attackTiles, 'rgba(232,106,87,.20)', 'rgba(255,150,130,.65)');
  tint(healTiles, 'rgba(127,201,107,.34)', 'rgba(180,240,160,.9)');
  tint(aoeTiles, 'rgba(255,140,50,.45)', 'rgba(255,190,90,.95)');
  if (pathTiles?.length) {
    ctx.fillStyle = '#fff2cf';
    for (const t of pathTiles) { ctx.beginPath(); ctx.arc(t.x * TILE + 36, t.y * TILE + 36, 5, 0, 7); ctx.fill(); }
  }
  const sorted = [...units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const cx = u.drawX ?? u.x * TILE + 36, cy = u.drawY ?? u.y * TILE + 40;
    // side ring + readiness
    ctx.strokeStyle = u.side === 'player' ? '#57a7e8' : '#e86a57';
    ctx.lineWidth = u === activeUnit ? 3.6 : 2.2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 21, 7.5, 0, 0, 7); ctx.stroke();
    if (u === selected) {
      const pulse = 24 + Math.sin(time / 220) * 2.5;
      ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 24, pulse, 9, 0, 0, 7); ctx.stroke();
    }
    drawUnitFigure(ctx, u, cx, cy, time);
    // hp bar + ap pips
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(cx - 20, cy - 46, 40, 7);
    ctx.fillStyle = frac > 0.35 ? '#7fc96b' : '#e86a57';
    ctx.fillRect(cx - 19, cy - 45, 38 * frac, 5);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(String(u.hp), cx, cy - 49);
    if (u.side === 'player') {
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = i < u.ap ? '#57a7e8' : 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.arc(cx - 7 + i * 14, cy + 33, 4, 0, 7); ctx.fill();
      }
    }
    if (u.stance) {
      ctx.fillStyle = '#e8b64c'; ctx.font = '13px Georgia';
      ctx.fillText(u.stance === 'shieldwall' ? '\u26E8' : '\u2601', cx + 24, cy - 30);
    }
    if (u.rooted > 0) { ctx.fillStyle = '#b8ab90'; ctx.font = '12px Georgia'; ctx.fillText('\u2693', cx - 24, cy - 30); }
  }
  if (cursor) {
    ctx.strokeStyle = '#fff2cf'; ctx.lineWidth = 3;
    const px = cursor.x * TILE, py = cursor.y * TILE, c = 15;
    ctx.beginPath();
    for (const [sx, sy, dx, dy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) {
      ctx.moveTo(px + sx * TILE + dx * 3, py + sy * TILE + dy * (3 + c));
      ctx.lineTo(px + sx * TILE + dx * 3, py + sy * TILE + dy * 3);
      ctx.lineTo(px + sx * TILE + dx * (3 + c), py + sy * TILE + dy * 3);
    }
    ctx.stroke();
  }
  for (const p of projectiles || []) {
    ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - p.vx * 26, p.y - p.vy * 26); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, 7); ctx.fill();
  }
  ctx.textAlign = 'center';
  for (const f of floaters || []) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.big ? 27 : 20}px Georgia`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}
