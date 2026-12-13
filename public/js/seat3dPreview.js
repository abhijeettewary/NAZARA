import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

export class Seat3DPreview {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.cssRenderer = null;
    this.scene = null;
    this.cssScene = null;
    this.camera = null;
    this.animId = null;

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

  getFloorElevation(yMetres, venue) {
    const firstRowY = venue.tiers[0]?.startY ?? 5;
    const distBack = Math.max(0, yMetres - firstRowY);
    const slope = venue.type === 'movie' ? 0.24 : 0.14;
    return distBack * slope;
  }

  open(seat, venue, allSeats) {
    this.dispose();

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 480;
    const isMovie = venue.type === 'movie';

    this.scene = new THREE.Scene();
    this.cssScene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);

    this.container.innerHTML = '';

    this.cssRenderer = new CSS3DRenderer();
    this.cssRenderer.setSize(width, height);
    this.cssRenderer.domElement.style.position = 'absolute';
    this.cssRenderer.domElement.style.inset = '0';
    this.cssRenderer.domElement.style.background = '#07080D';
    this.cssRenderer.domElement.style.zIndex = '1';
    this.container.appendChild(this.cssRenderer.domElement);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.inset = '0';
    this.renderer.domElement.style.zIndex = '2';
    this.container.appendChild(this.renderer.domElement);

