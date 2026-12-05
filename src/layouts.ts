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

// Re-project world-space XZ UVs cleanly so oak planks & terrazzo stay uniform
function applyPlanarXZUVs(geo: THREE.BufferGeometry, scale = 0.28): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
  }
  uv.needsUpdate = true;
}

// Extrude a 2D shape in XZ plane starting at yBase with height extrusion upward
function extrudeXZ(
  shape: THREE.Shape,
  height: number,
  yBase: number,
  bevelSize = 0.025,
  bevelThickness = 0.02,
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
  // ExtrudeGeometry extrudes along +Z; rotate -90 deg around X so +Z -> +Y and +Y -> -Z
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yBase + bevelThickness, 0);
  geo.computeVertexNormals();
  return geo;
}

// Create a rounded rectangle / pill Shape centered at (0,0) in shape space (x, y => world x, -z)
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

// Build a sweeping organic brushed-gold tubular frame + exact curved tempered glass screen
function createSweepingGlassEnclosure(
  points2D: THREE.Vector2[],
  heightFn: (t: number) => number,
  baseY: number,
  mats: KioskMaterialPalette,
  stanchionCount = 5
): THREE.Group {
  const g = new THREE.Group();
  const n = points2D.length;
  if (n < 3) return g;

  const topPts: THREE.Vector3[] = [];
  const botPts: THREE.Vector3[] = [];
  const botY = baseY + 0.032;

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = points2D[i];
    const h = heightFn(t);
    botPts.push(new THREE.Vector3(p.x, botY, p.y));
    topPts.push(new THREE.Vector3(p.x, baseY + h, p.y));
  }

  // Sweeping top brushed-gold tubular header rail
  const topCurve = new THREE.CatmullRomCurve3(topPts);
  const topRail = new THREE.Mesh(
    new THREE.TubeGeometry(topCurve, Math.max(48, n * 2), 0.024, 12, false),
    mats.brushedGold
  );
  topRail.castShadow = true;
  g.add(topRail);

  // Continuous bottom floor-mounted brushed-gold rail
  const botCurve = new THREE.CatmullRomCurve3(botPts);
  const botRail = new THREE.Mesh(
    new THREE.TubeGeometry(botCurve, Math.max(48, n * 2), 0.022, 12, false),
    mats.brushedGold
  );
  botRail.castShadow = true;
  g.add(botRail);

  // Curved tempered clear glass ribbon spanning smoothly from bottom rail to sweeping top rail
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const samples = Math.max(48, n * 2);

  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const bp = botCurve.getPoint(u);
    const tp = topCurve.getPoint(u);

    positions.push(bp.x, bp.y + 0.015, bp.z);
    uvs.push(u, 0);

    positions.push(tp.x, tp.y - 0.015, tp.z);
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

  // Vertical brushed-gold end posts & intermediate structural glass-clamp stanchions
  for (let s = 0; s < stanchionCount; s++) {
    const u = stanchionCount === 1 ? 0.5 : s / (stanchionCount - 1);
    const bp = botCurve.getPoint(u);
    const tp = topCurve.getPoint(u);
    const postH = tp.y - baseY;
    const isEnd = s === 0 || s === stanchionCount - 1;
    const rad = isEnd ? 0.023 : 0.014;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, postH, 12), mats.brushedGold);
    post.position.set(bp.x, baseY + postH / 2, bp.z);
    post.castShadow = true;
    g.add(post);

    // Base flange puck resting on oak platform
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.018, 14), mats.brushedGold);
    flange.position.set(bp.x, baseY + 0.009, bp.z);
    g.add(flange);

    // Rounded elbow sphere cap at top join
    if (isEnd) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), mats.brushedGold);
      cap.position.copy(tp);
      g.add(cap);
    }
  }

  return g;
}

// Create a curved recessed backlit citraaha: sign panel wrapping an arc of radius R
function createCurvedBacklitSign(
  radius: number,
  arcAngle: number,
  height: number,
  centerAngle: number,
  yCenter: number,
  mats: KioskMaterialPalette
): THREE.Group {
  const g = new THREE.Group();

  // Outer recessed white surround lip
  const frameGeo = new THREE.CylinderGeometry(
    radius + 0.012,
    radius + 0.012,
    height + 0.05,
    36,
    1,
    true,
    centerAngle - arcAngle / 2 - 0.02,
    arcAngle + 0.04
  );
  const frame = new THREE.Mesh(frameGeo, mats.brushedGold);
  frame.position.y = yCenter;
  g.add(frame);

  // Glowing citraaha: sign surface
  const signGeo = new THREE.CylinderGeometry(
    radius + 0.018,
    radius + 0.018,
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

// Create a flat recessed backlit citraaha: sign panel
function createFlatBacklitSign(
  width: number,
  height: number,
  mats: KioskMaterialPalette
): THREE.Group {
  const g = new THREE.Group();
  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.05, height + 0.05, 0.03), mats.brushedGold);
  g.add(trim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.signPanel);
  face.position.z = 0.017;
  g.add(face);
  return g;
}

// Build under-counter stainless refrigeration cabinet block
function createUnderCounterFridge(width: number, height: number, depth: number, mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mats.stainlessSteel);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Twin vertical door seam & sleek chrome handles
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, height - 0.06, 0.01), mats.darkStainless);
  seam.position.set(0, height / 2, depth / 2 + 0.004);
  g.add(seam);

  for (const sx of [-0.07, 0.07]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, height * 0.45, 10), mats.chrome);
    handle.position.set(sx, height * 0.58, depth / 2 + 0.025);
    g.add(handle);
  }
  return g;
}

