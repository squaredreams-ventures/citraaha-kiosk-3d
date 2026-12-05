import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { KioskMaterialPalette } from './materials';

// Helper to pack realistic Valencia orange pyramids inside hoppers & baskets
export function createOrangePile(
  mats: KioskMaterialPalette,
  radiusX: number,
  radiusZ: number,
  layers: number,
  orangeRadius = 0.043
): THREE.InstancedMesh {
  const positions: THREE.Vector3[] = [];
  const colors: THREE.Color[] = [];
  const basePalette = [
    new THREE.Color('#f78a14'),
    new THREE.Color('#fa961c'),
    new THREE.Color('#ea790c'),
    new THREE.Color('#ff9d22'),
    new THREE.Color('#f18110'),
  ];

  const step = orangeRadius * 1.78;
  let idx = 0;
  for (let l = 0; l < layers; l++) {
    const shrink = 1 - l * 0.21;
    const rx = Math.max(orangeRadius * 0.6, radiusX * shrink);
    const rz = Math.max(orangeRadius * 0.6, radiusZ * shrink);
    const y = orangeRadius + l * orangeRadius * 1.42;

    const nx = Math.max(1, Math.floor((rx * 2) / step));
    const nz = Math.max(1, Math.floor((rz * 2) / step));

    for (let ix = -nx; ix <= nx; ix++) {
      for (let iz = -nz; iz <= nz; iz++) {
        const x = ix * step * 0.52 + ((l % 2) * step * 0.25);
        const z = iz * step * 0.52 + ((ix % 2) * step * 0.2);
        const norm = (x * x) / (rx * rx + 0.0001) + (z * z) / (rz * rz + 0.0001);
        if (norm <= 1.0) {
          const jitterX = Math.sin(idx * 12.9898) * 0.008;
          const jitterZ = Math.cos(idx * 78.233) * 0.008;
          const jitterY = Math.sin(idx * 45.164) * 0.005;
          positions.push(new THREE.Vector3(x + jitterX, y + jitterY, z + jitterZ));
          colors.push(basePalette[idx % basePalette.length]);
          idx++;
        }
      }
    }
  }

  const geo = new THREE.SphereGeometry(orangeRadius, 14, 12);
  const mesh = new THREE.InstancedMesh(geo, mats.orangeFruit, positions.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  positions.forEach((p, i) => {
    dummy.position.copy(p);
    dummy.rotation.set(i * 0.7, i * 1.3, i * 0.5);
    const s = 0.94 + ((i * 37) % 13) * 0.01;
    dummy.scale.set(s, s * 0.96, s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, colors[i]);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

export function createOrangeJuicer(
  mats: KioskMaterialPalette,
  animatedDrums: THREE.Object3D[]
): THREE.Group {
  const g = new THREE.Group();

  // Stainless steel lower cabinet / base pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.42), mats.stainlessSteel);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Drip tray & grille at front
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.16), mats.darkStainless);
  tray.position.set(0, 0.235, 0.2);
  g.add(tray);

  // Main brushed-stainless juicer tower body
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.3), mats.stainlessSteel);
  tower.position.set(0, 0.48, -0.04);
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  // Clear acrylic pressing chamber housing at front
  const chamberBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.04), mats.darkStainless);
  chamberBack.position.set(0, 0.52, 0.12);
  g.add(chamberBack);

  // Twin rotary orange pressing drums inside chamber (animated!)
  const drumGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.08, 18);
  drumGeo.rotateX(Math.PI / 2);
  const drumMat = mats.orangeFruit;

  const leftDrum = new THREE.Group();
  leftDrum.position.set(-0.085, 0.54, 0.16);
  const ldMesh = new THREE.Mesh(drumGeo, drumMat);
  const ldHub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 10).rotateX(Math.PI / 2), mats.chrome);
  leftDrum.add(ldMesh, ldHub);
  g.add(leftDrum);
  animatedDrums.push(leftDrum);

  const rightDrum = new THREE.Group();
  rightDrum.position.set(0.085, 0.54, 0.16);
  const rdMesh = new THREE.Mesh(drumGeo, drumMat);
  const rdHub = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 10).rotateX(Math.PI / 2), mats.chrome);
  rightDrum.add(rdMesh, rdHub);
  g.add(rightDrum);
  animatedDrums.push(rightDrum);

  // Lower press cups
  for (const sx of [-0.085, 0.085]) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.062, 0.07, 16).rotateX(Math.PI / 2),
      mats.orangeFruit
    );
    cup.position.set(sx, 0.41, 0.16);
    g.add(cup);
  }

  // Clear front acrylic pressing shield
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.36, 0.11), mats.temperedGlass);
  shield.position.set(0, 0.5, 0.175);
  g.add(shield);

  // Chrome spout & pouring glass filled with fresh orange juice
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.07, 12), mats.chrome);
  spout.position.set(0, 0.34, 0.21);
  g.add(spout);

  // Falling golden juice stream
  const stream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.006, 0.09, 8),
    mats.juiceOrange
  );
  stream.position.set(0, 0.295, 0.21);
  g.add(stream);

  // Clear tumbler with vibrant orange juice
  const cupGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.028, 0.11, 16),
    mats.bottleGlass
  );
  cupGlass.position.set(0, 0.305, 0.21);
  g.add(cupGlass);

  const cupJuice = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.025, 0.085, 16),
    mats.juiceOrange
  );
  cupJuice.position.set(0, 0.295, 0.21);
  g.add(cupJuice);

  // Stainless feeder chute neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.14, 16), mats.stainlessSteel);
  neck.position.set(0, 0.8, 0.02);
  g.add(neck);

  // Wide clear-acrylic & stainless wire top orange hopper basket
  const hopperRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.01, 10, 32).rotateX(Math.PI / 2),
    mats.stainlessSteel
  );
  hopperRim.position.set(0, 1.03, 0.02);
  g.add(hopperRim);

  const hopperWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.14, 0.2, 24, 1, true),
    mats.temperedGlass
  );
  hopperWall.position.set(0, 0.93, 0.02);
  g.add(hopperWall);

  // Overflowing pile of bright Valencia oranges in the top hopper
  const pile = createOrangePile(mats, 0.24, 0.24, 3, 0.043);
  pile.position.set(0, 0.87, 0.02);
  g.add(pile);

  return g;
}

