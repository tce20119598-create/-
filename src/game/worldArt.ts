import type { SpriteBank } from './sprites';
import type { BgStar, Collectible, Obstacle, SideProp, SkyCloud } from './types';

export const INK = '#5c4033';
export const SKY_TOP = '#e0f2f6';
export const SKY_BOTTOM = '#eef8fa';
export const STAR_FILL = '#cbe9f1';
export const GRASS_FAR = '#e2f1d1';
export const GRASS_NEAR = '#d7ecc2';
export const GRASS_HILL = '#cee6b4';
export const TRACK_CENTER = '#fcf8ec';
export const TRACK_SIDE = '#f5f6e6';
export const TRACK_DASH = '#c6dfe6';

/** Draw a soft rounded 5-point star matching Sheet 3's background stars */
export function drawRoundedStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  fill: string,
  strokeColor?: string,
  lineWidth = 0,
  rotation = 0
) {
  const innerR = outerR * 0.56;
  const pts = 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / pts - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeColor && lineWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

/** Draw a soft 4-leaf clover matching Gorongi's tail mark and Sheet 2 clover sprite */
export function drawClover(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  withOutline = true,
  fill = '#9ec977'
) {
  ctx.save();
  ctx.translate(x, y);
  const r = size * 0.34;
  const d = size * 0.25;

  // Stem
  ctx.beginPath();
  ctx.moveTo(0, size * 0.12);
  ctx.quadraticCurveTo(size * 0.12, size * 0.52, -size * 0.04, size * 0.72);
  ctx.lineCap = 'round';
  if (withOutline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, size * 0.19);
    ctx.stroke();
  }
  ctx.strokeStyle = '#89b862';
  ctx.lineWidth = Math.max(1.2, size * 0.09);
  ctx.stroke();

  // Four round heart-ish leaves
  const angles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
  if (withOutline) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    for (const a of angles) {
      const lx = Math.cos(a + Math.PI / 4) * d;
      const ly = Math.sin(a + Math.PI / 4) * d;
      ctx.moveTo(lx + r + size * 0.09, ly);
      ctx.arc(lx, ly, r + size * 0.09, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const a of angles) {
    const lx = Math.cos(a + Math.PI / 4) * d;
    const ly = Math.sin(a + Math.PI / 4) * d;
    ctx.moveTo(lx + r, ly);
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
  }
  ctx.fill();

  // Cute tiny highlight dot
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(-d * 0.9, -d * 0.95, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Draw a pastel peach matching Darongi's shell */
export function drawPeach(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  const lw = Math.max(2, size * 0.11);

  // Leaf
  ctx.save();
  ctx.translate(size * 0.18, -size * 0.56);
  ctx.rotate(0.45);
  ctx.beginPath();
  ctx.ellipse(size * 0.2, 0, size * 0.28, size * 0.15, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#a5cb7f';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw * 0.85;
  ctx.stroke();
  ctx.restore();

  // Stem
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.35);
  ctx.quadraticCurveTo(size * 0.05, -size * 0.68, size * 0.18, -size * 0.72);
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Plump peach body (two soft lobes)
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.32);
  ctx.bezierCurveTo(size * 0.66, -size * 0.68, size * 0.92, size * 0.14, 0, size * 0.68);
  ctx.bezierCurveTo(-size * 0.92, size * 0.14, -size * 0.66, -size * 0.68, 0, -size * 0.32);
  ctx.closePath();
  ctx.fillStyle = '#f6b4b4';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Soft cream cheek highlight
  ctx.fillStyle = 'rgba(255, 250, 245, 0.75)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.26, -size * 0.08, size * 0.16, size * 0.23, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Cute tiny pink blush bottom
  ctx.fillStyle = 'rgba(235, 130, 140, 0.28)';
  ctx.beginPath();
  ctx.arc(size * 0.18, size * 0.2, size * 0.28, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Draw a chunky pastel heart */
export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  const s = size * 0.55;
  ctx.moveTo(0, s * 0.7);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.9, -s * 1.35, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.9, -s * 1.35, s * 1.4, -s * 0.2, 0, s * 0.7);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.2, size * 0.12);
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** Draw puffy soft white cloud with dashed or soft cocoa outline */
export function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(-36, 12);
  ctx.arc(-24, 2, 16, Math.PI * 0.5, Math.PI * 1.45);
  ctx.arc(-4, -8, 20, Math.PI * 1.05, Math.PI * 1.88);
  ctx.arc(18, -2, 15, Math.PI * 1.25, Math.PI * 2.15);
  ctx.arc(28, 6, 11, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#cde2e8';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 6]);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawSkyAndHills(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  time: number,
  stars: BgStar[],
  clouds: SkyCloud[]
) {
  // Soft mint-blue gradient sky matching Sheet 3
  const grad = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, horizonY + 30);

  // Subtle pastel background stars (Sheet 3 signature motif!)
  for (const s of stars) {
    const bob = Math.sin(time * 0.9 + s.phase) * 4;
    const pulse = 0.9 + Math.sin(time * 1.4 + s.phase) * 0.1;
    drawRoundedStar(ctx, s.x * w, s.y * h + bob, s.size * pulse, STAR_FILL, undefined, 0, s.rot + Math.sin(time * 0.5 + s.phase) * 0.08);
  }

  // Fluffy dashed-outline clouds
  for (const c of clouds) {
    drawCloud(ctx, c.x * w, c.y * h, c.scale * (w / 400));
  }

  // Distant rolling pistachio hills with thick warm brown outlines
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-20, horizonY + 22);
  ctx.quadraticCurveTo(w * 0.18, horizonY - 46, w * 0.42, horizonY - 8);
  ctx.quadraticCurveTo(w * 0.72, horizonY - 56, w + 20, horizonY - 10);
  ctx.lineTo(w + 20, horizonY + 24);
  ctx.closePath();
  ctx.fillStyle = GRASS_HILL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Closer softer grass curve
  ctx.beginPath();
  ctx.moveTo(-20, horizonY + 22);
  ctx.quadraticCurveTo(w * 0.28, horizonY - 22, w * 0.56, horizonY - 2);
  ctx.quadraticCurveTo(w * 0.84, horizonY - 26, w + 20, horizonY + 2);
  ctx.lineTo(w + 20, horizonY + 24);
  ctx.closePath();
  ctx.fillStyle = GRASS_FAR;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

export interface TrackMetrics {
  horizonY: number;
  bottomY: number;
  topHalfW: number;
  bottomHalfW: number;
  centerX: number;
}

export function getTrackMetrics(w: number, h: number): TrackMetrics {
  return {
    horizonY: h * 0.27,
    bottomY: h * 0.94,
    topHalfW: w * 0.155,
    bottomHalfW: w * 0.455,
    centerX: w * 0.5,
  };
}

/** Non-linear perspective curve so objects accelerate visually toward the player */
export function depthToScreen(z: number, m: TrackMetrics) {
  const t = Math.pow(Math.max(0, z), 1.72);
  const y = m.horizonY + (m.bottomY - m.horizonY) * t;
  const halfW = m.topHalfW + (m.bottomHalfW - m.topHalfW) * t;
  const scale = 0.22 + 1.08 * t;
  return { t, y, halfW, scale };
}

export function laneToX(lanePos: number, halfW: number, centerX: number): number {
  // lanePos: 0 -> left (-2/3), 1 -> center (0), 2 -> right (+2/3)
  const norm = (lanePos - 1) * (2 / 3);
  return centerX + norm * halfW;
}

export function drawTrack(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  m: TrackMetrics,
  scrollOffset: number
) {
  // Soft grass meadow floor
  const grassGrad = ctx.createLinearGradient(0, m.horizonY, 0, h);
  grassGrad.addColorStop(0, GRASS_FAR);
  grassGrad.addColorStop(1, GRASS_NEAR);
  ctx.fillStyle = grassGrad;
  ctx.fillRect(0, m.horizonY, w, h - m.horizonY);

  // Subtle graph-paper-inspired faint bands on the grass (homage to Sheet 1!)
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 175, 110, 0.13)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const z = ((i / 8) + scrollOffset * 0.18) % 1;
    const { y } = depthToScreen(z, m);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Outer path curb (warm tan/cream border)
  const curbTop = m.topHalfW + w * 0.015;
  const curbBot = m.bottomHalfW + w * 0.042;
  ctx.beginPath();
  ctx.moveTo(m.centerX - curbTop, m.horizonY);
  ctx.lineTo(m.centerX + curbTop, m.horizonY);
  ctx.lineTo(m.centerX + curbBot, h + 10);
  ctx.lineTo(m.centerX - curbBot, h + 10);
  ctx.closePath();
  ctx.fillStyle = '#e9e1cf';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Three lanes with soft alternating cream & pistachio-ivory fills
  const laneFills = [TRACK_SIDE, TRACK_CENTER, TRACK_SIDE];
  for (let lane = 0; lane < 3; lane++) {
    const fL = -1 + (lane * 2) / 3;
    const fR = -1 + ((lane + 1) * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(m.centerX + fL * m.topHalfW, m.horizonY);
    ctx.lineTo(m.centerX + fR * m.topHalfW, m.horizonY);
    ctx.lineTo(m.centerX + fR * (m.bottomHalfW + (m.bottomHalfW - m.topHalfW) * 0.18), h + 10);
    ctx.lineTo(m.centerX + fL * (m.bottomHalfW + (m.bottomHalfW - m.topHalfW) * 0.18), h + 10);
    ctx.closePath();
    ctx.fillStyle = laneFills[lane];
    ctx.fill();
  }

  // Rolling stepping-stone seam marks along track to convey speed crisply
  ctx.save();
  const stripeCount = 10;
  for (let i = 0; i < stripeCount; i++) {
    const z = ((i / stripeCount) + scrollOffset) % 1;
    const { y, halfW, scale } = depthToScreen(z, m);
    if (y > h + 5) continue;
    ctx.fillStyle = 'rgba(218, 206, 178, 0.36)';
    ctx.beginPath();
    ctx.roundRect(m.centerX - halfW * 0.96, y - 2 * scale, halfW * 1.92, Math.max(1.5, 4.5 * scale), 4 * scale);
    ctx.fill();
  }
  ctx.restore();

  // Dashed lane divider lines (signature Sheet 3 bubble dashed style!)
  ctx.save();
  ctx.strokeStyle = TRACK_DASH;
  ctx.lineCap = 'round';
  for (const frac of [-1 / 3, 1 / 3]) {
    const dashCount = 12;
    for (let i = 0; i < dashCount; i++) {
      const z0 = ((i / dashCount) + scrollOffset) % 1;
      const z1 = Math.min(1.06, z0 + 0.042);
      const p0 = depthToScreen(z0, m);
      const p1 = depthToScreen(z1, m);
      ctx.beginPath();
      ctx.moveTo(m.centerX + frac * p0.halfW, p0.y);
      ctx.lineTo(m.centerX + frac * p1.halfW, p1.y);
      ctx.lineWidth = Math.max(2, 5.5 * p0.scale);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Soft white-dotted inner curb edge lines
  ctx.save();
  ctx.strokeStyle = 'rgba(92, 64, 51, 0.48)';
  ctx.lineWidth = 2.4;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(m.centerX + sign * m.topHalfW, m.horizonY);
    ctx.lineTo(m.centerX + sign * (m.bottomHalfW + (m.bottomHalfW - m.topHalfW) * 0.18), h + 10);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSideProp(
  ctx: CanvasRenderingContext2D,
  prop: SideProp,
  m: TrackMetrics,
  w: number,
  sprites: SpriteBank,
  time: number
) {
  const { y, halfW, scale } = depthToScreen(prop.z, m);
  if (y < m.horizonY - 5 || y > m.bottomY + 120) return;

  const sideMargin = halfW + w * (0.095 + prop.offsetX * 0.12) * Math.max(0.55, scale);
  const x = m.centerX + prop.side * sideMargin;
  const s = scale * prop.scale;
  const lw = Math.max(1.5, 3 * Math.min(1.2, s));

  ctx.save();
  ctx.translate(x, y);

  if (prop.kind === 'bush') {
    // Shadow
    ctx.fillStyle = 'rgba(92, 64, 51, 0.1)';
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, 26 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Puffy bush
    ctx.beginPath();
    ctx.arc(-11 * s, -8 * s, 14 * s, 0, Math.PI * 2);
    ctx.arc(10 * s, -7 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(0, -16 * s, 16 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#c4e3a7';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke();
    // Inner clean puff fill
    ctx.beginPath();
    ctx.arc(-11 * s, -8 * s, 12.2 * s, 0, Math.PI * 2);
    ctx.arc(10 * s, -7 * s, 11.2 * s, 0, Math.PI * 2);
    ctx.arc(0, -16 * s, 14.2 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#c4e3a7';
    ctx.fill();
    // Little pink flower bud
    ctx.fillStyle = '#f8c5cc';
    ctx.beginPath();
    ctx.arc(6 * s, -15 * s, 3.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b8';
    ctx.beginPath();
    ctx.arc(6 * s, -15 * s, 1.5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'tree') {
    ctx.fillStyle = 'rgba(92, 64, 51, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, 3 * s, 24 * s, 6.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Trunk
    ctx.fillStyle = '#d8b694';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(-7 * s, -24 * s, 14 * s, 26 * s, 5 * s);
    ctx.fill();
    ctx.stroke();
    // Crown
    ctx.fillStyle = '#b9dfa0';
    ctx.beginPath();
    ctx.arc(0, -34 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tiny cute peach fruit dots
    ctx.fillStyle = '#f6b4b4';
    ctx.beginPath();
    ctx.arc(-8 * s, -32 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.arc(9 * s, -38 * s, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'daisy') {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 6 * s, -8 * s + Math.sin(a) * 6 * s, 4.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.arc(0, -8 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.2, lw * 0.6);
    ctx.stroke();
  } else if (prop.kind === 'clover') {
    drawClover(ctx, 0, -6 * s, 14 * s, false, '#a5cf7e');
  } else if (prop.kind === 'mushroom') {
    ctx.fillStyle = '#fff6e8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.9;
    ctx.beginPath();
    ctx.roundRect(-6 * s, -12 * s, 12 * s, 13 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f7c2c4';
    ctx.beginPath();
    ctx.ellipse(0, -14 * s, 13 * s, 9 * s, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(0, -10 * s, -13 * s, -14 * s);
    ctx.fill();
    ctx.stroke();
  } else if (prop.kind === 'urongi' && sprites.urongi) {
    // Original Urongi cheering from the grass!
    const img = sprites.urongi;
    const bounce = Math.abs(Math.sin(time * 5 + prop.offsetX * 10)) * 5 * s;
    const targetW = 48 * s;
    const targetH = targetW * (img.naturalHeight / img.naturalWidth);
    ctx.fillStyle = 'rgba(92, 64, 51, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, targetW * 0.34, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, -targetW / 2, -targetH - bounce, targetW, targetH);
  } else if (prop.kind === 'darongi' && sprites.darongi) {
    // Original Darongi cheering from the grass!
    const img = sprites.darongi;
    const bounce = Math.abs(Math.sin(time * 3.8 + prop.offsetX * 7)) * 3 * s;
    const targetW = 44 * s;
    const targetH = targetW * (img.naturalHeight / img.naturalWidth);
    ctx.fillStyle = 'rgba(92, 64, 51, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, targetW * 0.36, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, -targetW / 2, -targetH - bounce, targetW, targetH);
  }

  ctx.restore();
}

export function drawCollectible(
  ctx: CanvasRenderingContext2D,
  c: Collectible,
  m: TrackMetrics,
  time: number
) {
  const { y, halfW, scale } = depthToScreen(c.z, m);
  const x = laneToX(c.lane, halfW, m.centerX);
  const bob = Math.sin(time * 5.2 + c.bobOffset) * 5.5 * scale;
  const pulse = c.kind === 'heart' ? 1 + Math.sin(time * 7.5 + c.bobOffset) * 0.08 : 1;
  const s = scale * pulse * (c.kind === 'peach' || c.kind === 'heart' ? 1.15 : c.kind === 'star' ? 1.0 : 0.92);

  // Soft ground shadow
  ctx.save();
  ctx.fillStyle = 'rgba(92, 64, 51, 0.13)';
  ctx.beginPath();
  ctx.ellipse(x, y, 16 * s, 5.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  const cy = y - 26 * scale + bob;
  // Soft sticker glow behind rare items
  if (c.kind === 'peach' || c.kind === 'star' || c.kind === 'heart') {
    ctx.fillStyle =
      c.kind === 'heart'
        ? 'rgba(255, 210, 222, 0.85)'
        : c.kind === 'peach'
        ? 'rgba(255, 224, 224, 0.7)'
        : 'rgba(255, 246, 200, 0.75)';
    ctx.beginPath();
    ctx.arc(x, cy, 26 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  if (c.kind === 'clover') {
    drawClover(ctx, x, cy, 24 * s, true, '#9ec977');
  } else if (c.kind === 'star') {
    drawRoundedStar(ctx, x, cy, 21 * s, '#ffe58f', INK, Math.max(2, 2.8 * s), Math.sin(time * 2.5 + c.bobOffset) * 0.25);
    // Cute white sparkle glint
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - 4 * s, cy - 5 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.kind === 'heart') {
    drawHeart(ctx, x, cy + 2 * s, 26 * s, '#ff8fa3');
    // Tiny white shine highlight on heart cheek
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.ellipse(x - 6.5 * s, cy - 5 * s, 3.4 * s, 2.1 * s, -0.55, 0, Math.PI * 2);
    ctx.fill();
    // Little floating +1 sparkle dot above heart
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.4, 2 * s);
    ctx.beginPath();
    ctx.arc(x + 12 * s, cy - 12 * s, 6.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e25c79';
    ctx.font = `900 ${Math.round(9 * s)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', x + 12 * s, cy - 11.5 * s);
  } else {
    drawPeach(ctx, x, cy, 22 * s);
  }
  ctx.restore();
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  m: TrackMetrics,
  time: number
) {
  const { y, halfW, scale } = depthToScreen(o.z, m);
  const x = laneToX(o.lane, halfW, m.centerX);
  const lw = Math.max(1.8, 3.6 * Math.min(1.15, scale));

  // Lane width footprint
  const laneW = (halfW * 2) / 3;
  const w = laneW * (o.isTall ? 0.76 : 0.74);

  ctx.save();
  ctx.translate(x, y);

  // Soft shadow underneath
  ctx.fillStyle = 'rgba(92, 64, 51, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, w * 0.52, 8.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (o.kind === 'log') {
    // Low jumpable cinnamon wooden log with little sage sprout!
    const h = 30 * scale;
    ctx.fillStyle = '#d7b18e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h, w, h, h * 0.45);
    ctx.fill();
    ctx.stroke();

    // Lighter wood top highlight
    ctx.fillStyle = '#e7caa9';
    ctx.beginPath();
    ctx.roundRect(-w * 0.36, -h + 4 * scale, w * 0.72, h * 0.32, 6 * scale);
    ctx.fill();

    // Bark dashes
    ctx.strokeStyle = '#b48a66';
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, -h * 0.42);
    ctx.lineTo(w * 0.14, -h * 0.42);
    ctx.stroke();

    // End swirl ring
    ctx.fillStyle = '#f2dec5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.85;
    ctx.beginPath();
    ctx.ellipse(w * 0.38, -h * 0.5, h * 0.28, h * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny sprout on top
    ctx.fillStyle = '#a5cb7f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 0.7;
    ctx.beginPath();
    ctx.ellipse(-w * 0.18, -h - 6 * scale, 9 * scale, 5 * scale, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (o.kind === 'hedge') {
    // Low jumpable puffy clover bush
    const h = 34 * scale;
    const puffs: [number, number, number][] = [
      [-w * 0.3, -h * 0.42, h * 0.45],
      [w * 0.3, -h * 0.42, h * 0.45],
      [-w * 0.12, -h * 0.62, h * 0.5],
      [w * 0.14, -h * 0.6, h * 0.48],
    ];
    ctx.fillStyle = INK;
    ctx.beginPath();
    for (const [px, py, r] of puffs) {
      ctx.moveTo(px + r + lw * 0.75, py);
      ctx.arc(px, py, r + lw * 0.75, 0, Math.PI * 2);
    }
    ctx.roundRect(-w * 0.42, -h * 0.42, w * 0.84, h * 0.44 + lw * 0.4, 8 * scale);
    ctx.fill();

    ctx.fillStyle = '#b9e09b';
    ctx.beginPath();
    for (const [px, py, r] of puffs) {
      ctx.moveTo(px + r, py);
      ctx.arc(px, py, r, 0, Math.PI * 2);
    }
    ctx.roundRect(-w * 0.4, -h * 0.4, w * 0.8, h * 0.4, 6 * scale);
    ctx.fill();

    // Cute soft highlights + tiny peach flowers
    ctx.fillStyle = '#d4f0ba';
    ctx.beginPath();
    ctx.arc(-w * 0.14, -h * 0.74, 5.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    for (const [fx, fy] of [[-w * 0.24, -h * 0.42], [w * 0.2, -h * 0.52]]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8c3c8';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.1 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (o.kind === 'pebble') {
    // Low jumpable smooth pastel stepping rock mound
    const h = 30 * scale;
    ctx.fillStyle = '#dfddd5';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.42, w * 0.46, h * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Highlight
    ctx.fillStyle = '#f2f0ea';
    ctx.beginPath();
    ctx.ellipse(-w * 0.15, -h * 0.62, w * 0.18, h * 0.16, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Little sage moss cap
    ctx.fillStyle = '#b4db96';
    ctx.beginPath();
    ctx.arc(w * 0.16, -h * 0.85, 8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (o.kind === 'mushroom') {
    // Tall un-jumpable cute giant strawberry toadstool!
    const stemW = w * 0.44;
    const stemH = 54 * scale;
    ctx.fillStyle = '#fff7eb';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-stemW / 2, -stemH, stemW, stemH, 10 * scale);
    ctx.fill();
    ctx.stroke();

    // Giant pastel pink/coral mushroom cap
    const capW = w * 0.54;
    const capH = 44 * scale;
    ctx.fillStyle = '#f4a7a7';
    ctx.beginPath();
    ctx.moveTo(-capW, -stemH + 10 * scale);
    ctx.bezierCurveTo(-capW * 1.02, -stemH - capH * 1.05, capW * 1.02, -stemH - capH * 1.05, capW, -stemH + 10 * scale);
    ctx.quadraticCurveTo(0, -stemH + 22 * scale, -capW, -stemH + 10 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cream spots
    ctx.fillStyle = '#fff8ee';
    ctx.beginPath();
    ctx.arc(-capW * 0.42, -stemH - 8 * scale, 9 * scale, 0, Math.PI * 2);
    ctx.arc(capW * 0.28, -stemH - 12 * scale, 10 * scale, 0, Math.PI * 2);
    ctx.arc(0, -stemH - 28 * scale, 6.5 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Cute sleepy-grumpy face on stem so it feels like the same artist's world!
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-7 * scale, -stemH * 0.46, 2.8 * scale, 0, Math.PI * 2);
    ctx.arc(7 * scale, -stemH * 0.46, 2.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4 * scale, -stemH * 0.34);
    ctx.quadraticCurveTo(0, -stemH * 0.4, 4 * scale, -stemH * 0.34);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    ctx.lineCap = 'round';
    ctx.stroke();
  } else if (o.kind === 'crate') {
    // Tall un-jumpable stacked pastel wooden snack boxes!
    const boxW = w * 0.88;
    const boxH = 44 * scale;
    // Bottom box
    ctx.fillStyle = '#f2d3b4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH, boxW, boxH, 9 * scale);
    ctx.fill();
    ctx.stroke();
    // Tape stripe
    ctx.fillStyle = '#faeadd';
    ctx.fillRect(-boxW * 0.14, -boxH + 2 * scale, boxW * 0.28, boxH * 0.36);

    // Top smaller box tilted slightly
    ctx.save();
    ctx.translate(0, -boxH - 2 * scale);
    ctx.rotate(o.variant % 2 === 0 ? -0.05 : 0.05);
    const tW = boxW * 0.84;
    const tH = 38 * scale;
    ctx.fillStyle = '#fce7cc';
    ctx.beginPath();
    ctx.roundRect(-tW / 2, -tH, tW, tH, 9 * scale);
    ctx.fill();
    ctx.stroke();
    // Little clover stamp
    drawClover(ctx, 0, -tH * 0.48, 18 * scale, false, '#9ec977');
    ctx.restore();
  } else if (o.kind === 'fence') {
    // Tall un-jumpable pastel garden picket barrier
    const postH = 74 * scale;
    const fw = w * 0.9;
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';

    // Cross bars
    ctx.fillStyle = '#e8f4df';
    ctx.beginPath();
    ctx.roundRect(-fw * 0.5, -postH * 0.72, fw, 14 * scale, 5 * scale);
    ctx.roundRect(-fw * 0.5, -postH * 0.36, fw, 14 * scale, 5 * scale);
    ctx.fill();
    ctx.stroke();

    // 3 chunky rounded picket posts
    for (const px of [-fw * 0.34, 0, fw * 0.34]) {
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.roundRect(px - 11 * scale, -postH, 22 * scale, postH, 10 * scale);
      ctx.fill();
      ctx.stroke();
      // Cute pastel coral stripe near top indicating "Tall! Switch lane!"
      ctx.fillStyle = '#f4a7a7';
      ctx.beginPath();
      ctx.roundRect(px - 8 * scale, -postH + 10 * scale, 16 * scale, 9 * scale, 4 * scale);
      ctx.fill();
    }
  }

  // Subtle cute side-arrow indicator for tall obstacles when approaching close
  if (o.isTall && o.z > 0.34 && o.z < 0.78) {
    const bob = Math.sin(time * 12) * 3 * scale;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(1.5, 2.2 * scale);
    const badgeY = -98 * scale + bob;
    ctx.beginPath();
    ctx.arc(0, badgeY, 11 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e67c7c';
    ctx.font = `900 ${Math.round(13 * scale)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, badgeY + 0.5 * scale);
  }

  ctx.restore();
}
