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
  createPickupTokenDisplay,
  createPosTerminal,
  createPrepSink,
} from './equipment';

export type VariationId = 'circular' | 'linear' | 'wave' | 'corner';
export type CameraPresetId = 'overview' | 'sightline' | 'customer' | 'barista';

export interface CameraView {
  position: [number, number, number];
  target: [number, number, number];
}

export interface UpgradeHotspotSpec {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  worldPos: [number, number, number];
  camera: CameraView;
  gap: string;
  upgrade: string;
  impact: string;
}

export interface KioskVariationBuild {
  id: VariationId;
  name: string;
  shortLabel: string;
  footprintSpec: string;
  summary: string;
  group: THREE.Group;
  ringLights: THREE.PointLight[];
  upgradedOnlyMeshes: THREE.Object3D[];
  cameras: Record<CameraPresetId, CameraView>;
  hotspots: UpgradeHotspotSpec[];
}

function applyPlanarXZUVs(geo: THREE.BufferGeometry, scale = 0.34): void {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
  }
  uv.needsUpdate = true;
}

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
    radius + 0.024,
    radius + 0.024,
    height + 0.044,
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
    radius + 0.03,
    radius + 0.03,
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
  const trim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, height + 0.04, 0.036), mats.brushedGold);
  trim.position.z = 0.018;
  g.add(trim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mats.signPanel);
  face.position.z = 0.038;
  g.add(face);
  return g;
}

