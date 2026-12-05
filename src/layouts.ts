import * as THREE from 'three';
import { KioskMaterialPalette } from './materials';
import {
  createBaristaFigure,
  createBottleDisplay,
  createCitrusRingLight,
  createEspressoUnit,
  createGrabAndGoShelf,
  createJuteIconLogo,
  createMenuStand,
  createOrangeBasket,
  createOrangeJuicer,
  createPosTerminal,
  createPrepSink,
} from './equipment';

export type VariationId = 'circular' | 'linear' | 'wave' | 'corner';

export interface CameraView {
  position: [number, number, number];
  target: [number, number, number];
}

export interface HotspotSpec {
  id: 'juicing' | 'signage' | 'grab-and-go' | 'halo' | 'jute-emblem';
  title: string;
  subtitle: string;
  worldPos: [number, number, number];
  camera: CameraView;
  dimensions: string;
  materials: string[];
  description: string;
  metrics: { label: string; value: string }[];
}

export interface KioskVariationBuild {
  id: VariationId;
  name: string;
  shortLabel: string;
  footprintSpec: string;
  summary: string;
  group: THREE.Group;
  ringLights: THREE.PointLight[];
  cameras: {
    overview: CameraView;
    customer: CameraView;
    barista: CameraView;
  };
  hotspots: HotspotSpec[];
}

// Re-project world-space XZ UVs cleanly so oak planks stay uniform
function applyPlanarXZUVs(geo: THREE.BufferGeometry, scale = 0.34): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
  }
  uv.needsUpdate = true;
}

// Extrude a 2D shape in XZ plane starting at yBase upward
function extrudeXZ(
  shape: THREE.Shape,
  height: number,
  yBase: number,
  bevelSize = 0.02,
  bevelThickness = 0.016,
  curveSegments = 48
): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - bevelThickness * 2),
    bevelEnabled: bevelSize > 0,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yBase + bevelThickness, 0);
  geo.computeVertexNormals();
  return geo;
}

function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw, hd);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

// Build sweeping organic brushed-gold tubular frame + exact curved tempered glass shell
function createSweepingGlassEnclosure(
  points2D: THREE.Vector2[],
  heightFn: (t: number) => number,
  baseY: number,
  mats: KioskMaterialPalette,
  stanchionCount = 7
): THREE.Group {
  const g = new THREE.Group();
  const n = points2D.length;
  if (n < 3) return g;

  const topPts: THREE.Vector3[] = [];
  const botPts: THREE.Vector3[] = [];
  const botY = baseY + 0.028;

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = points2D[i];
    const h = heightFn(t);
    botPts.push(new THREE.Vector3(p.x, botY, p.y));
    topPts.push(new THREE.Vector3(p.x, baseY + h, p.y));
  }

  const topCurve = new THREE.CatmullRomCurve3(topPts);
  const topRail = new THREE.Mesh(
    new THREE.TubeGeometry(topCurve, Math.max(48, n * 2), 0.02, 12, false),
    mats.brushedGold
  );
  topRail.castShadow = true;
  g.add(topRail);

  const botCurve = new THREE.CatmullRomCurve3(botPts);
  const botRail = new THREE.Mesh(
    new THREE.TubeGeometry(botCurve, Math.max(48, n * 2), 0.018, 12, false),
    mats.brushedGold
  );
  botRail.castShadow = true;
  g.add(botRail);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const samples = Math.max(48, n * 2);

  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const bp = botCurve.getPoint(u);
    const tp = topCurve.getPoint(u);

    positions.push(bp.x, bp.y + 0.012, bp.z);
    uvs.push(u, 0);

    positions.push(tp.x, tp.y - 0.012, tp.z);
    uvs.push(u, 1);

    if (i < samples) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  glassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  glassGeo.setIndex(indices);
  glassGeo.computeVertexNormals();

  const glassMesh = new THREE.Mesh(glassGeo, mats.temperedGlass);
  glassMesh.renderOrder = 2;
  g.add(glassMesh);

  for (let s = 0; s < stanchionCount; s++) {
    const u = stanchionCount === 1 ? 0.5 : s / (stanchionCount - 1);
    const bp = botCurve.getPoint(u);
    const tp = topCurve.getPoint(u);
    const postH = tp.y - baseY;
    const isEnd = s === 0 || s === stanchionCount - 1;
    const rad = isEnd ? 0.019 : 0.012;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, postH, 12), mats.brushedGold);
    post.position.set(bp.x, baseY + postH / 2, bp.z);
    post.castShadow = true;
    g.add(post);

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.016, 14), mats.brushedGold);
    flange.position.set(bp.x, baseY + 0.008, bp.z);
    g.add(flange);

    if (isEnd) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), mats.brushedGold);
      cap.position.copy(tp);
      g.add(cap);
    }
  }

  return g;
}

function createCurvedBacklitSign(
  radius: number,
  arcAngle: number,
  height: number,
  centerAngle: number,
  yCenter: number,
  mats: KioskMaterialPalette
): THREE.Group {
  const g = new THREE.Group();
  const frameGeo = new THREE.CylinderGeometry(
    radius + 0.01,
    radius + 0.01,
    height + 0.04,
    36,
    1,
    true,
    centerAngle - arcAngle / 2 - 0.02,
    arcAngle + 0.04
  );
  const frame = new THREE.Mesh(frameGeo, mats.brushedGold);
  frame.position.y = yCenter;
  g.add(frame);

  const signGeo = new THREE.CylinderGeometry(
    radius + 0.015,
    radius + 0.015,
    height,
    36,
    1,
    true,
    centerAngle - arcAngle / 2,
    arcAngle
  );
  const sign = new THREE.Mesh(signGeo, mats.signPanel);
  sign.position.y = yCenter;
  g.add(sign);
  return g;
}

function createFlatBacklitSign(
  width: number,
  height: number,
  mats: KioskMaterialPalette
): THREE.Group {
  const g = new THREE.Group();
  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, height + 0.04, 0.026), mats.brushedGold);
  g.add(trim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.signPanel);
  face.position.z = 0.015;
  g.add(face);
  return g;
}

function createUnderCounterFridge(width: number, height: number, depth: number, mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mats.stainlessSteel);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.01, height - 0.06, 0.01), mats.darkStainless);
  seam.position.set(0, height / 2, depth / 2 + 0.004);
  g.add(seam);

  for (const sx of [-0.06, 0.06]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, height * 0.42, 10), mats.chrome);
    handle.position.set(sx, height * 0.58, depth / 2 + 0.022);
    g.add(handle);
  }
  return g;
}

// Ground contact AO beneath oak platform + warm under-counter LED glow pool onto oak deck
function addGroundContactAndGlow(
  g: THREE.Group,
  aoWidth: number,
  aoDepth: number,
  glowWidth: number,
  glowDepth: number,
  platformH: number,
  mats: KioskMaterialPalette
): void {
  const aoPlane = new THREE.Mesh(new THREE.PlaneGeometry(aoWidth, aoDepth), mats.floorContactAODecal);
  aoPlane.rotation.x = -Math.PI / 2;
  aoPlane.position.y = 0.004;
  aoPlane.renderOrder = 1;
  g.add(aoPlane);

  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(glowWidth, glowDepth), mats.floorGlowDecal);
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.y = platformH + 0.006;
  glowPlane.renderOrder = 1;
  g.add(glowPlane);
}