    this.buildLights(venue, isMovie);
    this.buildTheatreArchitecture(venue, allSeats, isMovie);
    if (isMovie) {
      this.buildCinemaScreen(venue, seat);
    } else {
      this.buildConcertStage(venue);
    }
    this.buildPillars(venue);
    this.buildCinemaSeats(seat, venue, allSeats);
    this.positionCamera(seat, venue, isMovie);

    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.animate();
  }

  buildLights(venue, isMovie) {
    const ambient = new THREE.AmbientLight(0xd8dcf0, isMovie ? 0.28 : 0.36);
    this.scene.add(ambient);

    const stageCenterX = (venue.stage.x1 + venue.stage.x2) / 2;
    const stageY = venue.stage.y;

    if (isMovie) {
      const screenGlow = new THREE.PointLight(0xffe1a8, 18, 28, 1.4);
      screenGlow.position.set(stageCenterX, 4.2, stageY + 2.2);
      this.scene.add(screenGlow);
    } else {
      const spot = new THREE.SpotLight(0xffb627, 48, 36, Math.PI / 3, 0.5, 1.2);
      spot.position.set(stageCenterX, 9.0, stageY + 2.5);
      spot.target.position.set(stageCenterX, venue.stage.floorHeight ?? 1.5, stageY - 0.5);
      this.scene.add(spot, spot.target);
    }
  }

  buildTheatreArchitecture(venue, allSeats, isMovie) {
    const w = venue.widthMetres;
    const h = venue.heightMetres;
    const ceilingH = isMovie ? 9.5 : 12.0;

    const floorGeo = new THREE.PlaneGeometry(w + 2, h + 2, 1, 24);
    floorGeo.rotateX(-Math.PI / 2);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i) + h / 2;
      pos.setY(i, this.getFloorElevation(z, venue));
    }
    floorGeo.computeVertexNormals();

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x12131c,
      roughness: 0.95,
      metalness: 0.05
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(w / 2, 0, h / 2);
    this.scene.add(floor);

    const uniqueRowYs = [...new Set(allSeats.map((s) => s.y))].sort((a, b) => a - b);
    const riserMat = new THREE.MeshStandardMaterial({ color: 0x161824, roughness: 0.9 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xffb627 });

    uniqueRowYs.forEach((ry) => {
      const elev = this.getFloorElevation(ry, venue);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(w - 2.4, 0.24, 1.05), riserMat);
      riser.position.set(w / 2, elev - 0.12, ry);
      this.scene.add(riser);

      const leftLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.8), ledMat);
      leftLed.position.set(1.6, elev + 0.02, ry);
      const rightLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.8), ledMat);
      rightLed.position.set(w - 1.6, elev + 0.02, ry);
      this.scene.add(leftLed, rightLed);
    });

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0e1018, roughness: 0.92 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1a1520, roughness: 0.85 });

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ceilingH, h + 2), wallMat);
    leftWall.position.set(0.2, ceilingH / 2, h / 2);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ceilingH, h + 2), wallMat);
    rightWall.position.set(w - 0.2, ceilingH / 2, h / 2);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 2, ceilingH, 0.4), wallMat);
    backWall.position.set(w / 2, ceilingH / 2, 0.4);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(w + 2, h + 2), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(w / 2, ceilingH, h / 2);

    this.scene.add(leftWall, rightWall, backWall, ceiling);

    const sconceMat = new THREE.MeshBasicMaterial({ color: 0xffc66d });
    for (let z = 4.5; z < h - 1.5; z += 3.6) {
      const lPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 1.4), panelMat);
      lPanel.position.set(0.45, 4.2, z);
      const rPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 1.4), panelMat);
      rPanel.position.set(w - 0.45, 4.2, z);
      this.scene.add(lPanel, rPanel);

      const lSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.16), sconceMat);
      lSconce.position.set(0.55, 4.6, z);
      const rSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.16), sconceMat);
      rSconce.position.set(w - 0.55, 4.6, z);
      this.scene.add(lSconce, rSconce);

      const lLight = new THREE.PointLight(0xffa940, 2.6, 7.5, 1.8);
      lLight.position.set(1.1, 4.6, z);
      const rLight = new THREE.PointLight(0xffa940, 2.6, 7.5, 1.8);
      rLight.position.set(w - 1.1, 4.6, z);
      this.scene.add(lLight, rLight);
    }
  }

  buildCinemaScreen(venue, seat) {
    const st = venue.stage;
    const screenW = st.x2 - st.x1;
    const screenH = screenW * (9 / 16) * 0.72;
    const centerX = (st.x1 + st.x2) / 2;
    const centerY = (st.floorHeight ?? 1.4) + screenH / 2 + 0.35;
    const screenZ = st.y - 0.15;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x050609, roughness: 0.95 });
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.7, screenH + 0.6, 0.12),
      frameMat
    );
    frame.position.set(centerX, centerY, screenZ - 0.08);
    this.scene.add(frame);

    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x5c0e24, roughness: 0.9 });
    const leftCurtain = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.8, 0.45), curtainMat);
    leftCurtain.position.set(st.x1 - 1.5, 4.4, screenZ + 0.15);
    const rightCurtain = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.8, 0.45), curtainMat);
    rightCurtain.position.set(st.x2 + 1.5, 4.4, screenZ + 0.15);
    this.scene.add(leftCurtain, rightCurtain);

    const holeMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0,
      blending: THREE.NoBlending,
      side: THREE.DoubleSide
    });
    const holeMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), holeMat);
    holeMesh.position.set(centerX, centerY, screenZ);
    this.scene.add(holeMesh);

    const videoId = venue.trailerYoutubeId || 'BPZkZpGMpXA';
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

  buildConcertStage(venue) {
    const st = venue.stage;
    const stageW = st.x2 - st.x1;
    const stageD = st.depth ?? 1.6;
    const stageH = st.floorHeight ?? 1.5;
    const centerX = (st.x1 + st.x2) / 2;
    const centerZ = st.y - stageD / 2;

    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(stageW, stageH, stageD),
      new THREE.MeshStandardMaterial({ color: 0x1d2233, roughness: 0.7 })
    );
    deck.position.set(centerX, stageH / 2, centerZ);
    this.scene.add(deck);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(stageW, 0.12, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xffb627 })
    );
    strip.position.set(centerX, stageH - 0.06, st.y + 0.02);
    this.scene.add(strip);

    const screenH = 4.2;
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(stageW * 0.92, screenH),
      new THREE.MeshStandardMaterial({
        color: 0xffb627,
        emissive: 0xffb627,
        emissiveIntensity: 0.32,
        roughness: 0.4
      })
    );
    backdrop.position.set(centerX, stageH + screenH / 2 + 0.2, st.y - stageD + 0.15);
    this.scene.add(backdrop);
  }

  buildPillars(venue) {
    const pillars = venue.pillars || [];
    const mat = new THREE.MeshStandardMaterial({ color: 0x2e3447, roughness: 0.8, metalness: 0.2 });

    for (const p of pillars) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(p.radius, p.radius, 12, 24), mat);
      mesh.position.set(p.x, 6, p.y);
      this.scene.add(mesh);
    }
  }

  buildCinemaSeats(activeSeat, venue, allSeats) {
    const visibleSeats = allSeats.filter(
      (s) => s.id !== activeSeat.id && s.y < activeSeat.y + 1.8
    );
    const count = visibleSeats.length;
    if (!count) return;

    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x7a1432, roughness: 0.82 });
    const headrestMat = new THREE.MeshStandardMaterial({ color: 0x560d23, roughness: 0.75 });
    const armMat = new THREE.MeshStandardMaterial({ color: 0x191c26, roughness: 0.6, metalness: 0.2 });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x101219, roughness: 0.7, metalness: 0.4 });

    const cushionMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.14, 0.48), velvetMat, count);
    const backMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.72, 0.13), velvetMat, count);
    const headrestMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.18, 0.15), headrestMat, count);
    const leftArmMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.1, 0.46), armMat, count);
    const rightArmMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.1, 0.46), armMat, count);
    const baseMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.34, 0.28), baseMat, count);

    const dummy = new THREE.Object3D();

    visibleSeats.forEach((s, idx) => {
      const elev = this.getFloorElevation(s.y, venue);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x, elev + 0.17, s.y);
      dummy.updateMatrix();
      baseMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x, elev + 0.4, s.y - 0.04);
      dummy.updateMatrix();
      cushionMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(-0.14, 0, 0);
      dummy.position.set(s.x, elev + 0.76, s.y + 0.18);
      dummy.updateMatrix();
      backMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x, elev + 1.08, s.y + 0.22);
      dummy.updateMatrix();
      headrestMesh.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(s.x - 0.32, elev + 0.56, s.y);
      dummy.updateMatrix();
      leftArmMesh.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(s.x + 0.32, elev + 0.56, s.y);
      dummy.updateMatrix();
      rightArmMesh.setMatrixAt(idx, dummy.matrix);
    });

    this.scene.add(cushionMesh, backMesh, headrestMesh, leftArmMesh, rightArmMesh, baseMesh);
  }

  positionCamera(seat, venue, isMovie) {
    const elev = this.getFloorElevation(seat.y, venue);
    const eyeY = elev + 1.2;

    this.camera.position.set(seat.x, eyeY, seat.y);

    const stageCenterX = (venue.stage.x1 + venue.stage.x2) / 2;
    const focusY = isMovie ? 3.8 : (venue.stage.focusHeight ?? 3.2);
    this.camera.lookAt(new THREE.Vector3(stageCenterX, focusY, venue.stage.y));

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
    this.pitch = Math.max(-0.45, Math.min(0.65, this.pitch));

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
    if (this.renderer && this.scene && this.camera) {
      this.cssRenderer?.render(this.cssScene, this.camera);
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.animId) cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
      this.renderer.dispose();
      this.renderer = null;
    }
    this.cssRenderer = null;
    if (this.container) this.container.innerHTML = '';
  }
}