// Ground architectural contact AO under the oak platform + warm LED floor glow on top of oak deck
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
// VARIATION 1: 360° CIRCULAR ISLAND POD (Primary Hero Layout)
// ============================================================================
function buildCircularPod(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.08;
  const counterH = 1.02;
  const outerR = 2.18;
  const innerR = 1.62;

  // Ground contact shadow on terrazzo + warm golden under-counter LED spill onto oak deck
  addGroundContactAndGlow(g, 7.6, 7.6, 6.2, 6.2, platformH, mats);

  // 1. Circular Warm Natural Oak Wood Floor Platform with Softly Beveled Edges
  const platShape = new THREE.Shape();
  platShape.absarc(0, 0, 3.22, 0, Math.PI * 2, false);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.045, 0.022, 72);
  applyPlanarXZUVs(platGeo, 0.25);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // Subtle brushed-gold perimeter shadow inlay ring
  const platTrim = new THREE.Mesh(
    new THREE.TorusGeometry(3.22, 0.012, 10, 80).rotateX(Math.PI / 2),
    mats.brushedGold
  );
  platTrim.position.y = 0.022;
  g.add(platTrim);

  // 2. 360° Continuous Circular Matte-White Counter
  // Recessed brushed-bronze toe-kick base
  const kickGeo = new THREE.CylinderGeometry(outerR - 0.07, outerR - 0.07, 0.1, 72);
  const kick = new THREE.Mesh(kickGeo, mats.toeKick);
  kick.position.y = platformH + 0.05;
  kick.castShadow = true;
  kick.receiveShadow = true;
  g.add(kick);

  // Warm LED glowing cove strip around the toe-kick perimeter
  const botLed = new THREE.Mesh(
    new THREE.TorusGeometry(outerR - 0.04, 0.014, 10, 80).rotateX(Math.PI / 2),
    mats.ledCove
  );
  botLed.position.y = platformH + 0.095;
  g.add(botLed);

  // Main cylindrical matte-white counter ring body (hollow center for 360° prep core!)
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path();
  ringHole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);

  const counterBodyGeo = extrudeXZ(ringShape, counterH - 0.12, platformH + 0.09, 0.02, 0.02, 72);
  const counterBody = new THREE.Mesh(counterBodyGeo, mats.matteWhiteCounter);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  g.add(counterBody);

  // Subtle vertical architectural seam rings / grooves on outer cylindrical wall
  const outerWallSeam = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR + 0.002, outerR + 0.002, counterH - 0.16, 72, 1, true),
    mats.matteWhiteCounter
  );
  outerWallSeam.position.y = platformH + 0.09 + (counterH - 0.14) / 2;
  g.add(outerWallSeam);

  // Warm accent LED strip glowing softly under the overhanging countertop lip
  const underLipLed = new THREE.Mesh(
    new THREE.TorusGeometry(outerR + 0.01, 0.011, 10, 80).rotateX(Math.PI / 2),
    mats.ledCove
  );
  underLipLed.position.y = platformH + counterH - 0.038;
  g.add(underLipLed);

  // Smooth rounded matte-white countertop slab overhanging gently
  const topShape = new THREE.Shape();
  topShape.absarc(0, 0, outerR + 0.055, 0, Math.PI * 2, false);
  const topHole = new THREE.Path();
  topHole.absarc(0, 0, innerR - 0.02, 0, Math.PI * 2, true);
  topShape.holes.push(topHole);
  const counterTopMesh = new THREE.Mesh(
    extrudeXZ(topShape, 0.055, platformH + counterH - 0.03, 0.022, 0.018, 72),
    mats.counterTop
  );
  counterTopMesh.castShadow = true;
  counterTopMesh.receiveShadow = true;
  g.add(counterTopMesh);

  const topY = platformH + counterH + 0.022;

  // 3. TWO Opposite-Facing Recessed Backlit "citraaha:" Sign Panels integrated into Circular Counter
  const frontSign = createCurvedBacklitSign(outerR, 0.88, 0.64, 0, platformH + 0.53, mats);
  const rearSign = createCurvedBacklitSign(outerR, 0.88, 0.64, Math.PI, platformH + 0.53, mats);
  g.add(frontSign, rearSign);

  // 4. Sweeping Continuous Circular Tempered Glass Shell & Brushed-Gold Tubular Frame
  // Sweeps smoothly around the left, rear-center, and right perimeter (open customer ordering
  // front at +Z), cradling the monumental woven Jute citraaha: icon sculpture dead-center!
  const buildArcPts = (startAng: number, endAng: number, r: number, segs = 64) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = THREE.MathUtils.lerp(startAng, endAng, i / segs);
      pts.push(new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r));
    }
    return pts;
  };

  // Continuous 240° curved glass shell sweeping from front-left (-58°) around rear (-180°) to front-right (+58° via -302°)
  const shellPts = buildArcPts(-Math.PI * 0.34, -Math.PI * 1.66, 2.84, 72);
  const circularGlassShell = createSweepingGlassEnclosure(
    shellPts,
    (t) => {
      // Gracefully swoops up from waist-height 1.04m at customer sides to full 2.78m height across center shell
      const riseLeft = THREE.MathUtils.smoothstep(t, 0.02, 0.2);
      const dropRight = 1 - THREE.MathUtils.smoothstep(t, 0.8, 0.98);
      return 1.04 + 1.74 * riseLeft * dropRight;
    },
    platformH,
    mats,
    9
  );
  g.add(circularGlassShell);

  // Monumental Woven Natural Jute "citraaha:" Icon Logo mounted LARGE dead-center on the curved glass shell!
  const juteEmblem = createJuteIconLogo(mats, 1.68, 2.82);
  juteEmblem.position.set(0, platformH + 1.82, -2.81);
  g.add(juteEmblem);

  // 5. Central Stainless-Steel Work Island Core inside the Circular Pod
  const coreH = 0.92;
  const coreR = 0.86;
  const coreBase = new THREE.Mesh(
    new THREE.CylinderGeometry(coreR - 0.04, coreR - 0.04, coreH, 40),
    mats.stainlessSteel
  );
  coreBase.position.y = platformH + coreH / 2;
  coreBase.castShadow = true;
  coreBase.receiveShadow = true;
  g.add(coreBase);

  const coreTop = new THREE.Mesh(
    new THREE.CylinderGeometry(coreR + 0.03, coreR + 0.03, 0.045, 40),
    mats.stainlessSteel
  );
  coreTop.position.y = platformH + coreH + 0.02;
  coreTop.castShadow = true;
  coreTop.receiveShadow = true;
  g.add(coreTop);

  const coreSurfaceY = platformH + coreH + 0.042;

  // Under-counter refrigeration units nestled neatly around inner counter perimeter
  for (const ang of [Math.PI * 0.5, -Math.PI * 0.5, Math.PI]) {
    const fridge = createUnderCounterFridge(0.84, 0.82, 0.42, mats);
    const fr = innerR - 0.22;
    fridge.position.set(Math.sin(ang) * fr, platformH, Math.cos(ang) * fr);
    fridge.rotation.y = ang + Math.PI;
    g.add(fridge);
  }

  // Dual Commercial Automatic Orange Juicers loaded with bright fresh oranges on Central Core
  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.34, coreSurfaceY, 0.1);
  juicer1.rotation.y = 0.22;
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.34, coreSurfaceY, 0.1);
  juicer2.rotation.y = -0.22;
  g.add(juicer2);

  // Stainless steel prep sink on rear side of central core
  const sink = createPrepSink(mats);
  sink.position.set(-0.18, coreSurfaceY, -0.46);
  sink.rotation.y = Math.PI;
  g.add(sink);

  // Auxiliary espresso / infusion machine beside sink
  const espresso = createEspressoUnit(mats);
  espresso.position.set(0.38, coreSurfaceY, -0.44);
  espresso.rotation.y = Math.PI - 0.3;
  g.add(espresso);

  // Two refined architectural Barista figures in signature Valencia orange aprons inside pod
  const barista1 = createBaristaFigure(mats, 'juicing');
  barista1.position.set(-0.22, platformH, 1.15);
  barista1.rotation.y = Math.PI - 0.15;
  g.add(barista1);

  const barista2 = createBaristaFigure(mats, 'serving');
  barista2.position.set(0.85, platformH, 0.85);
  barista2.rotation.y = 0.72;
  g.add(barista2);

  // 6. 360° Countertop Equipment: POS Terminal, Menu Stand, Grab & Go Bottles & Orange Baskets
  const pos = createPosTerminal(mats);
  pos.position.set(0.76, topY, 1.72);
  pos.rotation.y = 0.42;
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(0.24, topY, 1.88);
  menu.rotation.y = 0.12;
  g.add(menu);

  // Neat rows of clear glass cold-pressed orange juice bottles (Front-right & Rear-left Grab & Go)
  const bottlesFront = createBottleDisplay(mats, 5, 2, 0.088);
  bottlesFront.position.set(1.28, topY, 1.38);
  bottlesFront.rotation.y = 0.74;
  g.add(bottlesFront);

  const bottlesRear = createBottleDisplay(mats, 5, 2, 0.088);
  bottlesRear.position.set(-0.92, topY, -1.66);
  bottlesRear.rotation.y = Math.PI + 0.5;
  g.add(bottlesRear);

  // Countertop baskets brimming with fresh Valencia oranges
  const basket1 = createOrangeBasket(mats, 0.22);
  basket1.position.set(-0.42, topY, 1.84);
  g.add(basket1);

  const basket2 = createOrangeBasket(mats, 0.2);
  basket2.position.set(0.55, topY, -1.82);
  g.add(basket2);

  // 7. Overhead Glowing Citrus-Slice Pendant Ring Light directly above the circular pod
  const halo = createCitrusRingLight(mats, {
    outerRadius: 2.04,
    innerRadius: 1.18,
    heightY: 3.38,
    rodCount: 8,
    lightIntensity: 6.5,
  });
  g.add(halo.group);

  return {
    id: 'circular',
    name: '360° Circular Island Pod',
    shortLabel: '01 · Circular Pod',
    footprintSpec: 'Ø 6.4m Platform · Ø 4.4m Counter · 32.2 m²',
    summary:
      'Full 360° customer ordering access around a central stainless-steel live-juicing core, framed by sweeping brushed-gold glass screens and crowned with a suspended citrus-slice ring beacon.',
    group: g,
    ringLights: [halo.light],
    cameras: {
      overview: { position: [5.4, 3.3, 6.2], target: [0, 1.35, 0] },
      customer: { position: [1.35, 1.62, 5.15], target: [0.1, 1.15, 0.2] },
      barista: { position: [0.15, 6.2, 2.35], target: [0, 1.05, 0] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Live Juicing Core',
        subtitle: 'Central Stainless Prep Island',
        worldPos: [0, 2.15, 0.12],
        camera: { position: [1.45, 2.35, 2.85], target: [0, 1.45, 0.1] },
        dimensions: 'Ø 1.72m Island · Dual 40 Oranges/Min Units',
        materials: ['304 Brushed Stainless Steel', 'Clear Acrylic Guards', 'Valencia Oranges'],
        description:
          'Central circular stainless work island housing dual commercial automatic citrus juicers, integrated prep sink, and under-counter refrigeration—putting fresh-pressing theatre on 360° display.',
        metrics: [
          { label: 'Origin Supply', value: 'Egypt & South Africa' },
          { label: 'Press Capacity', value: '80 Oranges / min' },
        ],
      },
      {
        id: 'signage',
        title: 'Backlit citraaha: Signage',
        subtitle: 'Dual-Sided Curved Recessed Fascia',
        worldPos: [0, 0.62, 2.24],
        camera: { position: [0.95, 1.25, 4.45], target: [0, 0.68, 1.95] },
        dimensions: '1.92m Arc × 0.64m · Dual Opposite Faces',
        materials: ['Matte White Corian', 'Brushed Bronze Lettering', '3000K Halo LED'],
        description:
          'Opposite-facing curved recessed niches seamlessly integrated into the 360° white counter, illuminating bronze-gold citraaha: typography with a warm perimeter glow for high-concourse visibility.',
        metrics: [
          { label: 'Color Temp', value: '3000K Warm Amber' },
          { label: 'Visibility', value: '360° Dual Axis' },
        ],
      },
      {
        id: 'grab-and-go',
        title: 'Grab & Go Display + POS',
        subtitle: 'Chilled Bottles & Express Checkout',
        worldPos: [1.18, 1.38, 1.56],
        camera: { position: [3.15, 1.85, 3.1], target: [0.95, 1.15, 1.48] },
        dimensions: 'Express 3-Blend Bar · 250ml Glass Bottles',
        materials: ['Clear Glass Bottles', 'Brushed Gold Caps', 'Warm Oak Menu Stand'],
        description:
          'Curated rows of chilled JustPure (₹249), ZingShield (₹269), and OasisMint (₹259) cold-pressed bottles positioned directly alongside the matte-black touchscreen POS and oak menu stand.',
        metrics: [
          { label: 'Zero Added Sugar', value: '100% Cold-Pressed' },
          { label: 'Target Daily', value: '115+ Cups / Day' },
        ],
      },
      {
        id: 'halo',
        title: 'Citrus Halo Ring Light',
        subtitle: 'Suspended Architectural Beacon',
        worldPos: [0, 3.45, 1.65],
        camera: { position: [4.2, 3.65, 4.8], target: [0, 3.1, 0] },
        dimensions: 'Ø 4.08m Outer · Ø 2.36m Inner · 8 Gold Rods',
        materials: ['Brushed Brass Rim', 'Translucent Amber Acrylic', '2800K LED Array'],
        description:
          'Signature cross-sectional orange-slice ring luminaire suspended from the terminal ceiling via slender brushed-gold rods—anchoring the kiosk from across the departures atrium.',
        metrics: [
          { label: 'Segments', value: '12 Radial Diffusers' },
          { label: 'Suspension', value: '3.38m AFFL' },
        ],
      },
      {
        id: 'jute-emblem',
        title: 'Double-Sided Edge-Lit Jute Icon',
        subtitle: 'Symmetrical Inside & Outside Glass Centerpiece',
        worldPos: [0, 2.02, -2.75],
        camera: { position: [1.35, 2.15, 2.15], target: [0, 1.88, -2.75] },
        dimensions: '1.68m Tall · Double-Sided Sandwich + 46mm LED Core',
        materials: ['Natural Woven Jute (Both Sides)', '3000K Edge-Lit Acrylic Core', 'Curved Tempered Glass'],
        description:
          'Identical woven natural jute citraaha: icon reliefs mounted symmetrically on both the interior and exterior of the curved glass shell, sandwiching an internal 3000K amber LED core so every edge glows warmly from inside.',
        metrics: [
          { label: 'Construction', value: 'Symmetrical Dual-Face' },
          { label: 'Edge Illumination', value: 'Internal 3000K Halo Core' },
        ],
      },
    ],
  };
}