// ============================================================================
// VARIATION 1: 360° CIRCULAR ISLAND POD — EXACT 10.0 m² (Ø 3.57m) SPACE PLAN
// ============================================================================
// Total Leased Footprint: Ø 3.57m (R = 1.785m) => π * 1.785² = 10.01 m² (107.7 sq ft)
// Counter Outer: Ø 3.12m (R = 1.56m) | Counter Depth: 0.54m | Clear Staff Core: Ø 2.04m (3.27 m²)
function buildCircularPod(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.075;
  const counterH = 1.02;
  const platR = 1.785; // Exact 10.0 m² circular leased area!
  const outerR = 1.56;
  const innerR = 1.02; // Ø 2.04m comfortable standing/turning circle for 2 baristas!

  addGroundContactAndGlow(g, 4.35, 4.35, 3.62, 3.62, platformH, mats);

  // 1. Circular Warm Natural Oak Wood Floor Platform (Exact 10.0 m² / Ø 3.57m)
  const platShape = new THREE.Shape();
  platShape.absarc(0, 0, platR, 0, Math.PI * 2, false);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.035, 0.018, 72);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  const platTrim = new THREE.Mesh(
    new THREE.TorusGeometry(platR, 0.01, 10, 72).rotateX(Math.PI / 2),
    mats.brushedGold
  );
  platTrim.position.y = 0.018;
  g.add(platTrim);

  // 2. 360° Continuous Circular Matte-White Counter (Ø 3.12m, 0.54m ergonomic bar depth)
  const kick = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR - 0.055, outerR - 0.055, 0.095, 72),
    mats.toeKick
  );
  kick.position.y = platformH + 0.048;
  kick.castShadow = true;
  kick.receiveShadow = true;
  g.add(kick);

  const botLed = new THREE.Mesh(
    new THREE.TorusGeometry(outerR - 0.032, 0.012, 10, 72).rotateX(Math.PI / 2),
    mats.ledCove
  );
  botLed.position.y = platformH + 0.09;
  g.add(botLed);

  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path();
  ringHole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);

  const counterBody = new THREE.Mesh(
    extrudeXZ(ringShape, counterH - 0.12, platformH + 0.09, 0.018, 0.016, 72),
    mats.matteWhiteCounter
  );
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  g.add(counterBody);

  const outerWallSeam = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR + 0.002, outerR + 0.002, counterH - 0.16, 72, 1, true),
    mats.matteWhiteCounter
  );
  outerWallSeam.position.y = platformH + 0.09 + (counterH - 0.14) / 2;
  g.add(outerWallSeam);

  const underLipLed = new THREE.Mesh(
    new THREE.TorusGeometry(outerR + 0.008, 0.01, 10, 72).rotateX(Math.PI / 2),
    mats.ledCove
  );
  underLipLed.position.y = platformH + counterH - 0.036;
  g.add(underLipLed);

  const topShape = new THREE.Shape();
  topShape.absarc(0, 0, outerR + 0.045, 0, Math.PI * 2, false);
  const topHole = new THREE.Path();
  topHole.absarc(0, 0, innerR - 0.015, 0, Math.PI * 2, true);
  topShape.holes.push(topHole);
  const counterTopMesh = new THREE.Mesh(
    extrudeXZ(topShape, 0.05, platformH + counterH - 0.03, 0.018, 0.014, 72),
    mats.counterTop
  );
  counterTopMesh.castShadow = true;
  counterTopMesh.receiveShadow = true;
  g.add(counterTopMesh);

  // Recessed brushed stainless worktop insert along the rear juicing/wet prep arc
  const prepArc = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR - 0.04, outerR - 0.04, 0.012, 32, 1, false, Math.PI * 0.65, Math.PI * 0.7),
    mats.stainlessSteel
  );
  prepArc.position.y = platformH + counterH + 0.016;
  g.add(prepArc);

  const topY = platformH + counterH + 0.02;

  // 3. Opposite-Facing Curved Recessed Backlit "citraaha:" Sign Panels
  const frontSign = createCurvedBacklitSign(outerR, 1.02, 0.58, 0, platformH + 0.53, mats);
  const rearSign = createCurvedBacklitSign(outerR, 1.02, 0.58, Math.PI, platformH + 0.53, mats);
  g.add(frontSign, rearSign);

  // 4. Sweeping Continuous Circular Tempered Glass Shell (R = 1.67m, neatly inside Ø 3.57m platform!)
  const buildArcPts = (startAng: number, endAng: number, r: number, segs = 64) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = THREE.MathUtils.lerp(startAng, endAng, i / segs);
      pts.push(new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r));
    }
    return pts;
  };

  // Continuous 225° curved glass shell sweeping from front-left around rear to front-right
  const shellPts = buildArcPts(-Math.PI * 0.38, -Math.PI * 1.62, 1.67, 64);
  const circularGlassShell = createSweepingGlassEnclosure(
    shellPts,
    (t) => {
      const riseLeft = THREE.MathUtils.smoothstep(t, 0.02, 0.22);
      const dropRight = 1 - THREE.MathUtils.smoothstep(t, 0.78, 0.98);
      return 1.04 + 1.56 * riseLeft * dropRight; // rises smoothly to 2.60m header height
    },
    platformH,
    mats,
    7
  );
  g.add(circularGlassShell);

  // Monumental Double-Sided Edge-Lit Woven Natural Jute "citraaha:" Icon Logo centered on curved glass shell
  const juteEmblem = createJuteIconLogo(mats, 1.28, 1.66);
  juteEmblem.position.set(0, platformH + 1.78, -1.66);
  g.add(juteEmblem);

  // 5. Space-Planned Integrated 10.0 m² Equipment Layout (All Perimeter-Mounted for Ø 2.04m Clear Staff Core!)
  // Rear-Center Live Pressing Theater (2 Commercial Automatic Orange Juicers framed under Jute Icon!)
  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.34, topY, -1.22);
  juicer1.rotation.y = 0.24;
  juicer1.scale.setScalar(0.92);
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.34, topY, -1.22);
  juicer2.rotation.y = -0.24;
  juicer2.scale.setScalar(0.92);
  g.add(juicer2);

  // Left-Side Wet Prep Sink + Chrome Gooseneck Faucet (integrated into left counter arc)
  const sink = createPrepSink(mats);
  sink.position.set(-1.26, topY - 0.005, -0.28);
  sink.rotation.y = Math.PI / 2 - 0.2;
  sink.scale.setScalar(0.88);
  g.add(sink);

  // Right-Side Wellness Infusion / Auxiliary Espresso Unit
  const espresso = createEspressoUnit(mats);
  espresso.position.set(1.24, topY, -0.34);
  espresso.rotation.y = -Math.PI / 2 + 0.28;
  espresso.scale.setScalar(0.88);
  g.add(espresso);

  // Under-Counter Stainless Cold-Chain Chillers tucked cleanly beneath rear & side counter ring
  for (const ang of [Math.PI, Math.PI * 0.62, -Math.PI * 0.62]) {
    const fridge = createUnderCounterFridge(0.68, 0.82, 0.36, mats);
    const fr = innerR + 0.14;
    fridge.position.set(Math.sin(ang) * fr, platformH, Math.cos(ang) * fr);
    fridge.rotation.y = ang + Math.PI;
    g.add(fridge);
  }

  // Two Baristas standing comfortably inside the Ø 2.04m (3.27 m²) clear circular workspace
  const barista1 = createBaristaFigure(mats, 'juicing');
  barista1.position.set(-0.42, platformH, -0.38);
  barista1.rotation.y = Math.PI - 0.25;
  g.add(barista1);

  const barista2 = createBaristaFigure(mats, 'serving');
  barista2.position.set(0.45, platformH, 0.42);
  barista2.rotation.y = 0.48;
  g.add(barista2);

  // Front Ordering Arc: POS Touchscreen, Oak Menu Stand, Chilled Bottle Bar & Orange Basket
  const pos = createPosTerminal(mats);
  pos.position.set(0.56, topY, 1.15);
  pos.rotation.y = 0.44;
  pos.scale.setScalar(0.92);
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(0.08, topY, 1.28);
  menu.rotation.y = 0.06;
  menu.scale.setScalar(0.92);
  g.add(menu);

  const bottlesFront = createBottleDisplay(mats, 5, 2, 0.082);
  bottlesFront.position.set(1.02, topY, 0.78);
  bottlesFront.rotation.y = 0.92;
  g.add(bottlesFront);

  const bottlesLeft = createBottleDisplay(mats, 4, 2, 0.082);
  bottlesLeft.position.set(-1.02, topY, 0.76);
  bottlesLeft.rotation.y = -0.92;
  g.add(bottlesLeft);

  const basket1 = createOrangeBasket(mats, 0.19);
  basket1.position.set(-0.48, topY, 1.18);
  g.add(basket1);

  // 6. Scaled Overhead Glowing Citrus-Slice Pendant Ring Light (Ø 2.84m matching Ø 3.57m pod)
  const halo = createCitrusRingLight(mats, {
    outerRadius: 1.42,
    innerRadius: 0.8,
    heightY: 3.16,
    rodCount: 6,
    lightIntensity: 4.5,
  });
  g.add(halo.group);

  return {
    id: 'circular',
    name: '360° Circular Island Pod (10 m²)',
    shortLabel: '01 · Circular Pod',
    footprintSpec: '10.0 m² Exact · Ø 3.57m Platform · Ø 2.04m Staff Core',
    summary:
      'Precision 10.0 m² (107.6 sq ft) circular island pod engineered with perimeter-integrated dual juicers, wet sink, 3 under-counter chillers, and a generous Ø 2.04m open interior for 2 baristas.',
    group: g,
    ringLights: [halo.light],
    cameras: {
      overview: { position: [3.85, 2.55, 4.45], target: [0, 1.22, 0] },
      customer: { position: [0.95, 1.56, 3.65], target: [0.05, 1.12, 0.05] },
      barista: { position: [0.1, 4.75, 1.75], target: [0, 1.0, 0] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Rear-Arc Live Juicing Station',
        subtitle: 'Dual Commercial Presses on 0.54m Deck',
        worldPos: [0, 1.98, -1.2],
        camera: { position: [0.85, 2.05, 1.65], target: [0, 1.45, -1.18] },
        dimensions: 'Dual 40 Oranges/Min Units · Perimeter Mounted',
        materials: ['304 Brushed Stainless Deck', 'Clear Acrylic Shields', 'Valencia Oranges'],
        description:
          'Mounted directly along the rear counter arc instead of a bulky center island—preserving a spacious Ø 2.04m (3.27 m²) clear staff turning zone while keeping live pressing visible from every angle.',
        metrics: [
          { label: 'Clear Staff Core', value: 'Ø 2.04m (3.27 m²)' },
          { label: 'Cold Storage', value: '3 Under-Counter Chillers' },
        ],
      },
      {
        id: 'signage',
        title: 'Backlit citraaha: Signage',
        subtitle: 'Dual-Sided Curved Fascia (Ø 3.12m)',
        worldPos: [0, 0.62, 1.62],
        camera: { position: [0.75, 1.18, 3.4], target: [0, 0.68, 1.45] },
        dimensions: '1.59m Curved Arc × 0.58m · Dual Opposite Faces',
        materials: ['Matte White Corian', 'Brushed Bronze Lettering', '3000K Halo LED'],
        description:
          'Curved recessed niches integrated cleanly into the Ø 3.12m circular counter facade, maximizing brand impact within a compact 10.0 m² airport concession lease.',
        metrics: [
          { label: 'Leased Footprint', value: '10.0 m² (Ø 3.57m)' },
          { label: 'Counter Depth', value: '540 mm Ergonomic' },
        ],
      },
      {
        id: 'grab-and-go',
        title: 'Express Ordering & Bottle Bar',
        subtitle: 'POS, Menu Stand & Chilled 250ml Bottles',
        worldPos: [0.88, 1.32, 1.02],
        camera: { position: [2.4, 1.72, 2.45], target: [0.68, 1.15, 0.96] },
        dimensions: 'Dual Bottle Runs + Express POS Checkout',
        materials: ['250ml Glass Bottles', 'Touchscreen POS', 'Warm Oak Menu Stand'],
        description:
          'Compact customer service arc pairing touchscreen POS checkout with chilled JustPure (₹249), ZingShield (₹269), and OasisMint (₹259) bottles for fast gate transitions.',
        metrics: [
          { label: 'Counter Perimeter', value: '9.8m Customer Edge' },
          { label: 'Target Daily', value: '115+ Cups / Day' },
        ],
      },
      {
        id: 'halo',
        title: 'Citrus Halo Ring Light',
        subtitle: 'Proportioned Overhead Beacon',
        worldPos: [0, 3.22, 1.2],
        camera: { position: [3.15, 3.25, 3.65], target: [0, 2.85, 0] },
        dimensions: 'Ø 2.84m Outer · Ø 1.60m Inner · 6 Gold Rods',
        materials: ['Brushed Brass Rim', '12-Segment Amber Diffuser', '2800K LED Array'],
        description:
          'Scaled precisely to 80% of the 10 m² platform diameter so it frames the circular pod cleanly without encroaching beyond the leased air-rights boundary.',
        metrics: [
          { label: 'Air-Rights Fit', value: 'Inside Ø 3.57m Lease' },
          { label: 'Elevation', value: '3.16m AFFL' },
        ],
      },
      {
        id: 'jute-emblem',
        title: 'Double-Sided Edge-Lit Jute Icon',
        subtitle: 'Symmetrical Inside & Outside Glass Centerpiece',
        worldPos: [0, 1.88, -1.65],
        camera: { position: [1.1, 1.98, 1.55], target: [0, 1.78, -1.65] },
        dimensions: '1.28m Tall · Double-Sided Sandwich + 46mm LED Core',
        materials: ['Natural Woven Jute (Both Sides)', '3000K Edge-Lit Core', 'Curved Tempered Glass'],
        description:
          'Identical woven natural jute citraaha: icon reliefs mounted symmetrically on both interior and exterior faces of the Ø 3.34m curved glass shell, with warm 3000K internal edge lighting.',
        metrics: [
          { label: 'Construction', value: 'Symmetrical Dual-Face' },
          { label: 'Edge Glow', value: 'Internal 3000K Halo' },
        ],
      },
    ],
  };
}

