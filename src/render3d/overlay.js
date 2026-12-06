// 2D overlay drawn above the 3D scene: health bars, names, loot labels, prop prompts, combat text.
import { clamp } from '../core/util.js';
import { MONSTER_MODS } from '../data/enemies.js';
import { RARITY_COLOR } from '../data/skins.js';
import { CURRENCY } from '../data/currency.js';
import { t } from '../core/i18n.js';
import { enemyDisplayName, itemDisplayName } from '../systems/names.js';
import { lootColor } from './actors.js';

const FONT = 'Georgia, "Noto Serif SC", "Source Han Serif SC", "Songti SC", SimSun, "Microsoft YaHei", serif';

function outlined(ctx, text, x, y, color) {
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.lineWidth = 3.5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** project(x, height, y) → { x, y, ok } in overlay pixels. */
export function drawOverlay(ctx, w, h, g, project) {
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.globalAlpha = 1;

  for (const e of g.enemies) {
    if (e.dead || !e.awake || e.def.ai === 'boss' || e.frozen) continue;
    const named = e.rarity === 'rare' || e.rarity === 'magic';
    if (e.life >= e.maxLife && !named) continue;
    const s = project(e.x, e.r * 2.4 + 22, e.y);
    if (!s.ok) continue;
    const bw = clamp(e.r * 2.6, 30, 90), bx = s.x - bw / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(bx - 1, s.y - 1, bw + 2, 6);
    ctx.fillStyle = e.shock > 0 ? '#8fe0ff' : e.burn ? '#ff9a3a' : '#d8413a';
    ctx.fillRect(bx, s.y, bw * clamp(e.life / e.maxLife, 0, 1), 4);
    if (named) {
      ctx.font = e.rarity === 'rare' ? `bold 14px ${FONT}` : `13px ${FONT}`;
      outlined(ctx, enemyDisplayName(e), s.x, s.y - 17, RARITY_COLOR[e.rarity]);
      const mods = e.mods.map(m => t(MONSTER_MODS[m].name)).join(' · ');
      if (mods) { ctx.font = `11px ${FONT}`; outlined(ctx, mods, s.x, s.y - 5, '#c9c2b4'); }
    }
  }

  ctx.font = `13px ${FONT}`;
  for (const l of g.loot) {
    if (l.t < 0.35) continue;
    // filtered items stay unlabelled until you stand next to them; plain normals never get a label
    if (l.item && !l.near && (l.hidden || (l.item.rarity === 'normal' && !l.manual))) continue;
    const s = project(l.x, 34, l.y);
    if (!s.ok) continue;
    const text = l.item ? `${l.near ? '[F] ' : ''}${itemDisplayName(l.item)}` : `${l.currency.count > 1 ? l.currency.count + '× ' : ''}${t((CURRENCY[l.currency.id] || {}).name || l.currency.id)}`;
    const color = lootColor(l), tw = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(s.x - tw / 2, s.y - 13, tw, 18);
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    ctx.strokeRect(s.x - tw / 2 + 0.5, s.y - 12.5, tw - 1, 17);
    ctx.fillStyle = color;
    ctx.fillText(text, s.x, s.y);
  }

  ctx.font = `bold 14px ${FONT}`;
  for (const pr of g.props) {
    if (!pr.label || pr.dead) continue;
    const s = project(pr.x, (pr.h || 70) + 26, pr.y);
    if (s.ok) outlined(ctx, t(pr.label), s.x, s.y, pr.color || '#ffffff');
  }

  for (const ft of g.texts) {
    const s = project(ft.x, 46, ft.y);
    if (!s.ok) continue;
    const k = ft.t / ft.dur;
    const pop = k < 0.15 ? 1 + (1 - k / 0.15) * 0.5 : 1;
    ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
    ctx.font = `bold ${Math.round(ft.size * pop * 1.15)}px ${FONT}`;
    outlined(ctx, ft.txt, s.x, s.y, ft.color);
  }
  ctx.globalAlpha = 1;

  if (g.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${g.fade})`; ctx.fillRect(0, 0, w, h); }
}
