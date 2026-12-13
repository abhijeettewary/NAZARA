import { evaluateSeatSightline } from './raycaster.js';
import { evaluatePointAcoustics, buildAcousticHeatmap } from './acoustics.js';

export class SeatCanvasEngine {
  constructor(canvas, venue, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.venue = venue;
    this.callbacks = callbacks;

    this.mode = 'sightlines';
    this.maxSeats = 8;
    this.minZoom = 0.7;
    this.maxZoom = 3.0;
    this.seatRadiusM = 0.36;

    this.seats = this.buildSeats(venue);
    this.heatmapCanvas = buildAcousticHeatmap(venue);
    this.selectedIds = new Set();
    this.hoveredSeat = null;

    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.needsDraw = true;

    this.isDragging = false;
    this.dragMoved = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.lastPanX = 0;
    this.lastPanY = 0;

    this.bindEvents();
    this.resize();
    this.resetView();
    this.loop();
  }

  buildSeats(venue) {
    const taken = new Set(venue.takenSeats || []);
    const pillars = venue.pillars || [];
    const seats = [];
    const centerX = venue.widthMetres / 2;

    for (const tier of venue.tiers) {
      tier.rows.forEach((rowLabel, rowIdx) => {
        const y = tier.startY + rowIdx * tier.rowSpacing;
        const totalWidth = (tier.seatsPerRow - 1) * tier.seatSpacing;
        const startX = centerX - totalWidth / 2;

        for (let i = 0; i < tier.seatsPerRow; i++) {
          const num = i + 1;
          const x = startX + i * tier.seatSpacing;
          const id = `${rowLabel}-${num}`;

          const hitsPillar = pillars.some(
            (p) => Math.hypot(x - p.x, y - p.y) < p.radius + 0.55
          );
          if (hitsPillar) continue;

          const seat = {
            id,
            row: rowLabel,
            number: num,
            tier: tier.name,
            price: tier.price,
            x,
            y,
            taken: taken.has(id)
          };

          seat.sightline = evaluateSeatSightline(seat, venue, 25);
          seat.acoustics = evaluatePointAcoustics(x, y, venue);
          seats.push(seat);
        }
      });
    }
    return seats;
  }

  setMode(mode) {
    this.mode = mode;
    this.requestDraw();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.viewWidth = rect.width;
    this.viewHeight = rect.height;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.requestDraw();
  }

  resetView() {
    const ppm = this.venue.pixelsPerMetre;
    const worldW = this.venue.widthMetres * ppm;
    const worldH = this.venue.heightMetres * ppm;
    const fitScale = Math.min(
      (this.viewWidth * 0.9) / worldW,
      (this.viewHeight * 0.84) / worldH
    );
    this.scale = Math.max(this.minZoom, Math.min(this.maxZoom, fitScale));
    this.offsetX = (this.viewWidth - worldW * this.scale) / 2;
    this.offsetY = (this.viewHeight - worldH * this.scale) / 2 + 16;
    this.requestDraw();
  }

  zoomBy(factor, cx = this.viewWidth / 2, cy = this.viewHeight / 2) {
    const nextScale = Math.max(this.minZoom, Math.min(this.maxZoom, this.scale * factor));
    if (nextScale === this.scale) return;

    const worldX = (cx - this.offsetX) / this.scale;
    const worldY = (cy - this.offsetY) / this.scale;

    this.scale = nextScale;
    this.offsetX = cx - worldX * this.scale;
    this.offsetY = cy - worldY * this.scale;
    this.requestDraw();
  }

  screenToMetres(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const ppm = this.venue.pixelsPerMetre;
    return {
      x: (sx - this.offsetX) / (this.scale * ppm),
      y: (sy - this.offsetY) / (this.scale * ppm)
    };
  }

  findSeatAt(mx, my) {
    const hitRadius = this.seatRadiusM * 1.35;
    for (let i = 0; i < this.seats.length; i++) {
      const s = this.seats[i];
      if (Math.hypot(mx - s.x, my - s.y) <= hitRadius) {
        return s;
      }
    }
    return null;
  }

  toggleSeat(seat) {
    if (!seat || seat.taken) return;

    if (this.selectedIds.has(seat.id)) {
      this.selectedIds.delete(seat.id);
    } else {
      if (this.selectedIds.size >= this.maxSeats) {
        this.callbacks.onLimit?.(`Maximum ${this.maxSeats} seats per booking.`);
        return;
      }
      this.selectedIds.add(seat.id);
    }

    this.callbacks.onLimit?.('');
    this.callbacks.onSelectionChange?.(this.getSelectedSeats());
    this.requestDraw();
  }

  removeSeatById(id) {
    if (this.selectedIds.delete(id)) {
      this.callbacks.onLimit?.('');
      this.callbacks.onSelectionChange?.(this.getSelectedSeats());
      this.requestDraw();
    }
  }

  getSelectedSeats() {
    return this.seats.filter((s) => this.selectedIds.has(s.id));
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.lastPanX = e.clientX;
      this.lastPanY = e.clientY;
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.classList.add('is-dragging');
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.isDragging) {
        const dx = e.clientX - this.lastPanX;
        const dy = e.clientY - this.lastPanY;
        if (Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 5) {
          this.dragMoved = true;
        }
        this.offsetX += dx;
        this.offsetY += dy;
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
        this.requestDraw();
        return;
      }

