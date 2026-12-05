import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface KioskMaterialPalette {
  terrazzo: THREE.MeshPhysicalMaterial;
  oakPlatform: THREE.MeshStandardMaterial;
  oakEdge: THREE.MeshStandardMaterial;
  matteWhiteCounter: THREE.MeshPhysicalMaterial;
  counterTop: THREE.MeshPhysicalMaterial;
  toeKick: THREE.MeshStandardMaterial;
  ledCove: THREE.MeshStandardMaterial;
  led2700k: THREE.MeshStandardMaterial;
  signPanel: THREE.MeshStandardMaterial;
  brushedGold: THREE.MeshPhysicalMaterial;
  temperedGlass: THREE.MeshPhysicalMaterial;
  grabGlass: THREE.MeshPhysicalMaterial;
  glassEdge: THREE.MeshStandardMaterial;
  stainlessSteel: THREE.MeshPhysicalMaterial;
  darkStainless: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  citrusDiffuser: THREE.MeshStandardMaterial;
  orangeFruit: THREE.MeshStandardMaterial;
  orangeFruitInstanced: THREE.MeshStandardMaterial;
  juiceOrange: THREE.MeshStandardMaterial;
  juiceInstanced: THREE.MeshStandardMaterial;
  juiceTurmeric: THREE.MeshStandardMaterial;
  juiceMint: THREE.MeshStandardMaterial;
  bottleGlass: THREE.MeshStandardMaterial;
  bottleLabel: THREE.MeshStandardMaterial;
  posBody: THREE.MeshStandardMaterial;
  posScreen: THREE.MeshStandardMaterial;
  tokenDisplayFace: THREE.MeshStandardMaterial;
  wayfindingFace: THREE.MeshStandardMaterial;
  queueFreshMat: THREE.MeshBasicMaterial;
  queueGrabMat: THREE.MeshBasicMaterial;
  menuFace: THREE.MeshStandardMaterial;
  apronOrange: THREE.MeshStandardMaterial;
  baristaWhite: THREE.MeshStandardMaterial;
  figureSkin: THREE.MeshStandardMaterial;
  figureDark: THREE.MeshStandardMaterial;
  curtainGlass: THREE.MeshStandardMaterial;
  mullionSteel: THREE.MeshStandardMaterial;
  ceilingPlaster: THREE.MeshStandardMaterial;
  juteTextile: THREE.MeshStandardMaterial;
  juteEdgeGlow: THREE.MeshStandardMaterial;
  floorGlowDecal: THREE.MeshBasicMaterial;
  floorContactAODecal: THREE.MeshBasicMaterial;
  skylightPoolMat: THREE.MeshBasicMaterial;
  updateLightingMode: (goldenFactor: number, nightFactor: number) => void;
  setQualityMode: (isUpgraded: boolean) => void;
}

