export class SeatCanvasEngine {
  constructor(canvas, venue, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.venue = venue;
    this.callbacks = callbacks;

    this.mode = 'sightlines';
    this.maxSeats = 8;
    this.selectedIds = new Set();
    this.hoveredSeat = null;
    this.inspectedSeat = null;

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    this.activePointers = new Map();
    this.isDragging = false;
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;
    this.lastPinchDist = 0;

    this.seats = this.buildSeats();
    this.heatmapCanvas = this.buildSoundHeatmapCanvas();

    this.bindEvents();
    this.resize();
    this.resetView();
  }

  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  computeSightline(x, y) {
    const st = this.venue.stage;
    const pillars = this.venue.pillars || [];
    const rayCount = 25;
    const rays = [];
    let clearCount = 0;

    for (let i = 0; i < rayCount; i++) {
      const tx = st.x1 + (i / (rayCount - 1)) * (st.x2 - st.x1);
      const ty = st.y;
      const dx = tx - x;
      const dy = ty - y;
      const lenSq = dx * dx + dy * dy || 1;
      let blocked = false;

      for (const p of pillars) {
        const t = this.clamp(((p.x - x) * dx + (p.y - y) * dy) / lenSq, 0, 1);
        if (t <= 0.01 || t >= 0.99) continue;
        const cx = x + t * dx;
        const cy = y + t * dy;
        const distSq = (p.x - cx) ** 2 + (p.y - cy) ** 2;
        if (distSq <= p.radius * p.radius) {
          blocked = true;
          break;
        }
      }

      if (!blocked) clearCount += 1;
      rays.push({ tx, ty, blocked });
    }

    const visibilityPct = Math.round((clearCount / rayCount) * 100);
    const visibilityLabel =
      visibilityPct === 100
        ? 'Clear'
        : visibilityPct >= 80
          ? 'Minor block'
          : visibilityPct >= 50
            ? 'Partial view'
            : 'Obstructed';

    const stageCenterX = (st.x1 + st.x2) / 2;
    const firstRowY = this.venue.tiers[0]?.startY ?? 5;
    const slope = this.venue.interiorTheme?.slope ?? 0.2;
    const eyeY = Math.max(0, y - firstRowY) * slope + 1.2;
    const forwardDist = Math.max(1.2, y - st.y);
    const vertAngle = Math.atan2(Math.abs((st.focusHeight ?? 3.8) - eyeY), forwardDist) * (180 / Math.PI);
    const horizAngle = Math.atan2(Math.abs(x - stageCenterX), forwardDist) * (180 / Math.PI);
    const neckAngleDeg = Math.round(vertAngle * 0.75 + horizAngle * 0.45);
    const neckLabel =
      neckAngleDeg <= 18 ? 'Comfortable' : neckAngleDeg <= 32 ? 'Moderate' : 'Steep';

    return { visibilityPct, visibilityLabel, neckAngleDeg, neckLabel, rays };
  }

