import * as THREE from 'three';

export class AuthCinemaPan {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.animId = null;
    this.clock = new THREE.Clock();

    this.onResize = this.resize.bind(this);
    this.init();
  }

  getElevation(z) {
    return Math.max(0, z - 4.5) * 0.24;
  }

  async init() {
    const width = this.container.clientWidth || 720;
    const height = this.container.clientHeight || 640;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06070c);
    this.scene.fog = new THREE.FogExp2(0x06070c, 0.024);

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 90);

    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    this.buildCameraPath();
    this.buildLights();
    this.buildInoxHall();
    this.buildInoxScreen();
    this.buildSeats();

    window.addEventListener('resize', this.onResize);
    this.animate();
  }

  buildCameraPath() {
    this.cameraCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(5.6, 5.4, 18.8),
        new THREE.Vector3(4.2, 3.3, 13.5),
        new THREE.Vector3(0.0, 2.2, 10.6),
        new THREE.Vector3(-4.4, 3.1, 13.0),
        new THREE.Vector3(-5.4, 5.3, 18.4),
        new THREE.Vector3(0.0, 6.0, 20.2)
      ],
      true,
      'catmullrom',
      0.5
    );
  }

  buildLights() {
    this.scene.add(new THREE.AmbientLight(0xcfd6f0, 0.22));

    this.screenLight = new THREE.PointLight(0xffcf87, 22, 30, 1.35);
    this.screenLight.position.set(0, 4.5, 3.6);
    this.scene.add(this.screenLight);

    const ceilingFill = new THREE.DirectionalLight(0x5268b8, 0.45);
    ceilingFill.position.set(0, 10, 14);
    this.scene.add(ceilingFill);
  }

  buildInoxHall() {
    const hallW = 17.6;
    const hallD = 23;
    const ceilH = 9.6;

    const floorGeo = new THREE.PlaneGeometry(hallW, hallD, 1, 26);
    floorGeo.rotateX(-Math.PI / 2);
    const pos = floorGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i) + hallD / 2;
      pos.setY(i, this.getElevation(z));
    }
    floorGeo.computeVertexNormals();

    const floor = new THREE.Mesh(
      floorGeo,
      new THREE.MeshStandardMaterial({ color: 0x0f1018, roughness: 0.94 })
    );
    floor.position.set(0, 0, hallD / 2);
    this.scene.add(floor);

    const riserMat = new THREE.MeshStandardMaterial({ color: 0x151724, roughness: 0.9 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xffb627 });

    for (let row = 0; row < 10; row++) {
      const z = 5.0 + row * 1.48;
      const elev = this.getElevation(z);

      const riser = new THREE.Mesh(new THREE.BoxGeometry(hallW - 0.6, 0.28, 1.24), riserMat);
      riser.position.set(0, elev - 0.14, z);
      this.scene.add(riser);

      const aisleXs = [-0.95, 0.95, -hallW / 2 + 1.15, hallW / 2 - 1.15];
      for (const ax of aisleXs) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.95), ledMat);
        led.position.set(ax, elev + 0.02, z);
        this.scene.add(led);
      }
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.92 });
    const acousticPanelMat = new THREE.MeshStandardMaterial({ color: 0x1b1422, roughness: 0.85 });
    const speakerMat = new THREE.MeshStandardMaterial({ color: 0x141720, roughness: 0.55, metalness: 0.35 });

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ceilH, hallD), wallMat);
    leftWall.position.set(-hallW / 2, ceilH / 2, hallD / 2);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ceilH, hallD), wallMat);
    rightWall.position.set(hallW / 2, ceilH / 2, hallD / 2);

    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(hallW, ceilH, 0.4), wallMat);
    frontWall.position.set(0, ceilH / 2, 0.4);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(hallW, ceilH, 0.4), wallMat);
    backWall.position.set(0, ceilH / 2, hallD);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(hallW, hallD), wallMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, ceilH, hallD / 2);

    this.scene.add(leftWall, rightWall, frontWall, backWall, ceiling);

    const coveMat = new THREE.MeshBasicMaterial({ color: 0xffc168 });
    const leftCove = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, hallD - 3), coveMat);
    leftCove.position.set(-hallW / 2 + 0.35, ceilH - 0.35, hallD / 2 + 0.5);
    const rightCove = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, hallD - 3), coveMat);
    rightCove.position.set(hallW / 2 - 0.35, ceilH - 0.35, hallD / 2 + 0.5);
    this.scene.add(leftCove, rightCove);

    for (let z = 3.5; z < hallD - 1.5; z += 3.2) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(hallW - 0.6, 0.25, 0.35), acousticPanelMat);
      beam.position.set(0, ceilH - 0.14, z);
      this.scene.add(beam);
    }

    const sconceMat = new THREE.MeshBasicMaterial({ color: 0xffcf7d });
    for (let z = 4.6; z < hallD - 2; z += 3.8) {
      const lPanel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.2, 1.8), acousticPanelMat);
      lPanel.position.set(-hallW / 2 + 0.3, 4.5, z);
      const rPanel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 5.2, 1.8), acousticPanelMat);
      rPanel.position.set(hallW / 2 - 0.3, 4.5, z);
      this.scene.add(lPanel, rPanel);

      const lSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.16), sconceMat);
      lSconce.position.set(-hallW / 2 + 0.44, 4.7, z);
      const rSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.16), sconceMat);
      rSconce.position.set(hallW / 2 - 0.44, 4.7, z);
      this.scene.add(lSconce, rSconce);

      const lSpk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.42), speakerMat);
      lSpk.position.set(-hallW / 2 + 0.42, 6.7, z);
      lSpk.rotation.z = -0.22;
      const rSpk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.42), speakerMat);
      rSpk.position.set(hallW / 2 - 0.42, 6.7, z);
      rSpk.rotation.z = 0.22;
      this.scene.add(lSpk, rSpk);
    }

    const wallLightZs = [7.5, 15.5];
    for (const lz of wallLightZs) {
      const lLight = new THREE.PointLight(0xffa940, 5.5, 11, 1.7);
      lLight.position.set(-hallW / 2 + 1.2, 4.8, lz);
      const rLight = new THREE.PointLight(0xffa940, 5.5, 11, 1.7);
      rLight.position.set(hallW / 2 - 1.2, 4.8, lz);
      this.scene.add(lLight, rLight);
    }

    const exitMat = new THREE.MeshBasicMaterial({ color: 0x2fd67b });
    const exitL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.56), exitMat);
    exitL.position.set(-hallW / 2 + 0.26, 2.7, 3.0);
    const exitR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.56), exitMat);
    exitR.position.set(hallW / 2 - 0.26, 2.7, 3.0);
    this.scene.add(exitL, exitR);
  }

  createLogoScreenTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Illuminated cinema projection screen surface (clearly distinct from the dark walls)
    const bg = ctx.createRadialGradient(1024, 512, 120, 1024, 512, 1220);
    bg.addColorStop(0, '#2e2b26');
    bg.addColorStop(0.65, '#1e1f28');
    bg.addColorStop(1, '#14161f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 2048, 1024);

    // Subtle crisp border defining the cinema screen canvas edge
    ctx.strokeStyle = 'rgba(255, 224, 170, 0.22)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 2012, 988);

    // Massive NAZARA wordmark projected on the screen
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 310px "Syne", sans-serif';

    const goldGrad = ctx.createLinearGradient(0, 280, 0, 740);
    goldGrad.addColorStop(0, '#fff6dc');
    goldGrad.addColorStop(0.5, '#ffb627');
    goldGrad.addColorStop(1, '#c97b12');

    ctx.shadowColor = 'rgba(255, 182, 39, 0.35)';
    ctx.shadowBlur = 36;
    ctx.fillStyle = goldGrad;
    ctx.fillText('NAZARA', 1024, 480);

    ctx.shadowBlur = 0;
    ctx.font = '500 42px "Outfit", sans-serif';
    ctx.fillStyle = 'rgba(244, 230, 200, 0.78)';
    ctx.fillText('SIGHTLINES  ·  ACOUSTICS  ·  3D SEAT VIEW', 1024, 700);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  buildInoxScreen() {
    const screenW = 13.6;
    const screenH = 5.8;
    const screenY = 4.4;
    const screenZ = 1.25;

    // Matte black cinema masking bezel around the screen
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 0.9, screenH + 0.8, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x050609, roughness: 0.96 })
    );
    frame.position.set(0, screenY, screenZ - 0.14);
    this.scene.add(frame);

    // Raised stage apron below the screen
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(screenW + 2.4, 0.55, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x11131d, roughness: 0.85 })
    );
    apron.position.set(0, 0.28, screenZ + 0.6);
    this.scene.add(apron);

    // Deep crimson velvet curtains flanking the screen
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x560c20, roughness: 0.9 });
    const leftCurtain = new THREE.Mesh(new THREE.BoxGeometry(2.0, 9.2, 0.5), curtainMat);
    leftCurtain.position.set(-screenW / 2 - 1.1, 4.6, screenZ + 0.2);
    const rightCurtain = new THREE.Mesh(new THREE.BoxGeometry(2.0, 9.2, 0.5), curtainMat);
    rightCurtain.position.set(screenW / 2 + 1.1, 4.6, screenZ + 0.2);
    this.scene.add(leftCurtain, rightCurtain);

    // Gently curved INOX projection screen with NAZARA
    const screenGeo = new THREE.PlaneGeometry(screenW, screenH, 32, 1);
    const pos = screenGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const curveZ = (x * x) * 0.0085;
      pos.setZ(i, curveZ);
    }
    screenGeo.computeVertexNormals();

    const logoTex = this.createLogoScreenTexture();
    this.screenMat = new THREE.MeshBasicMaterial({ map: logoTex });
    const screen = new THREE.Mesh(screenGeo, this.screenMat);
    screen.position.set(0, screenY, screenZ);
    this.scene.add(screen);
  }

  buildSeats() {
    const positions = [];
    const cols = [-6.8, -5.8, -4.8, -3.8, -2.8, -1.8, 1.8, 2.8, 3.8, 4.8, 5.8, 6.8];

    for (let row = 0; row < 10; row++) {
      const z = 5.0 + row * 1.48;
      for (const x of cols) {
        positions.push({ x, z });
      }
    }

    const count = positions.length;
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x74122e, roughness: 0.78 });
    const headrestMat = new THREE.MeshStandardMaterial({ color: 0x4f0b1f, roughness: 0.72 });
    const armMat = new THREE.MeshStandardMaterial({ color: 0x161924, roughness: 0.48, metalness: 0.25 });

    const cushion = new THREE.InstancedMesh(new THREE.BoxGeometry(0.58, 0.16, 0.5), velvetMat, count);
    const back = new THREE.InstancedMesh(new THREE.BoxGeometry(0.58, 0.76, 0.14), velvetMat, count);
    const headrest = new THREE.InstancedMesh(new THREE.BoxGeometry(0.48, 0.2, 0.16), headrestMat, count);
    const armL = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.11, 0.48), armMat, count);
    const armR = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.11, 0.48), armMat, count);

    const dummy = new THREE.Object3D();

    positions.forEach((p, idx) => {
      const elev = this.getElevation(p.z);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(p.x, elev + 0.42, p.z - 0.04);
      dummy.updateMatrix();
      cushion.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(-0.15, 0, 0);
      dummy.position.set(p.x, elev + 0.78, p.z + 0.18);
      dummy.updateMatrix();
      back.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, elev + 1.12, p.z + 0.22);
      dummy.updateMatrix();
      headrest.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(0, 0, 0);
      dummy.position.set(p.x - 0.33, elev + 0.58, p.z);
      dummy.updateMatrix();
      armL.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x + 0.33, elev + 0.58, p.z);
      dummy.updateMatrix();
      armR.setMatrixAt(idx, dummy.matrix);
    });

    this.scene.add(cushion, back, headrest, armL, armR);
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || 720;
    const h = this.container.clientHeight || 640;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  animate() {
    this.animId = requestAnimationFrame(() => this.animate());
    const t = this.clock.getElapsedTime();

    const u = (t * 0.022) % 1;
    const camPos = this.cameraCurve.getPointAt(u);
    this.camera.position.copy(camPos);

    const lookX = Math.sin(t * 0.18) * 0.6;
    this.camera.lookAt(lookX, 4.25, 1.25);

    this.screenLight.intensity = 21 + Math.sin(t * 2.1) * 2.2;

    this.renderer.render(this.scene, this.camera);
  }
}