      const pos = this.screenToMetres(e.clientX, e.clientY);
      const seat = this.findSeatAt(pos.x, pos.y);
      if (seat !== this.hoveredSeat) {
        this.hoveredSeat = seat;
        this.canvas.classList.toggle('is-pointer', Boolean(seat && !seat.taken));
        this.callbacks.onHover?.(seat);
        this.requestDraw();
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      this.isDragging = false;
      this.canvas.classList.remove('is-dragging');
      if (!this.dragMoved) {
        const pos = this.screenToMetres(e.clientX, e.clientY);
        const seat = this.findSeatAt(pos.x, pos.y);
        if (seat) this.toggleSeat(seat);
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      if (this.hoveredSeat) {
        this.hoveredSeat = null;
        this.canvas.classList.remove('is-pointer');
        this.callbacks.onHover?.(null);
        this.requestDraw();
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      this.zoomBy(factor, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    this.canvas.addEventListener('dblclick', (e) => {
      const pos = this.screenToMetres(e.clientX, e.clientY);
      const seat = this.findSeatAt(pos.x, pos.y);
      if (seat) {
        this.callbacks.onSeatDoubleClick?.(seat);
      }
    });
  }

  requestDraw() {
    this.needsDraw = true;
  }

  loop() {
    if (this.needsDraw) {
      this.draw();
      this.needsDraw = false;
    }
    requestAnimationFrame(() => this.loop());
  }

  draw() {
    const ctx = this.ctx;
    const ppm = this.venue.pixelsPerMetre;

    ctx.clearRect(0, 0, this.viewWidth, this.viewHeight);
    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    if (this.mode === 'sound' && this.heatmapCanvas) {
      ctx.drawImage(this.heatmapCanvas, 0, 0);
    }

    if (this.mode === 'sightlines' && this.hoveredSeat) {
      this.drawSightlineBeam(ctx, this.hoveredSeat, ppm);
    }

    this.drawStage(ctx, ppm);
    this.drawPillars(ctx, ppm);
    this.drawSeats(ctx, ppm);

    ctx.restore();
  }

  drawSightlineBeam(ctx, seat, ppm) {
    const { rays } = seat.sightline;
    const sx = seat.x * ppm;
    const sy = seat.y * ppm;
    const stageY = this.venue.stage.y * ppm;

    const grad = ctx.createLinearGradient(sx, sy, sx, stageY);
    grad.addColorStop(0, 'rgba(255, 182, 39, 0.22)');
    grad.addColorStop(1, 'rgba(255, 182, 39, 0.04)');

    ctx.fillStyle = grad;
    for (let i = 0; i < rays.length - 1; i++) {
      const r1 = rays[i];
      const r2 = rays[i + 1];
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(r1.end.x * ppm, r1.end.y * ppm);
      ctx.lineTo(r2.end.x * ppm, r2.end.y * ppm);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255, 182, 39, 0.45)';
    ctx.lineWidth = 1.5;
    for (const r of rays) {
      if (!r.blocked) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(r.end.x * ppm, r.end.y * ppm);
        ctx.stroke();
      }
    }
  }

  drawStage(ctx, ppm) {
    const st = this.venue.stage;
    const x = st.x1 * ppm;
    const y = (st.y - st.depth) * ppm;
    const w = (st.x2 - st.x1) * ppm;
    const h = st.depth * ppm;

    ctx.fillStyle = '#FFB627';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();

    ctx.fillStyle = '#17183B';
    ctx.font = '700 13px "Figtree", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.venue.type === 'movie' ? 'SCREEN' : 'STAGE', x + w / 2, y + h / 2);
  }

  drawPillars(ctx, ppm) {
    const pillars = this.venue.pillars || [];
    for (const p of pillars) {
      const px = p.x * ppm;
      const py = p.y * ppm;
      const pr = p.radius * ppm;

      ctx.fillStyle = '#5B617A';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#9FA3B8';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#9FA3B8';
      ctx.font = '500 11px "DM Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, px, py + pr + 13);
    }
  }

  drawSeats(ctx, ppm) {
    const baseR = this.seatRadiusM * ppm;

    for (const seat of this.seats) {
      const sx = seat.x * ppm;
      const sy = seat.y * ppm;
      const isHovered = this.hoveredSeat && this.hoveredSeat.id === seat.id;
      const isSelected = this.selectedIds.has(seat.id);
      const r = isHovered && !seat.taken ? baseR * 1.25 : baseR;

      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);

      if (seat.taken) {
        ctx.fillStyle = '#262B3A';
        ctx.fill();
        ctx.strokeStyle = '#6B728A';
        ctx.lineWidth = 1.6;
        const c = r * 0.42;
        ctx.beginPath();
        ctx.moveTo(sx - c, sy - c);
        ctx.lineTo(sx + c, sy + c);
        ctx.moveTo(sx + c, sy - c);
        ctx.lineTo(sx - c, sy + c);
        ctx.stroke();
      } else if (isSelected) {
        ctx.fillStyle = '#FFB627';
        ctx.fill();
        ctx.strokeStyle = '#17183B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - r * 0.4, sy);
        ctx.lineTo(sx - r * 0.1, sy + r * 0.32);
        ctx.lineTo(sx + r * 0.42, sy - r * 0.3);
        ctx.stroke();
      } else {
        ctx.fillStyle = isHovered ? '#FFB627' : '#C8CCD8';
        ctx.fill();
        if (isHovered) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      if (isHovered) {
        ctx.fillStyle = '#E8E9F2';
        ctx.font = '500 12px "DM Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(seat.id, sx + r + 6, sy);
      }
    }
  }
}
