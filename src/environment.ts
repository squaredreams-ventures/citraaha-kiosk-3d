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
}

function createAircraft(fuselageMat: THREE.Material, accentMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  // Fuselage
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 22, 20).rotateZ(Math.PI / 2), fuselageMat);
  body.position.y = 3.2;
  g.add(body);

  // Nose cone & tail cone
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 14), fuselageMat);
  nose.scale.set(2.2, 0.95, 0.95);
  nose.position.set(11.0, 3.05, 0);
  g.add(nose);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.42, 6.2, 16).rotateZ(Math.PI / 2), fuselageMat);
  tailCone.position.set(-14.0, 3.35, 0);
  g.add(tailCone);

  // Swept vertical tail stabilizer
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

  // Main swept wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 14.5), fuselageMat);
    wing.position.set(-0.5, 2.55, side * 8.2);
    wing.rotation.y = side * -0.34;
    wing.rotation.x = side * 0.05;
    g.add(wing);

    // Under-wing turbofan engine nacelle
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.78, 3.1, 16).rotateZ(Math.PI / 2), darkMat);
    engine.position.set(1.2, 1.75, side * 5.2);
    g.add(engine);
  }

  // Horizontal stabilizers
  for (const side of [-1, 1]) {
    const stab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 5.2), fuselageMat);
    stab.position.set(-14.6, 3.55, side * 2.8);
    stab.rotation.y = side * -0.32;
    g.add(stab);
  }

  // Subtle landing gear struts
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

  // Legs
  for (const sx of [-0.075, 0.075]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.68, 5, 10), pantsMat);
    leg.position.set(sx, 0.42, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  // Coat / Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.42, 6, 12), coatMat);
  torso.position.y = 1.08;
  torso.scale.set(1.12, 1, 0.75);
  torso.castShadow = true;
  g.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), mats.figureSkin);
  head.position.y = 1.56;
  head.castShadow = true;
  g.add(head);

  // Rolling Carry-on Suitcase trailing behind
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

function createProceduralEnvMap(
  renderer: THREE.WebGLRenderer,
  mode: LightingMode
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();

  // Subdued dark-neutral architectural enclosure so metals have clean contrast with ZERO harsh white glare
  const domeColor =
    mode === 'evening' ? '#070a12' : mode === 'golden' ? '#181a22' : '#1f252e';
  envScene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(30, 24, 16),
      new THREE.MeshBasicMaterial({ color: domeColor, side: THREE.BackSide })
    )
  );

  // Soft, muted curtain-wall sky tone (controlled luminance, zero blinding glare blobs)
  const winCol =
    mode === 'evening'
      ? new THREE.Color('#1a2a46').multiplyScalar(0.85)
      : mode === 'golden'
        ? new THREE.Color('#c88a56').multiplyScalar(1.35)
        : new THREE.Color('#8ea5bc').multiplyScalar(1.25);

  const winMat = new THREE.MeshBasicMaterial({ color: winCol, side: THREE.DoubleSide });
  for (let i = -2; i <= 2; i++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 10), winMat);
    strip.position.set(i * 5.2, 5.2, -16);
    envScene.add(strip);
  }

  // Soft warm overhead pool reflection matching the citrus halo & ceiling focus spots
  const warmRingColor =
    mode === 'evening'
      ? new THREE.Color('#e08e32').multiplyScalar(1.8)
      : new THREE.Color('#e6b064').multiplyScalar(1.55);
  const warmCard = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 4.8, 32),
    new THREE.MeshBasicMaterial({ color: warmRingColor, side: THREE.DoubleSide })
  );
  warmCard.rotation.x = Math.PI / 2;
  warmCard.position.set(0, 10.5, 0);
  envScene.add(warmCard);

  // Dark slate floor bounce
  const floorCol = mode === 'evening' ? '#0c0d10' : '#252930';
  const floorCard = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: floorCol, side: THREE.DoubleSide })
  );
  floorCard.rotation.x = -Math.PI / 2;
  floorCard.position.y = -3;
  envScene.add(floorCard);

  const rt = pmrem.fromScene(envScene, 0.05);
  pmrem.dispose();
  return rt.texture;
}

