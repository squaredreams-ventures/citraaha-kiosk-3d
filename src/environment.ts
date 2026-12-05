import * as THREE from 'three';
import { KioskMaterialPalette } from './materials';

export interface WalkingTraveler {
  group: THREE.Group;
  startX: number;
  endX: number;
  z: number;
  speed: number;
  phase: number;
  direction: 1 | -1;
}

export type LightingMode = 'daylight' | 'golden' | 'evening';

export interface AirportEnvironmentController {
  group: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  setLightingState: (goldenFactor: number, nightFactor: number) => void;
  setQualityMode: (isUpgraded: boolean) => void;
}

function createAircraft(
  fuselageMat: THREE.Material,
  accentMat: THREE.Material,
  darkMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 22, 20).rotateZ(Math.PI / 2),
    fuselageMat
  );
  body.position.y = 3.2;
  g.add(body);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 14), fuselageMat);
  nose.scale.set(2.2, 0.95, 0.95);
  nose.position.set(11.0, 3.05, 0);
  g.add(nose);

  const tailCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.42, 6.2, 16).rotateZ(Math.PI / 2),
    fuselageMat
  );
  tailCone.position.set(-14.0, 3.35, 0);
  g.add(tailCone);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-4.2, 0);
  tailShape.lineTo(-6.2, 6.4);
  tailShape.lineTo(-3.8, 6.4);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.3, bevelEnabled: false });
  tailGeo.center();
  const tailFin = new THREE.Mesh(tailGeo, accentMat);
  tailFin.position.set(-13.2, 6.6, 0);
  g.add(tailFin);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 14.5), fuselageMat);
    wing.position.set(-0.5, 2.55, side * 8.2);
    wing.rotation.y = side * -0.34;
    wing.rotation.x = side * 0.05;
    g.add(wing);

    const engine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.78, 3.1, 16).rotateZ(Math.PI / 2),
      darkMat
    );
    engine.position.set(1.2, 1.75, side * 5.2);
    g.add(engine);
  }

  for (const side of [-1, 1]) {
    const stab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 5.2), fuselageMat);
    stab.position.set(-14.6, 3.55, side * 2.8);
    stab.rotation.y = side * -0.32;
    g.add(stab);
  }

  for (const gx of [8.2, -1.0]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.0, 8), darkMat);
    strut.position.set(gx, 1.0, 0);
    g.add(strut);
  }

  return g;
}

function createTravelerFigure(
  coatColor: string,
  pantsColor: string,
  bagColor: string,
  mats: KioskMaterialPalette
): THREE.Group {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.82 });
  const bagMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.45, metalness: 0.25 });

  for (const sx of [-0.075, 0.075]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.68, 5, 10), pantsMat);
    leg.position.set(sx, 0.42, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.42, 6, 12), coatMat);
  torso.position.y = 1.08;
  torso.scale.set(1.12, 1, 0.75);
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), mats.figureSkin);
  head.position.y = 1.56;
  head.castShadow = true;
  g.add(head);

  const luggage = new THREE.Group();
  luggage.position.set(0.24, 0.34, -0.32);
  luggage.rotation.x = 0.28;
  const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.34), bagMat);
  caseMesh.castShadow = true;
  luggage.add(caseMesh);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.025), mats.darkStainless);
  handle.position.set(0, 0.42, 0.02);
  luggage.add(handle);
  g.add(luggage);

  return g;
}

// Contemporary curved airport gate lounge bench with grounded floor contact shadow
function createCurvedLoungeBench(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const cushionMat = new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.78, metalness: 0.04 });

  // Ground contact AO shadow
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.85), mats.floorContactAODecal);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.005;
  g.add(ao);

  // Curved oak architectural plinth & charcoal upholstered cushion arc
  const segs = 12;
  const radius = 2.55;
  const arcSpan = Math.PI * 0.42;
  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs - 0.5;
    const a = t * arcSpan;
    const x = Math.sin(a) * radius;
    const z = Math.cos(a) * radius - radius;

    const oakSeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.66), mats.oakPlatform);
    oakSeg.position.set(x, 0.38, z);
    oakSeg.rotation.y = a;
    oakSeg.castShadow = true;
    oakSeg.receiveShadow = true;
    g.add(oakSeg);

    const cushSeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.6), cushionMat);
    cushSeg.position.set(x, 0.47, z);
    cushSeg.rotation.y = a;
    cushSeg.castShadow = true;
    g.add(cushSeg);

    // Subtle backrest bolster along inner edge
    const backSeg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.12), cushionMat);
    backSeg.position.set(x - Math.sin(a) * 0.25, 0.64, z - Math.cos(a) * 0.25);
    backSeg.rotation.y = a;
    g.add(backSeg);

    if (i % 3 === 1) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.36, 10), mats.mullionSteel);
      leg.position.set(x, 0.18, z);
      leg.castShadow = true;
      g.add(leg);
    }
  }

  return g;
}