export function createPrepSink(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // Stainless sink rim
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.44), mats.stainlessSteel);
  rim.position.y = 0.01;
  g.add(rim);

  // Recessed dark stainless basin
  const basin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.025, 0.36), mats.darkStainless);
  basin.position.y = 0.012;
  g.add(basin);

  // Curved chrome gooseneck faucet
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, -0.18),
    new THREE.Vector3(0, 0.26, -0.18),
    new THREE.Vector3(0, 0.33, -0.1),
    new THREE.Vector3(0, 0.26, -0.02),
  ]);
  const faucet = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.013, 10, false), mats.chrome);
  faucet.castShadow = true;
  g.add(faucet);

  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 8), mats.chrome);
  lever.rotation.z = -0.8;
  lever.position.set(0.055, 0.08, -0.18);
  g.add(lever);

  return g;
}

export function createEspressoUnit(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.34), mats.stainlessSteel);
  body.position.y = 0.18;
  body.castShadow = true;
  g.add(body);

  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.3), mats.darkStainless);
  topRail.position.y = 0.37;
  g.add(topRail);

  const groupHead = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.06, 14), mats.chrome);
  groupHead.position.set(0, 0.24, 0.18);
  g.add(groupHead);

  const portafilter = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.12, 8).rotateX(Math.PI / 2), mats.posBody);
  portafilter.position.set(0, 0.2, 0.24);
  g.add(portafilter);

  return g;
}

export function createPosTerminal(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // Weighted matte-charcoal architectural plinth with subtle brushed-brass foot trim
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.036, 0.24), mats.posBody);
  base.position.y = 0.018;
  base.castShadow = true;
  g.add(base);

  const brassFoot = new THREE.Mesh(new THREE.BoxGeometry(0.268, 0.008, 0.248), mats.brushedGold);
  brassFoot.position.y = 0.006;
  g.add(brassFoot);

  // Sleek tapered architectural pylon neck
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.26, 0.055), mats.posBody);
  neck.position.set(0, 0.145, -0.025);
  neck.rotation.x = -0.18;
  neck.castShadow = true;
  g.add(neck);

  // High-contrast portrait self-order touchscreen bezel + luminous UI screen
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 0.34, 0.012);
  screenGroup.rotation.x = -0.3;

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.37, 0.024), mats.posBody);
  bezel.castShadow = true;
  screenGroup.add(bezel);

  // Crisp brushed-brass hairline chamfer frame around touch pylon
  const brassRim = new THREE.Mesh(new THREE.BoxGeometry(0.293, 0.378, 0.014), mats.brushedGold);
  brassRim.position.z = -0.002;
  screenGroup.add(brassRim);

  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.262, 0.345), mats.posScreen);
  display.position.z = 0.013;
  screenGroup.add(display);
  g.add(screenGroup);

  // Contactless UPI / NFC tap reader + status indicator beside pylon
  const reader = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.13), mats.posBody);
  reader.position.set(0.21, 0.026, 0.04);
  reader.rotation.x = 0.26;
  reader.castShadow = true;
  g.add(reader);

  const tapLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.006, 0.01), mats.led2700k);
  tapLed.position.set(0.21, 0.052, 0.01);
  g.add(tapLed);

  return g;
}