// ============================================================================
// VARIATION 2: LINEAR / INLINE CONCOURSE LAYOUT
// ============================================================================
function buildLinearConcourse(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.08;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 8.9, 5.1, 7.6, 3.9, platformH, mats);

  // 1. Elongated Pill/Rounded-Rectangle Oak Platform (7.6m x 3.85m)
  const platShape = createRoundedRectShape(7.6, 3.85, 1.55);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.04, 0.02, 48);
  applyPlanarXZUVs(platGeo, 0.25);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // 2. Sleek Pill-Shaped Continuous Matte-White Counter (6.0m x 2.35m)
  const outerShape = createRoundedRectShape(6.0, 2.35, 1.08);
  const innerHole = createRoundedRectShape(4.9, 1.25, 0.54);
  outerShape.holes.push(innerHole);

  // Toe-kick base
  const kickShape = createRoundedRectShape(5.86, 2.21, 1.02);
  const kickMesh = new THREE.Mesh(extrudeXZ(kickShape, 0.1, platformH, 0.01, 0.01, 36), mats.toeKick);
  kickMesh.castShadow = true;
  g.add(kickMesh);

  // Counter body
  const bodyMesh = new THREE.Mesh(
    extrudeXZ(outerShape, counterH - 0.12, platformH + 0.09, 0.02, 0.02, 48),
    mats.matteWhiteCounter
  );
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);

  // Under-lip warm LED strips along front & rear flanks
  for (const sz of [1.185, -1.185]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.018, 0.018), mats.ledCove);
    led.position.set(0, platformH + counterH - 0.032, sz);
    g.add(led);
  }

  // Smooth rounded countertop rim
  const topOuter = createRoundedRectShape(6.1, 2.45, 1.12);
  const topHole = createRoundedRectShape(4.85, 1.2, 0.52);
  topOuter.holes.push(topHole);
  const topMesh = new THREE.Mesh(
    extrudeXZ(topOuter, 0.055, platformH + counterH - 0.03, 0.02, 0.016, 48),
    mats.counterTop
  );
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  g.add(topMesh);

  const topY = platformH + counterH + 0.022;

  // Front & Rear recessed backlit citraaha: sign panels
  const signFront = createFlatBacklitSign(2.15, 0.64, mats);
  signFront.position.set(0, platformH + 0.53, 1.185);
  g.add(signFront);

  const signRear = createFlatBacklitSign(2.15, 0.64, mats);
  signRear.position.set(0, platformH + 0.53, -1.185);
  signRear.rotation.y = Math.PI;
  g.add(signRear);

  // 3. Low-to-High Sweeping Curved Glass Dividers with Brushed-Gold Framing
  // Rear concourse sweeping divider curving gracefully around both pill ends
  const rearPts: THREE.Vector2[] = [];
  const segs = 48;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    if (t < 0.22) {
      const a = THREE.MathUtils.lerp(0.25, Math.PI * 0.5, t / 0.22);
      rearPts.push(new THREE.Vector2(-2.15 - Math.cos(a) * 1.48, -0.05 - Math.sin(a) * 1.58));
    } else if (t <= 0.78) {
      const u = (t - 0.22) / 0.56;
      rearPts.push(new THREE.Vector2(THREE.MathUtils.lerp(-2.15, 2.15, u), -1.63));
    } else {
      const a = THREE.MathUtils.lerp(Math.PI * 0.5, 0.25, (t - 0.78) / 0.22);
      rearPts.push(new THREE.Vector2(2.15 + Math.cos(a) * 1.48, -0.05 - Math.sin(a) * 1.58));
    }
  }
  const rearScreen = createSweepingGlassEnclosure(
    rearPts,
    (t) => {
      const edge = Math.min(t / 0.22, (1 - t) / 0.22, 1);
      const smooth = edge * edge * (3 - 2 * edge);
      return 1.02 + 1.48 * smooth;
    },
    platformH,
    mats,
    8
  );
  g.add(rearScreen);

  // Large Woven Jute citraaha: Icon Sculpture centered on rear glass wall
  const linearJuteEmblem = createJuteIconLogo(mats, 1.48, 0);
  linearJuteEmblem.position.set(0, platformH + 1.68, -1.6);
  g.add(linearJuteEmblem);

  // 4. Linear Zoning: Left Grab-and-Go Shelf | Center Juicing & Sink | Right POS Checkout
  // Left End: Multi-Tier Grab-and-Go Bottled Juice Display Shelf
  const grabShelf = createGrabAndGoShelf(mats, 1.48);
  grabShelf.position.set(-1.72, topY, 0.72);
  g.add(grabShelf);

  const leftBasket = createOrangeBasket(mats, 0.22);
  leftBasket.position.set(-2.55, topY, 0.05);
  g.add(leftBasket);

  // Center Prep Bench & Under-Counter Refrigeration
  const centerBench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 0.62), mats.stainlessSteel);
  centerBench.position.set(0, platformH + 0.46, -0.25);
  centerBench.castShadow = true;
  g.add(centerBench);

  const fridge1 = createUnderCounterFridge(1.1, 0.84, 0.46, mats);
  fridge1.position.set(-0.9, platformH, -0.15);
  g.add(fridge1);

  const fridge2 = createUnderCounterFridge(1.1, 0.84, 0.46, mats);
  fridge2.position.set(0.9, platformH, -0.15);
  g.add(fridge2);

  // Dual Commercial Automatic Orange Juicers centered
  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.36, platformH + 0.92, -0.22);
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.36, platformH + 0.92, -0.22);
  g.add(juicer2);

  // Prep Sink & Espresso side-by-side along inner counter
  const sink = createPrepSink(mats);
  sink.position.set(-1.24, platformH + 0.92, -0.22);
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(1.15, platformH + 0.92, -0.22);
  g.add(espresso);

  // Baristas
  const b1 = createBaristaFigure(mats, 'juicing');
  b1.position.set(-0.15, platformH, 0.32);
  b1.rotation.y = Math.PI;
  g.add(b1);

  const b2 = createBaristaFigure(mats, 'serving');
  b2.position.set(1.55, platformH, 0.25);
  g.add(b2);

  // Right End: POS Checkout + Menu Stand + Counter Bottles
  const pos = createPosTerminal(mats);
  pos.position.set(1.62, topY, 0.88);
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(1.05, topY, 0.92);
  g.add(menu);

  const rightBottles = createBottleDisplay(mats, 5, 2, 0.088);
  rightBottles.position.set(2.28, topY, 0.72);
  rightBottles.rotation.y = 0.22;
  g.add(rightBottles);

  const frontBasket = createOrangeBasket(mats, 0.21);
  frontBasket.position.set(0.32, topY, 0.92);
  g.add(frontBasket);

  // 5. TWO Overhead Glowing Citrus-Slice Ring Lights aligned along counter length
  const haloLeft = createCitrusRingLight(mats, {
    outerRadius: 1.48,
    innerRadius: 0.84,
    heightY: 3.35,
    rodCount: 6,
    lightIntensity: 4.8,
  });
  haloLeft.group.position.x = -1.65;
  g.add(haloLeft.group);

  const haloRight = createCitrusRingLight(mats, {
    outerRadius: 1.48,
    innerRadius: 0.84,
    heightY: 3.35,
    rodCount: 6,
    lightIntensity: 4.8,
  });
  haloRight.group.position.x = 1.65;
  g.add(haloRight.group);

  return {
    id: 'linear',
    name: 'Linear Inline Concourse',
    shortLabel: '02 · Linear Concourse',
    footprintSpec: '7.6m × 3.85m Platform · Dual Ring Lights · 27.2 m²',
    summary:
      'Elongated pill-shaped concourse bar optimized for directional airport footfall—zoned cleanly from Grab & Go bottle shelving to live central juicing and express POS checkout.',
    group: g,
    ringLights: [haloLeft.light, haloRight.light],
    cameras: {
      overview: { position: [6.4, 3.65, 7.1], target: [0, 1.35, 0] },
      customer: { position: [0.85, 1.62, 5.2], target: [0, 1.15, 0.15] },
      barista: { position: [0, 6.6, 2.55], target: [0, 1.05, 0] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Central Juicing & Service Line',
        subtitle: 'Dual Commercial Juicers + Prep Bench',
        worldPos: [0, 2.08, -0.18],
        camera: { position: [1.2, 2.25, 2.95], target: [0, 1.38, -0.1] },
        dimensions: '3.2m Linear Stainless Line · 2 Staff Stations',
        materials: ['304 Brushed Stainless', 'Commercial Citrus Presses', 'Under-Counter Cold Storage'],
        description:
          'Streamlined inline production bench aligning dual automatic juicers, rinsing sink, and wellness infusion unit for rapid peak-hour throughput along high-traffic concourses.',
        metrics: [
          { label: 'Service Flow', value: 'Left-to-Right Linear' },
          { label: 'Throughput', value: 'High-Speed Concourse' },
        ],
      },
      {
        id: 'signage',
        title: 'Front & Rear Backlit Signage',
        subtitle: 'Elongated Recessed Brand Fascia',
        worldPos: [0, 0.64, 1.24],
        camera: { position: [0.65, 1.28, 4.3], target: [0, 0.68, 1.1] },
        dimensions: '2.15m × 0.64m · Dual Concourse Faces',
        materials: ['Matte White Cabinetry', 'Brushed Bronze Lettering', 'Warm Halo Backlight'],
        description:
          'Wide backlit citraaha: architectural panels on both concourse-facing sides anchor the long pill silhouette and draw departing passengers from down the walkway.',
        metrics: [
          { label: 'Sign Width', value: '2.15m Wide Format' },
          { label: 'Halo Accent', value: 'Under-Lip Warm Cove' },
        ],
      },
      {
        id: 'grab-and-go',
        title: '3-Tier Grab & Go Bottle Bar',
        subtitle: 'Dedicated Self-Pick Chilled Display',
        worldPos: [-1.72, 1.62, 0.84],
        camera: { position: [-3.4, 2.0, 3.25], target: [-1.68, 1.38, 0.65] },
        dimensions: '1.48m × 0.72m · 3 Illuminated Glass Tiers',
        materials: ['Tempered Glass Shelves', 'Brushed Gold Stanchions', '2700K Shelf LEDs'],
        description:
          'Dedicated multi-tier chilled display at the approach end stocked with JustPure, ZingShield, and OasisMint bottles for passengers with tight boarding windows.',
        metrics: [
          { label: 'Shelf Capacity', value: '90+ Bottled SKUs' },
          { label: 'Checkout', value: 'Express Right-End POS' },
        ],
      },
      {
        id: 'halo',
        title: 'Twin Citrus Halo Ring Lights',
        subtitle: 'Dual Aligned Overhead Pendants',
        worldPos: [1.65, 3.42, 0.75],
        camera: { position: [4.6, 3.7, 5.2], target: [0.4, 3.1, 0] },
        dimensions: '2 × Ø 2.96m Rings · 3.3m Center-to-Center',
        materials: ['Brushed Brass Rim', '12-Segment Citrus Diffuser', '12 Gold Suspension Rods'],
        description:
          'Two synchronized glowing orange-slice ring pendants trace the elongated concourse geometry, creating a cohesive sunlit canopy along the entire 6-meter bar.',
        metrics: [
          { label: 'Light Array', value: 'Twin Synchronized Rings' },
          { label: 'Elevation', value: '3.35m AFFL' },
        ],
      },
    ],
  };
}