  computeAcoustics(x, y, visibilityPct = 100) {
    const w = this.venue.widthMetres;
    const h = this.venue.heightMetres;
    const st = this.venue.stage;
    const cx = w / 2;
    const normX = this.clamp((x - cx) / (w * 0.46), -1, 1);

    const speakers = this.venue.speakers?.length
      ? this.venue.speakers
      : [
          { x: st.x1, y: st.y + 0.4, angle: 75, spread: 70 },
          { x: st.x2, y: st.y + 0.4, angle: 105, spread: 70 }
        ];

    const leftSpk = speakers[0];
    const rightSpk = speakers[speakers.length - 1];
    const distL = Math.hypot(x - leftSpk.x, y - leftSpk.y);
    const distR = Math.hypot(x - rightSpk.x, y - rightSpk.y);
    const avgDist = (distL + distR) / 2;

    const firstY = this.venue.tiers[0]?.startY ?? 5;
    const distNorm = this.clamp((y - firstY) / Math.max(4, h - firstY - 1), 0, 1);

    const pan = Number(this.clamp(normX * 0.88, -0.88, 0.88).toFixed(2));
    const sidePenalty = Math.abs(normX);
    const pillarPenalty = (100 - visibilityPct) / 100;
    const baseCutoff = 16500 - sidePenalty * 8800 - distNorm * 6200 - pillarPenalty * 7500;
    const cutoffHz = Math.round(this.clamp(baseCutoff, 1150, 16500));

    const refDist = Math.max(5.5, h * 0.42);
    const rawGain = (refDist / Math.max(2.6, avgDist)) * (1 - pillarPenalty * 0.25);
    const gain = Number(this.clamp(rawGain * 0.68, 0.18, 0.96).toFixed(3));
    const gainDb = Number((20 * Math.log10(gain / 0.68)).toFixed(1));

    const reverbMix = Number(
      this.clamp(0.08 + distNorm * 0.52 + sidePenalty * 0.14, 0.08, 0.76).toFixed(2)
    );

    const bassBoostDb = Number(
      this.clamp((distNorm > 0.65 ? (distNorm - 0.65) * 14 : 0) + sidePenalty * 3.5, 0, 7.5).toFixed(1)
    );

    const idealDistScore = 1 - Math.abs(distNorm - 0.46) * 1.05;
    const symmetryScore = 1 - sidePenalty * 0.62;
    const clarityScore = (cutoffHz - 1150) / (16500 - 1150);
    const rawScore =
      (idealDistScore * 0.42 + symmetryScore * 0.34 + clarityScore * 0.24) * 100 -
      pillarPenalty * 22;
    const score = Math.round(this.clamp(rawScore, 34, 99));

    const label =
      score >= 88
        ? 'Sweet spot'
        : score >= 74
          ? 'Balanced'
          : score >= 58
            ? 'Off-axis'
            : 'Muffled';

    return { score, label, pan, cutoffHz, gain, gainDb, reverbMix, bassBoostDb };
  }

  buildSeats() {
    const seats = [];
    const takenSet = new Set(this.venue.takenSeats || []);

    for (const tier of this.venue.tiers || []) {
      const totalWidth = (tier.seatsPerRow - 1) * tier.seatSpacing;
      const startX = (this.venue.widthMetres - totalWidth) / 2;

      tier.rows.forEach((rowLabel, rIdx) => {
        const y = tier.startY + rIdx * tier.rowSpacing;
        for (let s = 0; s < tier.seatsPerRow; s++) {
          const x = startX + s * tier.seatSpacing;
          const id = `${rowLabel}-${s + 1}`;
          const sightline = this.computeSightline(x, y);
          const acoustics = this.computeAcoustics(x, y, sightline.visibilityPct);

          seats.push({
            id,
            row: rowLabel,
            number: s + 1,
            tier: tier.name,
            price: tier.price,
            x,
            y,
            taken: takenSet.has(id),
            sightline,
            acoustics
          });
        }
      });
    }

    return seats;
  }

  buildSoundHeatmapCanvas() {
    const off = document.createElement('canvas');
    const cols = 64;
    const rows = 48;
    off.width = cols;
    off.height = rows;
    const octx = off.getContext('2d');
    const img = octx.createImageData(cols, rows);

    const w = this.venue.widthMetres;
    const h = this.venue.heightMetres;
    const startY = (this.venue.stage?.y ?? 2) + 1.2;

    for (let py = 0; py < rows; py++) {
      const wy = startY + (py / (rows - 1)) * (h - startY - 0.6);
      for (let px = 0; px < cols; px++) {
        const wx = 0.8 + (px / (cols - 1)) * (w - 1.6);
        const { score } = this.computeAcoustics(wx, wy, 100);
        const t = this.clamp((score - 42) / 56, 0, 1);

        // Warm ochre (weak) -> rich peacock teal (sweet spot)
        const r = Math.round(217 + (13 - 217) * t);
        const g = Math.round(119 + (110 - 119) * t);
        const b = Math.round(6 + (110 - 6) * t);
        const a = Math.round(48 + t * 115);

        const idx = (py * cols + px) * 4;
        img.data[idx] = r;
        img.data[idx + 1] = g;
        img.data[idx + 2] = b;
        img.data[idx + 3] = a;
      }
    }

    octx.putImageData(img, 0, 0);
    return off;
  }