// High-contrast elevated Concourse Pickup Token Display (#C-408 · Ready), readable 10–12m away
export function createPickupTokenDisplay(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();
  g.name = 'upgraded-token-display';

  // Slender brushed-brass mounting post & base flange
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.016, 16), mats.brushedGold);
  flange.position.y = 0.008;
  g.add(flange);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 12), mats.brushedGold);
  stem.position.y = 0.31;
  stem.castShadow = true;
  g.add(stem);

  // Double-sided high-contrast charcoal display housing framed in brushed brass
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.285, 0.044), mats.posBody);
  housing.position.y = 0.72;
  housing.castShadow = true;
  g.add(housing);

  const brassFrame = new THREE.Mesh(new THREE.BoxGeometry(0.774, 0.299, 0.03), mats.brushedGold);
  brassFrame.position.y = 0.72;
  g.add(brassFrame);

  // Front concourse-facing illuminated screen (#C-408 · Ready)
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 0.26), mats.tokenDisplayFace);
  frontFace.position.set(0, 0.72, 0.024);
  g.add(frontFace);

  // Rear staff-facing mirrored screen so baristas see active token queue too
  const rearFace = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 0.26), mats.tokenDisplayFace);
  rearFace.position.set(0, 0.72, -0.024);
  rearFace.rotation.y = Math.PI;
  g.add(rearFace);

  return g;
}

export function createMenuStand(mats: KioskMaterialPalette): THREE.Group {
  const g = new THREE.Group();

  // Warm oak slotted tabletop base
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.1), mats.oakPlatform);
  base.position.y = 0.015;
  base.castShadow = true;
  g.add(base);

  // Angled ivory menu placard
  const cardGroup = new THREE.Group();
  cardGroup.position.set(0, 0.19, 0);
  cardGroup.rotation.x = -0.18;

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.012), mats.matteWhiteCounter);
  board.castShadow = true;
  cardGroup.add(board);

  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.245, 0.325), mats.menuFace);
  front.position.z = 0.007;
  cardGroup.add(front);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.245, 0.325), mats.menuFace);
  back.position.z = -0.007;
  back.rotation.y = Math.PI;
  cardGroup.add(back);

  g.add(cardGroup);
  return g;
}

export function createBottleDisplay(
  mats: KioskMaterialPalette,
  cols = 5,
  rows = 2,
  spacing = 0.088
): THREE.Group {
  const g = new THREE.Group();
  const count = cols * rows;

  const bodyGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.14, 12);
  const juiceGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.126, 12);
  const labelGeo = new THREE.CylinderGeometry(0.0332, 0.0332, 0.048, 12, 1, true);
  const capGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.028, 10);

  const juiceInst = new THREE.InstancedMesh(juiceGeo, mats.juiceOrange, count);
  const glassInst = new THREE.InstancedMesh(bodyGeo, mats.bottleGlass, count);
  const labelInst = new THREE.InstancedMesh(labelGeo, mats.bottleLabel, count);
  const capInst = new THREE.InstancedMesh(capGeo, mats.brushedGold, count);

  const juiceColors = [
    new THREE.Color('#f78d16'),
    new THREE.Color('#fa981c'),
    new THREE.Color('#d9700e'),
    new THREE.Color('#e8a828'),
  ];

  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * spacing;
      const z = (r - (rows - 1) / 2) * spacing;

      dummy.position.set(x, 0.068, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      juiceInst.setMatrixAt(idx, dummy.matrix);
      juiceInst.setColorAt(idx, juiceColors[(c + r) % juiceColors.length]);

      dummy.position.set(x, 0.074, z);
      dummy.updateMatrix();
      glassInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.076, z);
      dummy.updateMatrix();
      labelInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.162, z);
      dummy.updateMatrix();
      capInst.setMatrixAt(idx, dummy.matrix);

      idx++;
    }
  }

  juiceInst.instanceMatrix.needsUpdate = true;
  if (juiceInst.instanceColor) juiceInst.instanceColor.needsUpdate = true;
  glassInst.instanceMatrix.needsUpdate = true;
  labelInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;

  g.add(juiceInst, glassInst, labelInst, capInst);
  return g;
}

