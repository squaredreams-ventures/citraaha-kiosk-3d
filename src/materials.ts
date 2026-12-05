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
  juiceOrange: THREE.MeshStandardMaterial;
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

  // 1. Polished Airport Terrazzo (MeshPhysicalMaterial with clearcoat specular sheen)
  const terrazzo = new THREE.MeshPhysicalMaterial({
    map: tex.terrazzoColor,
    roughnessMap: tex.terrazzoRoughness,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.45,
    clearcoatRoughness: 0.26,
    envMapIntensity: 1.05,
  });

  // 2. High-Res 2048px Natural Oak Platform & Joinery
  const oakPlatform = new THREE.MeshStandardMaterial({
    map: tex.oakColor,
    bumpMap: tex.oakBump,
    bumpScale: 0.016,
    roughnessMap: tex.oakRoughness,
    roughness: 0.48,
    metalness: 0.02,
    envMapIntensity: 0.65,
  });

  const oakEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8a5729'),
    roughness: 0.5,
    metalness: 0.04,
  });

  // 3. Matte-White Solid-Surface Corian & Clearcoat Worktop
  const matteWhiteCounter = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f2efe9'),
    map: tex.counterColor,
    bumpMap: tex.counterBump,
    bumpScale: 0.008,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.65,
  });

  const counterTop = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f7f4ef'),
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.95,
  });

  const toeKick = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#665847'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.32,
    metalness: 0.82,
    envMapIntensity: 1.0,
  });

  // Warm under-counter LED cove wash
  const ledCove = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe4ad'),
    emissive: new THREE.Color('#ff9c28'),
    emissiveIntensity: 2.1,
    roughness: 0.2,
    metalness: 0.0,
  });

  // Dedicated 2700K warm LED edge-grazing strip along Grab & Go glass tiers
  const led2700k = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe8bc'),
    emissive: new THREE.Color('#ff9b24'),
    emissiveIntensity: 2.6,
    roughness: 0.18,
    metalness: 0.0,
  });

  const signPanel = new THREE.MeshStandardMaterial({
    map: tex.signColor,
    emissive: new THREE.Color('#ffbe64'),
    emissiveMap: tex.signEmissive,
    emissiveIntensity: 1.45,
    roughness: 0.26,
    metalness: 0.1,
  });

  // 4. Anisotropic Brushed Brass (#cfa04a, anisotropy: 0.8, metalness: 0.94, roughness: 0.18)
  const brushedGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cfa04a'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.18,
    metalness: 0.94,
    anisotropy: 0.8,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: 1.55,
  });

  // Curved outer tempered glass shell
  const temperedGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d2eae6'),
    transparent: true,
    opacity: 0.2,
    roughness: 0.06,
    metalness: 0.08,
    reflectivity: 0.92,
    clearcoat: 0.85,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Upgraded Grab & Go beveled tempered glass shelves
  const grabGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e0f4f0'),
    transparent: true,
    opacity: 0.34,
    roughness: 0.04,
    metalness: 0.06,
    reflectivity: 0.98,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Crisp luminous green-tinted beveled glass edges catching 2700K LED graze
  const glassEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c9ebe3'),
    emissive: new THREE.Color('#ffbe6e'),
    emissiveIntensity: 0.48,
    transparent: true,
    opacity: 0.82,
    roughness: 0.1,
    metalness: 0.18,
  });

  // Anisotropic brushed stainless steel for commercial presses & work deck
  const stainlessSteel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cfd5dc'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.22,
    metalness: 0.92,
    anisotropy: 0.65,
    envMapIntensity: 1.35,
  });

  const darkStainless = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3b4048'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.34,
    metalness: 0.82,
    envMapIntensity: 0.95,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#edf1f5'),
    roughness: 0.08,
    metalness: 0.98,
    envMapIntensity: 1.5,
  });

  const citrusDiffuser = new THREE.MeshStandardMaterial({
    map: tex.citrusRingColor,
    emissive: new THREE.Color('#ffa222'),
    emissiveMap: tex.citrusRingEmissive,
    emissiveIntensity: 1.55,
    roughness: 0.24,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const orangeFruit = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f27408'),
    bumpMap: tex.orangeBump,
    bumpScale: 0.018,
    roughness: 0.32,
    metalness: 0.03,
    envMapIntensity: 0.85,
  });

  const juiceOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f7820a'),
    emissive: new THREE.Color('#f26e00'),
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.02,
  });

  const juiceTurmeric = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d46005'),
    emissive: new THREE.Color('#b04b00'),
    emissiveIntensity: 0.36,
    roughness: 0.14,
    metalness: 0.02,
  });

  const juiceMint = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e39c16'),
    emissive: new THREE.Color('#aa7004'),
    emissiveIntensity: 0.32,
    roughness: 0.12,
    metalness: 0.02,
  });

  const bottleGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    transparent: true,
    opacity: 0.34,
    roughness: 0.05,
    metalness: 0.14,
    envMapIntensity: 1.85,
    depthWrite: false,
  });

  const bottleLabel = new THREE.MeshStandardMaterial({
    map: tex.bottleLabelTexture,
    roughness: 0.48,
    metalness: 0.02,
  });

  const posBody = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14171c'),
    roughness: 0.28,
    metalness: 0.45,
    envMapIntensity: 1.0,
  });

  const posScreen = new THREE.MeshStandardMaterial({
    map: tex.posTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex.posTexture,
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.08,
  });

  const tokenDisplayFace = new THREE.MeshStandardMaterial({
    map: tex.tokenDisplayTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex.tokenDisplayTexture,
    emissiveIntensity: 1.15,
    roughness: 0.14,
    metalness: 0.05,
  });

  const wayfindingFace = new THREE.MeshStandardMaterial({
    map: tex.wayfindingTexture,
    emissive: new THREE.Color('#fff7e2'),
    emissiveMap: tex.wayfindingTexture,
    emissiveIntensity: 0.82,
    roughness: 0.25,
    metalness: 0.08,
  });

  const queueFreshMat = new THREE.MeshBasicMaterial({
    map: tex.queueFreshTexture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const queueGrabMat = new THREE.MeshBasicMaterial({
    map: tex.queueGrabTexture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const menuFace = new THREE.MeshStandardMaterial({
    map: tex.menuTexture,
    roughness: 0.44,
    metalness: 0.02,
  });

  const apronOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cb540a'),
    roughness: 0.82,
    metalness: 0.0,
  });

  const baristaWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#252a30'),
    roughness: 0.78,
    metalness: 0.02,
  });

  const figureSkin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c99d7c'),
    roughness: 0.62,
    metalness: 0.0,
  });

  const figureDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23272e'),
    roughness: 0.74,
    metalness: 0.05,
  });

  const curtainGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b6cfe2'),
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    metalness: 0.14,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mullionSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#39404a'),
    roughness: 0.42,
    metalness: 0.76,
    envMapIntensity: 0.9,
  });

  const ceilingPlaster = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2d7de'),
    roughness: 0.86,
    metalness: 0.04,
  });

  const juteTextile = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d9ba88'),
    map: tex.juteColor,
    bumpMap: tex.juteBump,
    bumpScale: 0.046,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  const juteEdgeGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffebc0'),
    emissive: new THREE.Color('#ffa026'),
    emissiveIntensity: 2.15,
    roughness: 0.2,
    metalness: 0.0,
  });

  const floorGlowDecal = new THREE.MeshBasicMaterial({
    map: tex.floorGlowRing,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const floorContactAODecal = new THREE.MeshBasicMaterial({
    map: tex.floorContactAO,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const skylightPoolMat = new THREE.MeshBasicMaterial({
    map: tex.skylightPoolDecal,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const applyAllModes = () => {
    const g = lastGolden;
    const n = lastNight;
    const warmBoost = Math.max(g * 0.55, n);

    if (isUpgraded) {
      // EXECUTIVE UPGRADED PBR & OPTICS
      terrazzo.roughness = 0.28;
      terrazzo.clearcoat = 0.45;
      terrazzo.envMapIntensity = THREE.MathUtils.lerp(1.05, 0.75, n);
      terrazzo.color.set('#ffffff');

      brushedGold.roughness = 0.18;
      brushedGold.metalness = 0.94;
      brushedGold.anisotropy = 0.8;
      brushedGold.envMapIntensity = 1.55;

      counterTop.clearcoat = 0.35;
      counterTop.clearcoatRoughness = 0.22;
      counterTop.roughness = 0.28;
      counterTop.envMapIntensity = 0.95;

      matteWhiteCounter.clearcoat = 0.14;
      matteWhiteCounter.roughness = 0.44;
      matteWhiteCounter.envMapIntensity = 0.65;

      stainlessSteel.anisotropy = 0.65;
      stainlessSteel.roughness = 0.22;
      stainlessSteel.envMapIntensity = 1.35;

      grabGlass.opacity = 0.34;
      grabGlass.clearcoat = 1.0;
      glassEdge.emissiveIntensity = THREE.MathUtils.lerp(0.5, 1.1, warmBoost);
      glassEdge.opacity = 0.84;

      led2700k.emissiveIntensity = THREE.MathUtils.lerp(2.4, 3.8, warmBoost);
      ledCove.emissiveIntensity = THREE.MathUtils.lerp(2.0, 3.2, warmBoost);
      signPanel.emissiveIntensity = THREE.MathUtils.lerp(1.45, 2.35, warmBoost);
      citrusDiffuser.emissiveIntensity = THREE.MathUtils.lerp(1.55, 2.35, warmBoost);
      juteEdgeGlow.emissiveIntensity = THREE.MathUtils.lerp(2.1, 3.4, warmBoost);
      juiceOrange.emissiveIntensity = THREE.MathUtils.lerp(0.42, 0.68, warmBoost);
      posScreen.emissiveIntensity = THREE.MathUtils.lerp(0.95, 1.35, n);
      tokenDisplayFace.emissiveIntensity = THREE.MathUtils.lerp(1.15, 1.55, n);
      wayfindingFace.emissiveIntensity = THREE.MathUtils.lerp(0.75, 1.25, n);

      floorGlowDecal.opacity = THREE.MathUtils.lerp(0.72, 1.0, warmBoost);
      floorContactAODecal.opacity = THREE.MathUtils.lerp(0.92, 0.65, n);
      skylightPoolMat.opacity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.55, 0.38, g),
        0.04,
        n
      );
      skylightPoolMat.color.lerpColors(new THREE.Color('#eef7ff'), new THREE.Color('#ffd3a6'), g);

      ceilingPlaster.color.set('#d2d7de');
      const dayGlass = new THREE.Color('#b6cfe2');
      const goldGlass = new THREE.Color('#e0b58d');
      const nightGlass = new THREE.Color('#131e33');
      curtainGlass.color.copy(dayGlass).lerp(goldGlass, g).lerp(nightGlass, n);
      curtainGlass.opacity = THREE.MathUtils.lerp(0.16, 0.28, n);
    } else {
      // BASELINE (Prior Flat State for Live Executive Before/After Comparison!)
      terrazzo.roughness = 0.62;
      terrazzo.clearcoat = 0.0;
      terrazzo.envMapIntensity = 0.25;
      terrazzo.color.set('#7a8088');

      brushedGold.roughness = 0.42;
      brushedGold.metalness = 0.78;
      brushedGold.anisotropy = 0.0;
      brushedGold.envMapIntensity = 0.45;

      counterTop.clearcoat = 0.0;
      counterTop.roughness = 0.62;
      counterTop.envMapIntensity = 0.22;

      matteWhiteCounter.clearcoat = 0.0;
      matteWhiteCounter.roughness = 0.66;
      matteWhiteCounter.envMapIntensity = 0.18;

      stainlessSteel.anisotropy = 0.0;
      stainlessSteel.roughness = 0.4;
      stainlessSteel.envMapIntensity = 0.4;

      grabGlass.opacity = 0.14;
      grabGlass.clearcoat = 0.0;
      glassEdge.emissiveIntensity = 0.0;
      glassEdge.opacity = 0.28;

      led2700k.emissiveIntensity = 0.4;
      ledCove.emissiveIntensity = THREE.MathUtils.lerp(0.75, 1.35, warmBoost);
      signPanel.emissiveIntensity = THREE.MathUtils.lerp(0.7, 1.15, warmBoost);
      citrusDiffuser.emissiveIntensity = THREE.MathUtils.lerp(0.95, 1.4, warmBoost);
      juteEdgeGlow.emissiveIntensity = THREE.MathUtils.lerp(0.8, 1.4, warmBoost);
      juiceOrange.emissiveIntensity = 0.08;
      posScreen.emissiveIntensity = 0.35;
      tokenDisplayFace.emissiveIntensity = 0.35;
      wayfindingFace.emissiveIntensity = 0.25;

      floorGlowDecal.opacity = THREE.MathUtils.lerp(0.18, 0.35, warmBoost);
      floorContactAODecal.opacity = 0.32;
      skylightPoolMat.opacity = 0.0;

      ceilingPlaster.color.set('#323740');
      curtainGlass.color.set('#2c3a4c');
      curtainGlass.opacity = 0.28;
    }

    terrazzo.needsUpdate = true;
    brushedGold.needsUpdate = true;
    counterTop.needsUpdate = true;
    matteWhiteCounter.needsUpdate = true;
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
    juiceOrange,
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