export function createKioskMaterials(tex: ProceduralTextureSet): KioskMaterialPalette {
  let isUpgraded = true;
  let lastGolden = 0;
  let lastNight = 0;

  // 1. Airy Satin-Polished Airport Terrazzo (subtle sheen, zero white glare)
  const terrazzo = new THREE.MeshPhysicalMaterial({
    map: tex.terrazzoColor,
    roughnessMap: tex.terrazzoRoughness,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.58,
  });

  // 2. High-Res 2048px Natural Warm Oak Platform & Joinery
  const oakPlatform = new THREE.MeshStandardMaterial({
    map: tex.oakColor,
    bumpMap: tex.oakBump,
    bumpScale: 0.015,
    roughnessMap: tex.oakRoughness,
    roughness: 0.52,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });

  const oakEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9e6b3b'),
    roughness: 0.52,
    metalness: 0.02,
  });

  // 3. Natural Cream / Matte White Corian Counter Surfaces (#F3EFEA / #FAF8F5 — never clipped)
  const matteWhiteCounter = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F3EFEA'),
    map: tex.counterColor,
    bumpMap: tex.counterBump,
    bumpScale: 0.007,
    roughness: 0.5,
    metalness: 0.01,
    clearcoat: 0.08,
    clearcoatRoughness: 0.38,
    envMapIntensity: 0.42,
  });

  const counterTop = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FAF8F5'),
    roughness: 0.32,
    metalness: 0.01,
    clearcoat: 0.28,
    clearcoatRoughness: 0.26,
    envMapIntensity: 0.55,
  });

  const toeKick = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7a6c5a'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.36,
    metalness: 0.72,
    envMapIntensity: 0.65,
  });

  // Controlled warm LED cove (clean amber accent, zero white bloom washout)
  const ledCove = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe0a6'),
    emissive: new THREE.Color('#f59624'),
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.0,
  });

  // Controlled 2700K LED edge-grazer for Grab & Go tiers
  const led2700k = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe4b4'),
    emissive: new THREE.Color('#f59a28'),
    emissiveIntensity: 0.75,
    roughness: 0.22,
    metalness: 0.0,
  });

  // Clean legible backlit citraaha: fascia (balanced emissive, never washed out)
  const signPanel = new THREE.MeshStandardMaterial({
    map: tex.signColor,
    emissive: new THREE.Color('#ffb85c'),
    emissiveMap: tex.signEmissive,
    emissiveIntensity: 0.45,
    roughness: 0.34,
    metalness: 0.06,
  });

  // 4. Anisotropic Brushed Brass (#cfa04a, balanced daylight reflectance)
  const brushedGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cfa04a'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.24,
    metalness: 0.9,
    anisotropy: 0.75,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: 0.88,
  });

  // 5. Crystal-Clear Low-Reflectivity Tempered Glass (ior ~1.45, ZERO hazy white fog over juicers!)
  const temperedGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f2faf8'),
    transparent: true,
    opacity: 0.13,
    roughness: 0.05,
    metalness: 0.0,
    ior: 1.45,
    reflectivity: 0.35,
    clearcoat: 0.22,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Clean low-haze beveled glass shelves for Grab & Go display
  const grabGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f4fbfa'),
    transparent: true,
    opacity: 0.2,
    roughness: 0.05,
    metalness: 0.0,
    ior: 1.45,
    reflectivity: 0.4,
    clearcoat: 0.3,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Subtle tinted glass bevel edge (zero white glow haze)
  const glassEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#bde0d8'),
    emissive: new THREE.Color('#ffbe6e'),
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.62,
    roughness: 0.14,
    metalness: 0.1,
  });

  // Clean natural commercial brushed stainless steel
  const stainlessSteel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d6dce2'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.28,
    metalness: 0.86,
    anisotropy: 0.5,
    envMapIntensity: 0.82,
  });

  const darkStainless = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#58606a'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.38,
    metalness: 0.72,
    envMapIntensity: 0.65,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef2f6'),
    roughness: 0.12,
    metalness: 0.94,
    envMapIntensity: 0.95,
  });

  // Balanced amber citrus-slice ring diffuser (visible segments, zero bloom blowout!)
  const citrusDiffuser = new THREE.MeshStandardMaterial({
    map: tex.citrusRingColor,
    emissive: new THREE.Color('#ffaa2e'),
    emissiveMap: tex.citrusRingEmissive,
    emissiveIntensity: 0.62,
    roughness: 0.32,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // 6. True-to-Life Vibrant Natural Valencia Oranges (#F58220–#FF8C1A, roughness 0.44)
  // Non-instanced citrus parts (juicer press drums)
  const orangeFruit = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F8881E'),
    bumpMap: tex.orangeBump,
    bumpScale: 0.015,
    roughness: 0.44,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });

  // Pure white base so InstancedMesh.setColorAt applies exact #F58220–#FF8C1A WITHOUT dark red-brown double-multiplication!
  const orangeFruitInstanced = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    bumpMap: tex.orangeBump,
    bumpScale: 0.015,
    roughness: 0.45,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });

  // True-to-life fresh cold-pressed Valencia orange juice (roughness 0.18, vibrant #FF8C1A)
  const juiceOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FF8C1A'),
    emissive: new THREE.Color('#F58220'),
    emissiveIntensity: 0.08,
    roughness: 0.18,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });

  // Pure white base for instanced juice bottles so exact #F58220 / #FF8C1A / #FFA629 colors read true!
  const juiceInstanced = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#F58220'),
    emissiveIntensity: 0.06,
    roughness: 0.18,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });

  const juiceTurmeric = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F08018'),
    emissive: new THREE.Color('#E07010'),
    emissiveIntensity: 0.06,
    roughness: 0.2,
    metalness: 0.0,
  });

  const juiceMint = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#F5A623'),
    emissive: new THREE.Color('#D88C14'),
    emissiveIntensity: 0.05,
    roughness: 0.18,
    metalness: 0.0,
  });

  const bottleGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.02,
    envMapIntensity: 0.65,
    depthWrite: false,
  });

  const bottleLabel = new THREE.MeshStandardMaterial({
    map: tex.bottleLabelTexture,
    roughness: 0.55,
    metalness: 0.0,
  });

  const posBody = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d2128'),
    roughness: 0.34,
    metalness: 0.35,
    envMapIntensity: 0.65,
  });

  const posScreen = new THREE.MeshStandardMaterial({
    map: tex.posTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex.posTexture,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.04,
  });

  const tokenDisplayFace = new THREE.MeshStandardMaterial({
    map: tex.tokenDisplayTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex.tokenDisplayTexture,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.04,
  });

  const wayfindingFace = new THREE.MeshStandardMaterial({
    map: tex.wayfindingTexture,
    emissive: new THREE.Color('#fff9eb'),
    emissiveMap: tex.wayfindingTexture,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.05,
  });

  const queueFreshMat = new THREE.MeshBasicMaterial({
    map: tex.queueFreshTexture,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const queueGrabMat = new THREE.MeshBasicMaterial({
    map: tex.queueGrabTexture,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const menuFace = new THREE.MeshStandardMaterial({
    map: tex.menuTexture,
    roughness: 0.5,
    metalness: 0.0,
  });

  const apronOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#EB7A18'),
    roughness: 0.78,
    metalness: 0.0,
  });

  const baristaWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#30363e'),
    roughness: 0.78,
    metalness: 0.02,
  });

  const figureSkin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2a684'),
    roughness: 0.64,
    metalness: 0.0,
  });

  const figureDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c323b'),
    roughness: 0.75,
    metalness: 0.04,
  });

  const curtainGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dcecf6'),
    transparent: true,
    opacity: 0.12,
    roughness: 0.08,
    metalness: 0.06,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mullionSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a636e'),
    roughness: 0.46,
    metalness: 0.62,
    envMapIntensity: 0.55,
  });

  const ceilingPlaster = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6eaef'),
    roughness: 0.88,
    metalness: 0.02,
  });

  const juteTextile = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dcc090'),
    map: tex.juteColor,
    bumpMap: tex.juteBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  const juteEdgeGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe8bc'),
    emissive: new THREE.Color('#f79d28'),
    emissiveIntensity: 0.78,
    roughness: 0.26,
    metalness: 0.0,
  });

  const floorGlowDecal = new THREE.MeshBasicMaterial({
    map: tex.floorGlowRing,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const floorContactAODecal = new THREE.MeshBasicMaterial({
    map: tex.floorContactAO,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const skylightPoolMat = new THREE.MeshBasicMaterial({
    map: tex.skylightPoolDecal,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const applyAllModes = () => {
    const g = lastGolden;
    const n = lastNight;
    const warmBoost = Math.max(g * 0.5, n);

    if (isUpgraded) {
      terrazzo.roughness = 0.34;
      terrazzo.clearcoat = 0.28;
      terrazzo.envMapIntensity = THREE.MathUtils.lerp(0.58, 0.45, n);
      terrazzo.color.set('#ffffff');

      brushedGold.roughness = 0.24;
      brushedGold.metalness = 0.9;
      brushedGold.anisotropy = 0.75;
      brushedGold.envMapIntensity = 0.88;

      counterTop.clearcoat = 0.28;
      counterTop.clearcoatRoughness = 0.26;
      counterTop.roughness = 0.32;
      counterTop.envMapIntensity = 0.55;

      matteWhiteCounter.clearcoat = 0.08;
      matteWhiteCounter.roughness = 0.5;
      matteWhiteCounter.envMapIntensity = 0.42;

      stainlessSteel.anisotropy = 0.5;
      stainlessSteel.roughness = 0.28;
      stainlessSteel.envMapIntensity = 0.82;

      temperedGlass.opacity = THREE.MathUtils.lerp(0.13, 0.18, n);
      grabGlass.opacity = THREE.MathUtils.lerp(0.2, 0.25, n);
      glassEdge.emissiveIntensity = THREE.MathUtils.lerp(0.16, 0.65, warmBoost);
      glassEdge.opacity = 0.64;

      // Balanced non-glaring emissive intensities (gently lift in Evening without clipping!)
      led2700k.emissiveIntensity = THREE.MathUtils.lerp(0.75, 1.85, warmBoost);
      ledCove.emissiveIntensity = THREE.MathUtils.lerp(0.65, 1.65, warmBoost);
      signPanel.emissiveIntensity = THREE.MathUtils.lerp(0.45, 1.35, warmBoost);
      citrusDiffuser.emissiveIntensity = THREE.MathUtils.lerp(0.62, 1.45, warmBoost);
      juteEdgeGlow.emissiveIntensity = THREE.MathUtils.lerp(0.78, 1.85, warmBoost);
      juiceOrange.emissiveIntensity = THREE.MathUtils.lerp(0.08, 0.25, warmBoost);
      juiceInstanced.emissiveIntensity = THREE.MathUtils.lerp(0.06, 0.22, warmBoost);
      posScreen.emissiveIntensity = THREE.MathUtils.lerp(0.45, 0.95, n);
      tokenDisplayFace.emissiveIntensity = THREE.MathUtils.lerp(0.55, 1.1, n);
      wayfindingFace.emissiveIntensity = THREE.MathUtils.lerp(0.35, 0.85, n);

      floorGlowDecal.opacity = THREE.MathUtils.lerp(0.42, 0.78, warmBoost);
      floorContactAODecal.opacity = THREE.MathUtils.lerp(0.72, 0.55, n);
      skylightPoolMat.opacity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.34, 0.24, g),
        0.03,
        n
      );
      skylightPoolMat.color.lerpColors(new THREE.Color('#fffef8'), new THREE.Color('#ffdcb5'), g);

      ceilingPlaster.color.set('#e6eaef');
      const dayGlass = new THREE.Color('#dcecf6');
      const goldGlass = new THREE.Color('#f0cca6');
      const nightGlass = new THREE.Color('#18243b');
      curtainGlass.color.copy(dayGlass).lerp(goldGlass, g).lerp(nightGlass, n);
      curtainGlass.opacity = THREE.MathUtils.lerp(0.12, 0.24, n);
    } else {
      // BASELINE comparison state
      terrazzo.roughness = 0.62;
      terrazzo.clearcoat = 0.0;
      terrazzo.envMapIntensity = 0.22;
      terrazzo.color.set('#848a92');

      brushedGold.roughness = 0.45;
      brushedGold.metalness = 0.75;
      brushedGold.anisotropy = 0.0;
      brushedGold.envMapIntensity = 0.35;

      counterTop.clearcoat = 0.0;
      counterTop.roughness = 0.65;
      counterTop.envMapIntensity = 0.2;

      matteWhiteCounter.clearcoat = 0.0;
      matteWhiteCounter.roughness = 0.68;
      matteWhiteCounter.envMapIntensity = 0.16;

      stainlessSteel.anisotropy = 0.0;
      stainlessSteel.roughness = 0.44;
      stainlessSteel.envMapIntensity = 0.35;

      temperedGlass.opacity = 0.16;
      grabGlass.opacity = 0.14;
      glassEdge.emissiveIntensity = 0.0;
      glassEdge.opacity = 0.25;

      led2700k.emissiveIntensity = 0.2;
      ledCove.emissiveIntensity = 0.3;
      signPanel.emissiveIntensity = 0.25;
      citrusDiffuser.emissiveIntensity = 0.35;
      juteEdgeGlow.emissiveIntensity = 0.3;
      juiceOrange.emissiveIntensity = 0.0;
      juiceInstanced.emissiveIntensity = 0.0;
      posScreen.emissiveIntensity = 0.22;
      tokenDisplayFace.emissiveIntensity = 0.22;
      wayfindingFace.emissiveIntensity = 0.15;

      floorGlowDecal.opacity = 0.14;
      floorContactAODecal.opacity = 0.28;
      skylightPoolMat.opacity = 0.0;

      ceilingPlaster.color.set('#323740');
      curtainGlass.color.set('#2c3a4c');
      curtainGlass.opacity = 0.25;
    }

    terrazzo.needsUpdate = true;
    brushedGold.needsUpdate = true;
    counterTop.needsUpdate = true;
    matteWhiteCounter.needsUpdate = true;
    temperedGlass.needsUpdate = true;
    grabGlass.needsUpdate = true;
  };

  const updateLightingMode = (goldenFactor: number, nightFactor: number) => {
    lastGolden = goldenFactor;
    lastNight = nightFactor;
    applyAllModes();
  };

  const setQualityMode = (upgraded: boolean) => {
    isUpgraded = upgraded;
    applyAllModes();
  };

  return {
    terrazzo,
    oakPlatform,
    oakEdge,
    matteWhiteCounter,
    counterTop,
    toeKick,
    ledCove,
    led2700k,
    signPanel,
    brushedGold,
    temperedGlass,
    grabGlass,
    glassEdge,
    stainlessSteel,
    darkStainless,
    chrome,
    citrusDiffuser,
    orangeFruit,
    orangeFruitInstanced,
    juiceOrange,
    juiceInstanced,
    juiceTurmeric,
    juiceMint,
    bottleGlass,
    bottleLabel,
    posBody,
    posScreen,
    tokenDisplayFace,
    wayfindingFace,
    queueFreshMat,
    queueGrabMat,
    menuFace,
    apronOrange,
    baristaWhite,
    figureSkin,
    figureDark,
    curtainGlass,
    mullionSteel,
    ceilingPlaster,
    juteTextile,
    juteEdgeGlow,
    floorGlowDecal,
    floorContactAODecal,
    skylightPoolMat,
    updateLightingMode,
    setQualityMode,
  };
}