// Minimalist architectural stone planter with sculpted indoor olive/ficus tree & floor AO
function createArchitecturalPlanter(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: '#c8c2b8', roughness: 0.72, metalness: 0.04 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#3b3026', roughness: 0.95 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4532', roughness: 0.88 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#2b4d38', roughness: 0.76 });
  const leafLight = new THREE.MeshStandardMaterial({ color: '#3d6b4c', roughness: 0.72 });

  const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mats.floorContactAODecal);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.005;
  g.add(ao);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.68, 24), potMat);
  pot.position.y = 0.34;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.022, 10, 28).rotateX(Math.PI / 2),
    mats.brushedGold
  );
  rim.position.y = 0.67;
  g.add(rim);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 20), soilMat);
  soil.position.y = 0.65;
  g.add(soil);

  // Multi-stem architectural indoor tree
  const stems: [number, number, number, number][] = [
    [0, 0, 1.35, 0.05],
    [0.08, -0.06, 1.15, -0.14],
    [-0.07, 0.06, 1.05, 0.16],
  ];
  stems.forEach(([sx, sz, h, tilt], idx) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, h, 8), trunkMat);
    trunk.position.set(sx, 0.65 + h / 2, sz);
    trunk.rotation.z = tilt;
    trunk.castShadow = true;
    g.add(trunk);

    const cluster = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32 - idx * 0.03, 1),
      idx % 2 === 0 ? leafDark : leafLight
    );
    cluster.position.set(sx - tilt * 0.45, 0.65 + h + 0.14, sz);
    cluster.scale.set(1.15, 0.85, 1.1);
    cluster.castShadow = true;
    g.add(cluster);
  });

  // Secondary lower foliage puffs
  const puffs: [number, number, number, number][] = [
    [0.24, 1.68, 0.15, 0.22],
    [-0.26, 1.76, -0.14, 0.24],
    [0.05, 2.22, -0.08, 0.28],
  ];
  puffs.forEach(([px, py, pz, r], idx) => {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      idx === 1 ? leafLight : leafDark
    );
    puff.position.set(px, py, pz);
    puff.scale.set(1.15, 0.78, 1.1);
    puff.castShadow = true;
    g.add(puff);
  });

  return g;
}