export function createAirportEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  mats: KioskMaterialPalette
): AirportEnvironmentController {
  const group = new THREE.Group();

  // Pre-bake high-contrast HDR reflection probes for Daylight, Golden Hour & Evening
  const dayEnv = createProceduralEnvMap(renderer, 'daylight');
  const goldenEnv = createProceduralEnvMap(renderer, 'golden');
  const nightEnv = createProceduralEnvMap(renderer, 'evening');
  scene.environment = dayEnv;

  // Sky gradient backdrop dome
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#b8d6f0') },
    uHorizonColor: { value: new THREE.Color('#f4f7fb') },
    uGroundColor: { value: new THREE.Color('#cfd5dc') },
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(85, 32, 20),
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

  // 1. Polished Light-Grey Terrazzo Airport Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 46), mats.terrazzo);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // 2. Tall Glass Curtain Wall (Rear z = -12.5m & Left wing x = -22m)
  const wallHeight = 10.4;
  const wallZ = -12.5;
  const curtainBack = new THREE.Mesh(new THREE.PlaneGeometry(54, wallHeight), mats.curtainGlass);
  curtainBack.position.set(0, wallHeight / 2, wallZ);
  group.add(curtainBack);

  // Curtain wall structural mullions (vertical + horizontal architectural grid)
  const vMullionGeo = new THREE.BoxGeometry(0.11, wallHeight, 0.16);
  for (let x = -26; x <= 26; x += 2.6) {
    const m = new THREE.Mesh(vMullionGeo, mats.mullionSteel);
    m.position.set(x, wallHeight / 2, wallZ);
    group.add(m);
  }
  const hMullionGeo = new THREE.BoxGeometry(54, 0.1, 0.14);
  for (const hy of [0.15, 2.5, 5.1, 7.7, 10.2]) {
    const m = new THREE.Mesh(hMullionGeo, mats.mullionSteel);
    m.position.set(0, hy, wallZ);
    group.add(m);
  }

  // Tall circular muted architectural terminal columns inside the curtain wall
  const colGeo = new THREE.CylinderGeometry(0.36, 0.36, wallHeight, 24);
  const colMat = new THREE.MeshStandardMaterial({ color: '#464d56', roughness: 0.78, metalness: 0.05 });
  for (const cx of [-15.6, -5.2, 5.2, 15.6]) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(cx, wallHeight / 2, wallZ + 1.15);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
  }

  // Far right concourse architectural wall (subdued dark architectural slate)
  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, wallHeight, 32),
    new THREE.MeshStandardMaterial({ color: '#3b414a', roughness: 0.85 })
  );
  rightWall.position.set(24, wallHeight / 2, 2);
  group.add(rightWall);

  // 3. Vaulted / Ribbed High Airport Ceiling & Subtle Dimmed Linear Light Bays
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), mats.ceilingPlaster);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallHeight;
  group.add(ceiling);

  const ceilingLightMat = new THREE.MeshStandardMaterial({
    color: '#9aa4b2',
    emissive: '#8d99a8',
    emissiveIntensity: 0.25,
    roughness: 0.5,
  });

  const beamGeo = new THREE.BoxGeometry(56, 0.42, 0.28);
  const stripGeo = new THREE.BoxGeometry(44, 0.06, 0.32);
  for (let bz = -10; bz <= 12; bz += 4.4) {
    const beam = new THREE.Mesh(beamGeo, mats.mullionSteel);
    beam.position.set(0, wallHeight - 0.22, bz);
    group.add(beam);

    const strip = new THREE.Mesh(stripGeo, ceilingLightMat);
    strip.position.set(0, wallHeight - 0.04, bz + 2.2);
    group.add(strip);
  }

  // 4. Exterior Dulled Tarmac Apron, Jetbridge & Parked Commercial Aircraft outside Curtain Wall
  const tarmacMat = new THREE.MeshStandardMaterial({ color: '#414750', roughness: 0.94, metalness: 0.02 });
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(130, 80), tarmacMat);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(0, -0.05, -52);
  group.add(tarmac);

  // Subdued taxiway guidance stripes
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#7a6838', roughness: 0.85 });
  for (const sx of [-18, 8]) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 36), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(sx, -0.02, -32);
    group.add(stripe);
  }

  // Exterior runway/apron amber beacon lights
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#ffcf70',
    emissive: '#ff9d28',
    emissiveIntensity: 0.6,
  });
  for (let bx = -32; bx <= 32; bx += 8) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), beaconMat);
    b.position.set(bx, 0.16, -24);
    group.add(b);
  }

  // Distant terminal concourse & jetbridge (dulled silhouette)
  const distantPier = new THREE.Mesh(
    new THREE.BoxGeometry(36, 7.5, 6),
    new THREE.MeshStandardMaterial({ color: '#454c56', roughness: 0.85 })
  );
  distantPier.position.set(16, 3.75, -36);
  group.add(distantPier);

  const jetbridge = new THREE.Mesh(
    new THREE.BoxGeometry(10, 2.4, 2.2),
    new THREE.MeshStandardMaterial({ color: '#4c535d', roughness: 0.78 })
  );
  jetbridge.position.set(2, 4.1, -28);
  jetbridge.rotation.y = 0.28;
  group.add(jetbridge);

  // Two subdued commercial aircraft parked on the exterior apron
  const planeWhite = new THREE.MeshStandardMaterial({ color: '#7d8590', roughness: 0.52, metalness: 0.15 });
  const planeTail = new THREE.MeshStandardMaterial({ color: '#2b3d57', roughness: 0.55, metalness: 0.15 });
  const planeDark = new THREE.MeshStandardMaterial({ color: '#2f343c', roughness: 0.6, metalness: 0.4 });

  const plane1 = createAircraft(planeWhite, planeTail, planeDark);
  plane1.position.set(-7, 0, -27);
  plane1.rotation.y = 0.22;
  plane1.scale.setScalar(0.88);
  group.add(plane1);

  const plane2 = createAircraft(planeWhite, new THREE.MeshStandardMaterial({ color: '#d67824', roughness: 0.35 }), planeDark);
  plane2.position.set(-28, 0, -40);
  plane2.rotation.y = -0.35;
  plane2.scale.setScalar(0.82);
  group.add(plane2);

  // 5. Calm Strolling Airport Travelers with Rolling Luggage (clear of all 4 kiosk footprints)
  const travelers: WalkingTraveler[] = [];
  const specs = [
    { startX: -14, endX: 15, z: -8.6, speed: 0.85, phase: 0.1, dir: 1 as const, coat: '#c8b8a6', pants: '#343b46', bag: '#464a52' },
    { startX: -16, endX: 14, z: -7.1, speed: 0.72, phase: 0.58, dir: -1 as const, coat: '#4b5563', pants: '#272c35', bag: '#8a6f56' },
    { startX: -15, endX: 16, z: 6.4, speed: 0.78, phase: 0.25, dir: 1 as const, coat: '#737d8c', pants: '#2c323d', bag: '#9e8468' },
    { startX: -14, endX: 15, z: 7.9, speed: 0.68, phase: 0.78, dir: -1 as const, coat: '#b59e88', pants: '#313842', bag: '#3c4047' },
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

  // 6. Museum-Grade Architectural Lighting Rig (Above 25 ft / 7.62m+):
  //    - Subdued dulled environment fill (zero flat washout, zero glare)
  //    - 1 Primary Key Light (SpotLight at ~27.5 ft / 8.4m)
  //    - 4 Focused Architectural Spotlights (at ~26–27 ft / 8.0–8.3m) with sleek ceiling housings
  const hemiLight = new THREE.HemisphereLight('#7b8fa6', '#2a2420', 0.28);
  group.add(hemiLight);

  const fixtureMat = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.45, metalness: 0.65 });
  const lensMat = new THREE.MeshBasicMaterial({ color: '#fff3d6' });

  const createHighCeilingSpot = (
    pos: [number, number, number],
    targetPos: [number, number, number],
    color: string,
    intensity: number,
    angle: number,
    penumbra: number,
    castShadow = false
  ): THREE.SpotLight => {
    const spot = new THREE.SpotLight(color, intensity, 28, angle, penumbra, 2);
    spot.position.set(...pos);
    spot.target.position.set(...targetPos);
    if (castShadow) {
      spot.castShadow = true;
      spot.shadow.mapSize.set(2048, 2048);
      spot.shadow.camera.near = 3.5;
      spot.shadow.camera.far = 22;
      spot.shadow.bias = -0.0003;
      spot.shadow.normalBias = 0.02;
      spot.shadow.radius = 2.4;
    }
    group.add(spot);
    group.add(spot.target);

    // Subtle matte-black architectural ceiling track-spot fixture mounted at 26–28 ft
    const fixture = new THREE.Group();
    fixture.position.set(...pos);
    fixture.lookAt(...targetPos);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 14).rotateX(Math.PI / 2), fixtureMat);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.105, 14), lensMat);
    lens.position.z = 0.165;
    fixture.add(can, lens);
    group.add(fixture);

    // Suspension stem up to ceiling (y = 10.4m)
    const stemLen = Math.max(0.2, 10.4 - pos[1]);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, stemLen, 8), fixtureMat);
    stem.position.set(pos[0], pos[1] + stemLen / 2, pos[2]);
    group.add(stem);

    return spot;
  };

  // PRIMARY KEY LIGHT (~27.5 ft / 8.4m high — primary sculptural shadow-casting key)
  const keyLight = createHighCeilingSpot(
    [-3.8, 8.4, 4.6],
    [0, 0.95, 0],
    '#fff2dc',
    175,
    Math.PI / 6.2,
    0.58,
    true
  );

  // FOCUS LIGHT 1 (~27.2 ft / 8.3m): Rear-Arc Live Juicing Core & Stacked Valencia Oranges
  const focusJuicers = createHighCeilingSpot(
    [0.15, 8.3, 0.6],
    [0, 1.35, -1.15],
    '#fff4e2',
    115,
    Math.PI / 10.5,
    0.65,
    false
  );

  // FOCUS LIGHT 2 (~26.2 ft / 8.0m): Front Curved Counter, citraaha: Signage & Honey-Oak Deck
  const focusFront = createHighCeilingSpot(
    [1.4, 8.0, 3.9],
    [0, 0.72, 1.45],
    '#ffe8c4',
    115,
    Math.PI / 9.5,
    0.62,
    false
  );

  // FOCUS LIGHT 3 (~26.6 ft / 8.1m): Double-Sided Edge-Lit Woven Jute Icon Sculpture on Glass Shell
  const focusJute = createHighCeilingSpot(
    [-0.65, 8.1, 1.25],
    [0, 1.82, -1.65],
    '#ffe9c8',
    125,
    Math.PI / 10.5,
    0.62,
    false
  );

  // FOCUS LIGHT 4 (~26.9 ft / 8.2m): Rear Counter, Brushed Gold Rails & Grab-and-Go Bottles Rim
  const focusRim = createHighCeilingSpot(
    [3.8, 8.2, -3.1],
    [0.5, 1.15, -0.2],
    '#ffeed6',
    105,
    Math.PI / 8.8,
    0.68,
    false
  );

  scene.add(group);

  // Dulled exterior sky colors so the exterior backdrop frames without glaring or competing
  const dayTop = new THREE.Color('#27384d');
  const goldTop = new THREE.Color('#1d2740');
  const nightTop = new THREE.Color('#04070f');

  const dayHorizon = new THREE.Color('#5a6b7d');
  const goldHorizon = new THREE.Color('#8f5d3e');
  const nightHorizon = new THREE.Color('#0d1629');

  const dayGround = new THREE.Color('#343a42');
  const goldGround = new THREE.Color('#2d2520');
  const nightGround = new THREE.Color('#090d16');

  const dayHemiSky = new THREE.Color('#7b8fa6');
  const goldHemiSky = new THREE.Color('#6b7a96');
  const nightHemiSky = new THREE.Color('#1c2a42');

  const dayHemiGnd = new THREE.Color('#2a2420');
  const goldHemiGnd = new THREE.Color('#2b1e16');
  const nightHemiGnd = new THREE.Color('#140f0a');

  const dayKeyCol = new THREE.Color('#fff2dc');
  const goldKeyCol = new THREE.Color('#ffb86c');
  const nightKeyCol = new THREE.Color('#ffe0b0');

  let activeEnvMode: LightingMode = 'daylight';

  const setLightingState = (goldenFactor: number, nightFactor: number) => {
    const g = THREE.MathUtils.clamp(goldenFactor, 0, 1);
    const n = THREE.MathUtils.clamp(nightFactor, 0, 1);
    const warmBoost = Math.max(g * 0.65, n);

    skyUniforms.uTopColor.value.copy(dayTop).lerp(goldTop, g).lerp(nightTop, n);
    skyUniforms.uHorizonColor.value.copy(dayHorizon).lerp(goldHorizon, g).lerp(nightHorizon, n);
    skyUniforms.uGroundColor.value.copy(dayGround).lerp(goldGround, g).lerp(nightGround, n);

    hemiLight.color.copy(dayHemiSky).lerp(goldHemiSky, g).lerp(nightHemiSky, n);
    hemiLight.groundColor.copy(dayHemiGnd).lerp(goldHemiGnd, g).lerp(nightHemiGnd, n);
    hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(0.28, 0.22, g),
      0.13,
      n
    );

    // Key & 4 Focus Spotlights stay crisp & commanding across all 3 moods, shifting warmer in Golden/Evening
    keyLight.color.copy(dayKeyCol).lerp(goldKeyCol, g).lerp(nightKeyCol, n);
    keyLight.intensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(185, 200, g), 135, n);

    focusJuicers.intensity = THREE.MathUtils.lerp(120, 145, warmBoost);
    focusFront.intensity = THREE.MathUtils.lerp(115, 130, warmBoost);
    focusJute.intensity = THREE.MathUtils.lerp(130, 155, warmBoost);
    focusRim.intensity = THREE.MathUtils.lerp(110, 130, warmBoost);

    ceilingLightMat.emissiveIntensity = THREE.MathUtils.lerp(0.22, 0.45, warmBoost);
    ceilingLightMat.emissive.lerpColors(new THREE.Color('#788392'), new THREE.Color('#8a6b46'), warmBoost);
    beaconMat.emissiveIntensity = THREE.MathUtils.lerp(0.5, 3.2, warmBoost);

    const dayTarmac = new THREE.Color('#3c424a');
    const goldTarmac = new THREE.Color('#382f2b');
    const nightTarmac = new THREE.Color('#0f141e');
    tarmacMat.color.copy(dayTarmac).lerp(goldTarmac, g).lerp(nightTarmac, n);

    const desiredMode: LightingMode = n > 0.5 ? 'evening' : g > 0.5 ? 'golden' : 'daylight';
    if (desiredMode !== activeEnvMode) {
      activeEnvMode = desiredMode;
      scene.environment =
        desiredMode === 'evening'
          ? nightEnv
          : desiredMode === 'golden'
            ? goldenEnv
            : dayEnv;
    }

    mats.updateLightingMode(g, n);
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

  return { group, update, setLightingState };
}