function createUnderCounterFridge(
  width: number,
  height: number,
  depth: number,
  mats: KioskMaterialPalette
): THREE.Group {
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

// Helper to build the 6 structured executive critique hotspots with per-layout 3D world positions & camera views
function buildExecutiveHotspots(cfg: {
  lightingPin: [number, number, number];
  lightingCam: CameraView;
  materialsPin: [number, number, number];
  materialsCam: CameraView;
  grabPin: [number, number, number];
  grabCam: CameraView;
  concoursePin: [number, number, number];
  concourseCam: CameraView;
  posPin: [number, number, number];
  posCam: CameraView;
  fasciaPin: [number, number, number];
  fasciaCam: CameraView;
}): UpgradeHotspotSpec[] {
  return [
    {
      id: 'skylight-lighting',
      index: 1,
      title: 'Architectural Skylight & Showcase Lighting',
      subtitle: 'Recessed Coffers + 3000K Juicing Core Spots',
      worldPos: cfg.lightingPin,
      camera: cfg.lightingCam,
      gap: 'Flat dark-grey terminal ceiling (#323740) and dim overhead strips washed out depth and left the fresh-pressing juicers under-lit.',
      upgrade: 'Recessed architectural skylight coffers casting natural daylight floor pools, calibrated warm/cool concourse sun key, and focused 3000K showcase spots over the dual presses.',
      impact: 'Elevates live citrus-pressing theatre across Daylight, Golden Hour, and Evening modes—turning the 10 m² core into an instant visual magnet.',
    },
    {
      id: 'pbr-materials',
      index: 2,
      title: 'Anisotropic Brass, Oak & Clearcoat Corian',
      subtitle: 'MeshPhysicalMaterial PBR + PMREM Reflections',
      worldPos: cfg.materialsPin,
      camera: cfg.materialsCam,
      gap: 'Low-roughness flat shaders made brushed brass, Corian worktops, and oak decking read as muted matte surfaces without crisp specular definition.',
      upgrade: 'Upgraded to anisotropic brushed brass (0.8), clearcoat Corian worktops (0.35), 2048px European oak grain with max anisotropy, and clearcoat terrazzo floor.',
      impact: 'Demonstrates flagship airport-retail build quality to regional leasing committees, validating premium F&B concession positioning.',
    },
    {
      id: 'grab-and-go-glass',
      index: 3,
      title: 'Illuminated 2700K Grab & Go Glass Display',
      subtitle: 'Beveled Tempered Tiers + Brass Stanchions',
      worldPos: cfg.grabPin,
      camera: cfg.grabCam,
      gap: 'Faint low-opacity display glass (0.16) visually flattened the chilled cold-pressed bottle assortment against the white counter.',
      upgrade: 'Crisp beveled tempered glass tiers framed with anisotropic brass stanchions and 2700K warm LED edge-grazing strips illuminating JustPure, ZingShield & OasisMint.',
      impact: 'Boosts impulse Grab & Go conversion for tight-connection passengers without expanding beyond the 10.0 m² footprint.',
    },
    {
      id: 'concourse-realism',
      index: 4,
      title: 'Airport Concourse Realism & Departure Sightlines',
      subtitle: 'Roof Trusses, Wayfinding, Seating & Queue Lanes',
      worldPos: cfg.concoursePin,
      camera: cfg.concourseCam,
      gap: 'Bare grey columns and an empty terminal shell lacked realistic airport scale, passenger flow cues, and gate-line architectural context.',
      upgrade: 'Added exposed roof trusses, hanging "Gates A1–A12 · International Departures" signage, curved lounge seating, planters, and Fresh Press / Grab & Go floor queue lanes.',
      impact: 'Proves seamless concourse integration and zero queue-spill friction during peak international departure waves.',
    },
    {
      id: 'pos-token-visibility',
      index: 5,
      title: 'High-Contrast Touch POS & Pickup Token Visibility',
      subtitle: 'Self-Order Pylon + #C-408 Ready Display (12m)',
      worldPos: cfg.posPin,
      camera: cfg.posCam,
      gap: 'Low-profile countertop POS offered no long-range order readiness feedback, risking congestion along the ordering perimeter.',
      upgrade: 'Upgraded to a high-contrast portrait self-order touch pylon paired with an elevated double-sided Pickup Token Display (#C-408 · Ready) legible 10–12m down the concourse.',
      impact: 'Separates ordering from collection, increases peak hourly throughput, and reassures time-pressed travelers of 45-second press times.',
    },
    {
      id: 'halo-fascia-contrast',
      index: 6,
      title: 'Citrus Halo Beacon & Backlit citraaha: Fascia',
      subtitle: 'Overhead Landmark + Grounded Cove Wash',
      worldPos: cfg.fasciaPin,
      camera: cfg.fasciaCam,
      gap: 'Weak under-counter cove illumination and flat contact shadows left the circular plinth visually ungrounded from the concourse floor.',
      upgrade: 'Strengthened warm LED under-counter cove wash onto the oak platform, added crisp plinth contact AO, and balanced the Citrus Halo ring + backlit citraaha: fascia contrast.',
      impact: 'Establishes unmistakable 360° wayfinding identity from across the terminal atrium while maintaining refined, glare-free executive polish.',
    },
  ];
}

// ============================================================================
// VARIATION 1: 360° CIRCULAR ISLAND POD — EXACT 10.0 m² (Ø 3.57m)
// ============================================================================
function buildCircularPod(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const upgradedOnlyMeshes: THREE.Object3D[] = [];
  const platformH = 0.075;
  const counterH = 1.02;
  const platR = 1.785;
  const outerR = 1.56;
  const innerR = 1.02;

  addGroundContactAndGlow(g, 4.45, 4.45, 3.72, 3.72, platformH, mats);

  // 1. Circular Warm Natural Oak Wood Platform (Exact 10.0 m² / Ø 3.57m)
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

  // 2. 360° Continuous Circular Matte-White Corian Counter (Ø 3.12m)
  const kick = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR - 0.055, outerR - 0.055, 0.095, 72),
    mats.toeKick
  );
  kick.position.y = platformH + 0.048;
  kick.castShadow = true;
  kick.receiveShadow = true;
  g.add(kick);

  const botLed = new THREE.Mesh(
    new THREE.TorusGeometry(outerR - 0.032, 0.013, 10, 72).rotateX(Math.PI / 2),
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
    new THREE.TorusGeometry(outerR + 0.008, 0.011, 10, 72).rotateX(Math.PI / 2),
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

  // 4. Sweeping Continuous Circular Tempered Glass Shell + Double-Sided Edge-Lit Jute Icon
  const buildArcPts = (startAng: number, endAng: number, r: number, segs = 64) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = THREE.MathUtils.lerp(startAng, endAng, i / segs);
      pts.push(new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r));
    }
    return pts;
  };

  const shellPts = buildArcPts(-Math.PI * 0.38, -Math.PI * 1.62, 1.67, 64);
  const circularGlassShell = createSweepingGlassEnclosure(
    shellPts,
    (t) => {
      const riseLeft = THREE.MathUtils.smoothstep(t, 0.02, 0.22);
      const dropRight = 1 - THREE.MathUtils.smoothstep(t, 0.78, 0.98);
      return 1.04 + 1.56 * riseLeft * dropRight;
    },
    platformH,
    mats,
    7
  );
  g.add(circularGlassShell);

  const juteEmblem = createJuteIconLogo(mats, 1.28, 1.66);
  juteEmblem.position.set(0, platformH + 1.78, -1.66);
  g.add(juteEmblem);

  // 5. Rear-Arc Live Pressing Equipment & Under-Counter Cold Storage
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

  const sink = createPrepSink(mats);
  sink.position.set(-1.26, topY - 0.005, -0.28);
  sink.rotation.y = Math.PI / 2 - 0.2;
  sink.scale.setScalar(0.88);
  g.add(sink);

  const espresso = createEspressoUnit(mats);
  espresso.position.set(1.24, topY, -0.34);
  espresso.rotation.y = -Math.PI / 2 + 0.28;
  espresso.scale.setScalar(0.88);
  g.add(espresso);

  for (const ang of [Math.PI, Math.PI * 0.62, -Math.PI * 0.62]) {
    const fridge = createUnderCounterFridge(0.68, 0.82, 0.36, mats);
    const fr = innerR + 0.14;
    fridge.position.set(Math.sin(ang) * fr, platformH, Math.cos(ang) * fr);
    fridge.rotation.y = ang + Math.PI;
    g.add(fridge);
  }

  const barista1 = createBaristaFigure(mats, 'juicing');
  barista1.position.set(-0.42, platformH, -0.38);
  barista1.rotation.y = Math.PI - 0.25;
  g.add(barista1);

  const barista2 = createBaristaFigure(mats, 'serving');
  barista2.position.set(0.45, platformH, 0.42);
  barista2.rotation.y = 0.48;
  g.add(barista2);

  // 6. Front Ordering Arc: Self-Order Touch Pylon, Pickup Token Display, 2700K Illuminated Grab & Go Glass Bar
  const pos = createPosTerminal(mats);
  pos.position.set(0.56, topY, 1.14);
  pos.rotation.y = 0.44;
  pos.scale.setScalar(0.92);
  g.add(pos);

  // Elevated Concourse Pickup Token Display (#C-408 · Ready) readable 10–12m away
  const tokenDisplay = createPickupTokenDisplay(mats);
  tokenDisplay.position.set(-0.08, topY, 1.24);
  tokenDisplay.rotation.y = -0.05;
  g.add(tokenDisplay);
  upgradedOnlyMeshes.push(tokenDisplay);

  const menu = createMenuStand(mats);
  menu.position.set(-0.66, topY, 1.08);
  menu.rotation.y = -0.5;
  menu.scale.setScalar(0.9);
  g.add(menu);

  // Upgraded 2-Tier Illuminated 2700K Beveled Glass Grab & Go Bottle Bar on Front-Right Arc
  const grabShelf = createGrabAndGoShelf(mats, 0.78, 2);
  grabShelf.position.set(1.06, topY, 0.68);
  grabShelf.rotation.y = 0.96;
  g.add(grabShelf);

  const bottlesLeft = createBottleDisplay(mats, 4, 2, 0.082);
  bottlesLeft.position.set(-1.12, topY, 0.58);
  bottlesLeft.rotation.y = -1.08;
  g.add(bottlesLeft);

  const basket1 = createOrangeBasket(mats, 0.18);
  basket1.position.set(-0.28, topY, 1.25);
  g.add(basket1);

  // 7. Overhead Glowing Citrus-Slice Pendant Ring Light (Ø 2.84m)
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
      'Precision 10.0 m² circular island pod with recessed concourse skylights, anisotropic brass & clearcoat Corian finishes, 2700K Grab & Go display, and elevated Pickup Token display.',
    group: g,
    ringLights: [halo.light],
    upgradedOnlyMeshes,
    cameras: {
      overview: { position: [2.25, 2.48, 5.35], target: [0, 1.38, 0] },
      sightline: { position: [4.8, 2.15, 9.4], target: [0, 1.65, -1.2] },
      customer: { position: [0.95, 1.56, 3.65], target: [0.05, 1.15, 0.05] },
      barista: { position: [0.1, 4.75, 1.75], target: [0, 1.0, 0] },
    },
    hotspots: buildExecutiveHotspots({
      lightingPin: [0, 2.08, -1.2],
      lightingCam: { position: [1.05, 2.25, 1.75], target: [0, 1.48, -1.18] },
      materialsPin: [-1.42, 1.08, 0.55],
      materialsCam: { position: [-2.95, 1.65, 2.2], target: [-0.95, 0.82, 0.35] },
      grabPin: [1.08, 1.56, 0.72],
      grabCam: { position: [2.55, 1.72, 1.85], target: [1.02, 1.32, 0.65] },
      concoursePin: [-3.8, 3.35, -5.8],
      concourseCam: { position: [4.6, 2.35, 9.2], target: [-0.8, 2.1, -3.5] },
      posPin: [0.22, 1.82, 1.24],
      posCam: { position: [1.35, 1.78, 3.15], target: [0.2, 1.42, 1.15] },
      fasciaPin: [0.68, 0.9, 1.46],
      fasciaCam: { position: [0.85, 1.25, 3.55], target: [0, 0.85, 1.35] },
    }),
  };
}