export function createOrangeBasket(mats: KioskMaterialPalette, radius = 0.22): THREE.Group {
  const g = new THREE.Group();

  // Sculpted warm oak & brushed-gold wire basket bowl
  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.85, radius * 0.72, 0.025, 24), mats.oakEdge);
  base.position.y = 0.012;
  g.add(base);

  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.84, 0.11, 24, 1, true),
    mats.brushedGold
  );
  wall.position.y = 0.068;
  wall.material = mats.brushedGold;
  g.add(wall);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.008, 10, 32).rotateX(Math.PI / 2),
    mats.brushedGold
  );
  rim.position.y = 0.122;
  g.add(rim);

  const oranges = createOrangePile(mats, radius * 0.88, radius * 0.88, 3, 0.041);
  oranges.position.y = 0.025;
  g.add(oranges);

  return g;
}

export function createGrabAndGoShelf(
  mats: KioskMaterialPalette,
  width = 1.12,
  tiers = 3
): THREE.Group {
  const g = new THREE.Group();
  const depth = 0.34;
  const tierStep = 0.235;
  const height = tiers * tierStep;

  // Brushed brass plinth rail anchoring the glass display to the counter
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, 0.014, depth + 0.02), mats.brushedGold);
  basePlate.position.y = 0.007;
  g.add(basePlate);

  // Warm 2700K LED base edge-grazer illuminating bottom row of bottles
  const baseLed = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.009, 0.016), mats.led2700k);
  baseLed.position.set(0, 0.016, -depth / 2 + 0.04);
  g.add(baseLed);

  // Anisotropic brushed brass corner stanchions + machined collar rings
  const postGeo = new THREE.CylinderGeometry(0.013, 0.013, height + 0.02, 14);
  const collarGeo = new THREE.CylinderGeometry(0.021, 0.021, 0.016, 14);
  for (const sx of [-width / 2 + 0.032, width / 2 - 0.032]) {
    for (const sz of [-depth / 2 + 0.032, depth / 2 - 0.032]) {
      const p = new THREE.Mesh(postGeo, mats.brushedGold);
      p.position.set(sx, height / 2 + 0.01, sz);
      p.castShadow = true;
      g.add(p);

      for (let t = 1; t <= tiers; t++) {
        const collar = new THREE.Mesh(collarGeo, mats.brushedGold);
        collar.position.set(sx, t * tierStep, sz);
        g.add(collar);
      }
    }
  }

  // Beveled tempered glass shelves + crisp luminous glass edges + 2700K LED edge-grazing strips
  const cols = Math.max(4, Math.floor((width - 0.14) / 0.088));
  for (let t = 1; t <= tiers; t++) {
    const sy = t * tierStep;

    // Main tempered glass deck
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(width, 0.014, depth), mats.grabGlass);
    shelf.position.y = sy;
    g.add(shelf);

    // Crisp beveled glass edge strips catching the 2700K LED edge-graze
    const frontEdge = new THREE.Mesh(new THREE.BoxGeometry(width, 0.016, 0.012), mats.glassEdge);
    frontEdge.position.set(0, sy, depth / 2);
    const backEdge = new THREE.Mesh(new THREE.BoxGeometry(width, 0.016, 0.012), mats.glassEdge);
    backEdge.position.set(0, sy, -depth / 2);
    g.add(frontEdge, backEdge);

    // Warm 2700K LED edge-grazing strip tucked cleanly along each glass tier
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.06, 0.01, 0.016), mats.led2700k);
    ledStrip.position.set(0, sy - 0.01, -depth / 2 + 0.035);
    g.add(ledStrip);

    // Subtle brushed-brass bottle guard rail on front edge
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, width - 0.04, 8).rotateZ(Math.PI / 2), mats.brushedGold);
    guard.position.set(0, sy + 0.022, depth / 2 - 0.012);
    g.add(guard);
  }

  // Populate every tier with vivid JustPure, ZingShield & OasisMint cold-pressed bottles
  for (let t = 0; t < tiers; t++) {
    const sy = t === 0 ? 0.014 : t * tierStep + 0.008;
    const bottles = createBottleDisplay(mats, cols, 2, 0.086);
    bottles.position.set(0, sy, 0);
    g.add(bottles);
  }

  return g;
}