// ============================================================================
// VARIATION 3: SCULPTURAL WAVE / ASYMMETRIC LAYOUT
// ============================================================================
function createWaveClosedPoints(scaleX: number, scaleZ: number, segs = 72): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    // Organic kidney / S-wave closed parametric contour
    const x = Math.cos(a) * scaleX + Math.sin(a * 2) * (scaleX * 0.14);
    const z = Math.sin(a) * scaleZ + Math.sin(a * 2) * (scaleZ * 0.24) + Math.cos(a * 3) * (scaleZ * 0.08);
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
  const platformH = 0.08;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 8.6, 5.8, 7.1, 4.4, platformH, mats);

  // 1. Contoured S-Curve / Kidney-Shaped Warm Oak Wood Platform
  const platPts = createWaveClosedPoints(3.65, 2.25, 84);
  const platShape = shapeFromPoints(platPts);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.04, 0.02, 24);
  applyPlanarXZUVs(platGeo, 0.25);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // 2. Flowing Wave Matte-White Counter (Primary 1.02m height + Sculpted 0.88m Lower Pickup Lobe!)
  const outerPts = createWaveClosedPoints(2.72, 1.52, 84);
  const innerPts = createWaveClosedPoints(2.12, 0.96, 84).reverse();

  const kickShape = shapeFromPoints(createWaveClosedPoints(2.64, 1.45, 72));
  const kick = new THREE.Mesh(extrudeXZ(kickShape, 0.1, platformH, 0.01, 0.01, 20), mats.toeKick);
  kick.castShadow = true;
  g.add(kick);

  const counterShape = shapeFromPoints(outerPts);
  counterShape.holes.push(pathFromPoints(innerPts));

  const body = new THREE.Mesh(
    extrudeXZ(counterShape, counterH - 0.12, platformH + 0.09, 0.022, 0.02, 24),
    mats.matteWhiteCounter
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Warm LED cove tracing the exact flowing wave perimeter
  const ledCurvePts = outerPts.map((p) => new THREE.Vector3(p.x * 1.005, platformH + counterH - 0.03, p.y * 1.005));
  const ledCurve = new THREE.CatmullRomCurve3(ledCurvePts, true);
  const ledWave = new THREE.Mesh(new THREE.TubeGeometry(ledCurve, 96, 0.012, 8, true), mats.ledCove);
  g.add(ledWave);

  // Rounded countertop cap
  const topOuter = shapeFromPoints(createWaveClosedPoints(2.78, 1.58, 84));
  topOuter.holes.push(pathFromPoints(createWaveClosedPoints(2.08, 0.92, 84).reverse()));
  const topCap = new THREE.Mesh(
    extrudeXZ(topOuter, 0.055, platformH + counterH - 0.03, 0.02, 0.016, 24),
    mats.counterTop
  );
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  g.add(topCap);

  // Sculptural stepped lower pickup shelf lobe nested on the front-right wave recess (h = 0.86m)
  const pickupLobe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.86, 36),
    mats.matteWhiteCounter
  );
  pickupLobe.scale.set(1.35, 1, 0.72);
  pickupLobe.position.set(1.95, platformH + 0.43, 1.18);
  pickupLobe.rotation.y = -0.28;
  pickupLobe.castShadow = true;
  pickupLobe.receiveShadow = true;
  g.add(pickupLobe);

  const pickupTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.71, 0.71, 0.04, 36),
    mats.counterTop
  );
  pickupTop.scale.set(1.35, 1, 0.72);
  pickupTop.position.set(1.95, platformH + 0.87, 1.18);
  pickupTop.rotation.y = -0.28;
  g.add(pickupTop);

  const topY = platformH + counterH + 0.022;

  // Integrated recessed backlit citraaha: sign along the primary front convex wave swell
  const waveSign = createCurvedBacklitSign(2.55, 0.76, 0.62, -0.14, platformH + 0.53, mats);
  waveSign.position.set(-0.22, 0, -0.78);
  g.add(waveSign);

  // 3. Sweeping Undulating Glass Panels Framed in Brushed Gold along the Rear & Side Wave
  const railPts: THREE.Vector2[] = [];
  const waveSegs = 56;
  for (let i = 0; i <= waveSegs; i++) {
    const a = THREE.MathUtils.lerp(-Math.PI * 0.98, Math.PI * 0.16, i / waveSegs);
    const rx = 3.35;
    const rz = 2.02;
    const x = Math.cos(a) * rx + Math.sin(a * 2) * (rx * 0.14);
    const z = Math.sin(a) * rz + Math.sin(a * 2) * (rz * 0.24) + Math.cos(a * 3) * (rz * 0.08);
    railPts.push(new THREE.Vector2(x, z));
  }
  const waveScreen = createSweepingGlassEnclosure(
    railPts,
    (t) => {
      // Rhythmic double-crest sculptural undulation!
      const env = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
      const waveUndul = 0.26 * Math.sin(t * Math.PI * 3 - 0.4);
      return 1.02 + Math.max(0, (1.42 + waveUndul) * Math.pow(env, 0.65));
    },
    platformH,
    mats,
    8
  );
  g.add(waveScreen);

  // Large Woven Jute citraaha: Icon Sculpture centered on undulating rear glass wall
  const waveJuteEmblem = createJuteIconLogo(mats, 1.48, 3.8);
  waveJuteEmblem.position.set(-0.2, platformH + 1.72, -1.96);
  waveJuteEmblem.rotation.y = 0.08;
  g.add(waveJuteEmblem);

  // 4. Inner Stainless Prep Core & Equipment nested inside the S-Curve
  const prepBench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.92, 0.64), mats.stainlessSteel);
  prepBench.position.set(-0.35, platformH + 0.46, -0.12);
  prepBench.rotation.y = 0.14;
  prepBench.castShadow = true;
  g.add(prepBench);

  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.82, platformH + 0.92, -0.05);
  juicer1.rotation.y = 0.15;
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(-0.08, platformH + 0.92, -0.16);
  juicer2.rotation.y = 0.15;
  g.add(juicer2);

  const sink = createPrepSink(mats);
  sink.position.set(-1.55, platformH + 0.92, -0.02);
  sink.rotation.y = 0.3;
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(0.68, platformH + 0.92, -0.25);
  espresso.rotation.y = -0.2;
  g.add(espresso);

  const b1 = createBaristaFigure(mats, 'juicing');
  b1.position.set(-0.45, platformH, 0.48);
  b1.rotation.y = Math.PI + 0.12;
  g.add(b1);

  const b2 = createBaristaFigure(mats, 'serving');
  b2.position.set(1.05, platformH, 0.32);
  b2.rotation.y = 0.35;
  g.add(b2);

  // Countertop POS, Menu, Bottles (on both main wave & lower stepped pickup counter!)
  const pos = createPosTerminal(mats);
  pos.position.set(1.25, topY, 1.05);
  pos.rotation.y = 0.25;
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(0.62, topY, 1.38);
  menu.rotation.y = 0.18;
  g.add(menu);

  const pickupBottles = createBottleDisplay(mats, 5, 2, 0.088);
  pickupBottles.position.set(1.95, platformH + 0.89, 1.2);
  pickupBottles.rotation.y = -0.28;
  g.add(pickupBottles);

  const shelf = createGrabAndGoShelf(mats, 1.18);
  shelf.position.set(1.88, topY, -0.28);
  shelf.rotation.y = -0.68;
  g.add(shelf);

  const basket1 = createOrangeBasket(mats, 0.23);
  basket1.position.set(-0.55, topY, 1.48);
  g.add(basket1);

  const basket2 = createOrangeBasket(mats, 0.2);
  basket2.position.set(-1.72, topY, 1.08);
  g.add(basket2);

  // 5. Asymmetrical Overlapping Cluster of TWO Glowing Citrus-Slice Ring Lights
  const haloPrimary = createCitrusRingLight(mats, {
    outerRadius: 1.72,
    innerRadius: 0.98,
    heightY: 3.52,
    rodCount: 6,
    lightIntensity: 5.5,
  });
  haloPrimary.group.position.set(-0.78, 0, -0.1);
  g.add(haloPrimary.group);

  const haloSecondary = createCitrusRingLight(mats, {
    outerRadius: 1.32,
    innerRadius: 0.74,
    heightY: 3.16,
    rodCount: 5,
    lightIntensity: 4.5,
  });
  haloSecondary.group.position.set(1.12, 0, 0.26);
  g.add(haloSecondary.group);

  return {
    id: 'wave',
    name: 'Sculptural Wave Island',
    shortLabel: '03 · Sculptural Wave',
    footprintSpec: '7.3m × 4.5m Contoured Oak · Overlapping Halos · 26.8 m²',
    summary:
      'Organic S-curve kidney-shaped island with dual counter heights for standing service and quick pickup, flowing undulating gold glass barriers, and two overlapping citrus ring lights.',
    group: g,
    ringLights: [haloPrimary.light, haloSecondary.light],
    cameras: {
      overview: { position: [5.6, 3.45, 6.2], target: [0.1, 1.35, 0] },
      customer: { position: [1.55, 1.62, 5.25], target: [0.2, 1.12, 0.2] },
      barista: { position: [0.1, 6.5, 2.4], target: [0, 1.05, 0] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Curved Live Juicing Core',
        subtitle: 'Ergonomic S-Curve Prep Bench',
        worldPos: [-0.45, 2.08, -0.1],
        camera: { position: [0.85, 2.25, 3.1], target: [-0.45, 1.35, -0.1] },
        dimensions: '2.3m Angled Stainless Bench · Dual Juicers',
        materials: ['304 Stainless Steel', 'Clear Acrylic Shields', 'Fresh Valencia Oranges'],
        description:
          'Positioned along the primary swell of the S-curve so travelers approaching from any diagonal witness fresh Valencia oranges cold-pressed live.',
        metrics: [
          { label: 'Ergonomics', value: 'Curved Staff Reach' },
          { label: 'Dual Height', value: '1.02m / 0.86m Counter' },
        ],
      },
      {
        id: 'signage',
        title: 'Convex Wave citraaha: Sign',
        subtitle: 'Spline-Curved Backlit Fascia',
        worldPos: [-0.55, 0.64, 1.72],
        camera: { position: [-0.15, 1.25, 4.45], target: [-0.45, 0.68, 1.5] },
        dimensions: '1.94m Curved Arc × 0.62m · Warm Cove',
        materials: ['Thermoformed Solid Surface', 'Bronze Sans Typography', 'Warm Perimeter LED'],
        description:
          'Custom thermoformed backlit niche hugging the flowing front curve, accented by a continuous warm LED wave strip under the counter lip.',
        metrics: [
          { label: 'Geometry', value: 'Continuous S-Spline' },
          { label: 'Glow Temp', value: '3000K Warm Gold' },
        ],
      },
      {
        id: 'grab-and-go',
        title: 'Stepped Pickup Lobe & Bottles',
        subtitle: 'Dual-Height Express Collection',
        worldPos: [1.95, 1.18, 1.22],
        camera: { position: [3.8, 1.85, 3.2], target: [1.65, 1.05, 0.95] },
        dimensions: '0.86m Lower Pickup Counter + Vertical Shelf',
        materials: ['Matte White Corian', 'Brushed Gold Shelving', 'Chilled 250ml Bottles'],
        description:
          'A sculptural lower pickup lobe separates quick bottle collection from standing orders, reducing queue friction while keeping JustPure, ZingShield, and OasisMint within effortless reach.',
        metrics: [
          { label: 'ADA Friendly', value: '0.86m Low Pickup Zone' },
          { label: 'Display', value: 'Lobe + 3-Tier Rack' },
        ],
      },
      {
        id: 'halo',
        title: 'Overlapping Citrus Halo Cluster',
        subtitle: 'Asymmetrical Staggered Ring Lights',
        worldPos: [0.35, 3.38, 0.15],
        camera: { position: [4.4, 3.85, 4.9], target: [0.15, 3.15, 0] },
        dimensions: 'Ø 3.44m @ 3.52m + Ø 2.64m @ 3.16m',
        materials: ['Brushed Brass Hoops', 'Amber Citrus Diffusers', '11 Suspension Rods'],
        description:
          'Two overlapping glowing citrus-slice rings suspended at staggered elevations mirror the kiosk’s asymmetrical S-curve and create a striking sculptural focal point.',
        metrics: [
          { label: 'Elevation Offset', value: '360mm Layered Depth' },
          { label: 'Visual Identity', value: 'Signature Atrium Art' },
        ],
      },
    ],
  };
}

