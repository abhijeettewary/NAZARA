import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export class Seat3DPreview {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.cssRenderer = null;
    this.pmremGenerator = null;
    this.envRT = null;
    this.scene = null;
    this.cssScene = null;
    this.camera = null;
    this.animId = null;
    this.clock = new THREE.Clock();
    this.animatedBeams = [];
    this.textures = [];

    this.yaw = 0;
    this.pitch = 0;
    this.baseYaw = 0;
    this.basePitch = 0;

    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.onResize = this.resize.bind(this);
    this.onPointerDown = this.handlePointerDown.bind(this);
    this.onPointerMove = this.handlePointerMove.bind(this);
    this.onPointerUp = this.handlePointerUp.bind(this);
  }

  isBalconyTier(tierName = '') {
    return /balcony|upper|gallery/i.test(tierName);
  }

  getBalconyStartY(venue) {
    const balc = (venue.tiers || []).find((t) => this.isBalconyTier(t.name));
    return balc ? balc.startY : null;
  }

  getFloorElevation(yMetres, venue, tierName = '') {
    const firstRowY = venue.tiers[0]?.startY ?? 5;
    const slope = venue.interiorTheme?.slope ?? (venue.type === 'movie' ? 0.24 : 0.15);

    if (venue.type !== 'movie' && this.isBalconyTier(tierName)) {
      const balcStart = this.getBalconyStartY(venue) ?? 17;
      const distInBalc = Math.max(0, yMetres - balcStart);
      return 3.55 + distInBalc * 0.34;
    }

    const distBack = Math.max(0, yMetres - firstRowY);
    return distBack * slope;
  }

  registerTex(tex) {
    this.textures.push(tex);
    return tex;
  }

  createWoodPanelTexture(baseHex, grainHex, slatCount = 14) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 512;
      const w = 1 + Math.random() * 3;
      ctx.fillStyle = grainHex;
      ctx.globalAlpha = 0.06 + Math.random() * 0.1;
      ctx.fillRect(x, 0, w, 512);
    }

    ctx.globalAlpha = 1;
    const step = 512 / slatCount;
    for (let s = 0; s < slatCount; s++) {
      const sx = s * step;
      ctx.fillStyle = 'rgba(10, 6, 3, 0.45)';
      ctx.fillRect(sx, 0, 3, 512);
      ctx.fillStyle = 'rgba(255, 232, 195, 0.12)';
      ctx.fillRect(sx + 3, 0, 2, 512);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return this.registerTex(tex);
  }

  createStageHardwoodTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#241b16';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 32;
    for (let row = 0; row < 16; row++) {
      const y = row * plankH;
      const toneShift = ((row % 3) - 1) * 7;
      ctx.fillStyle = `rgb(${38 + toneShift}, ${28 + toneShift}, ${22 + toneShift})`;
      ctx.fillRect(0, y, 512, plankH - 1);

      ctx.fillStyle = 'rgba(12, 8, 5, 0.22)';
      for (let g = 0; g < 6; g++) {
        ctx.fillRect(0, y + 4 + g * 4, 512, 1);
      }

      const offset = (row % 2) * 128 + 64;
      ctx.fillStyle = 'rgba(5, 3, 2, 0.55)';
      ctx.fillRect(0, y + plankH - 1, 512, 1.5);
      ctx.fillRect(offset, y, 1.5, plankH);
      ctx.fillRect(offset + 256, y, 1.5, plankH);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return this.registerTex(tex);
  }

  createCarpetTexture(baseHex, accentHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 4) {
      for (let x = 0; x < 256; x += 4) {
        ctx.fillStyle = (x + y) % 8 === 0 ? accentHex : 'rgba(0,0,0,0.18)';
        ctx.globalAlpha = 0.25;
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.registerTex(tex);
  }

  createVelvetTexture(baseHex, deepHex, withGoldHem = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    for (let i = 0; i <= 16; i++) {
      grad.addColorStop(i / 16, i % 2 === 0 ? baseHex : deepHex);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    const vShade = ctx.createLinearGradient(0, 0, 0, 512);
    vShade.addColorStop(0, 'rgba(0,0,0,0.42)');
    vShade.addColorStop(0.25, 'rgba(255,255,255,0.04)');
    vShade.addColorStop(0.85, 'rgba(0,0,0,0.22)');
    vShade.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vShade;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 1800; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    if (withGoldHem) {
      const goldGrad = ctx.createLinearGradient(0, 468, 0, 502);
      goldGrad.addColorStop(0, '#a67c32');
      goldGrad.addColorStop(0.5, '#f0ca75');
      goldGrad.addColorStop(1, '#8c6320');
      ctx.fillStyle = goldGrad;
      ctx.fillRect(0, 470, 512, 24);

      ctx.fillStyle = 'rgba(60, 20, 10, 0.35)';
      for (let x = 0; x < 512; x += 8) {
        ctx.fillRect(x, 474, 3, 16);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return this.registerTex(tex);
  }

  createFabricBumpTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      for (let x = 0; x < 128; x += 2) {
        const v = 105 + Math.floor(Math.random() * 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return this.registerTex(tex);
  }

  createBeamGradientTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255, 244, 214, 0.55)');
    grad.addColorStop(0.45, 'rgba(255, 232, 185, 0.16)');
    grad.addColorStop(1, 'rgba(255, 232, 185, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);

    const tex = new THREE.CanvasTexture(canvas);
    return this.registerTex(tex);
  }

  createPleatedCurtainMesh(width, height, material, waveAmp = 0.15, waveFreq = 6.5) {
    const geo = new THREE.PlaneGeometry(width, height, 44, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const drape = 0.75 + 0.25 * (1 - (y + height / 2) / height);
      const z =
        (Math.sin(x * waveFreq) * waveAmp +
          Math.sin(x * waveFreq * 2.1 + 0.7) * (waveAmp * 0.28)) *
        drape;
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, material);
  }

  open(seat, venue, allSeats) {
    this.dispose();
    if (venue.isOpenGround) return;

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 480;
    const isMovie = venue.type === 'movie';

    this.scene = new THREE.Scene();
    this.animatedBeams = [];
    this.clock = new THREE.Clock();

    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 120);
    this.container.innerHTML = '';

    if (isMovie) {
      this.cssScene = new THREE.Scene();
      this.cssRenderer = new CSS3DRenderer();
      this.cssRenderer.setSize(width, height);
      this.cssRenderer.domElement.style.position = 'absolute';
      this.cssRenderer.domElement.style.inset = '0';
      this.cssRenderer.domElement.style.background = '#06070c';
      this.cssRenderer.domElement.style.zIndex = '1';
      this.container.appendChild(this.cssRenderer.domElement);
    } else {
      this.scene.background = new THREE.Color(0x120e0b);
    }

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: isMovie });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = isMovie ? 1.05 : 1.15;
    if (isMovie) {
      this.renderer.setClearColor(0x000000, 0);
    }
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.zIndex = '2';
    this.container.appendChild(this.renderer.domElement);

    try {
      this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envRT = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = isMovie ? 0.14 : 0.28;
    } catch {
      // Fallback if PMREM is unsupported on the client GPU
    }

    this.buildLights(venue, isMovie);
    if (isMovie) {
      this.buildMovieHallArchitecture(venue, allSeats);
      this.buildCinemaScreen(venue, seat);
    } else {
      this.buildRealAuditorium(venue, allSeats);
    }

    this.buildPillars(venue);
    this.buildContouredSeats(seat, venue, allSeats);
    this.positionCamera(seat, venue, isMovie);

    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.animate();
  }

  buildLights(venue, isMovie) {
    const style = venue.interiorTheme?.style || 'kala-mandir-heritage';
    const stageCenterX = (venue.stage.x1 + venue.stage.x2) / 2;
    const stageY = venue.stage.y;
    const w = venue.widthMetres;
    const h = venue.heightMetres;

    if (isMovie) {
      this.scene.add(new THREE.AmbientLight(0xd8dcf0, 0.24));
      const screenGlow = new THREE.PointLight(0xffe1a8, 16, 28, 1.4);
      screenGlow.position.set(stageCenterX, 4.4, stageY + 2.4);
      this.scene.add(screenGlow);

      if (style === 'pjp-diagonal') {
        this.scene.add(new THREE.HemisphereLight(0xff6b4a, 0x101833, 0.45));
      }
      return;
    }

    if (style === 'science-city-grand') {
      this.scene.add(new THREE.HemisphereLight(0xdce8ff, 0x1c181d, 0.58));
    } else if (style === 'tata-xlri-modern') {
      this.scene.add(new THREE.HemisphereLight(0xffebd0, 0x261812, 0.6));
    } else {
      this.scene.add(new THREE.HemisphereLight(0xffe6c2, 0x2b1214, 0.65));
    }

    [-4.2, 0, 4.2].forEach((dx) => {
      const spot = new THREE.SpotLight(0xfff4df, 60, 30, Math.PI / 3.8, 0.65, 1.3);
      spot.position.set(stageCenterX + dx, 7.8, stageY + 1.0);
      spot.target.position.set(stageCenterX + dx * 0.6, venue.stage.floorHeight ?? 1.2, stageY - 1.5);
      this.scene.add(spot, spot.target);
    });

    const washColor = style === 'science-city-grand' ? 0xd8e4ff : 0xffd296;
    const lWash = new THREE.PointLight(washColor, 20, 24, 1.4);
    lWash.position.set(3.2, 7.2, h * 0.48);
    const rWash = new THREE.PointLight(washColor, 20, 24, 1.4);
    rWash.position.set(w - 3.2, 7.2, h * 0.48);
    const rearWash = new THREE.PointLight(0xffd7a3, 16, 26, 1.45);
    rearWash.position.set(w / 2, 8.8, h * 0.8);
    this.scene.add(lWash, rWash, rearWash);
  }

  buildRealAuditorium(venue, allSeats) {
    const style = venue.interiorTheme?.style || 'kala-mandir-heritage';
    const w = venue.widthMetres;
    const h = venue.heightMetres;
    const ceilingH = style === 'science-city-grand' ? 12.2 : 10.6;

    const carpetTex =
      style === 'science-city-grand'
        ? this.createCarpetTexture('#191f30', '#2b3654')
        : this.createCarpetTexture('#341218', '#521b24');

    const floorGeo = new THREE.PlaneGeometry(w + 2, h + 2, 1, 24);
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const z = fPos.getZ(i) + h / 2;
      fPos.setY(i, this.getFloorElevation(z, venue, 'Stall'));
    }
    floorGeo.computeVertexNormals();

    const floor = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.94 })
    );
    floor.position.set(w / 2, 0, h / 2);
    this.scene.add(floor);

    const lowerRowYs = [
      ...new Set(allSeats.filter((s) => !this.isBalconyTier(s.tier)).map((s) => s.y))
    ].sort((a, b) => a - b);

    const riserMat = new THREE.MeshStandardMaterial({ color: 0x1d1316, roughness: 0.92 });
    const stepLedMat = new THREE.MeshBasicMaterial({ color: venue.interiorTheme?.ledColor || '#ffd27d' });

    lowerRowYs.forEach((ry) => {
      const elev = this.getFloorElevation(ry, venue, 'Stall');
      const riser = new THREE.Mesh(new THREE.BoxGeometry(w - 2.2, 0.2, 1.05), riserMat);
      riser.position.set(w / 2, elev - 0.1, ry);
      this.scene.add(riser);

      [2.2, w - 2.2].forEach((ax) => {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.72), stepLedMat);
        led.position.set(ax, elev + 0.015, ry);
        this.scene.add(led);
      });
    });

    const balcStartY = this.getBalconyStartY(venue);
    if (balcStartY !== null) {
      const balcDepth = h - balcStartY + 2.5;
      const balcGeo = new THREE.PlaneGeometry(w - 0.4, balcDepth, 1, 10);
      balcGeo.rotateX(-Math.PI / 2);
      const bPos = balcGeo.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        const z = bPos.getZ(i) + balcStartY + balcDepth / 2 - 0.8;
        bPos.setY(i, this.getFloorElevation(z, venue, 'Balcony'));
      }
      balcGeo.computeVertexNormals();

      const balcFloor = new THREE.Mesh(
        balcGeo,
        new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.94, side: THREE.DoubleSide })
      );
      balcFloor.position.set(w / 2, 0, balcStartY + balcDepth / 2 - 0.8);
      this.scene.add(balcFloor);

      const fasciaColor = style === 'science-city-grand' ? 0x262936 : 0x6b4426;
      const fasciaMat = new THREE.MeshStandardMaterial({ color: fasciaColor, roughness: 0.55, metalness: 0.1 });
      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af5a, roughness: 0.28, metalness: 0.82 });

      const frontZ = balcStartY - 0.95;
      const frontY = 3.55;
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 1.05, 0.35), fasciaMat);
      fascia.position.set(w / 2, frontY + 0.22, frontZ);

      const handrail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, w - 1.0, 12), brassMat);
      handrail.rotation.z = Math.PI / 2;
      handrail.position.set(w / 2, frontY + 0.96, frontZ + 0.04);

      const soffit = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.6, 0.25, balcDepth),
        new THREE.MeshStandardMaterial({ color: 0x18151a, roughness: 0.9 })
      );
      soffit.position.set(w / 2, frontY - 0.35, balcStartY + balcDepth / 2 - 0.8);

      this.scene.add(fascia, handrail, soffit);
    }

    let wallTex;
    let ceilColor = 0x1b1718;
    if (style === 'science-city-grand') {
      wallTex = this.createWoodPanelTexture('#3d2e26', '#1c120d', 20);
      ceilColor = 0x151822;
    } else if (style === 'tata-xlri-modern') {
      wallTex = this.createWoodPanelTexture('#7d573a', '#422918', 14);
      ceilColor = 0x1e1918;
    } else {
      wallTex = this.createWoodPanelTexture('#9c6a3e', '#59371b', 16);
      ceilColor = 0x261d17;
    }
    wallTex.repeat.set(4, 1.5);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      bumpMap: wallTex,
      bumpScale: 0.08,
      roughness: 0.68,
      metalness: 0.06
    });
    const plenumMat = new THREE.MeshStandardMaterial({ color: ceilColor, roughness: 0.94 });

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, ceilingH, h + 2), wallMat);
    leftWall.position.set(0.25, ceilingH / 2, h / 2);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, ceilingH, h + 2), wallMat);
    rightWall.position.set(w - 0.25, ceilingH / 2, h / 2);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 2, ceilingH, 0.5), plenumMat);
    backWall.position.set(w / 2, ceilingH / 2, 0.3);
    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(w + 2, ceilingH, 0.5), wallMat);
    rearWall.position.set(w / 2, ceilingH / 2, h + 0.8);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, h + 2), plenumMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(w / 2, ceilingH, h / 2);

    this.scene.add(leftWall, rightWall, backWall, rearWall, ceiling);

    const baffleMat = new THREE.MeshStandardMaterial({
      color: style === 'science-city-grand' ? 0x262c3b : 0x5c3b22,
      roughness: 0.72
    });
    const coveMat = new THREE.MeshBasicMaterial({
      color: style === 'science-city-grand' ? 0xbfd8ff : 0xffd796
    });
    const cloudMat = new THREE.MeshStandardMaterial({
      color: style === 'kala-mandir-heritage' ? 0xd9c7b0 : 0x2a272a,
      roughness: 0.82
    });

    for (let z = 6.2; z < h - 1.5; z += 3.6) {
      const lBaffle = new THREE.Mesh(new THREE.BoxGeometry(0.32, ceilingH - 2.2, 2.2), baffleMat);
      lBaffle.position.set(0.68, ceilingH * 0.52, z);
      lBaffle.rotation.y = 0.08;

      const rBaffle = new THREE.Mesh(new THREE.BoxGeometry(0.32, ceilingH - 2.2, 2.2), baffleMat);
      rBaffle.position.set(w - 0.68, ceilingH * 0.52, z);
      rBaffle.rotation.y = -0.08;

      const lCove = new THREE.Mesh(new THREE.BoxGeometry(0.06, ceilingH - 3.4, 0.08), coveMat);
      lCove.position.set(0.56, ceilingH * 0.52, z - 1.12);
      const rCove = new THREE.Mesh(new THREE.BoxGeometry(0.06, ceilingH - 3.4, 0.08), coveMat);
      rCove.position.set(w - 0.56, ceilingH * 0.52, z - 1.12);

      const cloud = new THREE.Mesh(new THREE.BoxGeometry(w - 4.2, 0.16, 2.1), cloudMat);
      cloud.position.set(w / 2, ceilingH - 0.55, z);
      cloud.rotation.x = 0.07;

      [-w * 0.28, 0, w * 0.28].forEach((dx) => {
        const downlight = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), coveMat);
        downlight.rotation.x = Math.PI / 2 + 0.07;
        downlight.position.set(w / 2 + dx, ceilingH - 0.64, z);
        this.scene.add(downlight);
      });

      this.scene.add(lBaffle, rBaffle, lCove, rCove, cloud);
    }

    this.buildRealisticProsceniumStage(venue, style, ceilingH);
  }

  buildRealisticProsceniumStage(venue, style, ceilingH) {
    const st = venue.stage;
    const stageW = st.x2 - st.x1;
    const stageD = st.depth ?? 3.8;
    const stageH = st.floorHeight ?? 1.25;
    const centerX = (st.x1 + st.x2) / 2;
    const frontZ = st.y;
    const backZ = frontZ - stageD;
    const w = venue.widthMetres;

    const deckTex = this.createStageHardwoodTexture();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(stageW + 2.6, stageH, stageD + 0.6),
      new THREE.MeshStandardMaterial({
        map: deckTex,
        bumpMap: deckTex,
        bumpScale: 0.02,
        roughness: 0.32,
        metalness: 0.12
      })
    );
    deck.position.set(centerX, stageH / 2, frontZ - stageD / 2);
    this.scene.add(deck);

    const apronMat = new THREE.MeshStandardMaterial({
      color: style === 'science-city-grand' ? 0x2b2421 : 0x6b4527,
      roughness: 0.6
    });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(stageW + 2.8, stageH, 0.2), apronMat);
    apron.position.set(centerX, stageH / 2, frontZ + 0.25);
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(stageW + 3.0, 0.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1b1514, roughness: 0.4 })
    );
    lip.position.set(centerX, stageH + 0.02, frontZ + 0.25);
    this.scene.add(apron, lip);

    const stairMat = new THREE.MeshStandardMaterial({ color: 0x3b151a, roughness: 0.85 });
    for (let s = 0; s < 5; s++) {
      const sh = (s + 1) * (stageH / 5);
      const sz = frontZ + 1.15 - s * 0.26;
      const lStep = new THREE.Mesh(new THREE.BoxGeometry(1.45, sh, 0.26), stairMat);
      lStep.position.set(st.x1 - 2.0, sh / 2, sz);
      const rStep = new THREE.Mesh(new THREE.BoxGeometry(1.45, sh, 0.26), stairMat);
      rStep.position.set(st.x2 + 2.0, sh / 2, sz);
      this.scene.add(lStep, rStep);
    }

    const cycCanvas = document.createElement('canvas');
    cycCanvas.width = 512;
    cycCanvas.height = 256;
    const cctx = cycCanvas.getContext('2d');
    const cGrad = cctx.createRadialGradient(256, 180, 20, 256, 150, 310);
    if (style === 'science-city-grand') {
      cGrad.addColorStop(0, '#33415c');
      cGrad.addColorStop(0.55, '#192030');
      cGrad.addColorStop(1, '#0b0e16');
    } else if (style === 'tata-xlri-modern') {
      cGrad.addColorStop(0, '#4f3a2b');
      cGrad.addColorStop(0.55, '#241b17');
      cGrad.addColorStop(1, '#100c0b');
    } else {
      cGrad.addColorStop(0, '#4c3e3b');
      cGrad.addColorStop(0.55, '#262022');
      cGrad.addColorStop(1, '#110e10');
    }
    cctx.fillStyle = cGrad;
    cctx.fillRect(0, 0, 512, 256);
    const cycTex = this.registerTex(new THREE.CanvasTexture(cycCanvas));
    cycTex.colorSpace = THREE.SRGBColorSpace;

    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(stageW - 0.6, 7.2),
      new THREE.MeshStandardMaterial({ map: cycTex, roughness: 0.92 })
    );
    backdrop.position.set(centerX, stageH + 3.5, backZ + 0.12);
    this.scene.add(backdrop);

    const curtainColor = style === 'science-city-grand' ? '#1c284a' : '#690c1a';
    const curtainDeep = style === 'science-city-grand' ? '#0d1429' : '#33040b';
    const velvetTex = this.createVelvetTexture(curtainColor, curtainDeep, style !== 'science-city-grand');
    const velvetMat = new THREE.MeshStandardMaterial({
      map: velvetTex,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    const curtainH = ceilingH - stageH - 1.2;
    const leftCurtain = this.createPleatedCurtainMesh(2.6, curtainH, velvetMat, 0.16, 6.8);
    leftCurtain.position.set(st.x1 + 0.35, stageH + curtainH / 2, frontZ - 0.18);

    const rightCurtain = this.createPleatedCurtainMesh(2.6, curtainH, velvetMat, 0.16, 6.8);
    rightCurtain.position.set(st.x2 - 0.35, stageH + curtainH / 2, frontZ - 0.18);

    const valanceTex = this.createVelvetTexture(curtainColor, curtainDeep, true);
    const valanceMat = new THREE.MeshStandardMaterial({
      map: valanceTex,
      roughness: 0.86,
      side: THREE.DoubleSide
    });
    const topValance = this.createPleatedCurtainMesh(stageW + 1.8, 1.45, valanceMat, 0.11, 5.2);
    topValance.position.set(centerX, stageH + curtainH - 0.55, frontZ + 0.05);

    const wingTex = this.createVelvetTexture('#cfc2ae', '#9c8e78', false);
    const wingMat = new THREE.MeshStandardMaterial({ map: wingTex, roughness: 0.9, side: THREE.DoubleSide });
    const lWing = this.createPleatedCurtainMesh(1.3, curtainH - 0.5, wingMat, 0.1, 7.5);
    lWing.position.set(st.x1 + 1.4, stageH + (curtainH - 0.5) / 2, frontZ - 1.2);
    lWing.rotation.y = 0.25;
    const rWing = this.createPleatedCurtainMesh(1.3, curtainH - 0.5, wingMat, 0.1, 7.5);
    rWing.position.set(st.x2 - 1.4, stageH + (curtainH - 0.5) / 2, frontZ - 1.2);
    rWing.rotation.y = -0.25;

    this.scene.add(leftCurtain, rightCurtain, topValance, lWing, rWing);

    const proscTex = this.createWoodPanelTexture(
      style === 'science-city-grand' ? '#2c2524' : '#855834',
      '#2e1b0f',
      10
    );
    const proscMat = new THREE.MeshStandardMaterial({ map: proscTex, roughness: 0.72 });
    const leftSpan = Math.max(0.5, st.x1 - 0.7);
    const rightSpan = Math.max(0.5, w - (st.x2 + 0.7));
    const lProsc = new THREE.Mesh(new THREE.BoxGeometry(leftSpan, ceilingH, 0.7), proscMat);
    lProsc.position.set(leftSpan / 2, ceilingH / 2, frontZ - 0.1);
    const rProsc = new THREE.Mesh(new THREE.BoxGeometry(rightSpan, ceilingH, 0.7), proscMat);
    rProsc.position.set(w - rightSpan / 2, ceilingH / 2, frontZ - 0.1);
    this.scene.add(lProsc, rProsc);

    const trussMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.42, metalness: 0.78 });
    const trussY = stageH + curtainH - 1.45;
    const trussTop = new THREE.Mesh(new THREE.BoxGeometry(stageW - 1.0, 0.08, 0.32), trussMat);
    trussTop.position.set(centerX, trussY + 0.14, frontZ - 0.6);
    const trussBot = new THREE.Mesh(new THREE.BoxGeometry(stageW - 1.0, 0.08, 0.32), trussMat);
    trussBot.position.set(centerX, trussY - 0.14, frontZ - 0.6);
    this.scene.add(trussTop, trussBot);

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff4d8 });
    const beamTex = this.createBeamGradientTexture();
    const lampCount = 8;

    for (let i = 0; i < lampCount; i++) {
      const lx = st.x1 + 1.6 + (i / (lampCount - 1)) * (stageW - 3.2);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.32, 12), trussMat);
      can.position.set(lx, trussY - 0.34, frontZ - 0.6);
      can.rotation.x = 0.25;

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), bulbMat);
      lens.position.set(lx, trussY - 0.49, frontZ - 0.64);
      lens.rotation.x = Math.PI / 2 + 0.25;
      this.scene.add(can, lens);

      if (i === 1 || i === 3 || i === 4 || i === 6) {
        const beamH = trussY - stageH;
        const beamGeo = new THREE.ConeGeometry(2.0, beamH, 24, 1, true);
        const beamMat = new THREE.MeshBasicMaterial({
          map: beamTex,
          color: style === 'science-city-grand' ? 0xdbeafe : 0xffe4b5,
          transparent: true,
          opacity: 0.11,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(lx, stageH + beamH / 2 - 0.2, frontZ - 1.25);
        beam.rotation.x = 0.18;
        this.scene.add(beam);
        this.animatedBeams.push({ mesh: beam, baseRotZ: (i - 3.5) * 0.04, idx: i });
      }
    }

    const spkMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.48, metalness: 0.45 });
    for (let k = 0; k < 5; k++) {
      const sy = trussY + 0.35 - k * 0.36;
      const lSpk = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.48), spkMat);
      lSpk.position.set(st.x1 - 0.65, sy, frontZ + 0.42);
      lSpk.rotation.x = 0.07 * k;
      const rSpk = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.48), spkMat);
      rSpk.position.set(st.x2 + 0.65, sy, frontZ + 0.42);
      rSpk.rotation.x = 0.07 * k;
      this.scene.add(lSpk, rSpk);
    }

    [-4.2, -1.5, 1.5, 4.2].forEach((dx) => {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.38), spkMat);
      wedge.position.set(centerX + dx, stageH + 0.13, frontZ - 0.25);
      wedge.rotation.x = -0.4;
      this.scene.add(wedge);
    });

    this.buildRealisticStageInstruments(centerX, stageH, frontZ - 1.65);
  }

  buildRealisticStageInstruments(centerX, stageH, midZ) {
    const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x0d0e12, roughness: 0.12, metalness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde8, roughness: 0.22, metalness: 0.88 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b35f, roughness: 0.26, metalness: 0.85 });

    const piano = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.75, 0);
    shape.lineTo(0.75, 0);
    shape.lineTo(0.75, 0.65);
    shape.bezierCurveTo(0.75, 1.25, 0.25, 1.45, 0.1, 1.95);
    shape.bezierCurveTo(-0.08, 2.35, -0.72, 2.35, -0.75, 1.8);
    shape.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    bodyGeo.rotateX(-Math.PI / 2);
    const pianoBody = new THREE.Mesh(bodyGeo, lacquerMat);
    pianoBody.position.y = 0.72;
    piano.add(pianoBody);

    // Shift geometry pivot to left hinge edge before creating the Mesh
    const lidGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false });
    lidGeo.rotateX(-Math.PI / 2);
    lidGeo.translate(0.75, 0, 0);
    const lid = new THREE.Mesh(lidGeo, lacquerMat);
    lid.position.set(-0.75, 1.02, 0);
    lid.rotation.z = 0.42;
    piano.add(lid);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 8), brassMat);
    stick.position.set(0.55, 1.32, -0.55);
    stick.rotation.z = -0.18;
    piano.add(stick);

    const keys = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.04, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 })
    );
    keys.position.set(0, 0.75, 0.04);
    piano.add(keys);

    [[-0.6, -0.18], [0.6, -0.18], [-0.35, -1.75]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.74, 10), lacquerMat);
      leg.position.set(lx, 0.37, lz);
      piano.add(leg);
    });

    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.38), lacquerMat);
    bench.position.set(0, 0.48, 0.48);
    piano.add(bench);

    piano.position.set(centerX - 3.2, stageH, midZ + 0.35);
    piano.rotation.y = 0.48;
    this.scene.add(piano);

    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 18), lacquerMat);
    micBase.position.set(centerX, stageH + 0.015, midZ + 0.65);
    const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.48, 10), chromeMat);
    micPole.position.set(centerX, stageH + 0.75, midZ + 0.65);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), chromeMat);
    micHead.position.set(centerX, stageH + 1.52, midZ + 0.69);
    this.scene.add(micBase, micPole, micHead);

    const sheetMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e4,
      emissive: 0xffe4b3,
      emissiveIntensity: 0.25,
      roughness: 0.7
    });

    [1.9, 3.3, 4.6].forEach((dx, idx) => {
      const sz = midZ + 0.2 - idx * 0.22;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 1.15, 8), lacquerMat);
      pole.position.set(centerX + dx, stageH + 0.58, sz);
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.025), lacquerMat);
      desk.position.set(centerX + dx, stageH + 1.18, sz);
      desk.rotation.x = -0.45;
      desk.rotation.y = -0.22;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28), sheetMat);
      sheet.position.set(centerX + dx, stageH + 1.19, sz + 0.016);
      sheet.rotation.x = -0.45;
      sheet.rotation.y = -0.22;
      this.scene.add(pole, desk, sheet);
    });
  }

  buildMovieHallArchitecture(venue, allSeats) {
    const theme = venue.interiorTheme || {};
    const style = theme.style || 'inox-gold';
    const w = venue.widthMetres;
    const h = venue.heightMetres;
    const ceilingH = 10.5;

    const carpetTex = this.createCarpetTexture('#12131c', '#202436');
    const floorGeo = new THREE.PlaneGeometry(w + 2, h + 2, 1, 24);
    floorGeo.rotateX(-Math.PI / 2);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i) + h / 2;
      pos.setY(i, this.getFloorElevation(z, venue));
    }
    floorGeo.computeVertexNormals();

    const floor = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.95 })
    );
    floor.position.set(w / 2, 0, h / 2);
    this.scene.add(floor);

    const uniqueRowYs = [...new Set(allSeats.map((s) => s.y))].sort((a, b) => a - b);
    const riserMat = new THREE.MeshStandardMaterial({ color: 0x161824, roughness: 0.9 });
    const ledMat = new THREE.MeshBasicMaterial({ color: theme.ledColor || '#ffb627' });

    uniqueRowYs.forEach((ry) => {
      const elev = this.getFloorElevation(ry, venue);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(w - 2.4, 0.24, 1.05), riserMat);
      riser.position.set(w / 2, elev - 0.12, ry);
      this.scene.add(riser);

      const leftLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.78), ledMat);
      leftLed.position.set(1.6, elev + 0.02, ry);
      const rightLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.78), ledMat);
      rightLed.position.set(w - 1.6, elev + 0.02, ry);
      this.scene.add(leftLed, rightLed);
    });

    const wallBump = this.createFabricBumpTexture();
    const wallMat = new THREE.MeshStandardMaterial({
      color: theme.wallColor || '#0e1018',
      bumpMap: wallBump,
      bumpScale: 0.03,
      roughness: 0.88
    });
    const darkCeilMat = new THREE.MeshStandardMaterial({ color: 0x090a10, roughness: 0.95 });

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ceilingH, h + 2), wallMat);
    leftWall.position.set(0.2, ceilingH / 2, h / 2);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ceilingH, h + 2), wallMat);
    rightWall.position.set(w - 0.2, ceilingH / 2, h / 2);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 2, ceilingH, 0.4), darkCeilMat);
    backWall.position.set(w / 2, ceilingH / 2, 0.4);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, h + 2), darkCeilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(w / 2, ceilingH, h / 2);
    this.scene.add(leftWall, rightWall, backWall, ceiling);

    if (style === 'pjp-diagonal') {
      const barMat = new THREE.MeshBasicMaterial({ color: 0xff6e42 });
      const spkMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.5 });
      const pinMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 });

      for (let z = 4.2; z < h - 1.5; z += 4.2) {
        const diagGeo = new THREE.BoxGeometry(0.08, 8.6, 0.12);
        const lBar1 = new THREE.Mesh(diagGeo, barMat);
        lBar1.position.set(0.46, 5.2, z);
        lBar1.rotation.x = 0.38;
        const lBar2 = new THREE.Mesh(diagGeo, barMat);
        lBar2.position.set(0.46, 5.2, z + 1.4);
        lBar2.rotation.x = -0.32;
        const rBar1 = new THREE.Mesh(diagGeo, barMat);
        rBar1.position.set(w - 0.46, 5.2, z);
        rBar1.rotation.x = 0.38;
        const rBar2 = new THREE.Mesh(diagGeo, barMat);
        rBar2.position.set(w - 0.46, 5.2, z + 1.4);
        rBar2.rotation.x = -0.32;

        const lSpk = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, 0.42), spkMat);
        lSpk.position.set(0.55, 5.6, z + 0.6);
        const rSpk = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, 0.42), spkMat);
        rSpk.position.set(w - 0.55, 5.6, z + 0.6);

        const pinL = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), pinMat);
        pinL.rotation.x = Math.PI / 2;
        pinL.position.set(w * 0.28, ceilingH - 0.05, z);
        const pinR = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), pinMat);
        pinR.rotation.x = Math.PI / 2;
        pinR.position.set(w * 0.72, ceilingH - 0.05, z);

        this.scene.add(lBar1, lBar2, rBar1, rBar2, lSpk, rSpk, pinL, pinR);
      }
    } else {
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x1a1520, roughness: 0.85 });
      const sconceMat = new THREE.MeshBasicMaterial({ color: theme.ledColor || '#ffc66d' });

      for (let z = 4.5; z < h - 1.5; z += 3.6) {
        const lPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.8, 1.4), panelMat);
        lPanel.position.set(0.45, 4.4, z);
        const rPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.8, 1.4), panelMat);
        rPanel.position.set(w - 0.45, 4.4, z);
        const lSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.16), sconceMat);
        lSconce.position.set(0.55, 4.8, z);
        const rSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.16), sconceMat);
        rSconce.position.set(w - 0.55, 4.8, z);
        this.scene.add(lPanel, rPanel, lSconce, rSconce);
      }
    }
  }

  buildCinemaScreen(venue, seat) {
    const st = venue.stage;
    const screenW = st.x2 - st.x1;
    const screenH = screenW * (9 / 16) * 0.76;
    const centerX = (st.x1 + st.x2) / 2;
    const centerY = (st.floorHeight ?? 1.4) + screenH / 2 + 0.45;
    const screenZ = st.y - 0.15;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.7, screenH + 0.6, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x050609, roughness: 0.95 })
    );
    frame.position.set(centerX, centerY, screenZ - 0.08);
    this.scene.add(frame);

    const holeMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0,
      blending: THREE.NoBlending,
      side: THREE.DoubleSide
    });
    const holeMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), holeMat);
    holeMesh.position.set(centerX, centerY, screenZ);
    this.scene.add(holeMesh);

    const videoId = venue.trailerYoutubeId || 'ZwyC49bfXGA';
    const seatVolume = seat.acoustics?.score ?? 80;
    const iframeW = 960;
    const iframeH = Math.round(iframeW * (screenH / screenW));

    const wrapper = document.createElement('div');
    wrapper.style.width = `${iframeW}px`;
    wrapper.style.height = `${iframeH}px`;
    wrapper.style.background = '#000';

    const iframe = document.createElement('iframe');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';
    iframe.allow = 'autoplay; encrypted-media';
    iframe.src = `https://www.youtube.com/embed/${videoId}?enablejsapi=1&autoplay=1&mute=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=${videoId}`;

    iframe.addEventListener('load', () => {
      setTimeout(() => {
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: 'command', func: 'setVolume', args: [seatVolume] }),
          '*'
        );
      }, 600);
    });

    wrapper.appendChild(iframe);

    const cssObj = new CSS3DObject(wrapper);
    cssObj.position.set(centerX, centerY, screenZ);
    cssObj.scale.set(screenW / iframeW, screenH / iframeH, 1);
    this.cssScene.add(cssObj);
  }

  buildPillars(venue) {
    const pillars = venue.pillars || [];
    if (!pillars.length) return;

    const style = venue.interiorTheme?.style || '';
    const woodTex = this.createWoodPanelTexture('#6b482d', '#3b2414', 8);
    const mat =
      venue.type === 'movie'
        ? new THREE.MeshStandardMaterial({ color: 0x2e3447, roughness: 0.78 })
        : new THREE.MeshStandardMaterial({
            map: style === 'science-city-grand' ? null : woodTex,
            color: style === 'science-city-grand' ? 0x2d3242 : 0xffffff,
            roughness: 0.65
          });

    for (const p of pillars) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(p.radius, p.radius, 11, 28), mat);
      mesh.position.set(p.x, 5.5, p.y);
      this.scene.add(mesh);
    }
  }

  createContouredBackrestGeo() {
    const shape = new THREE.Shape();
    const hw = 0.255;
    const h = 0.74;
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
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.025,
      bevelSegments: 3
    });

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const curve = Math.pow(x / hw, 2) * 0.042;
      const lumbar = Math.sin((y / h) * Math.PI) * 0.024;
      pos.setZ(i, pos.getZ(i) - curve - lumbar);
    }
    geo.computeVertexNormals();
    return geo;
  }

  createContouredCushionGeo() {
    const shape = new THREE.Shape();
    const hw = 0.255;
    const hd = 0.23;
    shape.moveTo(-hw + 0.05, -hd);
    shape.lineTo(hw - 0.05, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + 0.05);
    shape.lineTo(hw, hd - 0.05);
    shape.quadraticCurveTo(hw, hd, hw - 0.05, hd);
    shape.lineTo(-hw + 0.05, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - 0.05);
    shape.lineTo(-hw, -hd + 0.05);
    shape.quadraticCurveTo(-hw, -hd, -hw + 0.05, -hd);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 3
    });
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  buildContouredSeats(activeSeat, venue, allSeats) {
    const visibleSeats = allSeats.filter(
      (s) => s.id !== activeSeat.id && s.y < activeSeat.y + 2.2
    );
    const count = visibleSeats.length;
    if (!count) return;

    const theme = venue.interiorTheme || {};
    const bumpTex = this.createFabricBumpTexture();

    const velvetMat = new THREE.MeshStandardMaterial({
      color: theme.seatColor || '#6d0f1e',
      bumpMap: bumpTex,
      bumpScale: 0.015,
      roughness: 0.78,
      metalness: 0.05
    });
    const shellMat = new THREE.MeshStandardMaterial({
      color: theme.headrestColor || '#23181b',
      roughness: 0.55,
      metalness: 0.15
    });
    const armMat = new THREE.MeshStandardMaterial({
      color: venue.type === 'movie' ? 0x161924 : 0x3b2618,
      roughness: 0.45,
      metalness: 0.2
    });
    const stanchionMat = new THREE.MeshStandardMaterial({
      color: 0x15171e,
      roughness: 0.45,
      metalness: 0.6
    });

    const cushionGeo = this.createContouredCushionGeo();
    const backGeo = this.createContouredBackrestGeo();
    const armGeo = new THREE.CapsuleGeometry(0.042, 0.36, 4, 8);
    armGeo.rotateX(Math.PI / 2);
    const legGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.44, 8);
    const backShellGeo = new THREE.BoxGeometry(0.5, 0.66, 0.03);

    const cushionMesh = new THREE.InstancedMesh(cushionGeo, velvetMat, count);
    const backMesh = new THREE.InstancedMesh(backGeo, velvetMat, count);
    const shellMesh = new THREE.InstancedMesh(backShellGeo, shellMat, count);
    const leftArmMesh = new THREE.InstancedMesh(armGeo, armMat, count);
    const rightArmMesh = new THREE.InstancedMesh(armGeo, armMat, count);
    const legMesh = new THREE.InstancedMesh(legGeo, stanchionMat, count);

    const dummy = new THREE.Object3D();

    visibleSeats.forEach((s, idx) => {
      const elev = this.getFloorElevation(s.y, venue, s.tier);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x, elev + 0.22, s.y);
      dummy.updateMatrix();
      legMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x, elev + 0.46, s.y - 0.02);
      dummy.updateMatrix();
      cushionMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(-0.16, 0, 0);
      dummy.position.set(s.x, elev + 0.42, s.y + 0.14);
      dummy.updateMatrix();
      backMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x, elev + 0.78, s.y + 0.24);
      dummy.updateMatrix();
      shellMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x - 0.31, elev + 0.59, s.y + 0.02);
      dummy.updateMatrix();
      leftArmMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x + 0.31, elev + 0.59, s.y + 0.02);
      dummy.updateMatrix();
      rightArmMesh.setMatrixAt(idx, dummy.matrix);
    });

    this.scene.add(cushionMesh, backMesh, shellMesh, leftArmMesh, rightArmMesh, legMesh);
  }

  positionCamera(seat, venue, isMovie) {
    const elev = this.getFloorElevation(seat.y, venue, seat.tier);
    const eyeY = elev + 1.24;

    this.camera.position.set(seat.x, eyeY, seat.y);

    const stageCenterX = (venue.stage.x1 + venue.stage.x2) / 2;
    const focusY = isMovie ? (venue.stage.focusHeight ?? 4.0) : (venue.stage.focusHeight ?? 2.8);
    const focusZ = isMovie ? venue.stage.y : venue.stage.y - 1.4;
    this.camera.lookAt(new THREE.Vector3(stageCenterX, focusY, focusZ));

    const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.baseYaw = euler.y;
    this.basePitch = euler.x;
    this.yaw = this.baseYaw;
    this.pitch = this.basePitch;
  }

  resetLook() {
    this.yaw = this.baseYaw;
    this.pitch = this.basePitch;
    this.applyCameraRotation();
  }

  applyCameraRotation() {
    if (!this.camera) return;
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  handlePointerDown(e) {
    this.isDragging = true;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  }

  handlePointerMove(e) {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;

    this.yaw += dx * 0.004;
    this.pitch += dy * 0.003;

    this.yaw = Math.max(this.baseYaw - 0.85, Math.min(this.baseYaw + 0.85, this.yaw));
    this.pitch = Math.max(-0.55, Math.min(0.65, this.pitch));

    this.applyCameraRotation();
  }

  handlePointerUp() {
    this.isDragging = false;
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 480;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.cssRenderer) this.cssRenderer.setSize(w, h);
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());
    const t = this.clock.getElapsedTime();

    this.animatedBeams.forEach((b) => {
      b.mesh.rotation.z = b.baseRotZ + Math.sin(t * 0.45 + b.idx) * 0.04;
    });

    if (this.renderer && this.scene && this.camera) {
      if (this.cssRenderer && this.cssScene) {
        this.cssRenderer.render(this.cssScene, this.camera);
      }
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.animId) cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);

    this.textures.forEach((t) => t.dispose());
    this.textures = [];

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    if (this.pmremGenerator) {
      this.pmremGenerator.dispose();
      this.pmremGenerator = null;
    }
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
      this.renderer.dispose();
      this.renderer = null;
    }
    this.cssRenderer = null;
    this.cssScene = null;
    this.animatedBeams = [];
    if (this.container) this.container.innerHTML = '';
  }
}