// ============================================================================
// VARIATION 2: LINEAR / INLINE CONCOURSE — EXACT 10.0 m² (4.70m × 2.25m)
// ============================================================================
function buildLinearConcourse(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const upgradedOnlyMeshes: THREE.Object3D[] = [];
  const platformH = 0.075;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 5.5, 3.1, 4.7, 2.35, platformH, mats);

  const platShape = createRoundedRectShape(4.7, 2.25, 0.85);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.032, 0.016, 48);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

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

  const signFront = createFlatBacklitSign(1.68, 0.56, mats);
  signFront.position.set(0, platformH + 0.52, 0.93);
  g.add(signFront);

  const signRear = createFlatBacklitSign(1.68, 0.56, mats);
  signRear.position.set(0, platformH + 0.52, -0.93);
  signRear.rotation.y = Math.PI;
  g.add(signRear);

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

  const linearJuteEmblem = createJuteIconLogo(mats, 1.24, 0);
  linearJuteEmblem.position.set(0, platformH + 1.72, -1.04);
  g.add(linearJuteEmblem);

  // 3-Tier Illuminated 2700K Grab & Go Glass Display at Left Concourse Approach
  const grabShelf = createGrabAndGoShelf(mats, 1.08, 3);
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

  const tokenDisplay = createPickupTokenDisplay(mats);
  tokenDisplay.position.set(0.45, topY, 0.72);
  g.add(tokenDisplay);
  upgradedOnlyMeshes.push(tokenDisplay);

  const menu = createMenuStand(mats);
  menu.position.set(-0.34, topY, 0.72);
  menu.scale.setScalar(0.88);
  g.add(menu);

  const rightBottles = createBottleDisplay(mats, 4, 2, 0.082);
  rightBottles.position.set(1.66, topY, 0.52);
  rightBottles.rotation.y = 0.25;
  g.add(rightBottles);

  const frontBasket = createOrangeBasket(mats, 0.18);
  frontBasket.position.set(0.02, topY, 0.72);
  g.add(frontBasket);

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
      'High-throughput 10.0 m² inline concourse pill counter with 3-tier 2700K Grab & Go display, central press galley, and express POS + Pickup Token display.',
    group: g,
    ringLights: [haloLeft.light, haloRight.light],
    upgradedOnlyMeshes,
    cameras: {
      overview: { position: [4.35, 2.7, 4.95], target: [0, 1.22, 0] },
      sightline: { position: [5.1, 2.2, 9.6], target: [0, 1.65, -1.2] },
      customer: { position: [0.65, 1.56, 3.85], target: [0, 1.12, 0.1] },
      barista: { position: [0, 4.95, 1.9], target: [0, 1.0, 0] },
    },
    hotspots: buildExecutiveHotspots({
      lightingPin: [0, 2.0, -0.7],
      lightingCam: { position: [1.0, 2.15, 2.1], target: [0, 1.4, -0.65] },
      materialsPin: [-1.85, 1.08, 0.55],
      materialsCam: { position: [-3.3, 1.65, 2.3], target: [-1.25, 0.85, 0.35] },
      grabPin: [-1.18, 1.66, 0.74],
      grabCam: { position: [-2.55, 1.85, 2.35], target: [-1.14, 1.38, 0.62] },
      concoursePin: [-3.8, 3.35, -5.8],
      concourseCam: { position: [4.9, 2.35, 9.5], target: [-0.6, 2.05, -3.4] },
      posPin: [0.85, 1.78, 0.72],
      posCam: { position: [1.95, 1.75, 2.85], target: [0.78, 1.4, 0.68] },
      fasciaPin: [0, 0.62, 0.98],
      fasciaCam: { position: [0.65, 1.22, 3.35], target: [0, 0.8, 0.88] },
    }),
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
  const upgradedOnlyMeshes: THREE.Object3D[] = [];
  const platformH = 0.075;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 5.4, 3.6, 4.5, 2.85, platformH, mats);

  const platPts = createWaveClosedPoints(2.24, 1.38, 84);
  const platShape = shapeFromPoints(platPts);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.032, 0.016, 24);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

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
  pos.position.set(0.68, topY, 0.78);
  pos.rotation.y = 0.22;
  pos.scale.setScalar(0.88);
  g.add(pos);

  const tokenDisplay = createPickupTokenDisplay(mats);
  tokenDisplay.position.set(0.08, topY, 0.96);
  tokenDisplay.rotation.y = 0.12;
  g.add(tokenDisplay);
  upgradedOnlyMeshes.push(tokenDisplay);

  const menu = createMenuStand(mats);
  menu.position.set(-0.96, topY, 0.82);
  menu.rotation.y = -0.35;
  menu.scale.setScalar(0.88);
  g.add(menu);

  // 2-Tier 2700K Illuminated Grab & Go Glass Display on the stepped pickup lobe
  const waveGrabShelf = createGrabAndGoShelf(mats, 0.76, 2);
  waveGrabShelf.position.set(1.32, platformH + 0.89, 0.78);
  waveGrabShelf.rotation.y = -0.28;
  g.add(waveGrabShelf);

  const basket1 = createOrangeBasket(mats, 0.18);
  basket1.position.set(-0.46, topY, 0.98);
  g.add(basket1);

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
      'Organic 10.0 m² S-curve island with dual-height pickup counter, 2700K Grab & Go display, self-order pylon & Pickup Token display, and staggered overlapping ring lights.',
    group: g,
    ringLights: [haloPrimary.light, haloSecondary.light],
    upgradedOnlyMeshes,
    cameras: {
      overview: { position: [4.2, 2.65, 4.75], target: [0.05, 1.22, 0] },
      sightline: { position: [4.9, 2.2, 9.5], target: [0, 1.65, -1.2] },
      customer: { position: [1.1, 1.56, 3.8], target: [0.1, 1.1, 0.1] },
      barista: { position: [0.05, 4.85, 1.85], target: [0, 1.0, 0] },
    },
    hotspots: buildExecutiveHotspots({
      lightingPin: [-0.26, 2.0, -0.8],
      lightingCam: { position: [0.75, 2.12, 2.05], target: [-0.25, 1.38, -0.72] },
      materialsPin: [-1.62, 1.08, 0.35],
      materialsCam: { position: [-3.15, 1.65, 2.15], target: [-1.1, 0.85, 0.25] },
      grabPin: [1.32, 1.36, 0.78],
      grabCam: { position: [2.75, 1.68, 2.25], target: [1.22, 1.18, 0.72] },
      concoursePin: [-3.8, 3.35, -5.8],
      concourseCam: { position: [4.75, 2.35, 9.4], target: [-0.7, 2.05, -3.4] },
      posPin: [0.42, 1.78, 0.88],
      posCam: { position: [1.65, 1.75, 2.95], target: [0.35, 1.4, 0.85] },
      fasciaPin: [-0.36, 0.62, 1.22],
      fasciaCam: { position: [-0.05, 1.2, 3.45], target: [-0.32, 0.76, 1.05] },
    }),
  };
}