export interface CitrusRingLightOptions {
  outerRadius: number;
  innerRadius: number;
  heightY: number;
  ceilingY?: number;
  rodCount?: number;
  lightIntensity?: number;
}

export interface CitrusRingLightResult {
  group: THREE.Group;
  light: THREE.PointLight;
}

export function createCitrusRingLight(
  mats: KioskMaterialPalette,
  opts: CitrusRingLightOptions
): CitrusRingLightResult {
  const g = new THREE.Group();
  const {
    outerRadius,
    innerRadius,
    heightY,
    ceilingY = 10.2,
    rodCount = 6,
    lightIntensity = 5.5,
  } = opts;
  const ringDepth = 0.145;

  const ringGroup = new THREE.Group();
  ringGroup.position.y = heightY;

  // Outer brushed gold bezel ring
  const outerRim = new THREE.Mesh(
    new THREE.CylinderGeometry(outerRadius, outerRadius, ringDepth, 64, 1, true),
    mats.brushedGold
  );
  outerRim.castShadow = true;
  ringGroup.add(outerRim);

  // Slightly thicker top & bottom gold edge flanges
  const outerFlangeGeo = new THREE.TorusGeometry(outerRadius, 0.018, 12, 64).rotateX(Math.PI / 2);
  const topOuterFlange = new THREE.Mesh(outerFlangeGeo, mats.brushedGold);
  topOuterFlange.position.y = ringDepth / 2;
  const botOuterFlange = new THREE.Mesh(outerFlangeGeo, mats.brushedGold);
  botOuterFlange.position.y = -ringDepth / 2;
  ringGroup.add(topOuterFlange, botOuterFlange);

  // Inner brushed gold bezel ring
  const innerRim = new THREE.Mesh(
    new THREE.CylinderGeometry(innerRadius, innerRadius, ringDepth, 48, 1, true),
    mats.brushedGold
  );
  ringGroup.add(innerRim);

  const innerFlangeGeo = new THREE.TorusGeometry(innerRadius, 0.014, 10, 48).rotateX(Math.PI / 2);
  const topInnerFlange = new THREE.Mesh(innerFlangeGeo, mats.brushedGold);
  topInnerFlange.position.y = ringDepth / 2;
  const botInnerFlange = new THREE.Mesh(innerFlangeGeo, mats.brushedGold);
  botInnerFlange.position.y = -ringDepth / 2;
  ringGroup.add(topInnerFlange, botInnerFlange);

  // Bottom & Top Glowing Translucent Citrus-Slice Diffuser Rings with exact planar polar UVs
  const makePolarRingGeo = (rIn: number, rOut: number) => {
    const geo = new THREE.RingGeometry(rIn, rOut, 64, 2);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Map radius [0..rOut] cleanly into [0..0.5] around (0.5, 0.5)
      uv.setXY(i, 0.5 + (x / (rOut * 2.02)), 0.5 + (y / (rOut * 2.02)));
    }
    uv.needsUpdate = true;
    return geo;
  };

  const diffuserGeo = makePolarRingGeo(innerRadius, outerRadius);
  const botDiffuser = new THREE.Mesh(diffuserGeo, mats.citrusDiffuser);
  botDiffuser.rotation.x = Math.PI / 2;
  botDiffuser.position.y = -ringDepth / 2 + 0.012;
  ringGroup.add(botDiffuser);

  const topDiffuser = new THREE.Mesh(diffuserGeo, mats.citrusDiffuser);
  topDiffuser.rotation.x = -Math.PI / 2;
  topDiffuser.position.y = ringDepth / 2 - 0.012;
  ringGroup.add(topDiffuser);

  // Thin brushed-gold suspension rods extending up to the terminal ceiling
  const rodLen = Math.max(1.5, ceilingY - (heightY + ringDepth / 2));
  const rodGeo = new THREE.CylinderGeometry(0.014, 0.014, rodLen, 10);
  const midR = (outerRadius + innerRadius) * 0.52;
  for (let i = 0; i < rodCount; i++) {
    const a = (i / rodCount) * Math.PI * 2 + Math.PI / rodCount;
    const rod = new THREE.Mesh(rodGeo, mats.brushedGold);
    rod.position.set(
      Math.cos(a) * midR,
      ringDepth / 2 + rodLen / 2,
      Math.sin(a) * midR
    );
    ringGroup.add(rod);

    // Small brass mount coupler at ring top
    const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.04, 12), mats.brushedGold);
    coupler.position.set(Math.cos(a) * midR, ringDepth / 2 + 0.02, Math.sin(a) * midR);
    ringGroup.add(coupler);
  }

  g.add(ringGroup);

  // Warm overhead golden citrus illumination pool
  const light = new THREE.PointLight('#ffbd59', lightIntensity, 13, 1.5);
  light.position.set(0, heightY - 0.25, 0);
  g.add(light);

  return { group: g, light };
}