// ============================================================================
// VARIATION 2: LINEAR / INLINE CONCOURSE — EXACT 10.0 m² (4.70m × 2.25m)
// ============================================================================
// Area: 4.70m × 2.25m rounded pill (r = 0.85m) => 10.575 - 0.62 = 9.96 m² (~10.0 m²)
function buildLinearConcourse(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.075;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 5.5, 3.1, 4.7, 2.35, platformH, mats);

  // 1. Exact 10.0 m² Elongated Pill Warm Oak Platform (4.70m × 2.25m, r = 0.85m)
  const platShape = createRoundedRectShape(4.7, 2.25, 0.85);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.032, 0.016, 48);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // 2. Sleek Pill Counter (4.26m × 1.84m outer | 0.44m counter walls | 0.96m clear staff aisle!)
  const outerShape = createRoundedRectShape(4.26, 1.84, 0.72);
  const innerHole = createRoundedRectShape(3.38, 0.96, 0.38);
  outerShape.holes.push(innerHole);

  const kickShape = createRoundedRectShape(4.16, 1.74, 0.68);
  const kickMesh = new THREE.Mesh(extrudeXZ(kickShape, 0.095, platformH, 0.01, 0.01, 36), mats.toeKick);
  kickMesh.castShadow = true;
  g.add(kickMesh);

  const bodyMesh = new THREE.Mesh(
    extrudeXZ(outerShape, counterH - 0.12, platformH + 0.09, 0.018, 0.016, 48),
    mats.matteWhiteCounter
  );
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);

  for (const sz of [0.928, -0.928]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.016, 0.016), mats.ledCove);
    led.position.set(0, platformH + counterH - 0.032, sz);
    g.add(led);
  }

  const topOuter = createRoundedRectShape(4.34, 1.92, 0.75);
  const topHole = createRoundedRectShape(3.34, 0.92, 0.36);
  topOuter.holes.push(topHole);
  const topMesh = new THREE.Mesh(
    extrudeXZ(topOuter, 0.05, platformH + counterH - 0.03, 0.018, 0.014, 48),
    mats.counterTop
  );
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  g.add(topMesh);

  const topY = platformH + counterH + 0.02;

  // Front & Rear recessed backlit citraaha: sign panels
  const signFront = createFlatBacklitSign(1.68, 0.56, mats);
  signFront.position.set(0, platformH + 0.52, 0.93);
  g.add(signFront);

  const signRear = createFlatBacklitSign(1.68, 0.56, mats);
  signRear.position.set(0, platformH + 0.52, -0.93);
  signRear.rotation.y = Math.PI;
  g.add(signRear);

  // 3. Sweeping Curved Rear Glass Shell & Gold Framing (hugging inside 4.70m × 2.25m lease)
  const rearPts: THREE.Vector2[] = [];
  const segs = 44;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    if (t < 0.22) {
      const a = THREE.MathUtils.lerp(0.25, Math.PI * 0.5, t / 0.22);
      rearPts.push(new THREE.Vector2(-1.42 - Math.cos(a) * 0.85, -0.15 - Math.sin(a) * 0.9));
    } else if (t <= 0.78) {
      const u = (t - 0.22) / 0.56;
      rearPts.push(new THREE.Vector2(THREE.MathUtils.lerp(-1.42, 1.42, u), -1.05));
    } else {
      const a = THREE.MathUtils.lerp(Math.PI * 0.5, 0.25, (t - 0.78) / 0.22);
      rearPts.push(new THREE.Vector2(1.42 + Math.cos(a) * 0.85, -0.15 - Math.sin(a) * 0.9));
    }
  }
  const rearScreen = createSweepingGlassEnclosure(
    rearPts,
    (t) => {
      const edge = Math.min(t / 0.22, (1 - t) / 0.22, 1);
      const smooth = edge * edge * (3 - 2 * edge);
      return 1.04 + 1.48 * smooth;
    },
    platformH,
    mats,
    7
  );
  g.add(rearScreen);

  // Double-sided edge-lit Jute citraaha: icon sculpture centered on rear glass wall
  const linearJuteEmblem = createJuteIconLogo(mats, 1.24, 0);
  linearJuteEmblem.position.set(0, platformH + 1.72, -1.04);
  g.add(linearJuteEmblem);

  // 4. Compact 10.0 m² Linear Equipment Line (0.96m clear aisle for 2 staff)
  const grabShelf = createGrabAndGoShelf(mats, 1.08);
  grabShelf.position.set(-1.18, topY, 0.66);
  grabShelf.scale.setScalar(0.92);
  g.add(grabShelf);

  const leftBasket = createOrangeBasket(mats, 0.18);
  leftBasket.position.set(-1.82, topY, 0.04);
  g.add(leftBasket);

  const fridge1 = createUnderCounterFridge(0.86, 0.82, 0.38, mats);
  fridge1.position.set(-0.65, platformH, -0.66);
  g.add(fridge1);

  const fridge2 = createUnderCounterFridge(0.86, 0.82, 0.38, mats);
  fridge2.position.set(0.65, platformH, -0.66);
  g.add(fridge2);

  // Dual Juicers + Sink + Espresso mounted along rear linear bench
  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.32, topY, -0.7);
  juicer1.scale.setScalar(0.9);
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.32, topY, -0.7);
  juicer2.scale.setScalar(0.9);
  g.add(juicer2);

  const sink = createPrepSink(mats);
  sink.position.set(-1.08, topY - 0.005, -0.68);
  sink.scale.setScalar(0.84);
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(1.04, topY, -0.68);
  espresso.scale.setScalar(0.86);
  g.add(espresso);

  const b1 = createBaristaFigure(mats, 'juicing');
  b1.position.set(-0.32, platformH, -0.02);
  b1.rotation.y = Math.PI;
  g.add(b1);

  const b2 = createBaristaFigure(mats, 'serving');
  b2.position.set(0.92, platformH, 0.02);
  g.add(b2);

  const pos = createPosTerminal(mats);
  pos.position.set(1.12, topY, 0.68);
  pos.scale.setScalar(0.9);
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(0.58, topY, 0.72);
  menu.scale.setScalar(0.9);
  g.add(menu);

  const rightBottles = createBottleDisplay(mats, 4, 2, 0.082);
  rightBottles.position.set(1.66, topY, 0.52);
  rightBottles.rotation.y = 0.25;
  g.add(rightBottles);

  const frontBasket = createOrangeBasket(mats, 0.18);
  frontBasket.position.set(0.02, topY, 0.72);
  g.add(frontBasket);

  // 5. Twin Aligned Overhead Citrus Halo Ring Lights scaled inside 4.70m span
  const haloLeft = createCitrusRingLight(mats, {
    outerRadius: 0.98,
    innerRadius: 0.56,
    heightY: 3.12,
    rodCount: 5,
    lightIntensity: 3.6,
  });
  haloLeft.group.position.x = -1.06;
  g.add(haloLeft.group);

  const haloRight = createCitrusRingLight(mats, {
    outerRadius: 0.98,
    innerRadius: 0.56,
    heightY: 3.12,
    rodCount: 5,
    lightIntensity: 3.6,
  });
  haloRight.group.position.x = 1.06;
  g.add(haloRight.group);

  return {
    id: 'linear',
    name: 'Linear Inline Concourse (10 m²)',
    shortLabel: '02 · Linear Concourse',
    footprintSpec: '10.0 m² Exact · 4.70m × 2.25m Pill · 0.96m Staff Aisle',
    summary:
      'High-throughput 10.0 m² inline concourse pill counter with a 0.96m clear galley aisle, left Grab & Go shelf, central dual-juicer press bar, and right-end POS checkout.',
    group: g,
    ringLights: [haloLeft.light, haloRight.light],
    cameras: {
      overview: { position: [4.35, 2.7, 4.95], target: [0, 1.22, 0] },
      customer: { position: [0.65, 1.56, 3.85], target: [0, 1.12, 0.1] },
      barista: { position: [0, 4.95, 1.9], target: [0, 1.0, 0] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Central Press Galley',
        subtitle: 'Dual Juicers + Sink + Cold Chillers',
        worldPos: [0, 1.92, -0.7],
        camera: { position: [0.95, 2.0, 2.05], target: [0, 1.32, -0.62] },
        dimensions: '0.96m Clear Staff Aisle · 2.6m Rear Prep Line',
        materials: ['304 Brushed Stainless', 'Commercial Citrus Presses', 'Under-Counter Chillers'],
        description:
          'Galley-style 10 m² linear core separating customer ordering from rear juicing and rinsing with a code-compliant 0.96m clear corridor for 2 staff.',
        metrics: [
          { label: 'Leased Footprint', value: '9.96 m² (4.70×2.25m)' },
          { label: 'Staff Aisle', value: '960 mm Clear Galley' },
        ],
      },
      {
        id: 'signage',
        title: 'Dual-Axis Backlit Signage',
        subtitle: 'Front & Rear Concourse Fascia',
        worldPos: [0, 0.62, 0.98],
        camera: { position: [0.55, 1.18, 3.3], target: [0, 0.66, 0.88] },
        dimensions: '1.68m × 0.56m · Dual Concourse Faces',
        materials: ['Matte White Corian', 'Brushed Bronze Lettering', 'Warm Halo Backlight'],
        description:
          'Long-span backlit citraaha: brand panels on both sides of the pill counter draw departing passengers from either direction of the walkway.',
        metrics: [
          { label: 'Sign Width', value: '1.68m Concourse Face' },
          { label: 'Accent Light', value: 'Under-Lip Warm Cove' },
        ],
      },
      {
        id: 'grab-and-go',
        title: '3-Tier Grab & Go Bottle Bar',
        subtitle: 'Approach-End Chilled Display',
        worldPos: [-1.18, 1.56, 0.76],
        camera: { position: [-2.55, 1.85, 2.55], target: [-1.14, 1.32, 0.6] },
        dimensions: '1.08m × 0.66m · 3 Illuminated Glass Tiers',
        materials: ['Tempered Glass Shelves', 'Brushed Gold Stanchions', '2700K Shelf LEDs'],
        description:
          'Compact 3-tier chilled display positioned at the concourse entry end so rushed travelers grab chilled JustPure, ZingShield, or OasisMint bottles on the way to POS.',
        metrics: [
          { label: 'Bottle Capacity', value: '60+ Chilled SKUs' },
          { label: 'Queue Flow', value: 'Grab Left → Pay Right' },
        ],
      },
      {
        id: 'halo',
        title: 'Twin Citrus Halo Ring Lights',
        subtitle: 'Synchronized Concourse Pendants',
        worldPos: [1.06, 3.18, 0.55],
        camera: { position: [3.4, 3.3, 3.9], target: [0.2, 2.85, 0] },
        dimensions: '2 × Ø 1.96m Rings · 2.12m Center Spacing',
        materials: ['Brushed Brass Rim', '12-Segment Citrus Diffuser', '10 Gold Suspension Rods'],
        description:
          'Twin glowing citrus-slice rings aligned strictly within the 4.70m leased footprint overhead, anchoring the concourse bar visually.',
        metrics: [
          { label: 'Light Array', value: 'Twin Ø 1.96m Rings' },
          { label: 'Elevation', value: '3.12m AFFL' },
        ],
      },
    ],
  };
}

