import * as THREE from "three";

function start(): void {
  const mount = document.querySelector<HTMLElement>("#gotham-scene");
  if (!mount) return;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0xc8d0cf, 34, 62);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 120);
  camera.position.set(0, 0, 29);

  const hemi = new THREE.HemisphereLight(0xf2f4f2, 0x767d7f, 1.6);
  scene.add(hemi);

  const moonLight = new THREE.DirectionalLight(0xfff6e8, 1.5);
  moonLight.position.set(-5, 9, 13);
  moonLight.target.position.set(2.5, 0, 0);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.left = -9;
  moonLight.shadow.camera.right = 9;
  moonLight.shadow.camera.top = 10;
  moonLight.shadow.camera.bottom = -10;
  moonLight.shadow.camera.near = 0.5;
  moonLight.shadow.camera.far = 45;
  moonLight.shadow.bias = -0.0008;
  scene.add(moonLight, moonLight.target);

  const streetGlow = new THREE.PointLight(0xffb45c, 18, 24, 2);
  streetGlow.position.set(1.8, -7.5, 5.5);
  scene.add(streetGlow);

  // ---------- building on the right ----------
  const FACADE_Z = 0.25;
  const ROOF_Y = 5.4;
  const building = new THREE.Group();
  scene.add(building);

  const facadeMat = new THREE.MeshStandardMaterial({ color: 0x6f7b84, roughness: 0.88, metalness: 0.04 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5d6a74, roughness: 0.82, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x9ba5a8, roughness: 0.68, metalness: 0.18 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x354048, roughness: 0.58, metalness: 0.5 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0x7a2a22, emissive: 0xff3b2f, emissiveIntensity: 0.05 });

  const buildingLeft = 0.6;
  const buildingWidth = 8.2;
  const buildingCenterX = buildingLeft + buildingWidth / 2;
  const buildingHeight = 22;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(buildingWidth, buildingHeight, 1.6), facadeMat);
  tower.position.set(buildingCenterX, ROOF_Y - buildingHeight / 2, -0.55);
  tower.receiveShadow = true;
  building.add(tower);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(buildingWidth + 0.34, 0.3, 1.96), trimMat);
  cornice.position.set(buildingCenterX, ROOF_Y + 0.08, -0.48);
  cornice.castShadow = true;
  building.add(cornice);
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(buildingWidth + 0.1, 0.28, 1.78), roofMat);
  parapet.position.set(buildingCenterX, ROOF_Y + 0.34, -0.52);
  building.add(parapet);
  const baseLedge = new THREE.Mesh(new THREE.BoxGeometry(buildingWidth + 0.12, 0.24, 1.74), trimMat);
  baseLedge.position.set(buildingCenterX, ROOF_Y - buildingHeight + 0.22, -0.52);
  building.add(baseLedge);
  const edgeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 22, 1.74), trimMat);
  edgeTrim.position.set(buildingLeft - 0.02, ROOF_Y - 11, -0.5);
  building.add(edgeTrim);
  for (const bandY of [3.225, -0.475, -4.175, -7.875, -11.575]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(buildingWidth + 0.12, 0.09, 1.66), trimMat);
    band.position.set(buildingCenterX, bandY, -0.47);
    building.add(band);
  }

  function makeWindowTexture(variant: number): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 176;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.CanvasTexture(canvas);
    ctx.fillStyle = "#0c1116";
    ctx.fillRect(0, 0, 128, 176);
    const pane = ctx.createLinearGradient(0, 8, 0, 168);
    pane.addColorStop(0, "#ffffff");
    pane.addColorStop(0.55, "#e6e6e6");
    pane.addColorStop(1, "#c7c7c7");
    ctx.fillStyle = pane;
    ctx.fillRect(9, 9, 110, 158);
    if (variant === 1) {
      ctx.fillStyle = "rgba(18,22,28,0.34)";
      for (let y = 14; y < 88; y += 10) ctx.fillRect(10, y, 108, 4);
    } else if (variant === 2) {
      const shade = ctx.createLinearGradient(9, 0, 92, 0);
      shade.addColorStop(0, "rgba(15,20,26,0.4)");
      shade.addColorStop(1, "rgba(15,20,26,0)");
      ctx.fillStyle = shade;
      ctx.fillRect(9, 9, 110, 158);
    }
    ctx.fillStyle = "#0c1116";
    ctx.fillRect(60, 9, 7, 158);
    ctx.fillRect(9, 82, 110, 7);
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 6;
    ctx.strokeRect(9, 9, 110, 158);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 2;
    return texture;
  }

  const windowTextures = [makeWindowTexture(0), makeWindowTexture(1), makeWindowTexture(2)];
  const windowGeometry = new THREE.PlaneGeometry(0.88, 1.22);
  const LIT_COLORS = [0xffb04a, 0xffc56d, 0xffdfa0, 0xff9f4a, 0xffd48a];
  const GLASS_COLORS = [0x60707b, 0x6a7a84, 0x566570];
  type WindowEntry = { material: THREE.MeshStandardMaterial; lit: boolean; level: number; tone: number; variant: number };
  const windowEntries: WindowEntry[] = [];
  for (let row = 0; row < 11; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const variant = (row * 2 + col) % 3;
      const lit = (row * 37 + col * 17 + row * col * 11) % 100 < 46;
      const level = (row * 13 + col * 7) % 4;
      const tone = (row * 5 + col * 3 + row * col) % LIT_COLORS.length;
      const material = new THREE.MeshStandardMaterial({
        map: windowTextures[variant],
        emissiveMap: windowTextures[variant],
        emissive: new THREE.Color(0xffbb5e),
        emissiveIntensity: 0,
        roughness: 0.34,
        metalness: 0.08,
      });
      const windowMesh = new THREE.Mesh(windowGeometry, material);
      windowMesh.position.set(1.22 + col * 1.1, 4.15 - row * 1.85, FACADE_Z + 0.012);
      windowMesh.receiveShadow = true;
      building.add(windowMesh);
      windowEntries.push({ material, lit, level, tone, variant });
    }
  }

  // rooftop: water tower, vents, antenna
  const waterTower = new THREE.Group();
  waterTower.position.set(1.55, ROOF_Y, -0.35);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.78, 16), roofMat);
  tank.position.y = 0.95;
  tank.castShadow = true;
  waterTower.add(tank);
  const tankRoof = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.34, 16), trimMat);
  tankRoof.position.y = 1.51;
  tankRoof.castShadow = true;
  waterTower.add(tankRoof);
  for (const [lx, lz] of [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.06), ironMat);
    leg.position.set(lx, 0.27, lz);
    waterTower.add(leg);
  }
  const tankBrace = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.05), ironMat);
  tankBrace.position.y = 0.56;
  waterTower.add(tankBrace);
  building.add(waterTower);

  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.4, 0.68), roofMat);
  vent.position.set(2.55, ROOF_Y + 0.48, -0.85);
  vent.castShadow = true;
  building.add(vent);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 2.05, 8), ironMat);
  antenna.position.set(3.25, ROOF_Y + 1.15, -0.6);
  building.add(antenna);
  for (const [ay, len] of [[ROOF_Y + 1.35, 0.62], [ROOF_Y + 1.65, 0.4]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.035, 0.035), ironMat);
    bar.position.set(3.25, ay, -0.6);
    building.add(bar);
  }
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), beaconMat);
  beacon.position.set(3.25, ROOF_Y + 2.2, -0.6);
  building.add(beacon);

  // fire escape on the left edge of the facade
  const platformGeometry = new THREE.BoxGeometry(1.42, 0.06, 0.5);
  const railGeometry = new THREE.BoxGeometry(1.42, 0.045, 0.04);
  const postGeometry = new THREE.BoxGeometry(0.045, 0.52, 0.045);
  for (const py of [3.225, -0.475, -4.175, -7.875, -11.575]) {
    const platform = new THREE.Mesh(platformGeometry, ironMat);
    platform.position.set(1.2, py, 0.52);
    platform.castShadow = true;
    building.add(platform);
    for (const ry of [0.26, 0.5]) {
      const rail = new THREE.Mesh(railGeometry, ironMat);
      rail.position.set(1.2, py + ry, 0.735);
      building.add(rail);
    }
    for (const px of [0.5, 1.2, 1.9]) {
      const post = new THREE.Mesh(postGeometry, ironMat);
      post.position.set(px, py + 0.27, 0.735);
      building.add(post);
    }
  }
  for (const sy of [1.375, -2.325, -6.025, -9.725]) {
    const stair = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.2, 0.05), ironMat);
    stair.position.set(1.28, sy, 0.7);
    stair.rotation.z = 0.82;
    building.add(stair);
  }

  // moon and stars
  const moonMaterial = new THREE.MeshBasicMaterial({ color: 0xe6edee, fog: false, toneMapped: false });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(0.78, 28, 20), moonMaterial);
  moonMesh.position.set(-0.35, 6.55, -6);
  scene.add(moonMesh);

  function makeHaloTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const glow = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
      glow.addColorStop(0, "rgba(255,255,255,0.55)");
      glow.addColorStop(0.35, "rgba(255,255,255,0.22)");
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(canvas);
  }
  const haloMaterial = new THREE.SpriteMaterial({ map: makeHaloTexture(), color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false, fog: false });
  const moonHalo = new THREE.Sprite(haloMaterial);
  moonHalo.scale.set(5.6, 5.6, 1);
  moonHalo.position.set(-0.35, 6.55, -6.5);
  scene.add(moonHalo);

  const starPositions = new Float32Array(150 * 3);
  for (let i = 0; i < 150; i += 1) {
    starPositions[i * 3] = -7.4 + Math.random() * 8.2;
    starPositions[i * 3 + 1] = -5.5 + Math.random() * 15;
    starPositions[i * 3 + 2] = -7 + Math.random() * 3;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const starMaterial = new THREE.PointsMaterial({ color: 0xe4ecff, size: 0.05, transparent: true, opacity: 0.8, depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeometry, starMaterial);
  stars.visible = false;
  scene.add(stars);

  // ---------- caped figure built entirely from Three.js geometry ----------
  const HERO_X = 3.55;
  const HERO_Z = 2.3;
  const HERO_START_Y = 4.25;
  const HERO_DROP = 10.2;
  let heroBaseX = HERO_X;
  const hero = new THREE.Group();
  hero.position.set(HERO_X, HERO_START_Y, HERO_Z);
  hero.scale.setScalar(1.04);
  hero.rotation.y = -0.34;
  scene.add(hero);

  const suit = new THREE.MeshPhysicalMaterial({ color: 0x1b222b, roughness: 0.5, metalness: 0.24, clearcoat: 0.24, clearcoatRoughness: 0.55 });
  const cowl = new THREE.MeshStandardMaterial({ color: 0x131920, roughness: 0.7, metalness: 0.12 });
  const armor = new THREE.MeshPhysicalMaterial({ color: 0x2c3742, roughness: 0.38, metalness: 0.5, clearcoat: 0.32 });
  const capeMaterial = new THREE.MeshPhysicalMaterial({ color: 0x1e2732, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide, sheen: 0.55, sheenColor: new THREE.Color(0x4a6285) });
  const beltMaterial = new THREE.MeshStandardMaterial({ color: 0xa88443, roughness: 0.5, metalness: 0.55 });
  const goldMaterial = new THREE.MeshStandardMaterial({ color: 0xc59a3b, roughness: 0.44, metalness: 0.45 });
  const darkEmblemMaterial = new THREE.MeshStandardMaterial({ color: 0x0d1217, roughness: 0.58 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xb98f74, roughness: 0.62, metalness: 0.02 });
  const faceLineMaterial = new THREE.MeshBasicMaterial({ color: 0x51372c });
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xd9e2ee, toneMapped: false });

  function addPart(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, position: [number, number, number], scale?: [number, number, number]): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // torso
  addPart(hero, new THREE.SphereGeometry(0.24, 24, 16), suit, [0, -0.1, 0], [1.04, 0.72, 0.8]);
  addPart(hero, new THREE.CapsuleGeometry(0.205, 0.16, 8, 20), suit, [0, 0.1, 0], [1.05, 1, 0.72]);
  addPart(hero, new THREE.SphereGeometry(0.3, 28, 20), armor, [0, 0.36, 0], [1.22, 0.78, 0.68]);
  addPart(hero, new THREE.SphereGeometry(0.145, 20, 14), armor, [0.36, 0.48, 0], [1, 0.95, 0.92]);
  addPart(hero, new THREE.SphereGeometry(0.145, 20, 14), armor, [-0.36, 0.48, 0], [1, 0.95, 0.92]);
  addPart(hero, new THREE.SphereGeometry(0.038, 12, 10), beltMaterial, [0.25, 0.51, 0.155]);
  addPart(hero, new THREE.SphereGeometry(0.038, 12, 10), beltMaterial, [-0.25, 0.51, 0.155]);

  // head
  addPart(hero, new THREE.CylinderGeometry(0.085, 0.095, 0.13, 12), cowl, [0, 0.61, 0]);
  addPart(hero, new THREE.SphereGeometry(0.19, 28, 20), cowl, [0, 0.81, 0.01], [0.94, 1.06, 1]);
  addPart(hero, new THREE.SphereGeometry(0.112, 20, 14), skinMaterial, [0, 0.715, 0.125], [1, 0.78, 0.72]);
  const mouth = addPart(hero, new THREE.BoxGeometry(0.05, 0.009, 0.01), faceLineMaterial, [0, 0.692, 0.205]);
  mouth.castShadow = false;
  for (const side of [-1, 1]) {
    const eye = addPart(hero, new THREE.BoxGeometry(0.075, 0.018, 0.02), eyeMaterial, [side * 0.075, 0.815, 0.185]);
    eye.rotation.z = side * 0.2;
    eye.castShadow = false;
    const ear = addPart(hero, new THREE.ConeGeometry(0.058, 0.23, 12), cowl, [side * 0.115, 0.99, 0.005]);
    ear.rotation.z = -side * 0.13;
  }

  // chest emblem
  addPart(hero, new THREE.SphereGeometry(1, 24, 16), goldMaterial, [0, 0.4, 0.203], [0.17, 0.115, 0.02]);
  const emblemShape = new THREE.Shape();
  emblemShape.moveTo(-0.25, 0.02);
  emblemShape.lineTo(-0.39, 0.16);
  emblemShape.lineTo(-0.3, 0.18);
  emblemShape.lineTo(-0.26, 0.36);
  emblemShape.lineTo(-0.08, 0.25);
  emblemShape.lineTo(0, 0.37);
  emblemShape.lineTo(0.08, 0.25);
  emblemShape.lineTo(0.26, 0.36);
  emblemShape.lineTo(0.3, 0.18);
  emblemShape.lineTo(0.39, 0.16);
  emblemShape.lineTo(0.25, 0.02);
  emblemShape.quadraticCurveTo(0, -0.17, -0.25, 0.02);
  const batEmblem = addPart(hero, new THREE.ExtrudeGeometry(emblemShape, { depth: 0.03, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.01, bevelThickness: 0.008 }), darkEmblemMaterial, [0, 0.405, 0.223], [0.27, 0.27, 0.27]);
  batEmblem.castShadow = false;

  // belt
  addPart(hero, new THREE.CylinderGeometry(0.255, 0.265, 0.105, 28), beltMaterial, [0, -0.045, 0], [1, 1, 0.8]);
  addPart(hero, new THREE.BoxGeometry(0.11, 0.125, 0.05), goldMaterial, [0, -0.045, 0.2]);
  for (const side of [-1, 1]) {
    const frontPouch = addPart(hero, new THREE.BoxGeometry(0.085, 0.115, 0.075), beltMaterial, [side * 0.185, -0.045, 0.14]);
    frontPouch.rotation.y = side * 0.55;
    const sidePouch = addPart(hero, new THREE.BoxGeometry(0.08, 0.11, 0.07), beltMaterial, [side * 0.255, -0.045, 0.02]);
    sidePouch.rotation.y = side * 1.25;
  }

  // arms
  const armRigs: Array<{ shoulder: THREE.Group; elbow: THREE.Group; side: number }> = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.39, 0.47, 0);
    shoulder.rotation.z = side * 0.1;
    hero.add(shoulder);
    addPart(shoulder, new THREE.SphereGeometry(0.128, 18, 12), armor, [0, -0.02, 0], [1, 0.86, 0.95]);
    addPart(shoulder, new THREE.CapsuleGeometry(0.095, 0.23, 8, 14), suit, [0, -0.215, 0], [1, 1, 0.92]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.43, 0);
    elbow.rotation.x = -0.2;
    shoulder.add(elbow);
    addPart(elbow, new THREE.CapsuleGeometry(0.082, 0.21, 8, 12), suit, [0, -0.19, 0]);
    addPart(elbow, new THREE.CylinderGeometry(0.09, 0.084, 0.17, 12), armor, [0, -0.235, 0]);
    for (let fin = 0; fin < 3; fin += 1) {
      const blade = addPart(elbow, new THREE.ConeGeometry(0.03, 0.14, 6), armor, [side * 0.098, -0.18 - fin * 0.07, 0]);
      blade.rotation.z = side * -1.15;
    }
    addPart(elbow, new THREE.BoxGeometry(0.105, 0.125, 0.1), cowl, [0, -0.405, 0.005]);
    armRigs.push({ shoulder, elbow, side });
  }

  // legs
  const legRigs: Array<{ hip: THREE.Group; knee: THREE.Group; side: number }> = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.155, -0.13, 0);
    hip.rotation.z = side * 0.03;
    hero.add(hip);
    addPart(hip, new THREE.CapsuleGeometry(0.115, 0.27, 8, 16), suit, [0, -0.255, 0], [1, 1, 0.95]);
    const knee = new THREE.Group();
    knee.position.set(0, -0.51, 0);
    hip.add(knee);
    addPart(knee, new THREE.CapsuleGeometry(0.09, 0.24, 8, 14), suit, [0, -0.215, 0]);
    addPart(knee, new THREE.SphereGeometry(0.1, 16, 12), armor, [0, -0.02, 0.03], [1, 0.85, 0.95]);
    addPart(knee, new THREE.BoxGeometry(0.185, 0.16, 0.34), cowl, [0, -0.48, 0.075]);
    addPart(knee, new THREE.SphereGeometry(0.097, 16, 12), cowl, [0, -0.505, 0.205], [1, 0.72, 1.35]);
    addPart(knee, new THREE.BoxGeometry(0.2, 0.035, 0.37), armor, [0, -0.565, 0.075]);
    legRigs.push({ hip, knee, side });
  }

  // cape
  const capeCols = 28;
  const capeRows = 34;
  const capePositions: number[] = [];
  const capeIndices: number[] = [];
  for (let row = 0; row <= capeRows; row += 1) {
    const v = row / capeRows;
    for (let col = 0; col <= capeCols; col += 1) {
      const u = col / capeCols;
      const halfWidth = 0.33 + v * 0.5;
      const scallop = row === capeRows ? Math.sin(u * Math.PI * 7) * 0.11 : 0;
      const x = (u - 0.5) * halfWidth * 2 + Math.sin(v * Math.PI * 2) * 0.02;
      const y = 0.54 - v * 1.62 - scallop;
      const z = -0.15 - v * 0.34 - v * v * 0.26;
      capePositions.push(x, y, z);
      if (row < capeRows && col < capeCols) {
        const a = row * (capeCols + 1) + col;
        const b = a + capeCols + 1;
        capeIndices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const capeGeometry = new THREE.BufferGeometry();
  capeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(capePositions, 3));
  capeGeometry.setIndex(capeIndices);
  capeGeometry.computeVertexNormals();
  const capeBase = new Float32Array(capePositions);
  const capeMesh = new THREE.Mesh(capeGeometry, capeMaterial);
  capeMesh.castShadow = true;
  capeMesh.receiveShadow = true;
  hero.add(capeMesh);

  const heroRim = new THREE.PointLight(0x7ea4ff, 6, 4.2, 2);
  heroRim.position.set(-1.35, 1.3, 2.3);
  hero.add(heroRim);

  // ---------- theme ----------
  function applySceneTheme(mode: string): void {
    const isDark = mode === "dark";
    renderer.toneMappingExposure = isDark ? 1.08 : 1.04;
    fog.color.setHex(isDark ? 0x0d121c : 0xc8d0cf);
    hemi.color.setHex(isDark ? 0x4d6186 : 0xf2f4f2);
    hemi.groundColor.setHex(isDark ? 0x0a0e14 : 0x767d7f);
    hemi.intensity = isDark ? 0.62 : 1.6;
    moonLight.color.setHex(isDark ? 0xb9ceff : 0xfff6e8);
    moonLight.intensity = isDark ? 2.6 : 1.5;
    streetGlow.intensity = isDark ? 85 : 18;
    heroRim.intensity = isDark ? 16 : 6;
    stars.visible = isDark;
    moonMaterial.color.setHex(isDark ? 0xffe7b3 : 0xe6edee);
    haloMaterial.color.setHex(isDark ? 0xffd894 : 0xffffff);
    haloMaterial.opacity = isDark ? 0.32 : 0.16;
    facadeMat.color.setHex(isDark ? 0x1b2531 : 0x6f7b84);
    roofMat.color.setHex(isDark ? 0x121a24 : 0x5d6a74);
    trimMat.color.setHex(isDark ? 0x394654 : 0x9ba5a8);
    ironMat.color.setHex(isDark ? 0x0d1319 : 0x354048);
    beaconMat.emissiveIntensity = isDark ? 2.4 : 0.05;
    capeMaterial.color.setHex(isDark ? 0x121a24 : 0x202a36);
    capeMaterial.sheenColor.setHex(isDark ? 0x5677b3 : 0x4a6285);
    suit.color.setHex(isDark ? 0x161d26 : 0x1b222b);
    armor.color.setHex(isDark ? 0x27323e : 0x2c3742);
    windowEntries.forEach((entry) => {
      const material = entry.material;
      if (isDark) {
        if (entry.lit) {
          material.color.setHex(0x2a1f12);
          material.emissive.setHex(LIT_COLORS[entry.tone]);
          material.emissiveIntensity = 0.48 + entry.level * 0.18;
          material.roughness = 0.42;
          material.metalness = 0.05;
        } else {
          material.color.setHex(0x101922);
          material.emissive.setHex(0x1c2d43);
          material.emissiveIntensity = 0.22;
          material.roughness = 0.32;
          material.metalness = 0.1;
        }
      } else {
        material.color.setHex(GLASS_COLORS[entry.variant]);
        material.emissive.setHex(0x000000);
        material.emissiveIntensity = 0;
        material.roughness = 0.32;
        material.metalness = 0.08;
      }
    });
  }
  applySceneTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

  // ---------- scroll, gait and render loop ----------
  let targetProgress = 0;
  let visualProgress = 0;
  let walkAmplitude = 0;
  let gaitPhase = 0;
  let time = 0;
  let frame = 0;
  let lastFrameTime = performance.now();
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function updateProgress(): void {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetProgress = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
  }

  function resize(): void {
    const width = Math.max(1, mount!.clientWidth);
    const height = Math.max(1, mount!.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);

    const sceneRect = mount!.getBoundingClientRect();
    const wrap = document.querySelector<HTMLElement>(".wrap");
    const wrapRight = wrap ? wrap.getBoundingClientRect().right : sceneRect.left + sceneRect.width * 0.66;
    const freeRight = Math.max(0, sceneRect.right - wrapRight);
    const aligned = freeRight >= 88;
    const centerScreen = sceneRect.left + sceneRect.width / 2;
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    // keep the facade anchored to the right gutter so it never fights the copy
    const facadeScale = height / 2 / (tanHalfFov * (camera.position.z - FACADE_Z));
    const buildingLeftScreen = aligned
      ? Math.min(wrapRight + 12, sceneRect.right - 80)
      : sceneRect.right - Math.min(150, sceneRect.width * 0.46);
    building.position.x = (buildingLeftScreen - centerScreen) / facadeScale - buildingLeft;
    mount!.dataset.layout = aligned ? "aligned" : "overlay";

    // moon hangs in the open sky above the polaroid
    const moonScale = height / 2 / (tanHalfFov * (camera.position.z + 6));
    const moonX = (sceneRect.left + sceneRect.width * 0.46 - centerScreen) / moonScale;
    const moonY = (height / 2 - height * 0.16) / moonScale;
    moonMesh.position.set(moonX, moonY, -6);
    moonHalo.position.set(moonX, moonY, -6.5);

    // figure glides down the clear strip on the right
    const heroFactor = aligned ? THREE.MathUtils.clamp(freeRight / 165, 0.86, 1) : 0.72;
    const heroScale = 1.04 * heroFactor;
    const heroMarginRight = 42 * heroFactor;
    const heroCenterScreen = aligned
      ? Math.min(sceneRect.right - heroMarginRight, wrapRight + Math.max(40, freeRight * 0.52))
      : sceneRect.right - Math.min(72, sceneRect.width * 0.22);
    const halfHeightAtHero = tanHalfFov * (camera.position.z - HERO_Z);
    const halfWidthAtHero = halfHeightAtHero * camera.aspect;
    const heroFraction = (heroCenterScreen - sceneRect.left) / Math.max(1, sceneRect.width);
    heroBaseX = THREE.MathUtils.clamp(
      (heroFraction * 2 - 1) * halfWidthAtHero,
      -halfWidthAtHero + 0.6,
      halfWidthAtHero - 0.6,
    );
    hero.scale.setScalar(heroScale);
  }

  function animate(): void {
    frame = window.requestAnimationFrame(animate);
    const nowMs = performance.now();
    const dt = Math.min((nowMs - lastFrameTime) / 1000, 0.05);
    lastFrameTime = nowMs;
    time += dt;

    const previousProgress = visualProgress;
    visualProgress += (targetProgress - visualProgress) * (reduceMotion ? 0.25 : 0.085);
    const progressDelta = visualProgress - previousProgress;
    const walkTarget = reduceMotion ? 0 : THREE.MathUtils.clamp(Math.abs(progressDelta) * 260, 0, 1);
    walkAmplitude += (walkTarget - walkAmplitude) * 0.16;
    gaitPhase += progressDelta * 62;

    const bob = reduceMotion ? 0 : Math.abs(Math.sin(gaitPhase)) * 0.03 * walkAmplitude;
    const sway = reduceMotion ? 0 : Math.sin(gaitPhase) * 0.02 * walkAmplitude + Math.sin(time * 0.8) * 0.004;
    hero.position.y = HERO_START_Y - visualProgress * HERO_DROP + bob;
    hero.position.x = heroBaseX + (reduceMotion ? 0 : Math.sin(visualProgress * Math.PI * 2) * 0.07);
    hero.rotation.z = 0.015 + sway;
    hero.rotation.x = -0.03 * walkAmplitude + Math.sin(gaitPhase * 2) * 0.008 * walkAmplitude;

    legRigs.forEach(({ hip, knee, side }) => {
      const phase = gaitPhase + (side < 0 ? 0 : Math.PI);
      const swing = Math.sin(phase) * walkAmplitude;
      const lift = Math.max(0, Math.cos(phase)) * walkAmplitude;
      hip.rotation.x = -swing * 0.5;
      knee.rotation.x = lift * 0.62;
    });
    armRigs.forEach(({ shoulder, elbow, side }) => {
      const phase = gaitPhase + (side < 0 ? Math.PI : 0);
      const swing = Math.sin(phase) * walkAmplitude;
      shoulder.rotation.x = swing * 0.42;
      shoulder.rotation.z = side * 0.09;
      elbow.rotation.x = -0.2 - 0.14 * walkAmplitude - Math.max(0, -swing) * 0.22;
    });

    if (!reduceMotion) {
      const capeAttribute = capeGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < capeBase.length / 3; i += 1) {
        const bx = capeBase[i * 3];
        const by = capeBase[i * 3 + 1];
        const bz = capeBase[i * 3 + 2];
        const v = THREE.MathUtils.clamp((0.54 - by) / 1.62, 0, 1);
        const wave = Math.sin(time * 1.8 + by * 3.1 + bx * 2.3) * 0.045 * (0.35 + v);
        const trail = Math.sin(gaitPhase) * 0.08 * walkAmplitude * v;
        capeAttribute.setXYZ(i, bx, by, bz + wave + trail);
      }
      capeAttribute.needsUpdate = true;
      capeGeometry.computeVertexNormals();
    }

    renderer.render(scene, camera);
  }

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("portfolio:content-loaded", () => {
    updateProgress();
    resize();
  });
  window.addEventListener("portfolio:theme", (event) => {
    const mode = (event as CustomEvent<string>).detail;
    applySceneTheme(mode === "dark" ? "dark" : "light");
  });

  updateProgress();
  resize();
  animate();

  window.addEventListener("pagehide", () => {
    window.cancelAnimationFrame(frame);
    renderer.dispose();
  });
}

start();