// ============================================================================
// VARIATION 4: COMPACT CORNER / L-SHAPED JUNCTION LAYOUT
// ============================================================================
function buildCompactCorner(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const platformH = 0.08;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 5.9, 5.6, 4.7, 4.5, platformH, mats);

  // 1. Fitted Compact Rounded-Square / L-Friendly Warm Oak Wood Platform (4.7m x 4.4m)
  const platShape = createRoundedRectShape(4.7, 4.4, 0.95);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.04, 0.02, 36);
  applyPlanarXZUVs(platGeo, 0.25);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  // 2. Compact L-Shaped Matte-White Counter (Wrapping Front +Z and Right +X Junction Approaches)
  // Shape space: X is world X, Y is -world Z (so front +Z is negative Y in shape space!)
  const buildLShape = (pad = 0) => {
    const s = new THREE.Shape();
    const r = 0.34;
    // Outer L boundary: spans X in [-1.65-pad, 1.75+pad], shape-Y in [-1.55-pad, 1.55+pad]
    // Inner cutout at rear-left (X in [-1.65, 1.05], shape-Y in [-0.88, 1.55])
    const xL = -1.65 - pad;
    const xR = 1.75 + pad;
    const xIn = 1.08 - pad;
    const yBot = -1.55 - pad; // World +Z front edge
    const yIn = -0.88 + pad; // World +Z inner edge
    const yTop = 1.48 + pad; // World -Z rear end of right wing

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

  // Toe-kick base
  const kick = new THREE.Mesh(extrudeXZ(buildLShape(-0.05), 0.1, platformH, 0.01, 0.01, 24), mats.toeKick);
  kick.castShadow = true;
  g.add(kick);

  // L-Shaped matte-white counter body
  const lBody = new THREE.Mesh(
    extrudeXZ(buildLShape(0), counterH - 0.12, platformH + 0.09, 0.02, 0.02, 28),
    mats.matteWhiteCounter
  );
  lBody.castShadow = true;
  lBody.receiveShadow = true;
  g.add(lBody);

  // Smooth overhanging countertop
  const lTop = new THREE.Mesh(
    extrudeXZ(buildLShape(0.04), 0.055, platformH + counterH - 0.03, 0.02, 0.016, 28),
    mats.counterTop
  );
  lTop.castShadow = true;
  lTop.receiveShadow = true;
  g.add(lTop);

  // Warm under-lip LED strips along both front (+Z) and right (+X) customer facades
  const ledFront = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.018, 0.018), mats.ledCove);
  ledFront.position.set(0.05, platformH + counterH - 0.032, 1.56);
  g.add(ledFront);

  const ledSide = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 2.45), mats.ledCove);
  ledSide.position.set(1.76, platformH + counterH - 0.032, 0.02);
  g.add(ledSide);

  const topY = platformH + counterH + 0.022;

  // Prominent Front Recessed Backlit citraaha: Sign facing incoming passengers
  const frontSign = createFlatBacklitSign(2.05, 0.64, mats);
  frontSign.position.set(-0.05, platformH + 0.53, 1.562);
  g.add(frontSign);

  // Secondary Backlit citraaha: Sign on Right Concourse Leg
  const sideSign = createFlatBacklitSign(1.62, 0.58, mats);
  sideSign.position.set(1.762, platformH + 0.53, -0.05);
  sideSign.rotation.y = Math.PI / 2;
  g.add(sideSign);

  // 3. Sweeping Curved Tempered Glass Guardrails with Brushed-Gold Detailing
  // Wrapping around the rear-left corner (-X, -Z) and arching gracefully over the prep station!
  const cornerPts: THREE.Vector2[] = [];
  const segs = 46;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    if (t < 0.35) {
      // Left side going from front-left (+Z) toward rear-left corner (-Z)
      const u = t / 0.35;
      cornerPts.push(new THREE.Vector2(-2.05, THREE.MathUtils.lerp(1.45, -1.15, u)));
    } else if (t < 0.55) {
      // Smooth curved corner bend at rear-left
      const a = THREE.MathUtils.lerp(Math.PI, Math.PI * 1.5, (t - 0.35) / 0.2);
      cornerPts.push(new THREE.Vector2(-1.25 + Math.cos(a) * 0.8, -1.15 + Math.sin(a) * 0.8));
    } else {
      // Rear flank extending across behind juicers to rear-right edge
      const u = (t - 0.55) / 0.45;
      cornerPts.push(new THREE.Vector2(THREE.MathUtils.lerp(-1.25, 1.85, u), -1.95));
    }
  }
  const cornerScreen = createSweepingGlassEnclosure(
    cornerPts,
    (t) => {
      const start = THREE.MathUtils.smoothstep(t, 0.02, 0.24);
      const end = 1 - THREE.MathUtils.smoothstep(t, 0.78, 0.98);
      return 1.02 + 1.5 * start * end;
    },
    platformH,
    mats,
    7
  );
  g.add(cornerScreen);

  // Large Woven Jute citraaha: Icon Sculpture centered on rear glass wall
  const cornerJuteEmblem = createJuteIconLogo(mats, 1.44, 0);
  cornerJuteEmblem.position.set(-0.05, platformH + 1.68, -1.92);
  g.add(cornerJuteEmblem);

  // 4. Ergonomic Inner L-Workspace: Rear Stainless Prep Bench + Dual Juicers + Sink + Fridge
  const backBench = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.92, 0.65), mats.stainlessSteel);
  backBench.position.set(-0.35, platformH + 0.46, -1.12);
  backBench.castShadow = true;
  g.add(backBench);

  const fridge = createUnderCounterFridge(1.15, 0.84, 0.5, mats);
  fridge.position.set(-0.25, platformH, -1.04);
  g.add(fridge);

  // Dual Automatic Orange Juicers framed dramatically behind the front L-counter
  const juicer1 = createOrangeJuicer(mats, animatedDrums);
  juicer1.position.set(-0.55, platformH + 0.92, -1.06);
  g.add(juicer1);

  const juicer2 = createOrangeJuicer(mats, animatedDrums);
  juicer2.position.set(0.16, platformH + 0.92, -1.06);
  g.add(juicer2);

  // Prep Sink & Espresso unit
  const sink = createPrepSink(mats);
  sink.position.set(-1.26, platformH + 0.92, -1.06);
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(0.76, platformH + 0.92, -1.08);
  g.add(espresso);

  // Baristas inside compact ergonomic L-zone
  const b1 = createBaristaFigure(mats, 'juicing');
  b1.position.set(-0.25, platformH, -0.45);
  b1.rotation.y = Math.PI;
  g.add(b1);

  const b2 = createBaristaFigure(mats, 'serving');
  b2.position.set(0.68, platformH, 0.35);
  b2.rotation.y = 0.6;
  g.add(b2);

  // Countertop POS, Menu Stand, Bottled Orange Juice Display & Fresh Orange Baskets
  const pos = createPosTerminal(mats);
  pos.position.set(1.38, topY, 0.65);
  pos.rotation.y = Math.PI / 2 - 0.3;
  g.add(pos);

  const menu = createMenuStand(mats);
  menu.position.set(1.32, topY, 1.18);
  menu.rotation.y = 0.55;
  g.add(menu);

  const bottlesSide = createBottleDisplay(mats, 5, 2, 0.088);
  bottlesSide.position.set(1.42, topY, -0.35);
  bottlesSide.rotation.y = Math.PI / 2;
  g.add(bottlesSide);

  const bottlesFront = createBottleDisplay(mats, 4, 2, 0.088);
  bottlesFront.position.set(-1.05, topY, 1.24);
  g.add(bottlesFront);

  const basket = createOrangeBasket(mats, 0.22);
  basket.position.set(0.42, topY, 1.22);
  g.add(basket);

  // 5. Single Suspended Glowing Citrus-Slice Ring Light Centered Above the Corner Core
  const halo = createCitrusRingLight(mats, {
    outerRadius: 1.72,
    innerRadius: 0.98,
    heightY: 3.36,
    rodCount: 6,
    lightIntensity: 6.0,
  });
  halo.group.position.set(0.05, 0, -0.1);
  g.add(halo.group);

  return {
    id: 'corner',
    name: 'Compact L-Shaped Corner',
    shortLabel: '04 · Compact L-Corner',
    footprintSpec: '4.7m × 4.4m Junction Footprint · 20.1 m²',
    summary:
      'High-efficiency L-shaped corner kiosk engineered for tight airport terminal junctions—maximizing dual-corridor passenger visibility with a compact ergonomic prep core.',
    group: g,
    ringLights: [halo.light],
    cameras: {
      overview: { position: [5.1, 3.25, 5.5], target: [0.05, 1.3, 0] },
      customer: { position: [2.4, 1.62, 4.45], target: [0.15, 1.12, 0.15] },
      barista: { position: [0.1, 5.8, 2.1], target: [0, 1.05, -0.1] },
    },
    hotspots: [
      {
        id: 'juicing',
        title: 'Ergonomic L-Core Juicing Wall',
        subtitle: 'Dual Juicers, Sink & Cold Storage',
        worldPos: [-0.2, 2.08, -1.04],
        camera: { position: [1.1, 2.25, 2.4], target: [-0.2, 1.35, -0.95] },
        dimensions: '2.55m Integrated Stainless Prep Wall',
        materials: ['304 Brushed Stainless', 'Dual Commercial Presses', 'Chrome Gooseneck Sink'],
        description:
          'Tight, zero-waste rear stainless bench putting both automatic orange juicers, prep sink, and refrigeration within one step of both L-counter customer faces.',
        metrics: [
          { label: 'Footprint', value: 'Compact 20.1 m²' },
          { label: 'Staff Efficiency', value: '1–2 Barista Optimal' },
        ],
      },
      {
        id: 'signage',
        title: 'Junction-Facing citraaha: Signs',
        subtitle: 'Dual Perpendicular Backlit Faces',
        worldPos: [-0.05, 0.64, 1.62],
        camera: { position: [1.45, 1.25, 4.25], target: [0.25, 0.68, 1.25] },
        dimensions: '2.05m Front + 1.62m Side Backlit Panels',
        materials: ['Matte White Corian', 'Brushed Gold Trim', '3000K Backlit Halo'],
        description:
          'Dual perpendicular backlit citraaha: niches greet travelers approaching from intersecting airport piers—converting corner traffic into instant visual stops.',
        metrics: [
          { label: 'Sightlines', value: '270° Junction Coverage' },
          { label: 'Accent Light', value: 'Dual-Edge Warm Cove' },
        ],
      },
      {
        id: 'grab-and-go',
        title: 'Corner POS & Grab-and-Go Bar',
        subtitle: 'Dual-Access Bottled Display',
        worldPos: [1.42, 1.35, 0.15],
        camera: { position: [3.75, 1.85, 2.1], target: [1.2, 1.15, 0.25] },
        dimensions: 'Dual Bottle Runs + Corner Express POS',
        materials: ['250ml Glass Bottles', 'Touchscreen POS', 'Warm Oak Menu Stand'],
        description:
          'Angled corner ordering zone pairing touchscreen checkout with chilled rows of JustPure, ZingShield, and OasisMint bottles on both legs of the L-counter.',
        metrics: [
          { label: 'Queue Split', value: 'Order Side / Pickup Front' },
          { label: 'ROI Target', value: '6-Month Break-Even' },
        ],
      },
      {
        id: 'halo',
        title: 'Junction Citrus Halo Pendant',
        subtitle: 'Focused Overhead Citrus Beacon',
        worldPos: [0.05, 3.42, 0.95],
        camera: { position: [3.95, 3.6, 4.45], target: [0.05, 3.1, -0.1] },
        dimensions: 'Ø 3.44m Ring · 6 Brushed Gold Rods',
        materials: ['Brushed Brass Rim', '12-Segment Amber Diffuser', '2800K LED Core'],
        description:
          'Suspended squarely above the compact L-junction prep core, illuminating the stacked Valencia oranges and acting as a warm architectural landmark above terminal crowds.',
        metrics: [
          { label: 'Ring Scale', value: 'Ø 3.44m Compact Hero' },
          { label: 'Elevation', value: '3.36m AFFL' },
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