  worldToScreen(wx, wy) {
    const ppm = this.venue.pixelsPerMetre || 30;
    return {
      x: wx * ppm * this.scale + this.offsetX,
      y: wy * ppm * this.scale + this.offsetY
    };
  }

  screenToWorld(sx, sy) {
    const ppm = this.venue.pixelsPerMetre || 30;
    return {
      x: (sx - this.offsetX) / (ppm * this.scale),
      y: (sy - this.offsetY) / (ppm * this.scale)
    };
  }

  resetView() {
    const rect = this.canvas.getBoundingClientRect();
    const cw = rect.width || 800;
    const ch = rect.height || 600;
    const ppm = this.venue.pixelsPerMetre || 30;
    const worldW = this.venue.widthMetres * ppm;
    const worldH = this.venue.heightMetres * ppm;

    const isMobile = cw <= 640;
    const padTop = isMobile ? 104 : 84;
    const padBottom = isMobile ? 54 : 62;
    const padX = isMobile ? 16 : 44;

    const availW = Math.max(180, cw - padX * 2);
    const availH = Math.max(160, ch - padTop - padBottom);
    this.scale = Math.min(availW / worldW, availH / worldH, 1.35);

    this.offsetX = (cw - worldW * this.scale) / 2;
    this.offsetY = padTop + (availH - worldH * this.scale) / 2;
    this.render();
  }