// ============================================================================
// VARIATION 3: SCULPTURAL WAVE / ASYMMETRIC — EXACT 10.0 m² (4.45m × 2.65m)
// ============================================================================
function createWaveClosedPoints(scaleX: number, scaleZ: number, segs = 72): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = Math.cos(a) * scaleX + Math.sin(a * 2) * (scaleX * 0.13);
    const z = Math.sin(a) * scaleZ + Math.sin(a * 2) * (scaleZ * 0.22) + Math.cos(a * 3) * (scaleZ * 0.07);
    pts.push(new THREE.Vector2(x, z));
  }
  return pts;
}

function shapeFromPoints(pts: THREE.Vector2[]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0].x, -pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i].x, -pts[i].y);
  }
  s.closePath();
  return s;
}

function pathFromPoints(pts: THREE.Vector2[]): THREE.Path {
  const p = new THREE.Path();
  p.moveTo(pts[0].x, -pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    p.lineTo(pts[i].x, -pts[i].y);
  }
  p.closePath();
  return p;
}

function buildSculpturalWave(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.075;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 5.4, 3.6, 4.5, 2.85, platformH, mats);

  // 1. Exact 10.0 m² Contoured S-Curve Oak Platform (~4.45m × 2.65m organic area ≈ 10.0 m²)
  const platPts = createWaveClosedPoints(2.24, 1.38, 84);
  const platShape = shapeFromPoints(platPts);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.032, 0.016, 24);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // 2. Flowing Matte-White S-Curve Counter + Stepped Lower Pickup Lobe
  const outerPts = createWaveClosedPoints(1.88, 1.08, 84);
  const innerPts = createWaveClosedPoints(1.38, 0.62, 84).reverse();

  const kickShape = shapeFromPoints(createWaveClosedPoints(1.82, 1.02, 72));
  const kick = new THREE.Mesh(extrudeXZ(kickShape, 0.095, platformH, 0.01, 0.01, 20), mats.toeKick);
  kick.castShadow = true;
  g.add(kick);

  const counterShape = shapeFromPoints(outerPts);
  counterShape.holes.push(pathFromPoints(innerPts));
  const body = new THREE.Mesh(
    extrudeXZ(counterShape, counterH - 0.12, platformH + 0.09, 0.018, 0.016, 24),
    mats.matteWhiteCounter
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const ledCurvePts = outerPts.map((p) => new THREE.Vector3(p.x * 1.006, platformH + counterH - 0.03, p.y * 1.006));
  const ledWave = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledCurvePts, true), 96, 0.01, 8, true),
    mats.ledCove
  );
  g.add(ledWave);

  const topOuter = shapeFromPoints(createWaveClosedPoints(1.93, 1.12, 84));
  topOuter.holes.push(pathFromPoints(createWaveClosedPoints(1.34, 0.58, 84).reverse()));
  const topCap = new THREE.Mesh(
    extrudeXZ(topOuter, 0.05, platformH + counterH - 0.03, 0.018, 0.014, 24),
    mats.counterTop
  );
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  g.add(topCap);

  // Compact lower pickup lobe (0.86m high) nested cleanly inside the 10 m² oak curve
  const pickupLobe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.86, 32),
    mats.matteWhiteCounter
  );
  pickupLobe.scale.set(1.3, 1, 0.72);
  pickupLobe.position.set(1.32, platformH + 0.43, 0.78);
  pickupLobe.rotation.y = -0.28;
  pickupLobe.castShadow = true;
  g.add(pickupLobe);

  const pickupTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 0.036, 32),
    mats.counterTop
  );
  pickupTop.scale.set(1.3, 1, 0.72);
  pickupTop.position.set(1.32, platformH + 0.87, 0.78);
  pickupTop.rotation.y = -0.28;
  g.add(pickupTop);

  const topY = platformH + counterH + 0.02;

  const waveSign = createCurvedBacklitSign(1.88, 0.78, 0.56, -0.14, platformH + 0.52, mats);
  waveSign.position.set(-0.18, 0, -0.62);
  g.add(waveSign);

  // 3. Undulating Rear Glass Shell + Double-Sided Edge-Lit Jute Icon
  const railPts: THREE.Vector2[] = [];
  const waveSegs = 52;
  for (let i = 0; i <= waveSegs; i++) {
    const a = THREE.MathUtils.lerp(-Math.PI * 0.96, Math.PI * 0.14, i / waveSegs);
    const rx = 2.08;
    const rz = 1.28;
    const x = Math.cos(a) * rx + Math.sin(a * 2) * (rx * 0.13);
    const z = Math.sin(a) * rz + Math.sin(a * 2) * (rz * 0.22) + Math.cos(a * 3) * (rz * 0.07);
    railPts.push(new THREE.Vector2(x, z));
  }
  const waveScreen = createSweepingGlassEnclosure(
    railPts,
    (t) => {
      const env = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
      const waveUndul = 0.22 * Math.sin(t * Math.PI * 3 - 0.4);
      return 1.04 + Math.max(0, (1.36 + waveUndul) * Math.pow(env, 0.65));
    },
    platformH,
    mats,
    7
  );
  g.add(waveScreen);

  const waveJuteEmblem = createJuteIconLogo(mats, 1.24, 2.6);
  waveJuteEmblem.position.set(-0.14, platformH + 1.7, -1.25);
  waveJuteEmblem.rotation.y = 0.08;
  g.add(waveJuteEmblem);

  // 4. Perimeter-Integrated Equipment Leaving Clear Organic Staff Core
  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.56, topY, -0.78);
  juicer1.rotation.y = 0.15;
  juicer1.scale.setScalar(0.88);
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.08, topY, -0.84);
  juicer2.rotation.y = 0.08;
  juicer2.scale.setScalar(0.88);
  g.add(juicer2);

  const sink = createPrepSink(mats);
  sink.position.set(-1.26, topY - 0.005, -0.52);
  sink.rotation.y = 0.55;
  sink.scale.setScalar(0.82);
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(0.76, topY, -0.82);
  espresso.rotation.y = -0.22;
  espresso.scale.setScalar(0.84);
  g.add(espresso);

  const b1 = createBaristaFigure(mats, 'juicing');
  b1.position.set(-0.34, platformH, -0.02);
  b1.rotation.y = Math.PI + 0.1;
  g.add(b1);

  const b2 = createBaristaFigure(mats, 'serving');
  b2.position.set(0.68, platformH, 0.06);
  b2.rotation.y = 0.35;
  g.add(b2);

  const pos = createPosTerminal(mats);
  pos.position.set(0.76, topY, 0.76);
  pos.rotation.y = 0.25;
  pos.scale.setScalar(0.88);
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(0.28, topY, 0.94);
  menu.rotation.y = 0.15;
  menu.scale.setScalar(0.88);
  g.add(menu);

  const pickupBottles = createBottleDisplay(mats, 4, 2, 0.08);
  pickupBottles.position.set(1.32, platformH + 0.89, 0.78);
  pickupBottles.rotation.y = -0.28;
  g.add(pickupBottles);

  const basket1 = createOrangeBasket(mats, 0.18);
  basket1.position.set(-0.46, topY, 0.98);
  g.add(basket1);

  // 5. Overlapping Staggered Cluster of TWO Citrus Halo Ring Lights (proportioned to 10 m²)
  const haloPrimary = createCitrusRingLight(mats, {
    outerRadius: 1.12,
    innerRadius: 0.64,
    heightY: 3.28,
    rodCount: 5,
    lightIntensity: 3.8,
  });
  haloPrimary.group.position.set(-0.52, 0, -0.08);
  g.add(haloPrimary.group);

  const haloSecondary = createCitrusRingLight(mats, {
    outerRadius: 0.88,
    innerRadius: 0.48,
    heightY: 2.98,
    rodCount: 5,
    lightIntensity: 3.2,
  });
  haloSecondary.group.position.set(0.76, 0, 0.18);
  g.add(haloSecondary.group);

  return {
    id: 'wave',
    name: 'Sculptural Wave Island (10 m²)',
    shortLabel: '03 · Sculptural Wave',
    footprintSpec: '10.0 m² Exact · 4.45m × 2.65m Wave · Overlapping Halos',
    summary:
      'Organic 10.0 m² S-curve island with dual-height pickup counter, perimeter-integrated juicing arc, undulating gold-framed glass cradling the edge-lit Jute icon, and two overlapping ring lights.',
    group: g,
    ringLights: [haloPrimary.light, haloSecondary.light],
    cameras: {
      overview: { position: [4.2, 2.65, 4.75], target: [0.05, 1.22, 0] },
      customer: { position: [1.1, 1.56, 3.8], target: [0.1, 1.1, 0.1] },
      barista: { position: [0.05, 4.85, 1.85], target: [0, 1.0, 0] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Curved Live Press Arc',
        subtitle: 'Perimeter S-Curve Prep Zone',
        worldPos: [-0.26, 1.92, -0.8],
        camera: { position: [0.7, 2.0, 2.1], target: [-0.25, 1.32, -0.72] },
        dimensions: '10.0 m² Organic Plan · Dual Automatic Juicers',
        materials: ['304 Stainless Steel', 'Clear Acrylic Shields', 'Valencia Oranges'],
        description:
          'Curved rear prep line wraps ergonomically around the staff pocket so 2 baristas operate effortlessly inside the compact 10 m² kidney-shaped footprint.',
        metrics: [
          { label: 'Leased Area', value: '10.0 m² Exact' },
          { label: 'Dual Height', value: '1.02m / 0.86m Lobe' },
        ],
      },
      {
        id: 'signage',
        title: 'Convex Wave citraaha: Sign',
        subtitle: 'Spline-Curved Backlit Fascia',
        worldPos: [-0.36, 0.62, 1.22],
        camera: { position: [-0.08, 1.18, 3.45], target: [-0.32, 0.66, 1.05] },
        dimensions: '1.46m Curved Arc × 0.56m · Warm Cove',
        materials: ['Thermoformed Solid Surface', 'Bronze Typography', 'Warm Perimeter LED'],
        description:
          'Thermoformed backlit niche following the primary front swell of the 10 m² S-wave counter, accented with continuous warm under-lip cove lighting.',
        metrics: [
          { label: 'Geometry', value: 'Continuous S-Spline' },
          { label: 'Glow Temp', value: '3000K Warm Gold' },
        ],
      },
      {
        id: 'grab-and-go',
        title: 'Stepped Pickup Lobe & Bottles',
        subtitle: '0.86m ADA Express Collection',
        worldPos: [1.32, 1.14, 0.8],
        camera: { position: [2.75, 1.72, 2.35], target: [1.1, 1.02, 0.65] },
        dimensions: '0.86m Stepped Lobe · Chilled 250ml Bottles',
        materials: ['Matte White Corian', 'Clear Glass Bottles', 'Brushed Gold Caps'],
        description:
          'Low-profile pickup lobe separates bottled Grab & Go collection from standing orders without adding any extra square meterage.',
        metrics: [
          { label: 'Pickup Height', value: '860 mm Accessible' },
          { label: 'Footprint', value: 'Integrated in 10 m²' },
        ],
      },
      {
        id: 'halo',
        title: 'Overlapping Citrus Halo Cluster',
        subtitle: 'Staggered Asymmetrical Rings',
        worldPos: [0.24, 3.18, 0.12],
        camera: { position: [3.3, 3.35, 3.75], target: [0.1, 2.9, 0] },
        dimensions: 'Ø 2.24m @ 3.28m + Ø 1.76m @ 2.98m',
        materials: ['Brushed Brass Hoops', 'Amber Citrus Diffusers', '10 Suspension Rods'],
        description:
          'Layered cluster of two overlapping citrus-slice ring lights suspended cleanly within the 10 m² footprint overhead.',
        metrics: [
          { label: 'Elevation Offset', value: '300 mm Layered Depth' },
          { label: 'Air-Rights Fit', value: 'Within 10 m² Lease' },
        ],
      },
    ],
  };
}

