import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export class AuthCinema3D {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.pmremGenerator = null;
    this.envRT = null;
    this.animId = null;
    this.textures = [];
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.isPaused = false;

    this.baseLookTarget = new THREE.Vector3(-0.35, 3.15, 0.6);
    this.baseCamPos = new THREE.Vector3(5.45, 4.95, 16.3);
    this.userYawOffset = 0;
    this.userPitchOffset = 0;
    this.targetYawOffset = 0;
    this.targetPitchOffset = 0;

    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;

    // Pre-allocated colors for zero-GC 60fps morphing
    this.cinemaSeatColor = new THREE.Color(0xb9151c);
    this.audiSeatColor = new THREE.Color(0x6e0e1e);
    this.cinemaCushionColor = new THREE.Color(0x991118);
    this.audiCushionColor = new THREE.Color(0x520a16);
    this.cinemaBounceColor = new THREE.Color(0xfff1d6);
    this.audiBounceColor = new THREE.Color(0xffd28a);
    this.cinemaHemiSky = new THREE.Color(0xffe1c2);
    this.audiHemiSky = new THREE.Color(0xffebc8);

    // Morph targets
    this.screenGroup = null;
    this.railGroup = null;
    this.stageGroup = null;
    this.trussGroup = null;
    this.leftCurtain = null;
    this.rightCurtain = null;
    this.topValance = null;
    this.audiWallMat = null;
    this.audiWallMeshes = [];
    this.beamMaterials = [];
    this.seatPlushMat = null;
    this.seatCushionMat = null;
    this.hemiLight = null;
    this.bounceLight = null;
    this.stageSpotLeft = null;
    this.stageSpotRight = null;
    this.sheenMesh = null;

    this.screenCanvas = null;
    this.screenCtx = null;
    this.screenTex = null;

    this.resizeObserver = null;
    this.onVisibilityChange = this.handleVisibilityChange.bind(this);
    this.init();
  }

  registerTex(tex) {
    this.textures.push(tex);
    return tex;
  }

  // ---------- Procedural Textures ----------

  createGeometricRedWallTexture(flip = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#c81e22');
    grad.addColorStop(0.55, '#a8141a');
    grad.addColorStop(1, '#780c12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    for (let y = 0; y < 512; y += 3) {
      ctx.fillRect(0, y, 1024, 1);
    }

    ctx.save();
    if (flip) {
      ctx.translate(1024, 0);
      ctx.scale(-1, 1);
    }

    ctx.lineCap = 'square';
    const cuts = [
      [30, 0, 110, 512, 18],
      [90, 290, 310, 440, 16],
      [250, 0, 195, 370, 16],
      [355, 0, 305, 512, 20],
      [330, 210, 560, 115, 16],
      [560, 0, 485, 512, 18],
      [515, 340, 740, 460, 16],
      [750, 0, 695, 512, 20],
      [715, 190, 965, 310, 16],
      [925, 0, 885, 512, 18]
    ];

    cuts.forEach(([x1, y1, x2, y2, lw]) => {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.lineWidth = lw + 10;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#0a0a0e';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 150, 140, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1 + lw * 0.52, y1);
      ctx.lineTo(x2 + lw * 0.52, y2);
      ctx.stroke();
    });

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return this.registerTex(tex);
  }

  createAuditoriumWoodWallTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#b58350');
    grad.addColorStop(0.5, '#966538');
    grad.addColorStop(1, '#6e4522');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(35, 18, 6, 0.1)';
      ctx.fillRect(Math.random() * 512, 0, 1 + Math.random() * 2.5, 512);
    }

    const slats = 16;
    const step = 512 / slats;
    for (let s = 0; s < slats; s++) {
      const sx = s * step;
      ctx.fillStyle = 'rgba(12, 6, 2, 0.45)';
      ctx.fillRect(sx, 0, 3, 512);
      ctx.fillStyle = 'rgba(255, 232, 195, 0.14)';
      ctx.fillRect(sx + 3, 0, 2, 512);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(4, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return this.registerTex(tex);
  }

  createRingCarpetTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#18171c';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    const rings = [
      { x: 96, y: 108, r: 58, w: 7, c: '#c85a32' },
      { x: 96, y: 108, r: 30, w: 4, c: '#8f3920' },
      { x: 268, y: 84, r: 42, w: 6, c: '#b84f2a' },
      { x: 410, y: 136, r: 64, w: 8, c: '#d46538' },
      { x: 410, y: 136, r: 34, w: 4, c: '#7d301a' },
      { x: 184, y: 262, r: 68, w: 8, c: '#cc5d33' },
      { x: 184, y: 262, r: 36, w: 4, c: '#8a371d' },
      { x: 356, y: 298, r: 46, w: 6, c: '#b54c28' },
      { x: 78, y: 404, r: 52, w: 7, c: '#c95c34' },
      { x: 296, y: 432, r: 60, w: 7, c: '#d16236' },
      { x: 296, y: 432, r: 28, w: 4, c: '#80321b' },
      { x: 454, y: 418, r: 44, w: 6, c: '#a84423' }
    ];

    rings.forEach((rg) => {
      for (const ox of [-512, 0, 512]) {
        for (const oy of [-512, 0, 512]) {
          ctx.beginPath();
          ctx.arc(rg.x + ox, rg.y + oy, rg.r, 0, Math.PI * 2);
          ctx.strokeStyle = rg.c;
          ctx.lineWidth = rg.w;
          ctx.globalAlpha = 0.88;
          ctx.stroke();
        }
      }
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 10);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return this.registerTex(tex);
  }

  createCeilingGridTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#121318';
    ctx.fillRect(0, 0, 512, 512);

    const cells = 4;
    const step = 512 / cells;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#16171d' : '#13141a';
        ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
      }
    }

    ctx.strokeStyle = '#383c48';
    ctx.lineWidth = 4;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 5);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return this.registerTex(tex);
  }

  createVelvetCurtainTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    for (let i = 0; i <= 14; i++) {
      grad.addColorStop(i / 14, i % 2 === 0 ? '#740e1d' : '#3a040c');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    const vShade = ctx.createLinearGradient(0, 0, 0, 512);
    vShade.addColorStop(0, 'rgba(0,0,0,0.4)');
    vShade.addColorStop(0.4, 'rgba(255,255,255,0.03)');
    vShade.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = vShade;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle woven gold hem trim
    const goldGrad = ctx.createLinearGradient(0, 474, 0, 502);
    goldGrad.addColorStop(0, '#a67c32');
    goldGrad.addColorStop(0.5, '#f0ca75');
    goldGrad.addColorStop(1, '#8c6320');
    ctx.fillStyle = goldGrad;
    ctx.fillRect(0, 476, 512, 22);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.registerTex(tex);
  }

  createStageHardwoodTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2a1f18';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 32;
    for (let row = 0; row < 16; row++) {
      const y = row * plankH;
      const shift = ((row % 3) - 1) * 7;
      ctx.fillStyle = `rgb(${44 + shift}, ${32 + shift}, ${24 + shift})`;
      ctx.fillRect(0, y, 512, plankH - 1);

      ctx.fillStyle = 'rgba(8, 4, 2, 0.5)';
      ctx.fillRect(0, y + plankH - 1, 512, 1.5);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.registerTex(tex);
  }

  createBeamTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255, 238, 198, 0.65)');
    grad.addColorStop(0.5, 'rgba(255, 225, 168, 0.2)');
    grad.addColorStop(1, 'rgba(255, 225, 168, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);

    const tex = new THREE.CanvasTexture(canvas);
    return this.registerTex(tex);
  }

  // Light Warm Alabaster Curved Screen with Sculpted NAZARA Emblem & Wordmark (No IMAX/blue)
  drawLightScreenBranding() {
    if (!this.screenCanvas) {
      this.screenCanvas = document.createElement('canvas');
      this.screenCanvas.width = 1600;
      this.screenCanvas.height = 800;
      this.screenCtx = this.screenCanvas.getContext('2d');
      this.screenTex = new THREE.CanvasTexture(this.screenCanvas);
      this.screenTex.colorSpace = THREE.SRGBColorSpace;
      this.screenTex.anisotropy = 4;
      this.registerTex(this.screenTex);
    }

    const ctx = this.screenCtx;
    const W = 1600;
    const H = 800;

    // Warm sunlit ivory-champagne light backdrop
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.46, 60, W * 0.5, H * 0.5, W * 0.58);
    bgGrad.addColorStop(0, '#fffdf8');
    bgGrad.addColorStop(0.55, '#f6efe0');
    bgGrad.addColorStop(1, '#e6d8be');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft warm champagne vignette
    ctx.strokeStyle = 'rgba(13, 110, 110, 0.2)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(56, 48, W - 112, H - 96);

    ctx.strokeStyle = 'rgba(181, 137, 62, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(70, 62, W - 140, H - 124);

    // Minimalist NAZARA geometric eye/arch logo emblem above wordmark
    const cx = W * 0.5;
    const cy = H * 0.31;
    ctx.save();
    ctx.strokeStyle = '#0d6e6e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 64, cy);
    ctx.quadraticCurveTo(cx, cy - 44, cx + 64, cy);
    ctx.quadraticCurveTo(cx, cy + 44, cx - 64, cy);
    ctx.stroke();

    ctx.fillStyle = '#0b4747';
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f6efe0';
    ctx.beginPath();
    ctx.arc(cx + 5, cy - 5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sculpted NAZARA wordmark in Cinzel serif + rich deep charcoal/peacock-teal tone
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 162px "Cinzel", Georgia, serif';

    const wordGrad = ctx.createLinearGradient(0, H * 0.44, 0, H * 0.64);
    wordGrad.addColorStop(0, '#093e40');
    wordGrad.addColorStop(0.52, '#0d6e6e');
    wordGrad.addColorStop(1, '#151720');

    ctx.fillStyle = wordGrad;
    ctx.shadowColor = 'rgba(21, 23, 32, 0.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    this.drawSpacedText(ctx, 'NAZARA', cx, H * 0.54, 28);
    ctx.restore();

    // Subtle warm gold hairline accent under the logo
    const ruleGrad = ctx.createLinearGradient(W * 0.35, 0, W * 0.65, 0);
    ruleGrad.addColorStop(0, 'rgba(181, 137, 62, 0)');
    ruleGrad.addColorStop(0.5, 'rgba(181, 137, 62, 0.85)');
    ruleGrad.addColorStop(1, 'rgba(181, 137, 62, 0)');
    ctx.fillStyle = ruleGrad;
    ctx.fillRect(W * 0.35, H * 0.68, W * 0.3, 2.5);

    this.screenTex.needsUpdate = true;
    return this.screenTex;
  }

  drawSpacedText(ctx, text, centerX, y, spacing) {
    const chars = [...text];
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cursor = centerX - totalW / 2;
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, cursor + widths[idx] / 2, y);
      cursor += widths[idx] + spacing;
    });
  }

  createPleatedCurtainMesh(width, height, material, waveAmp = 0.14, waveFreq = 6.2) {
    const geo = new THREE.PlaneGeometry(width, height, 26, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const drape = 0.78 + 0.22 * (1 - (y + height / 2) / height);
      pos.setZ(i, Math.sin(x * waveFreq) * waveAmp * drape);
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, material);
  }

  // ---------- Scene Construction ----------

  init() {
    const width = this.container.clientWidth || 640;
    const height = this.container.clientHeight || 520;
    const isSmallScreen = window.innerWidth < 768;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x09090d);
    this.scene.fog = new THREE.FogExp2(0x09090d, 0.017);

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 80);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.35 : 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    try {
      this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.2;
    } catch {
      // Safe fallback
    }

    this.buildLights();
    this.buildRoomShell();
    this.buildCurvedCinemaScreen();
    this.buildEventAuditoriumLayer();
    this.buildWallSpeakersAndRails();
    this.buildCinemaSeats();
    this.updateCameraForAspect(width / height);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (this.screenCtx) this.drawLightScreenBranding();
      });
    }

    this.bindInteraction();
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.animate();
  }

  getFloorElevation(z) {
    const frontRowZ = 5.2;
    if (z <= frontRowZ) return 0;
    return (z - frontRowZ) * 0.25;
  }

  buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0xffe1c2, 0x261214, 0.68);
    this.scene.add(this.hemiLight);

    // Warm bounce light from the front screen / stage
    this.bounceLight = new THREE.PointLight(0xfff1d6, 17, 24, 1.35);
    this.bounceLight.position.set(0, 3.8, 3.2);
    this.scene.add(this.bounceLight);

    // Lean set of warm house point lights (high performance across mobile & desktop)
    const houseLights = [
      [-6.8, 6.8, 7.2, 13],
      [6.8, 6.8, 7.2, 13],
      [-6.8, 7.0, 14.2, 13],
      [6.8, 7.0, 14.2, 13]
    ];
    houseLights.forEach(([lx, ly, lz, inten]) => {
      const pt = new THREE.PointLight(0xffcb8c, inten, 18, 1.5);
      pt.position.set(lx, ly, lz);
      this.scene.add(pt);
    });

    // Dedicated concert stage warm spotlights (fade in smoothly during Event Auditorium morph)
    this.stageSpotLeft = new THREE.PointLight(0xffdfa6, 0, 16, 1.4);
    this.stageSpotLeft.position.set(-3.4, 5.2, 2.4);
    this.stageSpotRight = new THREE.PointLight(0xffdfa6, 0, 16, 1.4);
    this.stageSpotRight.position.set(3.4, 5.2, 2.4);
    this.scene.add(this.stageSpotLeft, this.stageSpotRight);
  }

  buildRoomShell() {
    const W = 19.6;
    const L = 21.0;
    const H = 7.7;

    const carpetTex = this.createRingCarpetTexture();
    const floorGeo = new THREE.PlaneGeometry(W, L, 1, 20);
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const z = fPos.getZ(i) + L / 2;
      fPos.setY(i, this.getFloorElevation(z));
    }
    floorGeo.computeVertexNormals();

    const floor = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92 })
    );
    floor.position.set(0, 0, L / 2);
    this.scene.add(floor);

    const riserMat = new THREE.MeshStandardMaterial({ color: 0x16151a, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.35, metalness: 0.7 });
    const stepLedMat = new THREE.MeshBasicMaterial({ color: 0xff9e3b });

    for (let r = 0; r < 9; r++) {
      const rz = 5.4 + r * 1.25;
      const elev = this.getFloorElevation(rz);

      const riser = new THREE.Mesh(new THREE.BoxGeometry(W - 0.8, 0.24, 1.18), riserMat);
      riser.position.set(0, elev - 0.12, rz);
      this.scene.add(riser);

      const nosing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.03, 0.08), trimMat);
      nosing.position.set(4.15, elev + 0.015, rz - 0.56);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.05), stepLedMat);
      led.position.set(3.2, elev + 0.02, rz - 0.56);
      this.scene.add(nosing, led);
    }

    const blackWallMat = new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.94 });
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W + 1, H + 2, 0.4), blackWallMat);
    frontWall.position.set(0, H / 2, 0.15);
    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(W + 1, H + 2, 0.4), blackWallMat);
    rearWall.position.set(0, H / 2, L + 0.2);
    this.scene.add(frontWall, rearWall);

    const dadoMat = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.88 });
    const leftDado = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.3, L), dadoMat);
    leftDado.position.set(-W / 2, 1.15, L / 2);
    const rightDado = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.3, L), dadoMat);
    rightDado.position.set(W / 2, 1.15, L / 2);
    this.scene.add(leftDado, rightDado);

    // Cinema geometric red-black acoustic walls
    const leftWallTex = this.createGeometricRedWallTexture(false);
    const rightWallTex = this.createGeometricRedWallTexture(true);

    const leftRedWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 4.65, L - 2.6),
      new THREE.MeshStandardMaterial({ map: leftWallTex, roughness: 0.62 })
    );
    leftRedWall.position.set(-W / 2 + 0.2, 4.35, L / 2 + 0.8);

    const rightRedWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 4.65, L - 2.6),
      new THREE.MeshStandardMaterial({ map: rightWallTex, roughness: 0.62 })
    );
    rightRedWall.position.set(W / 2 - 0.2, 4.35, L / 2 + 0.8);
    this.scene.add(leftRedWall, rightRedWall);

    // Event Auditorium fluted warm teak wood wall panels (cross-fade smoothly over red walls)
    const audiWoodTex = this.createAuditoriumWoodWallTexture();
    this.audiWallMat = new THREE.MeshStandardMaterial({
      map: audiWoodTex,
      roughness: 0.66,
      transparent: true,
      opacity: 0
    });

    const leftWoodOverlay = new THREE.Mesh(new THREE.PlaneGeometry(L - 2.6, 4.7), this.audiWallMat);
    leftWoodOverlay.rotation.y = Math.PI / 2;
    leftWoodOverlay.position.set(-W / 2 + 0.39, 4.35, L / 2 + 0.8);
    leftWoodOverlay.visible = false;

    const rightWoodOverlay = new THREE.Mesh(new THREE.PlaneGeometry(L - 2.6, 4.7), this.audiWallMat);
    rightWoodOverlay.rotation.y = -Math.PI / 2;
    rightWoodOverlay.position.set(W / 2 - 0.39, 4.35, L / 2 + 0.8);
    rightWoodOverlay.visible = false;

    this.audiWallMeshes = [leftWoodOverlay, rightWoodOverlay];
    this.scene.add(leftWoodOverlay, rightWoodOverlay);

    // Gridded ceiling + smooth side soffits with pin-spotlights
    const gridTex = this.createCeilingGridTexture();
    const centerCeil = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 4.4, L),
      new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.72, metalness: 0.2 })
    );
    centerCeil.rotation.x = Math.PI / 2;
    centerCeil.position.set(0, H, L / 2);
    this.scene.add(centerCeil);

    const soffitMat = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.68, metalness: 0.15 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4b3 });

    [-1, 1].forEach((side) => {
      const sx = side * (W / 2 - 1.2);
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, L), soffitMat);
      soffit.position.set(sx, H - 0.18, L / 2);
      this.scene.add(soffit);

      for (let z = 3.8; z < L - 1.5; z += 4.2) {
        const pin = new THREE.Mesh(new THREE.CircleGeometry(0.095, 10), bulbMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(sx - side * 0.35, H - 0.37, z);
        this.scene.add(pin);
      }
    });
  }

  buildCurvedCinemaScreen() {
    this.screenGroup = new THREE.Group();
    const screenW = 13.4;
    const screenH = 5.65;
    const curveDepth = 1.15;

    const screenGeo = new THREE.PlaneGeometry(screenW, screenH, 36, 4);
    const pos = screenGeo.attributes.position;
    const halfW = screenW / 2;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const norm = x / halfW;
      pos.setZ(i, norm * norm * curveDepth);
    }
    screenGeo.computeVertexNormals();

    const screenTex = this.drawLightScreenBranding();
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.82,
      roughness: 0.4,
      metalness: 0.02
    });

    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(-0.35, 3.85, 0.85);
    this.screenGroup.add(screenMesh);

    const frameGeo = new THREE.PlaneGeometry(screenW + 0.45, screenH + 0.42, 36, 2);
    const fPos = frameGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i);
      const norm = x / (halfW + 0.22);
      fPos.setZ(i, norm * norm * curveDepth - 0.06);
    }
    frameGeo.computeVertexNormals();
    const frameMesh = new THREE.Mesh(
      frameGeo,
      new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.96 })
    );
    frameMesh.position.set(-0.35, 3.85, 0.83);
    this.screenGroup.add(frameMesh);

    const sheenGeo = new THREE.PlaneGeometry(2.4, screenH * 0.92);
    const sheenMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.sheenMesh = new THREE.Mesh(sheenGeo, sheenMat);
    this.sheenMesh.position.set(-0.35, 3.85, 1.55);
    this.screenGroup.add(this.sheenMesh);

    this.scene.add(this.screenGroup);
  }

  // Event Auditorium Proscenium Stage, Velvet Curtains, Truss & Concert Grand Piano
  buildEventAuditoriumLayer() {
    this.stageGroup = new THREE.Group();
    const stageH = 1.25;
    const centerX = -0.35;

    // Warm lit auditorium cyclorama backdrop
    const cycCanvas = document.createElement('canvas');
    cycCanvas.width = 512;
    cycCanvas.height = 256;
    const cctx = cycCanvas.getContext('2d');
    const cGrad = cctx.createRadialGradient(256, 175, 24, 256, 145, 290);
    cGrad.addColorStop(0, '#5e4431');
    cGrad.addColorStop(0.55, '#2b1e1a');
    cGrad.addColorStop(1, '#100c0d');
    cctx.fillStyle = cGrad;
    cctx.fillRect(0, 0, 512, 256);
    const cycTex = this.registerTex(new THREE.CanvasTexture(cycCanvas));
    cycTex.colorSpace = THREE.SRGBColorSpace;

    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 6.2),
      new THREE.MeshStandardMaterial({ map: cycTex, roughness: 0.9 })
    );
    backdrop.position.set(centerX, stageH + 3.0, 0.55);
    this.stageGroup.add(backdrop);

    // Varnished hardwood stage deck + warm oak apron
    const deckTex = this.createStageHardwoodTexture();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(15.2, stageH, 3.5),
      new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.34, metalness: 0.1 })
    );
    deck.position.set(centerX, stageH / 2, 2.25);

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(15.4, stageH, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x7a502c, roughness: 0.6 })
    );
    apron.position.set(centerX, stageH / 2, 4.02);

    const apronTrim = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.08, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xf4c772 })
    );
    apronTrim.position.set(centerX, stageH + 0.02, 4.02);
    this.stageGroup.add(deck, apron, apronTrim);

    // Floor monitor wedges
    const wedgeMat = new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.5, metalness: 0.35 });
    [-4.2, -1.6, 1.2, 3.8].forEach((dx) => {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.24, 0.34), wedgeMat);
      wedge.position.set(centerX + dx, stageH + 0.12, 3.55);
      wedge.rotation.x = -0.4;
      this.stageGroup.add(wedge);
    });

    // Sleek center-stage vocal microphone stand
    const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x0e0f14, roughness: 0.14, metalness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde8, roughness: 0.22, metalness: 0.88 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b35f, roughness: 0.26, metalness: 0.85 });

    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 14), lacquerMat);
    micBase.position.set(centerX + 0.2, stageH + 0.015, 2.85);
    const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.48, 8), chromeMat);
    micPole.position.set(centerX + 0.2, stageH + 0.75, 2.85);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), chromeMat);
    micHead.position.set(centerX + 0.2, stageH + 1.52, 2.89);
    this.stageGroup.add(micBase, micPole, micHead);

    // Glossy Curved Concert Grand Piano (stage left)
    const piano = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.72, 0);
    shape.lineTo(0.72, 0);
    shape.lineTo(0.72, 0.6);
    shape.bezierCurveTo(0.72, 1.18, 0.24, 1.38, 0.1, 1.85);
    shape.bezierCurveTo(-0.08, 2.22, -0.68, 2.22, -0.72, 1.7);
    shape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: false });
    bodyGeo.rotateX(-Math.PI / 2);
    const pianoBody = new THREE.Mesh(bodyGeo, lacquerMat);
    pianoBody.position.y = 0.7;
    piano.add(pianoBody);

    const lidGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false });
    lidGeo.rotateX(-Math.PI / 2);
    lidGeo.translate(0.72, 0, 0);
    const lid = new THREE.Mesh(lidGeo, lacquerMat);
    lid.position.set(-0.72, 0.98, 0);
    lid.rotation.z = 0.42;
    piano.add(lid);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.68, 8), brassMat);
    stick.position.set(0.52, 1.28, -0.5);
    stick.rotation.z = -0.18;
    piano.add(stick);

    const keys = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.04, 0.15),
      new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 })
    );
    keys.position.set(0, 0.73, 0.04);
    piano.add(keys);

    [[-0.56, -0.16], [0.56, -0.16], [-0.32, -1.65]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.72, 8), lacquerMat);
      leg.position.set(lx, 0.36, lz);
      piano.add(leg);
    });

    piano.position.set(centerX - 3.0, stageH, 2.55);
    piano.rotation.y = 0.45;
    this.stageGroup.add(piano);

    // Lit music stands (stage right)
    const sheetMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e4,
      emissive: 0xffe4b3,
      emissiveIntensity: 0.25,
      roughness: 0.7
    });
    [2.1, 3.4].forEach((dx, idx) => {
      const sz = 2.65 - idx * 0.25;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.12, 8), lacquerMat);
      pole.position.set(centerX + dx, stageH + 0.56, sz);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.025), lacquerMat);
      desk.position.set(centerX + dx, stageH + 1.14, sz);
      desk.rotation.x = -0.45;
      desk.rotation.y = -0.25;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.26), sheetMat);
      sheet.position.set(centerX + dx, stageH + 1.15, sz + 0.016);
      sheet.rotation.x = -0.45;
      sheet.rotation.y = -0.25;
      this.stageGroup.add(pole, desk, sheet);
    });

    this.stageGroup.position.y = -2.6;
    this.stageGroup.visible = false;
    this.scene.add(this.stageGroup);

    // Heavy pleated burgundy velvet curtains sweeping in from the wings
    const velvetTex = this.createVelvetCurtainTexture();
    const velvetMat = new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.86,
      side: THREE.DoubleSide
    });

    this.leftCurtain = this.createPleatedCurtainMesh(2.8, 6.2, velvetMat, 0.14, 6.2);
    this.leftCurtain.position.set(-10.8, 4.35, 3.6);
    this.leftCurtain.visible = false;

    this.rightCurtain = this.createPleatedCurtainMesh(2.8, 6.2, velvetMat, 0.14, 6.2);
    this.rightCurtain.position.set(10.1, 4.35, 3.6);
    this.rightCurtain.visible = false;

    this.topValance = this.createPleatedCurtainMesh(15.6, 1.25, velvetMat, 0.1, 4.8);
    this.topValance.position.set(centerX, 8.6, 3.72);
    this.topValance.visible = false;

    this.scene.add(this.leftCurtain, this.rightCurtain, this.topValance);

    // Overhead lighting truss + soft warm concert beams lowering smoothly
    this.trussGroup = new THREE.Group();
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.42, metalness: 0.78 });
    const trussBar = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.18, 0.26), trussMat);
    trussBar.position.set(centerX, 0, 3.1);
    this.trussGroup.add(trussBar);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
    const beamTex = this.createBeamTexture();
    const lampXs = [-4.6, -2.0, 0.6, 3.2];

    lampXs.forEach((dx) => {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 10), trussMat);
      can.position.set(centerX + dx, -0.22, 3.1);
      can.rotation.x = 0.22;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 10), bulbMat);
      lens.position.set(centerX + dx, -0.35, 3.06);
      lens.rotation.x = Math.PI / 2 + 0.22;
      this.trussGroup.add(can, lens);

      const beamMat = new THREE.MeshBasicMaterial({
        map: beamTex,
        color: 0xffe4b3,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.75, 5.2, 16, 1, true), beamMat);
      beam.position.set(centerX + dx, -2.9, 2.55);
      beam.rotation.x = 0.18;
      this.beamMaterials.push(beamMat);
      this.trussGroup.add(beam);
    });

    this.trussGroup.position.y = 8.4;
    this.trussGroup.visible = false;
    this.scene.add(this.trussGroup);
  }

  buildWallSpeakersAndRails() {
    const W = 19.6;

    const spkMat = new THREE.MeshStandardMaterial({ color: 0x14151b, roughness: 0.45, metalness: 0.3 });
    const spkGeo = new THREE.BoxGeometry(0.46, 0.72, 0.56);

    [-1, 1].forEach((side) => {
      [5.4, 9.4, 13.4, 17.0].forEach((sz) => {
        const spk = new THREE.Mesh(spkGeo, spkMat);
        spk.position.set(side * (W / 2 - 0.56), 4.75, sz);
        spk.rotation.z = side * 0.26;
        spk.rotation.y = -side * 0.14;
        this.scene.add(spk);
      });
    });

    // Front stainless guardrails (retract cleanly as auditorium stage rises)
    this.railGroup = new THREE.Group();
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd2dc, roughness: 0.25, metalness: 0.88 });
    const railZ = 3.25;
    const segments = [
      { x1: -7.8, x2: 2.3 },
      { x1: 4.9, x2: 8.4 }
    ];

    segments.forEach(({ x1, x2 }) => {
      const len = x2 - x1;
      const midX = (x1 + x2) / 2;

      [0.45, 0.78, 1.08].forEach((ry) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 8), chromeMat);
        bar.rotation.z = Math.PI / 2;
        bar.position.set(midX, ry, railZ);
        this.railGroup.add(bar);
      });

      const postCount = Math.max(2, Math.round(len / 2.2) + 1);
      for (let i = 0; i < postCount; i++) {
        const px = x1 + (i / (postCount - 1)) * len;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.12, 8), chromeMat);
        post.position.set(px, 0.56, railZ);
        this.railGroup.add(post);
      }
    });

    this.scene.add(this.railGroup);
  }

  createSeatBackGeo() {
    const shape = new THREE.Shape();
    const hw = 0.27;
    const h = 0.78;
    shape.moveTo(-hw, 0.06);
    shape.lineTo(-hw, h - 0.14);
    shape.quadraticCurveTo(-hw, h, -hw + 0.12, h);
    shape.lineTo(hw - 0.12, h);
    shape.quadraticCurveTo(hw, h, hw, h - 0.14);
    shape.lineTo(hw, 0.06);
    shape.quadraticCurveTo(hw, 0, hw - 0.06, 0);
    shape.lineTo(-hw + 0.06, 0);
    shape.quadraticCurveTo(-hw, 0, -hw, 0.06);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.024,
      bevelSegments: 2
    });

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const bucket = Math.pow(x / hw, 2) * 0.04;
      const pillow = y > h * 0.68 ? Math.sin(((y - h * 0.68) / (h * 0.32)) * Math.PI) * 0.042 : 0;
      pos.setZ(i, pos.getZ(i) - bucket - pillow);
    }
    geo.computeVertexNormals();
    return geo;
  }

  buildCinemaSeats() {
    const seatCoords = [];
    for (let r = 0; r < 9; r++) {
      const z = 5.4 + r * 1.25;
      for (let c = 0; c < 10; c++) {
        seatCoords.push({ x: -7.5 + c * 1.04, z, isRightAisleEdge: c === 9 });
      }
      for (let c = 0; c < 4; c++) {
        seatCoords.push({ x: 5.2 + c * 1.04, z });
      }
    }

    const count = seatCoords.length;
    this.seatPlushMat = new THREE.MeshStandardMaterial({
      color: this.cinemaSeatColor.clone(),
      roughness: 0.72,
      metalness: 0.04
    });
    this.seatCushionMat = new THREE.MeshStandardMaterial({
      color: this.cinemaCushionColor.clone(),
      roughness: 0.78
    });
    const armMat = new THREE.MeshStandardMaterial({ color: 0x17171d, roughness: 0.45, metalness: 0.2 });
    const brassPlaqueMat = new THREE.MeshStandardMaterial({ color: 0xe3be6b, roughness: 0.3, metalness: 0.75 });
    const aisleGlowMat = new THREE.MeshBasicMaterial({ color: 0xffa64d });

    const backGeo = this.createSeatBackGeo();
    const cushionGeo = new THREE.BoxGeometry(0.56, 0.13, 0.48);
    const armGeo = new THREE.CapsuleGeometry(0.045, 0.38, 3, 6);
    armGeo.rotateX(Math.PI / 2);
    const plaqueGeo = new THREE.BoxGeometry(0.11, 0.055, 0.015);
    const baseGeo = new THREE.BoxGeometry(0.32, 0.38, 0.28);

    const backMesh = new THREE.InstancedMesh(backGeo, this.seatPlushMat, count);
    const cushionMesh = new THREE.InstancedMesh(cushionGeo, this.seatCushionMat, count);
    const leftArmMesh = new THREE.InstancedMesh(armGeo, armMat, count);
    const rightArmMesh = new THREE.InstancedMesh(armGeo, armMat, count);
    const plaqueMesh = new THREE.InstancedMesh(plaqueGeo, brassPlaqueMat, count);
    const baseMesh = new THREE.InstancedMesh(baseGeo, armMat, count);

    const dummy = new THREE.Object3D();

    seatCoords.forEach((s, idx) => {
      const elev = this.getFloorElevation(s.z);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x, elev + 0.19, s.z);
      dummy.updateMatrix();
      baseMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x, elev + 0.44, s.z - 0.03);
      dummy.updateMatrix();
      cushionMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(-0.17, 0, 0);
      dummy.position.set(s.x, elev + 0.4, s.z + 0.16);
      dummy.updateMatrix();
      backMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(-0.17, 0, 0);
      dummy.position.set(s.x, elev + 1.07, s.z + 0.28);
      dummy.updateMatrix();
      plaqueMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x - 0.33, elev + 0.58, s.z + 0.02);
      dummy.updateMatrix();
      leftArmMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x + 0.33, elev + 0.58, s.z + 0.02);
      dummy.updateMatrix();
      rightArmMesh.setMatrixAt(idx, dummy.matrix);

      if (s.isRightAisleEdge) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.08), aisleGlowMat);
        led.position.set(s.x + 0.38, elev + 0.42, s.z + 0.06);
        this.scene.add(led);
      }
    });

    this.scene.add(backMesh, cushionMesh, leftArmMesh, rightArmMesh, plaqueMesh, baseMesh);
  }

  // Smoothstep easing for silky transformation between Movie Theatre (0) and Event Auditorium (1)
  computeMorphFactor(t) {
    const cycle = 15.6; // 5.2s Theatre -> 2.6s Morph -> 5.2s Auditorium -> 2.6s Morph
    const phase = t % cycle;
    let raw = 0;

    if (phase < 5.2) {
      raw = 0;
    } else if (phase < 7.8) {
      raw = (phase - 5.2) / 2.6;
    } else if (phase < 13.0) {
      raw = 1;
    } else {
      raw = 1 - (phase - 13.0) / 2.6;
    }

    // Quintic smootherstep for ultra-smooth zero-jerk motion
    return raw * raw * raw * (raw * (raw * 6 - 15) + 10);
  }

  applyMorph(m) {
    // 1. Motorized cinema screen glides smoothly upward into the fly tower
    if (this.screenGroup) {
      this.screenGroup.position.y = m * 6.8;
      this.screenGroup.visible = m < 0.99;
    }

    // 2. Front chrome guardrails retract cleanly as the concert stage deck rises
    if (this.railGroup) {
      this.railGroup.position.y = -m * 1.45;
      this.railGroup.visible = m < 0.92;
    }

    // 3. Event auditorium elevated hardwood stage, grand piano & mic rise into place
    if (this.stageGroup) {
      this.stageGroup.visible = m > 0.01;
      this.stageGroup.position.y = -2.4 * (1 - m);
    }

    // 4. Pleated velvet proscenium curtains sweep gracefully inward from wings + top valance lowers
    const showCurtains = m > 0.01;
    if (this.leftCurtain && this.rightCurtain && this.topValance) {
      this.leftCurtain.visible = showCurtains;
      this.rightCurtain.visible = showCurtains;
      this.topValance.visible = showCurtains;

      this.leftCurtain.position.x = -10.8 + m * 3.85;
      this.rightCurtain.position.x = 10.1 - m * 3.85;
      this.topValance.position.y = 8.6 - m * 1.85;
    }

    // 5. Overhead concert lighting truss lowers + soft golden spotlight beams fade in
    if (this.trussGroup) {
      this.trussGroup.visible = m > 0.02;
      this.trussGroup.position.y = 8.4 - m * 2.15;
      const beamAlpha = m * 0.1;
      for (let i = 0; i < this.beamMaterials.length; i++) {
        this.beamMaterials[i].opacity = beamAlpha;
      }
    }

    // 6. Side walls smoothly transition from Cinema geometric red to Auditorium warm fluted teak
    if (this.audiWallMat) {
      this.audiWallMat.opacity = m;
      const showWood = m > 0.01;
      this.audiWallMeshes[0].visible = showWood;
      this.audiWallMeshes[1].visible = showWood;
    }

    // 7. Seats & warm house illumination subtly deepen into concert hall ambiance
    if (this.seatPlushMat && this.seatCushionMat) {
      this.seatPlushMat.color.lerpColors(this.cinemaSeatColor, this.audiSeatColor, m);
      this.seatCushionMat.color.lerpColors(this.cinemaCushionColor, this.audiCushionColor, m);
    }
    if (this.bounceLight && this.hemiLight) {
      this.bounceLight.color.lerpColors(this.cinemaBounceColor, this.audiBounceColor, m);
      this.hemiLight.color.lerpColors(this.cinemaHemiSky, this.audiHemiSky, m);
    }
    if (this.stageSpotLeft && this.stageSpotRight) {
      this.stageSpotLeft.intensity = m * 22;
      this.stageSpotRight.intensity = m * 22;
    }
  }

  updateCameraForAspect(aspect) {
    if (!this.camera) return;
    if (aspect < 1.0) {
      this.camera.fov = 64;
      this.baseCamPos.set(3.2, 4.75, 16.8);
      this.baseLookTarget.set(-0.25, 3.3, 0.8);
    } else {
      this.camera.fov = 56;
      this.baseCamPos.set(5.45, 4.95, 16.3);
      this.baseLookTarget.set(-0.55, 3.15, 0.6);
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  bindInteraction() {
    const dom = this.renderer.domElement;

    this.onPointerDown = (e) => {
      this.isDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    };

    this.onPointerMove = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      this.targetYawOffset = Math.max(-2.6, Math.min(2.6, this.targetYawOffset - dx * 0.008));
      this.targetPitchOffset = Math.max(-0.9, Math.min(0.9, this.targetPitchOffset + dy * 0.006));
    };

    this.onPointerUp = () => {
      this.isDragging = false;
    };

    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
  }

  handleVisibilityChange() {
    this.isPaused = document.hidden;
    if (!this.isPaused) {
      this.clock.getDelta();
    }
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 260;
    this.updateCameraForAspect(w / h);
    this.renderer.setSize(w, h);
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());
    if (this.isPaused) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    const t = this.elapsed;

    // Smooth Movie Theatre <-> Event Auditorium morph
    const morph = this.computeMorphFactor(t);
    this.applyMorph(morph);

    // Smooth camera drift + responsive drag look-around
    this.userYawOffset += (this.targetYawOffset - this.userYawOffset) * 0.08;
    this.userPitchOffset += (this.targetPitchOffset - this.userPitchOffset) * 0.08;

    const driftX = Math.sin(t * 0.26) * 0.42;
    const driftY = Math.cos(t * 0.2) * 0.12;

    this.camera.position.set(
      this.baseCamPos.x + driftX,
      this.baseCamPos.y + driftY,
      this.baseCamPos.z
    );

    this.camera.lookAt(
      this.baseLookTarget.x + this.userYawOffset,
      this.baseLookTarget.y + this.userPitchOffset,
      this.baseLookTarget.z
    );

    if (this.sheenMesh && this.screenGroup.visible) {
      const sweep = ((t * 0.3) % 2.4) - 1.2;
      this.sheenMesh.position.x = -0.35 + sweep * 6.4;
      this.sheenMesh.material.opacity = Math.max(0, 0.075 * (1 - Math.abs(sweep)));
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.animId) cancelAnimationFrame(this.animId);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.resizeObserver?.disconnect();
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.textures.forEach((t) => t.dispose());
    this.textures = [];
    this.envRT?.dispose();
    this.pmremGenerator?.dispose();
    this.renderer?.dispose();
  }
}