  zoomBy(factor) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = (rect.width || 800) / 2;
    const cy = (rect.height || 600) / 2;
    this.zoomAt(cx, cy, factor);
  }

  zoomAt(cx, cy, factor) {
    const prevScale = this.scale;
    const nextScale = this.clamp(prevScale * factor, 0.55, 2.8);
    const ratio = nextScale / prevScale;
    this.offsetX = cx - (cx - this.offsetX) * ratio;
    this.offsetY = cy - (cy - this.offsetY) * ratio;
    this.scale = nextScale;
    this.render();
  }

  setMode(mode) {
    this.mode = mode === 'sound' ? 'sound' : 'sightlines';
    this.render();
  }

  findSeatAt(sx, sy, isTouch = false) {
    const { x, y } = this.screenToWorld(sx, sy);
    const hitR = isTouch ? 0.58 : 0.45;
    let closest = null;
    let bestDistSq = hitR * hitR;

    for (const s of this.seats) {
      const dSq = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        closest = s;
      }
    }
    return closest;
  }

  toggleSeat(seat) {
    if (!seat) return;
    this.inspectedSeat = seat;
    this.callbacks.onHover?.(seat);

    if (seat.taken) {
      this.render();
      return;
    }

    if (this.selectedIds.has(seat.id)) {
      this.selectedIds.delete(seat.id);
      this.callbacks.onLimit?.('');
    } else {
      if (this.selectedIds.size >= this.maxSeats) {
        this.callbacks.onLimit?.(`Maximum ${this.maxSeats} seats per booking.`);
        return;
      }
      this.selectedIds.add(seat.id);
      this.callbacks.onLimit?.('');
    }

    this.emitSelection(seat);
    this.render();
  }

  removeSeatById(id) {
    if (!this.selectedIds.has(id)) return;
    this.selectedIds.delete(id);
    this.callbacks.onLimit?.('');
    this.emitSelection(null);
    this.render();
  }

  emitSelection(changedSeat = null) {
    const selected = this.seats.filter((s) => this.selectedIds.has(s.id));
    this.callbacks.onSelectionChange?.(selected, changedSeat);
  }

  bindEvents() {
    this.onResize = () => {
      this.resize();
      this.resetView();
    };
    window.addEventListener('resize', this.onResize);

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.canvas.classList.add('is-dragging');
      } else if (this.activePointers.size === 2) {
        this.isDragging = false;
        this.dragMoved = true;
        const pts = [...this.activePointers.values()];
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch-to-zoom on mobile
      if (this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.lastPinchDist > 0 && dist > 0) {
          const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
          const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
          this.zoomAt(midX, midY, dist / this.lastPinchDist);
        }
        this.lastPinchDist = dist;
        return;
      }

      if (this.isDragging && this.activePointers.size === 1) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        if (Math.hypot(dx, dy) > 5) this.dragMoved = true;
        this.offsetX += dx;
        this.offsetY += dy;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.render();
        return;
      }

      // Desktop hover inspection
      if (e.pointerType === 'mouse') {
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const hit = this.findSeatAt(sx, sy, false);
        this.canvas.classList.toggle('is-pointer', Boolean(hit));
        if (hit !== this.hoveredSeat) {
          this.hoveredSeat = hit;
          if (hit) this.inspectedSeat = hit;
          this.callbacks.onHover?.(hit);
          this.render();
        }
      }
    });

    const handlePointerEnd = (e) => {
      const wasSingleTap = !this.dragMoved && this.activePointers.size === 1;
      this.activePointers.delete(e.pointerId);

      if (this.activePointers.size < 2) {
        this.lastPinchDist = 0;
      }
      if (this.activePointers.size === 0) {
        this.isDragging = false;
        this.canvas.classList.remove('is-dragging');
      }

      if (wasSingleTap && e.type === 'pointerup') {
        const rect = this.canvas.getBoundingClientRect();
        const hit = this.findSeatAt(
          e.clientX - rect.left,
          e.clientY - rect.top,
          e.pointerType === 'touch'
        );
        if (hit) this.toggleSeat(hit);
      }
    };

    this.canvas.addEventListener('pointerup', handlePointerEnd);
    this.canvas.addEventListener('pointercancel', handlePointerEnd);

    this.canvas.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && this.hoveredSeat) {
        this.hoveredSeat = null;
        this.callbacks.onHover?.(null);
        this.render();
      }
    });

    this.canvas.addEventListener('dblclick', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const hit = this.findSeatAt(e.clientX - rect.left, e.clientY - rect.top, false);
      if (hit) this.callbacks.onSeatDoubleClick?.(hit);
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        this.zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor);
      },
      { passive: false }
    );
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render() {
    const ctx = this.ctx;
    const rect = this.canvas.getBoundingClientRect();
    const cw = rect.width || 800;
    const ch = rect.height || 600;
    const ppm = this.venue.pixelsPerMetre || 30;
    const unit = ppm * this.scale;

    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, cw, ch);

    const hallTopLeft = this.worldToScreen(0.8, (this.venue.stage?.y ?? 2) + 1.2);
    const hallW = (this.venue.widthMetres - 1.6) * unit;
    const hallH = (this.venue.heightMetres - ((this.venue.stage?.y ?? 2) + 1.8)) * unit;

    ctx.fillStyle = '#fbf9f4';
    ctx.strokeStyle = '#dfd8c8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(hallTopLeft.x, hallTopLeft.y, hallW, hallH, 12);
    ctx.fill();
    ctx.stroke();

    if (this.mode === 'sound') {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(hallTopLeft.x, hallTopLeft.y, hallW, hallH, 12);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.heatmapCanvas, hallTopLeft.x, hallTopLeft.y, hallW, hallH);
      ctx.restore();

      const speakers = this.venue.speakers || [];
      speakers.forEach((spk) => {
        const p = this.worldToScreen(spk.x, spk.y);
        const radAngle = (spk.angle * Math.PI) / 180;
        const halfSpread = ((spk.spread || 65) * Math.PI) / 360;
        const coneR = Math.max(60, this.venue.heightMetres * 0.55 * unit);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, coneR, radAngle - halfSpread, radAngle + halfSpread);
        ctx.closePath();
        ctx.fillStyle = 'rgba(13, 110, 110, 0.09)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(13, 110, 110, 0.28)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#151720';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(4, 0.22 * unit), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    const st = this.venue.stage;
    const stL = this.worldToScreen(st.x1, st.y);
    const stR = this.worldToScreen(st.x2, st.y);
    const barH = Math.max(18, 0.65 * unit);

    ctx.fillStyle = '#151720';
    ctx.beginPath();
    ctx.roundRect(stL.x, stL.y - barH / 2, stR.x - stL.x, barH, 8);
    ctx.fill();

    ctx.fillStyle = '#fbf9f4';
    ctx.font = `700 ${Math.max(10, Math.round(11 * Math.min(1.2, this.scale)))}px Outfit, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.venue.type === 'movie' ? 'SCREEN' : 'STAGE',
      (stL.x + stR.x) / 2,
      stL.y
    );

    ctx.font = `600 ${Math.max(9.5, Math.round(10.5 * Math.min(1.2, this.scale)))}px Outfit, sans-serif`;
    for (const tier of this.venue.tiers || []) {
      const labelPos = this.worldToScreen(this.venue.widthMetres / 2, tier.startY - 0.65);
      ctx.fillStyle = '#5a5f70';
      ctx.textAlign = 'center';
      ctx.fillText(`${tier.name} · ₹${tier.price.toLocaleString('en-IN')}`, labelPos.x, labelPos.y);

      const totalWidth = (tier.seatsPerRow - 1) * tier.seatSpacing;
      const leftX = (this.venue.widthMetres - totalWidth) / 2 - 0.85;
      const rightX = (this.venue.widthMetres + totalWidth) / 2 + 0.85;

      tier.rows.forEach((rowLabel, rIdx) => {
        const y = tier.startY + rIdx * tier.rowSpacing;
        const lp = this.worldToScreen(leftX, y);
        const rp = this.worldToScreen(rightX, y);
        ctx.fillStyle = '#7a7467';
        ctx.textAlign = 'right';
        ctx.fillText(rowLabel, lp.x, lp.y);
        ctx.textAlign = 'left';
        ctx.fillText(rowLabel, rp.x, rp.y);
      });
    }

    const activeSeat = this.hoveredSeat || this.inspectedSeat;
    if (activeSeat && this.mode === 'sightlines') {
      const sp = this.worldToScreen(activeSeat.x, activeSeat.y);
      activeSeat.sightline.rays.forEach((ray) => {
        const tp = this.worldToScreen(ray.tx, ray.ty);
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(tp.x, tp.y);
        ctx.strokeStyle = ray.blocked
          ? 'rgba(217, 119, 6, 0.42)'
          : 'rgba(13, 110, 110, 0.25)';
        ctx.lineWidth = ray.blocked ? 1.5 : 1.1;
        ctx.stroke();
      });
    } else if (activeSeat && this.mode === 'sound') {
      const sp = this.worldToScreen(activeSeat.x, activeSeat.y);
      [0.85, 1.45].forEach((rMul, idx) => {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rMul * unit, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 0 ? 'rgba(13, 110, 110, 0.5)' : 'rgba(13, 110, 110, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }

    for (const p of this.venue.pillars || []) {
      const pp = this.worldToScreen(p.x, p.y);
      const pr = Math.max(7, p.radius * unit);
      ctx.fillStyle = '#3f3b35';
      ctx.strokeStyle = '#151720';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#5a5f70';
      ctx.font = '600 10px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, pp.x, pp.y + pr + 10);
    }

    const seatR = Math.max(5.5, 0.34 * unit);
    for (const s of this.seats) {
      const sp = this.worldToScreen(s.x, s.y);
      const isSelected = this.selectedIds.has(s.id);
      const isFocused = activeSeat && activeSeat.id === s.id;

      ctx.beginPath();
      ctx.arc(sp.x, sp.y, seatR, 0, Math.PI * 2);

      if (s.taken) {
        ctx.fillStyle = '#dfd9cc';
        ctx.fill();
        ctx.strokeStyle = '#c5beaf';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#8b8579';
        ctx.font = `700 ${Math.max(8, Math.round(seatR * 1.15))}px Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', sp.x, sp.y + 0.5);
      } else if (isSelected) {
        ctx.fillStyle = '#0d6e6e';
        ctx.fill();
        ctx.strokeStyle = '#084747';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.max(8, Math.round(seatR * 1.15))}px Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', sp.x, sp.y + 0.5);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = isFocused ? '#0d6e6e' : '#aba292';
        ctx.lineWidth = isFocused ? 2.2 : 1.25;
        ctx.stroke();
      }
    }
  }
}