// ============================================================================
// VARIATION 4: COMPACT CORNER / L-SHAPED — EXACT 10.0 m² (3.25m × 3.15m)
// ============================================================================
// Area: 3.25m × 3.15m (r = 0.50m) => 10.2375 - 0.214 = 10.02 m² (~10.0 m²)
function buildCompactCorner(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.075;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 4.1, 4.0, 3.35, 3.25, platformH, mats);

  // 1. Exact 10.0 m² Compact Corner Warm Oak Platform (3.25m × 3.15m)
  const platShape = createRoundedRectShape(3.25, 3.15, 0.52);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.032, 0.016, 36);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // 2. Tight Ergonomic L-Shaped Matte-White Counter (0.52m counter depth, 1.65m × 1.55m clear staff zone!)
  const buildLShape = (pad = 0) => {
    const s = new THREE.Shape();
    const r = 0.24;
    const xL = -1.32 - pad;
    const xR = 1.38 + pad;
    const xIn = 0.86 - pad;
    const yBot = -1.26 - pad; // World +Z front edge
    const yIn = -0.74 + pad;  // Inner counter edge
    const yTop = 1.18 + pad;  // World -Z rear end of right wing

    s.moveTo(xL + r, yBot);
    s.lineTo(xR - r, yBot);
    s.quadraticCurveTo(xR, yBot, xR, yBot + r);
    s.lineTo(xR, yTop - r * 0.7);
    s.quadraticCurveTo(xR, yTop, xR - r * 0.7, yTop);
    s.lineTo(xIn + r * 0.5, yTop);
    s.quadraticCurveTo(xIn, yTop, xIn, yTop - r * 0.5);
    s.lineTo(xIn, yIn + r * 0.5);
    s.quadraticCurveTo(xIn, yIn, xIn - r * 0.5, yIn);
    s.lineTo(xL + r * 0.5, yIn);
    s.quadraticCurveTo(xL, yIn, xL, yIn - r * 0.5);
    s.lineTo(xL, yBot + r);
    s.quadraticCurveTo(xL, yBot, xL + r, yBot);
    return s;
  };

  const kick = new THREE.Mesh(extrudeXZ(buildLShape(-0.045), 0.095, platformH, 0.01, 0.01, 24), mats.toeKick);
  kick.castShadow = true;
  g.add(kick);

  const lBody = new THREE.Mesh(
    extrudeXZ(buildLShape(0), counterH - 0.12, platformH + 0.09, 0.018, 0.016, 28),
    mats.matteWhiteCounter
  );
  lBody.castShadow = true;
  lBody.receiveShadow = true;
  g.add(lBody);

  const lTop = new THREE.Mesh(
    extrudeXZ(buildLShape(0.035), 0.05, platformH + counterH - 0.03, 0.018, 0.014, 28),
    mats.counterTop
  );
  lTop.castShadow = true;
  lTop.receiveShadow = true;
  g.add(lTop);

  const ledFront = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.016, 0.016), mats.ledCove);
  ledFront.position.set(0.03, platformH + counterH - 0.032, 1.27);
  g.add(ledFront);

  const ledSide = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 1.95), mats.ledCove);
  ledSide.position.set(1.39, platformH + counterH - 0.032, -0.02);
  g.add(ledSide);

  const topY = platformH + counterH + 0.02;

  // Dual perpendicular recessed backlit citraaha: signs
  const frontSign = createFlatBacklitSign(1.62, 0.56, mats);
  frontSign.position.set(-0.02, platformH + 0.52, 1.272);
  g.add(frontSign);

  const sideSign = createFlatBacklitSign(1.36, 0.52, mats);
  sideSign.position.set(1.392, platformH + 0.52, -0.04);
  sideSign.rotation.y = Math.PI / 2;
  g.add(sideSign);

  // 3. Sweeping Curved Corner Glass Guardrail + Double-Sided Edge-Lit Jute Icon Sculpture
  const cornerPts: THREE.Vector2[] = [];
  const segs = 44;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    if (t < 0.35) {
      const u = t / 0.35;
      cornerPts.push(new THREE.Vector2(-1.5, THREE.MathUtils.lerp(1.1, -0.88, u)));
    } else if (t < 0.55) {
      const a = THREE.MathUtils.lerp(Math.PI, Math.PI * 1.5, (t - 0.35) / 0.2);
      cornerPts.push(new THREE.Vector2(-0.92 + Math.cos(a) * 0.58, -0.88 + Math.sin(a) * 0.58));
    } else {
      const u = (t - 0.55) / 0.45;
      cornerPts.push(new THREE.Vector2(THREE.MathUtils.lerp(-0.92, 1.38, u), -1.46));
    }
  }
  const cornerScreen = createSweepingGlassEnclosure(
    cornerPts,
    (t) => {
      const start = THREE.MathUtils.smoothstep(t, 0.02, 0.24);
      const end = 1 - THREE.MathUtils.smoothstep(t, 0.78, 0.98);
      return 1.04 + 1.46 * start * end;
    },
    platformH,
    mats,
    7
  );
  g.add(cornerScreen);

  const cornerJuteEmblem = createJuteIconLogo(mats, 1.22, 0);
  cornerJuteEmblem.position.set(-0.08, platformH + 1.68, -1.44);
  g.add(cornerJuteEmblem);

  // 4. Compact 10.0 m² Inner Stainless Prep Wall (0.54m deep, 1.65m × 1.55m clear staff zone!)
  const backBench = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.92, 0.54), mats.stainlessSteel);
  backBench.position.set(-0.28, platformH + 0.46, -1.04);
  backBench.castShadow = true;
  g.add(backBench);

  const fridge = createUnderCounterFridge(0.95, 0.82, 0.44, mats);
  fridge.position.set(-0.22, platformH, -0.98);
  g.add(fridge);

  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.46, platformH + 0.92, -1.0);
  juicer1.scale.setScalar(0.88);
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.18, platformH + 0.92, -1.0);
  juicer2.scale.setScalar(0.88);
  g.add(juicer2);

  const sink = createPrepSink(mats);
  sink.position.set(-1.02, platformH + 0.92, -1.0);
  sink.scale.setScalar(0.8);
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(0.58, platformH + 0.92, -1.02);
  espresso.scale.setScalar(0.82);
  g.add(espresso);

  const b1 = createBaristaFigure(mats, 'juicing');
  b1.position.set(-0.26, platformH, -0.34);
  b1.rotation.y = Math.PI;
  g.add(b1);

  const b2 = createBaristaFigure(mats, 'serving');
  b2.position.set(0.45, platformH, 0.25);
  b2.rotation.y = 0.6;
  g.add(b2);

  const pos = createPosTerminal(mats);
  pos.position.set(1.1, topY, 0.52);
  pos.rotation.y = Math.PI / 2 - 0.3;
  pos.scale.setScalar(0.88);
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(1.04, topY, 0.96);
  menu.rotation.y = 0.55;
  menu.scale.setScalar(0.88);
  g.add(menu);

  const bottlesSide = createBottleDisplay(mats, 4, 2, 0.08);
  bottlesSide.position.set(1.12, topY, -0.28);
  bottlesSide.rotation.y = Math.PI / 2;
  g.add(bottlesSide);

  const bottlesFront = createBottleDisplay(mats, 4, 2, 0.08);
  bottlesFront.position.set(-0.82, topY, 0.98);
  g.add(bottlesFront);

  const basket = createOrangeBasket(mats, 0.18);
  basket.position.set(0.28, topY, 0.98);
  g.add(basket);

  // 5. Focused Overhead Citrus Halo Ring Light proportioned to 10 m² corner box
  const halo = createCitrusRingLight(mats, {
    outerRadius: 1.24,
    innerRadius: 0.7,
    heightY: 3.14,
    rodCount: 6,
    lightIntensity: 4.4,
  });
  halo.group.position.set(0.02, 0, -0.06);
  g.add(halo.group);

  return {
    id: 'corner',
    name: 'Compact L-Shaped Corner (10 m²)',
    shortLabel: '04 · Compact L-Corner',
    footprintSpec: '10.0 m² Exact · 3.25m × 3.15m · 2.56 m² Staff Zone',
    summary:
      'Ultra-efficient 10.0 m² (3.25m × 3.15m) junction-corner layout delivering maximum linear counter frontage (4.6m) with a compact 1-to-2 barista triangle.',
    group: g,
    ringLights: [halo.light],
    cameras: {
      overview: { position: [3.85, 2.55, 4.25], target: [0.02, 1.18, 0] },
      customer: { position: [1.85, 1.56, 3.45], target: [0.1, 1.08, 0.1] },
      barista: { position: [0.05, 4.55, 1.65], target: [0, 1.0, -0.08] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Rear L-Core Prep Wall',
        subtitle: '2.05m Stainless Bench · Zero Wasted Steps',
        worldPos: [-0.16, 1.92, -0.98],
        camera: { position: [0.9, 2.0, 1.85], target: [-0.16, 1.32, -0.9] },
        dimensions: '2.05m × 0.54m Bench · 1.65m × 1.55m Staff Floor',
        materials: ['304 Brushed Stainless', 'Dual Automatic Presses', 'Chrome Prep Sink'],
        description:
          'Classic commercial triangle placing juicers, sink, chiller, and POS within 1 step inside the exact 10.0 m² corner concession footprint.',
        metrics: [
          { label: 'Leased Footprint', value: '10.02 m² (3.25×3.15m)' },
          { label: 'Work Triangle', value: '1–2 Barista Optimal' },
        ],
      },
      {
        id: 'signage',
        title: 'Junction citraaha: Signs',
        subtitle: 'Dual Perpendicular Backlit Faces',
        worldPos: [-0.02, 0.62, 1.32],
        camera: { position: [1.1, 1.18, 3.3], target: [0.18, 0.66, 1.02] },
        dimensions: '1.62m Front + 1.36m Side Backlit Panels',
        materials: ['Matte White Corian', 'Brushed Gold Trim', '3000K Backlit Halo'],
        description:
          'Dual perpendicular backlit citraaha: niches greet converging corridor streams across 270° of terminal junction sightlines.',
        metrics: [
          { label: 'Sightlines', value: '270° Corner Exposure' },
          { label: 'Frontage', value: '4.6m Active Counter' },
        ],
      },
      {
        id: 'grab-and-go',
        title: 'Corner POS & Bottle Runs',
        subtitle: 'Order Side / Pickup Front Split',
        worldPos: [1.12, 1.3, 0.12],
        camera: { position: [2.85, 1.72, 1.65], target: [0.95, 1.12, 0.2] },
        dimensions: 'Dual Bottle Runs + Corner Express POS',
        materials: ['250ml Glass Bottles', 'Touchscreen POS', 'Warm Oak Menu Stand'],
        description:
          'Separates ordering (right leg) from fresh-pressed pickup (front leg) to eliminate queue congestion around a compact 10 m² footprint.',
        metrics: [
          { label: 'Queue Split', value: 'Side Order / Front Pickup' },
          { label: 'ROI Target', value: '6-Month Break-Even' },
        ],
      },
      {
        id: 'halo',
        title: 'Junction Citrus Halo Pendant',
        subtitle: 'Focused Overhead Citrus Beacon',
        worldPos: [0.02, 3.2, 0.72],
        camera: { position: [3.0, 3.25, 3.55], target: [0.02, 2.85, -0.06] },
        dimensions: 'Ø 2.48m Ring · 6 Brushed Gold Rods',
        materials: ['Brushed Brass Rim', '12-Segment Amber Diffuser', '2800K LED Core'],
        description:
          'Suspended cleanly inside the 3.25m × 3.15m leased boundary above the corner prep core, marking citraaha: clearly across terminal intersections.',
        metrics: [
          { label: 'Ring Scale', value: 'Ø 2.48m Compact Hero' },
          { label: 'Elevation', value: '3.14m AFFL' },
        ],
      },
    ],
  };
}

export function buildAllKioskVariations(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): Record<VariationId, KioskVariationBuild> {
  return {
    circular: buildCircularPod(mats, animatedDrums),
    linear: buildLinearConcourse(mats, animatedDrums),
    wave: buildSculpturalWave(mats, animatedDrums),
    corner: buildCompactCorner(mats, animatedDrums),
  };
}