// ============================================================================
// VARIATION 4: COMPACT CORNER / L-SHAPED — EXACT 10.0 m² (3.25m × 3.15m)
// ============================================================================
function buildCompactCorner(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): KioskVariationBuild {
  const g = new THREE.Group();
  const upgradedOnlyMeshes: THREE.Object3D[] = [];
  const platformH = 0.075;
  const counterH = 1.02;

  addGroundContactAndGlow(g, 4.1, 4.0, 3.35, 3.25, platformH, mats);

  const platShape = createRoundedRectShape(3.25, 3.15, 0.52);
  const platGeo = extrudeXZ(platShape, platformH, 0, 0.032, 0.016, 36);
  applyPlanarXZUVs(platGeo, 0.34);
  const platform = new THREE.Mesh(platGeo, mats.oakPlatform);
  platform.receiveShadow = true;
  platform.castShadow = true;
  g.add(platform);

  const buildLShape = (pad = 0) => {
    const s = new THREE.Shape();
    const r = 0.24;
    const xL = -1.32 - pad;
    const xR = 1.38 + pad;
    const xIn = 0.86 - pad;
    const yBot = -1.26 - pad;
    const yIn = -0.74 + pad;
    const yTop = 1.18 + pad;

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

  const frontSign = createFlatBacklitSign(1.62, 0.56, mats);
  frontSign.position.set(-0.02, platformH + 0.52, 1.272);
  g.add(frontSign);

  const sideSign = createFlatBacklitSign(1.36, 0.52, mats);
  sideSign.position.set(1.392, platformH + 0.52, -0.04);
  sideSign.rotation.y = Math.PI / 2;
  g.add(sideSign);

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
  pos.position.set(1.1, topY, 0.58);
  pos.rotation.y = Math.PI / 2 - 0.35;
  pos.scale.setScalar(0.88);
  g.add(pos);

  const tokenDisplay = createPickupTokenDisplay(mats);
  tokenDisplay.position.set(0.55, topY, 1.02);
  tokenDisplay.rotation.y = 0.32;
  g.add(tokenDisplay);
  upgradedOnlyMeshes.push(tokenDisplay);

  const menu = createMenuStand(mats);
  menu.position.set(-0.25, topY, 1.02);
  menu.scale.setScalar(0.88);
  g.add(menu);

  // 2-Tier 2700K Illuminated Grab & Go Glass Display on the right junction counter leg
  const cornerGrabShelf = createGrabAndGoShelf(mats, 0.84, 2);
  cornerGrabShelf.position.set(1.12, topY, -0.32);
  cornerGrabShelf.rotation.y = Math.PI / 2;
  g.add(cornerGrabShelf);

  const bottlesFront = createBottleDisplay(mats, 4, 2, 0.08);
  bottlesFront.position.set(-0.85, topY, 0.98);
  g.add(bottlesFront);

  const basket = createOrangeBasket(mats, 0.18);
  basket.position.set(0.15, topY, 0.98);
  g.add(basket);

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
      'Ultra-efficient 10.0 m² junction-corner layout delivering 4.6m of counter frontage, illuminated 2700K Grab & Go leg, and 12m-readable Pickup Token display.',
    group: g,
    ringLights: [halo.light],
    upgradedOnlyMeshes,
    cameras: {
      overview: { position: [3.85, 2.55, 4.25], target: [0.02, 1.18, 0] },
      sightline: { position: [4.75, 2.15, 9.2], target: [0, 1.65, -1.2] },
      customer: { position: [1.85, 1.56, 3.45], target: [0.1, 1.08, 0.1] },
      barista: { position: [0.05, 4.55, 1.65], target: [0, 1.0, -0.08] },
    },
    hotspots: buildExecutiveHotspots({
      lightingPin: [-0.16, 1.98, -0.98],
      lightingCam: { position: [0.92, 2.1, 1.85], target: [-0.16, 1.38, -0.9] },
      materialsPin: [-1.25, 1.08, 0.72],
      materialsCam: { position: [-2.85, 1.65, 2.25], target: [-0.95, 0.85, 0.55] },
      grabPin: [1.14, 1.54, -0.32],
      grabCam: { position: [2.8, 1.72, 0.55], target: [1.08, 1.32, -0.32] },
      concoursePin: [-3.8, 3.35, -5.8],
      concourseCam: { position: [4.6, 2.35, 9.1], target: [-0.7, 2.05, -3.4] },
      posPin: [0.85, 1.78, 0.82],
      posCam: { position: [2.25, 1.75, 2.65], target: [0.78, 1.4, 0.78] },
      fasciaPin: [-0.02, 0.62, 1.32],
      fasciaCam: { position: [1.05, 1.2, 3.3], target: [0.15, 0.76, 1.02] },
    }),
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
