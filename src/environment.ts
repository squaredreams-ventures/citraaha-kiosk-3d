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

export interface AirportEnvironmentController {
  group: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  setNightFactor: (nightFactor: number) => void;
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

function createProceduralEnvMap(renderer: THREE.WebGLRenderer, night: boolean): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  const skyGeo = new THREE.SphereGeometry(28, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    color: night ? '#111a2e' : '#e8f1fa',
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Bright window panel light card (curtain wall reflection source)
  const windowCard = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 14),
    new THREE.MeshBasicMaterial({
      color: night ? '#1f3254' : '#ffffff',
      side: THREE.DoubleSide,
    })
  );
  windowCard.position.set(0, 6, -15);
  envScene.add(windowCard);

  // Warm overhead citrus ring reflection card
  const warmCard = new THREE.Mesh(
    new THREE.CircleGeometry(6, 24),
    new THREE.MeshBasicMaterial({
      color: night ? '#ffb652' : '#ffe3b3',
      side: THREE.DoubleSide,
    })
  );
  warmCard.rotation.x = Math.PI / 2;
  warmCard.position.set(0, 10, 0);
  envScene.add(warmCard);

  // Floor bounce card
  const floorCard = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshBasicMaterial({
      color: night ? '#262428' : '#d2d4d8',
      side: THREE.DoubleSide,
    })
  );
  floorCard.rotation.x = -Math.PI / 2;
  floorCard.position.y = -2;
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

  // Pre-bake Day & Evening PMREM environment maps for realistic reflections
  const dayEnv = createProceduralEnvMap(renderer, false);
  const nightEnv = createProceduralEnvMap(renderer, true);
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

  // Tall circular white-grey terminal structural columns inside the curtain wall
  const colGeo = new THREE.CylinderGeometry(0.36, 0.36, wallHeight, 24);
  const colMat = new THREE.MeshStandardMaterial({ color: '#e2e5e9', roughness: 0.55, metalness: 0.08 });
  for (const cx of [-15.6, -5.2, 5.2, 15.6]) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(cx, wallHeight / 2, wallZ + 1.15);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
  }

  // Far right concourse architectural wall & departure sign band
  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, wallHeight, 32),
    new THREE.MeshStandardMaterial({ color: '#dde0e5', roughness: 0.72 })
  );
  rightWall.position.set(24, wallHeight / 2, 2);
  group.add(rightWall);

  // 3. Vaulted / Ribbed High Airport Ceiling & Linear Recessed Light Bays
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), mats.ceilingPlaster);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = wallHeight;
  group.add(ceiling);

  const ceilingLightMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fff4df',
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  const beamGeo = new THREE.BoxGeometry(56, 0.42, 0.28);
  const stripGeo = new THREE.BoxGeometry(44, 0.06, 0.36);
  for (let bz = -10; bz <= 12; bz += 4.4) {
    const beam = new THREE.Mesh(beamGeo, mats.mullionSteel);
    beam.position.set(0, wallHeight - 0.22, bz);
    group.add(beam);

    const strip = new THREE.Mesh(stripGeo, ceilingLightMat);
    strip.position.set(0, wallHeight - 0.04, bz + 2.2);
    group.add(strip);
  }

  // 4. Exterior Tarmac Apron, Jetbridge & Parked Commercial Aircraft outside Curtain Wall
  const tarmacMat = new THREE.MeshStandardMaterial({ color: '#b7bcc3', roughness: 0.9, metalness: 0.02 });
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(130, 80), tarmacMat);
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(0, -0.05, -52);
  group.add(tarmac);

  // Yellow taxiway guidance stripes
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#dfb144', roughness: 0.7 });
  for (const sx of [-18, 8]) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 36), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(sx, -0.02, -32);
    group.add(stripe);
  }

  // Exterior runway/apron amber beacon lights (glow vividly in evening mode!)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#ffcf70',
    emissive: '#ffaa28',
    emissiveIntensity: 0.3,
  });
  for (let bx = -32; bx <= 32; bx += 8) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), beaconMat);
    b.position.set(bx, 0.16, -24);
    group.add(b);
  }

  // Distant terminal concourse & jetbridge
  const distantPier = new THREE.Mesh(
    new THREE.BoxGeometry(36, 7.5, 6),
    new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: 0.7 })
  );
  distantPier.position.set(16, 3.75, -36);
  group.add(distantPier);

  const jetbridge = new THREE.Mesh(
    new THREE.BoxGeometry(10, 2.4, 2.2),
    new THREE.MeshStandardMaterial({ color: '#d7dce2', roughness: 0.55 })
  );
  jetbridge.position.set(2, 4.1, -28);
  jetbridge.rotation.y = 0.28;
  group.add(jetbridge);

  // Two sleek commercial aircraft parked on the apron
  const planeWhite = new THREE.MeshStandardMaterial({ color: '#f3f5f8', roughness: 0.28, metalness: 0.22 });
  const planeTail = new THREE.MeshStandardMaterial({ color: '#39577d', roughness: 0.35, metalness: 0.2 });
  const planeDark = new THREE.MeshStandardMaterial({ color: '#4c5460', roughness: 0.45, metalness: 0.5 });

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

  // 6. Architectural Lighting Rig (Daylight Atrium <-> Warm Evening Terminal)
  const hemiLight = new THREE.HemisphereLight('#f2f7ff', '#dcd3c6', 1.35);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff8eb', 2.45);
  sunLight.position.set(-10, 14, -14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 42;
  const d = 11;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.025;
  group.add(sunLight);

  // Soft interior fill from concourse front side
  const fillLight = new THREE.DirectionalLight('#eef4ff', 0.95);
  fillLight.position.set(10, 9, 12);
  group.add(fillLight);

  // Warm ambient kiosk glow accent light
  const kioskWarmBounce = new THREE.PointLight('#ffaa44', 1.2, 16, 1.5);
  kioskWarmBounce.position.set(0, 1.2, 0);
  group.add(kioskWarmBounce);

  scene.add(group);

  // Color endpoints for smooth Day <-> Evening interpolation
  const dayTop = new THREE.Color('#a8cdec');
  const nightTop = new THREE.Color('#091124');
  const dayHorizon = new THREE.Color('#f3f6fa');
  const nightHorizon = new THREE.Color('#1d2a44');
  const dayGround = new THREE.Color('#cbd2da');
  const nightGround = new THREE.Color('#111826');

  const dayFog = new THREE.Color('#e6ebf0');
  const nightFog = new THREE.Color('#111722');

  const dayHemiSky = new THREE.Color('#f2f7ff');
  const nightHemiSky = new THREE.Color('#324668');
  const dayHemiGnd = new THREE.Color('#dcd3c6');
  const nightHemiGnd = new THREE.Color('#2d2219');

  const daySunCol = new THREE.Color('#fff7e8');
  const nightSunCol = new THREE.Color('#4a6ea8');

  let currentEnvIsNight = false;

  const setNightFactor = (nf: number) => {
    const t = THREE.MathUtils.clamp(nf, 0, 1);

    skyUniforms.uTopColor.value.lerpColors(dayTop, nightTop, t);
    skyUniforms.uHorizonColor.value.lerpColors(dayHorizon, nightHorizon, t);
    skyUniforms.uGroundColor.value.lerpColors(dayGround, nightGround, t);

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerpColors(dayFog, nightFog, t);
    }

    hemiLight.color.lerpColors(dayHemiSky, nightHemiSky, t);
    hemiLight.groundColor.lerpColors(dayHemiGnd, nightHemiGnd, t);
    hemiLight.intensity = THREE.MathUtils.lerp(1.35, 0.52, t);

    sunLight.color.lerpColors(daySunCol, nightSunCol, t);
    sunLight.intensity = THREE.MathUtils.lerp(2.45, 0.42, t);

    fillLight.intensity = THREE.MathUtils.lerp(0.95, 0.34, t);
    kioskWarmBounce.intensity = THREE.MathUtils.lerp(1.2, 3.6, t);

    ceilingLightMat.emissiveIntensity = THREE.MathUtils.lerp(0.75, 1.8, t);
    ceilingLightMat.emissive.lerpColors(new THREE.Color('#fff9ee'), new THREE.Color('#ffd394'), t);
    beaconMat.emissiveIntensity = THREE.MathUtils.lerp(0.2, 4.5, t);
    tarmacMat.color.lerpColors(new THREE.Color('#b7bcc3'), new THREE.Color('#1f2633'), t);

    const shouldBeNightEnv = t > 0.5;
    if (shouldBeNightEnv !== currentEnvIsNight) {
      currentEnvIsNight = shouldBeNightEnv;
      scene.environment = shouldBeNightEnv ? nightEnv : dayEnv;
    }

    mats.updateLightingMode(t);
  };

  const update = (dt: number, elapsed: number) => {
    for (const tr of travelers) {
      const span = tr.endX - tr.startX;
      tr.group.position.x += tr.direction * tr.speed * dt;
      if (tr.direction === 1 && tr.group.position.x > tr.endX) {
        tr.group.position.x = tr.startX;
      } else if (tr.direction === -1 && tr.group.position.x < tr.startX) {
        tr.group.position.x = tr.endX;
      }
      // Subtle calm walking stride bob
      tr.group.position.y = Math.abs(Math.sin(elapsed * 4.2 + tr.phase * 10)) * 0.025;
      void span;
    }
  };

  return { group, update, setNightFactor };
}
