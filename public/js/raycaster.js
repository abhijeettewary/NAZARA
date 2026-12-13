const EYE_HEIGHT_M = 1.2;

export function isBlocked(a, b, p) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return false;
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) <= p.radius;
}

function rayCircleHitT(a, b, p) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const fx = a.x - p.x;
  const fy = a.y - p.y;

  const A = dx * dx + dy * dy;
  const B = 2 * (fx * dx + fy * dy);
  const C = fx * fx + fy * fy - p.radius * p.radius;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-B - sqrtDisc) / (2 * A);
  if (t1 >= 0 && t1 <= 1) return t1;
  return null;
}

export function evaluateSeatSightline(seat, venue, rayCount = 25) {
  const stage = venue.stage;
  const pillars = venue.pillars || [];
  const rays = [];
  let clearCount = 0;

  for (let i = 0; i < rayCount; i++) {
    const frac = rayCount === 1 ? 0.5 : i / (rayCount - 1);
    const target = {
      x: stage.x1 + frac * (stage.x2 - stage.x1),
      y: stage.y
    };

    let blocked = false;
    let minT = 1;

    for (const p of pillars) {
      if (isBlocked(seat, target, p)) {
        blocked = true;
        const hitT = rayCircleHitT(seat, target, p);
        if (hitT !== null && hitT < minT) minT = hitT;
      }
    }

    if (!blocked) clearCount++;

    rays.push({
      frac,
      target,
      blocked,
      end: blocked
        ? {
            x: seat.x + (target.x - seat.x) * minT,
            y: seat.y + (target.y - seat.y) * minT
          }
        : target
    });
  }

  const visibilityPct = Math.round((clearCount / rayCount) * 100);
  let visibilityLabel = 'Restricted';
  if (clearCount === rayCount) {
    visibilityLabel = 'Clear';
  } else if (visibilityPct >= 70) {
    visibilityLabel = 'Partial';
  }

  // Horizontal distance to stage front (in metres)
  const stageCenterX = (stage.x1 + stage.x2) / 2;
  const horizDist = Math.max(0.5, Math.hypot(seat.x - stageCenterX, seat.y - stage.y));
  const focusHeight = stage.focusHeight ?? 3.2;
  const neckRad = Math.atan((focusHeight - EYE_HEIGHT_M) / horizDist);
  const neckAngleDeg = Math.round((neckRad * 180) / Math.PI);
  const neckLabel = neckAngleDeg > 35 ? 'Steep angle' : 'Comfortable';

  return {
    visibilityPct,
    visibilityLabel,
    clearRays: clearCount,
    totalRays: rayCount,
    isRestricted: visibilityPct < 70,
    neckAngleDeg,
    neckLabel,
    rays
  };
}