// Multi-panel architectural skylight/terminal HDR PMREM environment map
function createProceduralEnvMap(
  renderer: THREE.WebGLRenderer,
  mode: LightingMode | 'baseline'
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();

  if (mode === 'baseline') {
    // Flat, dim baseline probe for real-time Before/After comparison
    envScene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(28, 20, 12),
        new THREE.MeshBasicMaterial({ color: '#1b2028', side: THREE.BackSide })
      )
    );
    const rt = pmrem.fromScene(envScene, 0.06);
    pmrem.dispose();
    return rt.texture;
  }

  const domeColor =
    mode === 'evening' ? '#0b1222' : mode === 'golden' ? '#2c2934' : '#506072';
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(30, 24, 16),
      new THREE.MeshBasicMaterial({ color: domeColor, side: THREE.BackSide })
    )
  );

  // Recessed architectural skylight softboxes overhead (defines Clearcoat Corian & Anisotropic Brass!)
  const skyPanelCol =
    mode === 'evening'
      ? new THREE.Color('#273b60').multiplyScalar(1.4)
      : mode === 'golden'
        ? new THREE.Color('#ffbe7c').multiplyScalar(3.2)
        : new THREE.Color('#edf6ff').multiplyScalar(3.4);
  const skyPanelMat = new THREE.MeshBasicMaterial({ color: skyPanelCol, side: THREE.DoubleSide });
  for (const sx of [-10, 0, 10]) {
    for (const sz of [-7, 4]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.2), skyPanelMat);
      panel.rotation.x = Math.PI / 2;
      panel.position.set(sx, 12.5, sz);
      envScene.add(panel);
    }
  }

  // Tall glass curtain-wall daylight bays along the rear tarmac face
  const winCol =
    mode === 'evening'
      ? new THREE.Color('#1e345c').multiplyScalar(1.3)
      : mode === 'golden'
        ? new THREE.Color('#ffa85c').multiplyScalar(3.8)
        : new THREE.Color('#e6f2ff').multiplyScalar(3.6);
  const winMat = new THREE.MeshBasicMaterial({ color: winCol, side: THREE.DoubleSide });
  for (let i = -3; i <= 3; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 12), winMat);
    strip.position.set(i * 4.5, 5.5, -16);
    envScene.add(strip);
  }

  // Warm 3000K overhead citrus halo reflection accent
  const warmCol =
    mode === 'evening'
      ? new THREE.Color('#ffaa38').multiplyScalar(3.8)
      : new THREE.Color('#ffc46b').multiplyScalar(2.6);
  const warmCard = new THREE.Mesh(
    new THREE.RingGeometry(2.2, 4.6, 32),
    new THREE.MeshBasicMaterial({ color: warmCol, side: THREE.DoubleSide })
  );
  warmCard.rotation.x = Math.PI / 2;
  warmCard.position.set(0, 9.8, 0);
  envScene.add(warmCard);

  // Architectural floor bounce card
  const floorCol = mode === 'evening' ? '#13161e' : mode === 'golden' ? '#4a3d34' : '#5e6670';
  const floorCard = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: floorCol, side: THREE.DoubleSide })
  );
  floorCard.rotation.x = -Math.PI / 2;
  floorCard.position.y = -3;
  envScene.add(floorCard);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export function createAirportEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  mats: KioskMaterialPalette
): AirportEnvironmentController {
  const group = new THREE.Group();
  const upgradedGroup = new THREE.Group();
  const baselineGroup = new THREE.Group();
  baselineGroup.visible = false;
  group.add(upgradedGroup, baselineGroup);

  // Pre-bake studio/terminal PMREM reflection maps + flat baseline probe
  const dayEnv = createProceduralEnvMap(renderer, 'daylight');
  const goldenEnv = createProceduralEnvMap(renderer, 'golden');
  const nightEnv = createProceduralEnvMap(renderer, 'evening');
  const baselineEnv = createProceduralEnvMap(renderer, 'baseline');
  scene.environment = dayEnv;

  // Sky dome with smooth horizon gradient
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#6ca4db') },
    uHorizonColor: { value: new THREE.Color('#dde9f5') },
    uGroundColor: { value: new THREE.Color('#9ea7b2') },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(uHorizonColor, uGroundColor, pow(clamp(-h, 0.0, 1.0), 0.35));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  group.add(skyDome);

  // 1. Polished Airport Terrazzo Concourse Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(66, 52), mats.terrazzo);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Tall Curtain-Glass Concourse Wall (Rear z = -12.5m) with Refined Structural Mullions
  const wallHeight = 10.4;
  const wallZ = -12.5;
  const curtainBack = new THREE.Mesh(new THREE.PlaneGeometry(58, wallHeight), mats.curtainGlass);
  curtainBack.position.set(0, wallHeight / 2, wallZ);
  group.add(curtainBack);

  // Primary vertical steel mullions + secondary horizontal transoms
  const vMullionGeo = new THREE.BoxGeometry(0.12, wallHeight, 0.22);
  for (let x = -28; x <= 28; x += 2.6) {
    const m = new THREE.Mesh(vMullionGeo, mats.mullionSteel);
    m.position.set(x, wallHeight / 2, wallZ);
    group.add(m);
  }
  const hMullionGeo = new THREE.BoxGeometry(58, 0.1, 0.16);
  for (const hy of [0.15, 2.5, 5.1, 7.7, 10.2]) {
    const m = new THREE.Mesh(hMullionGeo, mats.mullionSteel);
    m.position.set(0, hy, wallZ);
    group.add(m);
  }

  // Refined double-flange curtain wind-bracing columns in Upgraded mode
  const trussWhiteMat = new THREE.MeshStandardMaterial({ color: '#dfe4ea', roughness: 0.48, metalness: 0.25 });
  const colGeo = new THREE.CylinderGeometry(0.36, 0.36, wallHeight, 24);
  const colMat = new THREE.MeshStandardMaterial({ color: '#cfd5dd', roughness: 0.56, metalness: 0.1 });
  for (const cx of [-15.6, -5.2, 5.2, 15.6]) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(cx, wallHeight / 2, wallZ + 1.15);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);

    // Architectural stainless column base collar & contact AO (Upgraded)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.28, 24), mats.darkStainless);
    collar.position.set(cx, 0.14, wallZ + 1.15);
    upgradedGroup.add(collar);
  }

  // Far right concourse architectural wall with warm oak acoustic slat feature (Upgraded)
  const rightWallMat = new THREE.MeshStandardMaterial({ color: '#cfd4dc', roughness: 0.72 });
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, wallHeight, 34), rightWallMat);
  rightWall.position.set(22, wallHeight / 2, 2);
  group.add(rightWall);

  // Slatted oak acoustic architectural panel on right wall (Upgraded)
  for (let rz = -7.5; rz <= 9.5; rz += 0.42) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.6, 0.12), mats.oakPlatform);
    slat.position.set(21.72, 2.6, rz);
    upgradedGroup.add(slat);
  }

  // =========================================================================
  // 3A. BASELINE FLAT DARK CEILING (#323740) & DIM STRIPS (0.25)
  // =========================================================================
  const flatCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 44),
    new THREE.MeshStandardMaterial({ color: '#323740', roughness: 0.95 })
  );
  flatCeiling.rotation.x = Math.PI / 2;
  flatCeiling.position.y = wallHeight;
  baselineGroup.add(flatCeiling);

  const dimStripMat = new THREE.MeshStandardMaterial({
    color: '#88909c',
    emissive: '#788392',
    emissiveIntensity: 0.25,
    roughness: 0.6,
  });
  for (let bz = -10; bz <= 12; bz += 4.4) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(44, 0.06, 0.32), dimStripMat);
    strip.position.set(0, wallHeight - 0.04, bz + 2.2);
    baselineGroup.add(strip);
  }

  // =========================================================================
  // 3B. UPGRADED RECESSED ARCHITECTURAL SKYLIGHT COFFERS & EXPOSED TRUSSES
  // =========================================================================
  const skylightGlazeMat = new THREE.MeshStandardMaterial({
    color: '#edf6ff',
    emissive: '#d8ecff',
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  const cofferFrameMat = new THREE.MeshStandardMaterial({ color: '#d8dde4', roughness: 0.72, metalness: 0.08 });

  // High roof deck shell above coffers
  const upperRoof = new THREE.Mesh(new THREE.PlaneGeometry(60, 46), cofferFrameMat);
  upperRoof.rotation.x = Math.PI / 2;
  upperRoof.position.y = wallHeight + 0.65;
  upgradedGroup.add(upperRoof);

  // Recessed architectural skylight coffers + natural daylight pools projected onto terrazzo floor
  const cofferXs = [-14, -4.6, 4.6, 14];
  const cofferZs = [-6.2, 2.2, 10.6];
  for (const cx of cofferXs) {
    for (const cz of cofferZs) {
      // Recessed glowing skylight diffuser panel inside coffer bay
      const skylight = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.8), skylightGlazeMat);
      skylight.rotation.x = Math.PI / 2;
      skylight.position.set(cx, wallHeight + 0.42, cz);
      upgradedGroup.add(skylight);

      // Deep coffer reveal walls (4 sides)
      const wallNS = new THREE.BoxGeometry(7.2, 0.65, 0.22);
      const wallEW = new THREE.BoxGeometry(0.22, 0.65, 5.2);
      const nW = new THREE.Mesh(wallNS, cofferFrameMat);
      nW.position.set(cx, wallHeight + 0.14, cz - 2.5);
      const sW = new THREE.Mesh(wallNS, cofferFrameMat);
      sW.position.set(cx, wallHeight + 0.14, cz + 2.5);
      const wW = new THREE.Mesh(wallEW, cofferFrameMat);
      wW.position.set(cx - 3.5, wallHeight + 0.14, cz);
      const eW = new THREE.Mesh(wallEW, cofferFrameMat);
      eW.position.set(cx + 3.5, wallHeight + 0.14, cz);
      upgradedGroup.add(nW, sW, wW, eW);

      // Natural daylight pool cast directly onto the concourse terrazzo floor
      const floorPool = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 6.4), mats.skylightPoolMat);
      floorPool.rotation.x = -Math.PI / 2;
      floorPool.position.set(cx * 0.92, 0.003, cz + 0.8);
      upgradedGroup.add(floorPool);
    }
  }

  // Exposed white-steel open-web triangulated architectural roof trusses spanning across concourse
  const chordGeo = new THREE.BoxGeometry(56, 0.14, 0.16);
  const webGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.35, 8);
  for (const tz of [-10.2, -2.0, 6.4, 14.4]) {
    const topChord = new THREE.Mesh(chordGeo, trussWhiteMat);
    topChord.position.set(0, wallHeight - 0.18, tz);
    const botChord = new THREE.Mesh(chordGeo, trussWhiteMat);
    botChord.position.set(0, wallHeight - 1.15, tz);
    upgradedGroup.add(topChord, botChord);

    // Diagonal triangulated truss web struts
    for (let x = -22; x <= 22; x += 2.2) {
      const diag = new THREE.Mesh(webGeo, trussWhiteMat);
      diag.position.set(x, wallHeight - 0.66, tz);
      diag.rotation.z = (Math.round(x / 2.2) % 2 === 0 ? 1 : -1) * 0.72;
      upgradedGroup.add(diag);
    }
  }

  // =========================================================================
  // 4. HANGING AIRPORT WAYFINDING SIGNAGE ("Gates A1–A12 · International Departures")
  // =========================================================================
  const createWayfindingSign = (x: number, y: number, z: number, rotY = 0) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    sg.rotation.y = rotY;

    const box = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.18, 0.18), mats.posBody);
    box.castShadow = true;
    sg.add(box);

    const front = new THREE.Mesh(new THREE.PlaneGeometry(5.48, 1.08), mats.wayfindingFace);
    front.position.z = 0.095;
    sg.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(5.48, 1.08), mats.wayfindingFace);
    back.position.z = -0.095;
    back.rotation.y = Math.PI;
    sg.add(back);

    // Dual steel suspension cables anchored to ceiling roof trusses
    const rodLen = Math.max(0.5, wallHeight - 1.15 - (y + 0.59));
    for (const rx of [-2.2, 2.2]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, rodLen, 8), mats.mullionSteel);
      rod.position.set(rx, 0.59 + rodLen / 2, 0);
      sg.add(rod);
    }
    return sg;
  };

  // Two hanging terminal wayfinding signs establishing realistic scale & departure sightlines
  upgradedGroup.add(createWayfindingSign(-5.6, 5.25, -7.8, 0.12));
  upgradedGroup.add(createWayfindingSign(7.8, 5.25, -5.8, -0.22));

  // =========================================================================
  // 5. CURVED GATE LOUNGE SEATING, ARCHITECTURAL PLANTERS & FLOOR QUEUE MARKERS
  // =========================================================================
  const benchLeft = createCurvedLoungeBench(mats);
  benchLeft.position.set(-7.6, 0, -4.4);
  benchLeft.rotation.y = 0.55;
  upgradedGroup.add(benchLeft);

  const benchRight = createCurvedLoungeBench(mats);
  benchRight.position.set(8.2, 0, -3.2);
  benchRight.rotation.y = -0.65;
  upgradedGroup.add(benchRight);

  const planterCoords: [number, number][] = [
    [-5.2, -6.2],
    [5.8, -5.8],
    [-6.6, 3.6],
    [6.8, 3.4],
  ];
  for (const [px, pz] of planterCoords) {
    const planter = createArchitecturalPlanter(mats);
    planter.position.set(px, 0, pz);
    upgradedGroup.add(planter);
  }

  // Subtle floor queue-guide markers separating FRESH PRESS & GRAB & GO lanes
  const freshQueuePlate = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.48), mats.queueFreshMat);
  freshQueuePlate.rotation.x = -Math.PI / 2;
  freshQueuePlate.position.set(-1.15, 0.008, 2.75);
  upgradedGroup.add(freshQueuePlate);

  const grabQueuePlate = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.48), mats.queueGrabMat);
  grabQueuePlate.rotation.x = -Math.PI / 2;
  grabQueuePlate.position.set(1.15, 0.008, 2.75);
  upgradedGroup.add(grabQueuePlate);

  // Sleek low brushed-brass floor divider bollard between Fresh Press & Grab & Go lanes
  const bollardBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.025, 18), mats.brushedGold);
  bollardBase.position.set(0, 0.012, 2.75);
  const bollardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.84, 14), mats.brushedGold);
  bollardPost.position.set(0, 0.43, 2.75);
  bollardPost.castShadow = true;
  const bollardCap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), mats.brushedGold);
  bollardCap.position.set(0, 0.86, 2.75);
  upgradedGroup.add(bollardBase, bollardPost, bollardCap);

  // =========================================================================
  // 6. EXTERIOR TARMAC DEPTH, GATE LINE & PARKED COMMERCIAL AIRCRAFT
  // =========================================================================
  const tarmacMat = new THREE.MeshStandardMaterial({ color: '#9ba2ab', roughness: 0.9, metalness: 0.02 });
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(140, 88), tarmacMat);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(0, -0.05, -56);
  group.add(tarmac);

  const stripeMat = new THREE.MeshStandardMaterial({ color: '#d8ab38', roughness: 0.78 });
  for (const sx of [-18, -6, 8]) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 38), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(sx, -0.02, -32);
    group.add(stripe);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#ffcf70',
    emissive: '#ff9d28',
    emissiveIntensity: 0.5,
  });
  for (let bx = -32; bx <= 32; bx += 8) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), beaconMat);
    b.position.set(bx, 0.16, -24);
    group.add(b);
  }

  const distantPier = new THREE.Mesh(
    new THREE.BoxGeometry(38, 7.6, 6),
    new THREE.MeshStandardMaterial({ color: '#b4bcc6', roughness: 0.75 })
  );
  distantPier.position.set(16, 3.8, -36);
  group.add(distantPier);

  const jetbridge = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 2.4, 2.2),
    new THREE.MeshStandardMaterial({ color: '#c4ccd6', roughness: 0.62 })
  );
  jetbridge.position.set(2, 4.1, -28);
  jetbridge.rotation.y = 0.28;
  group.add(jetbridge);

  const planeWhite = new THREE.MeshStandardMaterial({ color: '#e6eaef', roughness: 0.34, metalness: 0.2 });
  const planeTail = new THREE.MeshStandardMaterial({ color: '#304e74', roughness: 0.4, metalness: 0.2 });
  const planeDark = new THREE.MeshStandardMaterial({ color: '#3b424c', roughness: 0.5, metalness: 0.45 });

  const plane1 = createAircraft(planeWhite, planeTail, planeDark);
  plane1.position.set(-7, 0, -27);
  plane1.rotation.y = 0.22;
  plane1.scale.setScalar(0.88);
  group.add(plane1);

  const plane2 = createAircraft(
    planeWhite,
    new THREE.MeshStandardMaterial({ color: '#d47420', roughness: 0.38 }),
    planeDark
  );
  plane2.position.set(-28, 0, -40);
  plane2.rotation.y = -0.35;
  plane2.scale.setScalar(0.82);
  group.add(plane2);

  // Calm Strolling Airport Travelers along Concourse
  const travelers: WalkingTraveler[] = [];
  const specs = [
    { startX: -14, endX: 15, z: -9.0, speed: 0.85, phase: 0.1, dir: 1 as const, coat: '#c8b8a6', pants: '#343b46', bag: '#464a52' },
    { startX: -16, endX: 14, z: -7.4, speed: 0.72, phase: 0.58, dir: -1 as const, coat: '#4b5563', pants: '#272c35', bag: '#8a6f56' },
    { startX: -15, endX: 16, z: 6.2, speed: 0.78, phase: 0.25, dir: 1 as const, coat: '#737d8c', pants: '#2c323d', bag: '#9e8468' },
    { startX: -14, endX: 15, z: 7.8, speed: 0.68, phase: 0.78, dir: -1 as const, coat: '#b59e88', pants: '#313842', bag: '#3c4047' },
  ];

  specs.forEach((s) => {
    const fig = createTravelerFigure(s.coat, s.pants, s.bag, mats);
    fig.position.set(THREE.MathUtils.lerp(s.startX, s.endX, s.phase), 0, s.z);
    fig.rotation.y = s.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    group.add(fig);
    travelers.push({
      group: fig,
      startX: s.startX,
      endX: s.endX,
      z: s.z,
      speed: s.speed,
      phase: s.phase,
      direction: s.dir,
    });
  });

  // =========================================================================
  // 7. CALIBRATED WARM/COOL CONCOURSE RIG + 3000K JUICING SHOWCASE SPOTLIGHTS
  // =========================================================================
  // Cool sky / warm terrazzo ground HemisphereLight fill
  const hemiLight = new THREE.HemisphereLight('#cde2ff', '#7c6a58', 0.82);
  group.add(hemiLight);

  // Warm directional concourse sun key light (tight shadow frustum, bias = -0.0005, normalBias = 0.02)
  const sunKey = new THREE.DirectionalLight('#fff1d8', 2.45);
  sunKey.position.set(-10, 12.5, -10.5);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(2048, 2048);
  sunKey.shadow.camera.near = 2;
  sunKey.shadow.camera.far = 36;
  const frustum = 7.5;
  sunKey.shadow.camera.left = -frustum;
  sunKey.shadow.camera.right = frustum;
  sunKey.shadow.camera.top = frustum;
  sunKey.shadow.camera.bottom = -frustum;
  sunKey.shadow.bias = -0.0005;
  sunKey.shadow.normalBias = 0.02;
  sunKey.shadow.radius = 2.4;
  group.add(sunKey);

  // Focused 3000K Showcase Spotlights mounted on ceiling trusses over the live juicing core & kiosk
  const fixtureMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.45, metalness: 0.65 });
  const lensMat = new THREE.MeshBasicMaterial({ color: '#ffebd0' });

  const createShowcaseSpot = (
    pos: [number, number, number],
    targetPos: [number, number, number],
    color: string,
    intensity: number,
    angle: number,
    penumbra: number
  ): THREE.SpotLight => {
    const spot = new THREE.SpotLight(color, intensity, 26, angle, penumbra, 2);
    spot.position.set(...pos);
    spot.target.position.set(...targetPos);
    group.add(spot, spot.target);

    const fixture = new THREE.Group();
    fixture.position.set(...pos);
    fixture.lookAt(...targetPos);
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.28, 14).rotateX(Math.PI / 2),
      fixtureMat
    );
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.095, 14), lensMat);
    lens.position.z = 0.145;
    fixture.add(can, lens);
    upgradedGroup.add(fixture);

    const stemLen = Math.max(0.15, wallHeight - 1.15 - pos[1]);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, stemLen, 8), fixtureMat);
    stem.position.set(pos[0], pos[1] + stemLen / 2, pos[2]);
    upgradedGroup.add(stem);

    return spot;
  };

  // 3000K Showcase Spot 1: Live Juicing Core (dual commercial presses + stacked Valencia oranges)
  const spotJuicers = createShowcaseSpot([0.1, 8.2, 0.5], [0, 1.35, -1.15], '#ffdfb2', 135, Math.PI / 9.5, 0.62);
  // 3000K Showcase Spot 2: Front Backlit citraaha: Fascia, Oak Deck & Touch POS
  const spotFront = createShowcaseSpot([1.5, 8.0, 3.8], [0, 0.78, 1.4], '#ffe3be', 110, Math.PI / 8.8, 0.62);
  // 3000K Showcase Spot 3: Double-Sided Edge-Lit Woven Jute Icon on Curved Glass Shell
  const spotJute = createShowcaseSpot([-0.7, 8.1, 1.3], [0, 1.82, -1.65], '#ffe0b6', 120, Math.PI / 10.0, 0.62);
  // 3000K Showcase Spot 4: Grab & Go 2700K Glass Bottle Bar & Rear Rim Accent
  const spotGrab = createShowcaseSpot([3.4, 8.1, 1.8], [1.0, 1.25, 0.7], '#ffe2ba', 95, Math.PI / 9.2, 0.66);

  // Dedicated warm under-counter cove wash PointLight bathing the oak deck
  const oakCoveBounce = new THREE.PointLight('#ff9b2e', 2.4, 8.5, 1.7);
  oakCoveBounce.position.set(0, 0.45, 1.85);
  upgradedGroup.add(oakCoveBounce);

  scene.add(group);

  // Horizon-matched atmospheric color palette (Daylight / Golden Hour / Evening)
  const dayTop = new THREE.Color('#6ba3da');
  const goldTop = new THREE.Color('#2a4574');
  const nightTop = new THREE.Color('#060b18');

  const dayHorizon = new THREE.Color('#dce8f4');
  const goldHorizon = new THREE.Color('#f2a25e');
  const nightHorizon = new THREE.Color('#141f38');

  const dayGround = new THREE.Color('#9ea7b2');
  const goldGround = new THREE.Color('#635042');
  const nightGround = new THREE.Color('#0c111d');

  const dayHemiSky = new THREE.Color('#cde2ff');
  const goldHemiSky = new THREE.Color('#88a6d8');
  const nightHemiSky = new THREE.Color('#233558');

  const dayHemiGnd = new THREE.Color('#7c6a58');
  const goldHemiGnd = new THREE.Color('#5a3d28');
  const nightHemiGnd = new THREE.Color('#241810');

  const daySunCol = new THREE.Color('#fff1d8');
  const goldSunCol = new THREE.Color('#ff9d44');
  const nightSunCol = new THREE.Color('#4268a8');

  const daySunPos = new THREE.Vector3(-10, 12.5, -10.5);
  const goldSunPos = new THREE.Vector3(-15, 6.2, -11.0);
  const nightSunPos = new THREE.Vector3(-9, 13.0, -11.5);

  let isUpgraded = true;
  let lastG = 0;
  let lastN = 0;
  let activeEnvKey: LightingMode | 'baseline' = 'daylight';

  const applyLighting = () => {
    const g = lastG;
    const n = lastN;
    const warmBoost = Math.max(g * 0.6, n);

    if (isUpgraded) {
      skyUniforms.uTopColor.value.copy(dayTop).lerp(goldTop, g).lerp(nightTop, n);
      skyUniforms.uHorizonColor.value.copy(dayHorizon).lerp(goldHorizon, g).lerp(nightHorizon, n);
      skyUniforms.uGroundColor.value.copy(dayGround).lerp(goldGround, g).lerp(nightGround, n);

      // Subtle horizon-matched distance fog (starts far past the 10 m² kiosk at 28m..98m)
      if (!(scene.fog instanceof THREE.Fog)) {
        scene.fog = new THREE.Fog('#dce8f4', 28, 98);
      }
      scene.fog.color.copy(skyUniforms.uHorizonColor.value);
      scene.fog.near = 28;
      scene.fog.far = 98;

      hemiLight.color.copy(dayHemiSky).lerp(goldHemiSky, g).lerp(nightHemiSky, n);
      hemiLight.groundColor.copy(dayHemiGnd).lerp(goldHemiGnd, g).lerp(nightHemiGnd, n);
      hemiLight.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.82, 0.62, g),
        0.32,
        n
      );

      sunKey.color.copy(daySunCol).lerp(goldSunCol, g).lerp(nightSunCol, n);
      sunKey.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(2.45, 2.95, g),
        0.35,
        n
      );
      sunKey.position.copy(daySunPos).lerp(goldSunPos, g).lerp(nightSunPos, n);

      // 3000K Showcase Spotlights pop cleanly across Daylight, Golden Hour & Evening!
      spotJuicers.intensity = THREE.MathUtils.lerp(135, 175, warmBoost);
      spotFront.intensity = THREE.MathUtils.lerp(110, 145, warmBoost);
      spotJute.intensity = THREE.MathUtils.lerp(120, 160, warmBoost);
      spotGrab.intensity = THREE.MathUtils.lerp(95, 130, warmBoost);
      oakCoveBounce.intensity = THREE.MathUtils.lerp(2.4, 4.4, warmBoost);

      // Skylight coffers glow naturally with sky color in Day/Golden and dim smoothly in Evening
      skylightGlazeMat.emissive.copy(dayHorizon).lerp(goldHorizon, g).lerp(new THREE.Color('#192844'), n);
      skylightGlazeMat.emissiveIntensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(1.45, 1.25, g),
        0.28,
        n
      );

      beaconMat.emissiveIntensity = THREE.MathUtils.lerp(0.45, 4.5, warmBoost);
      const dayTarmac = new THREE.Color('#9ba2ab');
      const goldTarmac = new THREE.Color('#6f5e54');
      const nightTarmac = new THREE.Color('#161e2c');
      tarmacMat.color.copy(dayTarmac).lerp(goldTarmac, g).lerp(nightTarmac, n);
      colMat.color.set('#cfd5dd');
      rightWallMat.color.set('#cfd4dc');

      const desiredEnv: LightingMode = n > 0.5 ? 'evening' : g > 0.5 ? 'golden' : 'daylight';
      if (desiredEnv !== activeEnvKey) {
        activeEnvKey = desiredEnv;
        scene.environment =
          desiredEnv === 'evening' ? nightEnv : desiredEnv === 'golden' ? goldenEnv : dayEnv;
      }
    } else {
      // BASELINE: Prior flat dark-ceiling lighting state (for live Before/After review)
      scene.fog = null;
      skyUniforms.uTopColor.value.set('#222c38');
      skyUniforms.uHorizonColor.value.set('#46505c');
      skyUniforms.uGroundColor.value.set('#2b3038');

      hemiLight.color.set('#7a8490');
      hemiLight.groundColor.set('#2a2a2e');
      hemiLight.intensity = THREE.MathUtils.lerp(0.55, 0.22, n);

      sunKey.color.set('#e8e4dc');
      sunKey.intensity = THREE.MathUtils.lerp(1.15, 0.35, n);
      sunKey.position.copy(daySunPos);

      spotJuicers.intensity = 28;
      spotFront.intensity = 22;
      spotJute.intensity = 20;
      spotGrab.intensity = 18;
      oakCoveBounce.intensity = 0;

      tarmacMat.color.set('#3d424a');
      colMat.color.set('#50565f');
      rightWallMat.color.set('#3d434c');

      if (activeEnvKey !== 'baseline') {
        activeEnvKey = 'baseline';
        scene.environment = baselineEnv;
      }
    }

    mats.updateLightingMode(g, n);
  };

  const setLightingState = (goldenFactor: number, nightFactor: number) => {
    lastG = THREE.MathUtils.clamp(goldenFactor, 0, 1);
    lastN = THREE.MathUtils.clamp(nightFactor, 0, 1);
    applyLighting();
  };

  const setQualityMode = (upgraded: boolean) => {
    isUpgraded = upgraded;
    upgradedGroup.visible = upgraded;
    baselineGroup.visible = !upgraded;
    mats.setQualityMode(upgraded);
    applyLighting();
  };

  const update = (dt: number, elapsed: number) => {
    for (const tr of travelers) {
      tr.group.position.x += tr.direction * tr.speed * dt;
      if (tr.direction === 1 && tr.group.position.x > tr.endX) {
        tr.group.position.x = tr.startX;
      } else if (tr.direction === -1 && tr.group.position.x < tr.startX) {
        tr.group.position.x = tr.endX;
      }
      tr.group.position.y = Math.abs(Math.sin(elapsed * 4.2 + tr.phase * 10)) * 0.025;
    }
  };

  return { group, update, setLightingState, setQualityMode };
}