export function createBaristaFigure(
  mats: KioskMaterialPalette,
  variant: 'juicing' | 'serving'
): THREE.Group {
  const g = new THREE.Group();

  // Minimal sculpted modern architectural scale figure (clean, refined, matches reference colors)
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.86, 16), mats.figureDark);
  legs.position.y = 0.43;
  legs.castShadow = true;
  g.add(legs);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 8, 16), mats.baristaWhite);
  torso.position.y = 1.12;
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  g.add(torso);

  // Signature Citraaha Valencia Orange Apron (front wrap)
  const apron = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.165, 0.62, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    mats.apronOrange
  );
  apron.position.set(0, 0.96, 0.02);
  apron.castShadow = true;
  g.add(apron);

  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.025), mats.apronOrange);
  bib.position.set(0, 1.24, 0.125);
  g.add(bib);

  // Neck & Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 18, 16), mats.figureSkin);
  head.position.y = 1.56;
  head.scale.set(0.95, 1.08, 1);
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.106, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.figureDark
  );
  hair.position.set(0, 1.58, -0.01);
  g.add(hair);

  // Arms gracefully positioned toward equipment / POS
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 6, 10), mats.figureSkin);
    arm.position.set(side * 0.2, 1.14, variant === 'juicing' ? 0.11 : 0.08);
    arm.rotation.x = variant === 'juicing' ? -0.75 : -0.45;
    arm.rotation.z = side * 0.16;
    arm.castShadow = true;
    g.add(arm);
  }

  return g;
}

// Official citraaha: Icon SVG (verbatim from citraaha_icon_logo_b2a26ba3.svg, viewBox 0 0 63.82 91.07)
const CITRAAHA_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 63.82 91.07"><g><path d="M55.97,37.69c-1.39.03-2.77.4-4,1.05-2.87,1.5-4.73,4.35-4.95,7.55l-15.11-23.9-15.09,23.91c-.23-3.2-2.09-6.06-4.96-7.56-1.23-.65-2.62-1.02-4.01-1.05L31.91,0,55.97,37.69Z"/><path d="M63.82,59.17c0,17.62-14.28,31.9-31.91,31.9S0,76.79,0,59.17c0-2.87.38-5.65,1.09-8.29,1.03-3.86,2.77-7.44,5.08-10.57.2-.29.42-.56.63-.83q.36-.04.74-.04c1.26,0,2.45.32,3.49.87,2.4,1.25,4.04,3.77,4.04,6.67,0,1.11-.24,2.18-.68,3.13-.08.15-.16.3-.23.46,0,.02-.01.04-.03.05-1.24,2.58-1.94,5.48-1.94,8.55,0,10.89,8.83,19.72,19.72,19.72s19.72-8.83,19.72-19.72c0-3.17-.75-6.17-2.07-8.83-.04-.05-.07-.1-.09-.16-.46-.97-.72-2.06-.72-3.2,0-2.9,1.64-5.42,4.04-6.67,1.04-.55,2.23-.87,3.49-.87.25,0,.5.02.74.04.2.25.4.51.58.76.02.02.04.05.05.07,2.31,3.14,4.05,6.71,5.08,10.57C63.45,53.52,63.82,56.3,63.82,59.17Z"/><path d="M31.83,47.86c4.97-.12,4.84,7.16.14,7.18C27.19,55.07,27,47.97,31.83,47.86Z"/><path d="M31.35,58.69c1.88-.25,3.75.81,4.08,2.74.53,3.05-1.52,4.68-4.44,4.27C27.48,65.22,27.23,59.24,31.35,58.69Z"/></g></svg>`;

