import { isBlocked } from './raycaster.js';

function normalizeAngleDiff(a, b) {
  let diff = ((a - b + 180) % 360 + 360) % 360 - 180;
  return Math.abs(diff);
}

export function evaluatePointAcoustics(x, y, venue) {
  if (venue.type === 'movie') {
    const sweetX = venue.widthMetres / 2;
    const firstRowY = venue.tiers[0]?.startY ?? 5;
    const lastTier = venue.tiers[venue.tiers.length - 1];
    const lastRowY =
      (lastTier?.startY ?? 15) + ((lastTier?.rows?.length ?? 1) - 1) * (lastTier?.rowSpacing ?? 1.2);
    const sweetY = firstRowY + (lastRowY - firstRowY) * (2 / 3);

    const dist = Math.hypot(x - sweetX, y - sweetY);
    const maxDist = Math.hypot(venue.widthMetres / 2, lastRowY - firstRowY) || 1;
    const penalty = Math.min(55, (dist / maxDist) * 55);
    const score = Math.max(0, Math.min(100, Math.round(100 - penalty)));

    return {
      score,
      label: score >= 85 ? 'Best sound' : score >= 65 ? 'Balanced' : 'Softer'
    };
  }

  // Concert / theatre model
  const speakers = venue.speakers || [];
  const pillars = venue.pillars || [];
  const stageCenterX = (venue.stage.x1 + venue.stage.x2) / 2;
  const stageY = venue.stage.y;

  const dist = Math.hypot(x - stageCenterX, y - stageY);
  const maxDist = Math.max(1, venue.heightMetres - stageY);
  const distPenalty = Math.min(30, (dist / maxDist) * 30);

  let conePenalty = 0;
  let blockedPenalty = 0;

  if (speakers.length > 0) {
    let minConePenalty = 25;
    for (const sp of speakers) {
      const angleToSeat = (Math.atan2(y - sp.y, x - sp.x) * 180) / Math.PI;
      const diff = normalizeAngleDiff(angleToSeat, sp.angle);
      const halfSpread = (sp.spread || 60) / 2;
      const p = diff <= halfSpread ? 0 : Math.min(25, ((diff - halfSpread) / 45) * 25);
      if (p < minConePenalty) minConePenalty = p;

      const speakerBlocked = pillars.some((pillar) => isBlocked({ x, y }, sp, pillar));
      if (speakerBlocked) blockedPenalty += 15;
    }
    conePenalty = minConePenalty;
  }

  const score = Math.max(0, Math.min(100, Math.round(100 - distPenalty - conePenalty - blockedPenalty)));
  return {
    score,
    label: score >= 85 ? 'Best sound' : score >= 65 ? 'Balanced' : 'Softer'
  };
}

export function buildAcousticHeatmap(venue) {
  const ppm = venue.pixelsPerMetre;
  const width = Math.ceil(venue.widthMetres * ppm);
  const height = Math.ceil(venue.heightMetres * ppm);
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');

  const step = 12;
  for (let py = 0; py < height; py += step) {
    for (let px = 0; px < width; px += step) {
      const mx = (px + step / 2) / ppm;
      const my = (py + step / 2) / ppm;
      if (my < venue.stage.y + 0.4) continue;

      const { score } = evaluatePointAcoustics(mx, my, venue);
      const alpha = 0.04 + (score / 100) * 0.34;
      ctx.fillStyle = `rgba(47, 168, 113, ${alpha.toFixed(3)})`;
      ctx.fillRect(px, py, step, step);
    }
  }

  return offscreen;
}
