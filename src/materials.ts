import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface KioskMaterialPalette {
  terrazzo: THREE.MeshStandardMaterial;
  oakPlatform: THREE.MeshStandardMaterial;
  oakEdge: THREE.MeshStandardMaterial;
  matteWhiteCounter: THREE.MeshStandardMaterial;
  counterTop: THREE.MeshStandardMaterial;
  toeKick: THREE.MeshStandardMaterial;
  ledCove: THREE.MeshStandardMaterial;
  signPanel: THREE.MeshStandardMaterial;
  brushedGold: THREE.MeshStandardMaterial;
  temperedGlass: THREE.MeshPhysicalMaterial;
  glassEdge: THREE.MeshStandardMaterial;
  stainlessSteel: THREE.MeshStandardMaterial;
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
  updateLightingMode: (goldenFactor: number, nightFactor: number) => void;
}

export function createKioskMaterials(tex: ProceduralTextureSet): KioskMaterialPalette {
  const terrazzo = new THREE.MeshStandardMaterial({
    map: tex.terrazzoColor,
    roughnessMap: tex.terrazzoRoughness,
    roughness: 0.2,
    metalness: 0.16,
    envMapIntensity: 1.55,
  });

  const oakPlatform = new THREE.MeshStandardMaterial({
    map: tex.oakColor,
    bumpMap: tex.oakBump,
    bumpScale: 0.015,
    roughnessMap: tex.oakRoughness,
    roughness: 0.46,
    metalness: 0.04,
    envMapIntensity: 0.95,
  });

  const oakEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8e5c2b'),
    roughness: 0.44,
    metalness: 0.06,
  });

  const matteWhiteCounter = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#efece6'),
    map: tex.counterColor,
    bumpMap: tex.counterBump,
    bumpScale: 0.009,
    roughness: 0.38,
    metalness: 0.04,
    envMapIntensity: 0.72,
  });

  const counterTop = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f5f2ec'),
    roughness: 0.2,
    metalness: 0.06,
    envMapIntensity: 1.05,
  });

  const toeKick = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#70614f'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.28,
    metalness: 0.85,
    envMapIntensity: 1.4,
  });

  // HDR emissive cove strip (triggers crisp selective UnrealBloomPass halo!)
  const ledCove = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe8b8'),
    emissive: new THREE.Color('#ff9d28'),
    emissiveIntensity: 2.8,
    roughness: 0.15,
    metalness: 0.0,
    toneMapped: false,
  });

  const signPanel = new THREE.MeshStandardMaterial({
    map: tex.signColor,
    emissive: new THREE.Color('#ffc46e'),
    emissiveMap: tex.signEmissive,
    emissiveIntensity: 1.45,
    roughness: 0.22,
    metalness: 0.14,
  });

  const brushedGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8ad56'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.19,
    metalness: 0.94,
    envMapIntensity: 1.9,
  });

  const temperedGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#cbe3df'),
    transparent: true,
    opacity: 0.24,
    roughness: 0.04,
    metalness: 0.12,
    reflectivity: 0.98,
    envMapIntensity: 2.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const glassEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a4cfc6'),
    transparent: true,
    opacity: 0.6,
    roughness: 0.1,
    metalness: 0.25,
  });

  const stainlessSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfd5dc'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.2,
    metalness: 0.92,
    envMapIntensity: 1.75,
  });

  const darkStainless = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#424850'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.3,
    metalness: 0.86,
    envMapIntensity: 1.35,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef2f6'),
    roughness: 0.06,
    metalness: 0.99,
    envMapIntensity: 2.1,
  });

  // Translucent amber citrus ring diffuser — glows richly with subtle HDR bloom!
  const citrusDiffuser = new THREE.MeshStandardMaterial({
    map: tex.citrusRingColor,
    emissive: new THREE.Color('#ffaa2b'),
    emissiveMap: tex.citrusRingEmissive,
    emissiveIntensity: 1.75,
    roughness: 0.2,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const orangeFruit = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ef7106'),
    bumpMap: tex.orangeBump,
    bumpScale: 0.018,
    roughness: 0.32,
    metalness: 0.03,
    envMapIntensity: 0.9,
  });

  const juiceOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f47c08'),
    emissive: new THREE.Color('#e86200'),
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.02,
  });

  const juiceTurmeric = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cf5e04'),
    emissive: new THREE.Color('#a44400'),
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.02,
  });

  const juiceMint = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#df9714'),
    emissive: new THREE.Color('#9e6804'),
    emissiveIntensity: 0.2,
    roughness: 0.12,
    metalness: 0.02,
  });

  const bottleGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    transparent: true,
    opacity: 0.32,
    roughness: 0.04,
    metalness: 0.16,
    envMapIntensity: 2.1,
    depthWrite: false,
  });

  const bottleLabel = new THREE.MeshStandardMaterial({
    map: tex.bottleLabelTexture,
    roughness: 0.5,
    metalness: 0.02,
  });

  const posBody = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#191c20'),
    roughness: 0.26,
    metalness: 0.42,
    envMapIntensity: 1.2,
  });

  const posScreen = new THREE.MeshStandardMaterial({
    map: tex.posTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex.posTexture,
    emissiveIntensity: 0.85,
    roughness: 0.12,
    metalness: 0.08,
  });

  const menuFace = new THREE.MeshStandardMaterial({
    map: tex.menuTexture,
    roughness: 0.45,
    metalness: 0.02,
  });

  const apronOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c8520a'),
    roughness: 0.82,
    metalness: 0.0,
  });

  const baristaWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#272b30'), // chic charcoal-black barista uniform matching hyper-real render!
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
    color: new THREE.Color('#c8dfee'),
    transparent: true,
    opacity: 0.18,
    roughness: 0.06,
    metalness: 0.18,
    envMapIntensity: 1.7,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mullionSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#474f59'),
    roughness: 0.36,
    metalness: 0.8,
    envMapIntensity: 1.25,
  });

  const ceilingPlaster = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#c7ccd3'),
    roughness: 0.88,
    metalness: 0.04,
  });

  const juteTextile = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8b886'),
    map: tex.juteColor,
    bumpMap: tex.juteBump,
    bumpScale: 0.042,
    roughness: 0.9,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });

  // Crisp HDR warm golden edge light radiating from inside the double-sided Jute icon sandwich
  const juteEdgeGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff5d8'),
    emissive: new THREE.Color('#ffaa2c'),
    emissiveIntensity: 3.1,
    roughness: 0.15,
    metalness: 0.0,
    toneMapped: false,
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
    opacity: 0.88,
    depthWrite: false,
  });

  const updateLightingMode = (goldenFactor: number, nightFactor: number) => {
    const warmBoost = Math.max(goldenFactor * 0.55, nightFactor);
    ledCove.emissiveIntensity = THREE.MathUtils.lerp(2.6, 4.6, warmBoost);
    signPanel.emissiveIntensity = THREE.MathUtils.lerp(1.45, 2.55, warmBoost);
    citrusDiffuser.emissiveIntensity = THREE.MathUtils.lerp(1.75, 2.9, warmBoost);
    juteEdgeGlow.emissiveIntensity = THREE.MathUtils.lerp(2.9, 5.2, warmBoost);
    posScreen.emissiveIntensity = THREE.MathUtils.lerp(0.85, 1.35, nightFactor);
    floorGlowDecal.opacity = THREE.MathUtils.lerp(0.62, 1.0, warmBoost);
    floorContactAODecal.opacity = THREE.MathUtils.lerp(0.92, 0.55, nightFactor);

    terrazzo.envMapIntensity = THREE.MathUtils.lerp(1.55, 1.25, nightFactor);
    temperedGlass.opacity = THREE.MathUtils.lerp(0.24, 0.3, nightFactor);

    const dayGlass = new THREE.Color('#c8dfee');
    const goldGlass = new THREE.Color('#f0c89c');
    const nightGlass = new THREE.Color('#131e33');
    const c = dayGlass.clone().lerp(goldGlass, goldenFactor).lerp(nightGlass, nightFactor);
    curtainGlass.color.copy(c);
    curtainGlass.opacity = THREE.MathUtils.lerp(0.18, 0.3, nightFactor);
  };

  return {
    terrazzo,
    oakPlatform,
    oakEdge,
    matteWhiteCounter,
    counterTop,
    toeKick,
    ledCove,
    signPanel,
    brushedGold,
    temperedGlass,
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
    updateLightingMode,
  };
}