export function createJuteIconLogo(
  mats: KioskMaterialPalette,
  targetHeight = 1.55,
  curveRadius = 0
): THREE.Group {
  const g = new THREE.Group();
  const loader = new SVGLoader();
  const data = loader.parse(CITRAAHA_ICON_SVG);

  const svgW = 63.82;
  const svgH = 91.07;
  const scale = targetHeight / svgH;

  // Build one extruded SVG layer with exact cylindrical glass curvature & crisp jute UVs
  const buildCurvedExtrusion = (
    shape: THREE.Shape,
    depthMeters: number,
    zOffsetMeters: number,
    bevelMeters: number,
    xyExpand = 1.0
  ): THREE.BufferGeometry => {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depthMeters / scale,
      bevelEnabled: bevelMeters > 0,
      bevelThickness: bevelMeters / scale,
      bevelSize: (bevelMeters * 0.7) / scale,
      bevelSegments: 2,
      curveSegments: 28,
    });

    geo.translate(-svgW / 2, -svgH / 2, -(depthMeters / scale) / 2);
    geo.scale(scale * xyExpand, -scale * xyExpand, scale);
    geo.translate(0, 0, zOffsetMeters);

    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      uv.setXY(i, x * 4.8 + 0.5, y * 4.8 + 0.5);

      if (curveRadius > 0.2) {
        const ang = x / curveRadius;
        const r = curveRadius - z;
        const nx = Math.sin(ang) * r;
        const nz = curveRadius - Math.cos(ang) * r;
        pos.setXYZ(i, nx, y, nz);
      }
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  };

  // Symmetrical double-sided sandwich straddling z = 0 (glass plane):
  // - Front (inside store) woven Jute face at z = +0.032m
  // - Back (outside concourse) identical woven Jute face at z = -0.032m
  // - Center luminous 3000K amber-gold LED diffuser core sandwiched at z = 0 (thickness 0.044m)
  //   with a subtle perimeter flare so the warm edge glow radiates crisply from inside!
  for (const path of data.paths) {
    const shapes = SVGLoader.createShapes(path);
    for (const shape of shapes) {
      // 1. Inside-facing woven natural Jute shell
      const frontJuteGeo = buildCurvedExtrusion(shape, 0.022, 0.033, 0.006, 1.0);
      const frontJute = new THREE.Mesh(frontJuteGeo, mats.juteTextile);
      frontJute.castShadow = true;
      frontJute.receiveShadow = true;
      g.add(frontJute);

      // 2. Outside-facing identical woven natural Jute shell (100% symmetrical 360° look!)
      const backJuteGeo = buildCurvedExtrusion(shape, 0.022, -0.033, 0.006, 1.0);
      const backJute = new THREE.Mesh(backJuteGeo, mats.juteTextile);
      backJute.castShadow = true;
      backJute.receiveShadow = true;
      g.add(backJute);

      // 3. Sandwiched internal glowing LED edge diffuser core in between front & back jute faces
      const glowCoreGeo = buildCurvedExtrusion(shape, 0.046, 0, 0.004, 1.018);
      const glowCore = new THREE.Mesh(glowCoreGeo, mats.juteEdgeGlow);
      g.add(glowCore);

      // 4. Crisp subtle brushed-gold trim channels separating the jute faces from the light core
      const frontTrimGeo = buildCurvedExtrusion(shape, 0.004, 0.021, 0, 1.006);
      const backTrimGeo = buildCurvedExtrusion(shape, 0.004, -0.021, 0, 1.006);
      g.add(new THREE.Mesh(frontTrimGeo, mats.brushedGold), new THREE.Mesh(backTrimGeo, mats.brushedGold));
    }
  }

  // Soft warm ambient halo lights radiating gently from both sides of the edge-lit jute emblem
  const innerHalo = new THREE.PointLight('#ffbb55', 1.6, 4.2, 1.8);
  innerHalo.position.set(0, 0, 0.24);
  const outerHalo = new THREE.PointLight('#ffbb55', 1.6, 4.2, 1.8);
  outerHalo.position.set(0, 0, -0.24);
  g.add(innerHalo, outerHalo);

  return g;
}
