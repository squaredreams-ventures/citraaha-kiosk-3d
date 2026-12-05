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
    roughness: 0.48,
    metalness: 0.04,
    envMapIntensity: 0.4,
  });

  const oakPlatform = new THREE.MeshStandardMaterial({
    map: tex.oakColor,
    bumpMap: tex.oakBump,
    bumpScale: 0.018,
    roughnessMap: tex.oakRoughness,
    roughness: 0.56,
    metalness: 0.02,
    envMapIntensity: 0.35,
  });

  const oakEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#805024'),
    roughness: 0.55,
    metalness: 0.03,
  });

  const matteWhiteCounter = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ebe7e0'),
    map: tex.counterColor,
    bumpMap: tex.counterBump,
    bumpScale: 0.01,
    roughness: 0.58,
    metalness: 0.01,
    envMapIntensity: 0.28,
  });

  const counterTop = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f2eee8'),
    roughness: 0.38,
    metalness: 0.02,
    envMapIntensity: 0.42,
  });

  const toeKick = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a4d3e'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.38,
    metalness: 0.78,
    envMapIntensity: 0.7,
  });

  // Crisp controlled warm cove glow (zero blown-out white glare!)
  const ledCove = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffda96'),
    emissive: new THREE.Color('#ff9624'),
    emissiveIntensity: 1.55,
    roughness: 0.25,
    metalness: 0.0,
  });

  const signPanel = new THREE.MeshStandardMaterial({
    map: tex.signColor,
    emissive: new THREE.Color('#ffb85c'),
    emissiveMap: tex.signEmissive,
    emissiveIntensity: 1.15,
    roughness: 0.32,
    metalness: 0.08,
  });

  const brushedGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfa04a'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.28,
    metalness: 0.9,
    envMapIntensity: 0.95,
  });

  const temperedGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b8d4d0'),
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    metalness: 0.06,
    reflectivity: 0.75,
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const glassEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8ebbb2'),
    transparent: true,
    opacity: 0.45,
    roughness: 0.16,
    metalness: 0.18,
  });

  const stainlessSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#bfc6ce'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.006,
    roughness: 0.28,
    metalness: 0.88,
    envMapIntensity: 0.85,
  });

  const darkStainless = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#393e46'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.005,
    roughness: 0.36,
    metalness: 0.8,
    envMapIntensity: 0.75,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dde2e8'),
    roughness: 0.14,
    metalness: 0.95,
    envMapIntensity: 1.0,
  });

  // Rich glowing amber citrus diffuser without harsh white blowout
  const citrusDiffuser = new THREE.MeshStandardMaterial({
    map: tex.citrusRingColor,
    emissive: new THREE.Color('#ff9d1c'),
    emissiveMap: tex.citrusRingEmissive,
    emissiveIntensity: 1.35,
    roughness: 0.28,
    metalness: 0.02,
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
    color: new THREE.Color('#2c3a4c'),
    transparent: true,
    opacity: 0.28,
    roughness: 0.18,
    metalness: 0.1,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mullionSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#272c33'),
    roughness: 0.55,
    metalness: 0.65,
    envMapIntensity: 0.5,
  });

  const ceilingPlaster = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#323740'),
    roughness: 0.95,
    metalness: 0.02,
  });

  const juteTextile = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8b886'),
    map: tex.juteColor,
    bumpMap: tex.juteBump,
    bumpScale: 0.045,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.3,
  });

  // Warm golden edge light radiating cleanly from inside the double-sided Jute icon sandwich
  const juteEdgeGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe8b6'),
    emissive: new THREE.Color('#ff9d24'),
    emissiveIntensity: 1.9,
    roughness: 0.22,
    metalness: 0.0,
  });

  const floorGlowDecal = new THREE.MeshBasicMaterial({
    map: tex.floorGlowRing,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const floorContactAODecal = new THREE.MeshBasicMaterial({
    map: tex.floorContactAO,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });

  const updateLightingMode = (goldenFactor: number, nightFactor: number) => {
    const warmBoost = Math.max(goldenFactor * 0.55, nightFactor);
    ledCove.emissiveIntensity = THREE.MathUtils.lerp(1.45, 2.35, warmBoost);
    signPanel.emissiveIntensity = THREE.MathUtils.lerp(1.15, 1.95, warmBoost);
    citrusDiffuser.emissiveIntensity = THREE.MathUtils.lerp(1.3, 2.05, warmBoost);
    juteEdgeGlow.emissiveIntensity = THREE.MathUtils.lerp(1.85, 2.95, warmBoost);
    posScreen.emissiveIntensity = THREE.MathUtils.lerp(0.75, 1.15, nightFactor);
    floorGlowDecal.opacity = THREE.MathUtils.lerp(0.5, 0.82, warmBoost);
    floorContactAODecal.opacity = THREE.MathUtils.lerp(0.92, 0.65, nightFactor);

    terrazzo.envMapIntensity = THREE.MathUtils.lerp(0.42, 0.32, nightFactor);
    temperedGlass.opacity = THREE.MathUtils.lerp(0.16, 0.22, nightFactor);

    const dayGlass = new THREE.Color('#2c3a4c');
    const goldGlass = new THREE.Color('#4a382c');
    const nightGlass = new THREE.Color('#0d1526');
    const c = dayGlass.clone().lerp(goldGlass, goldenFactor).lerp(nightGlass, nightFactor);
    curtainGlass.color.copy(c);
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
