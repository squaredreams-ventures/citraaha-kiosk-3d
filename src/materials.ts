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
  updateLightingMode: (nightFactor: number) => void;
}

export function createKioskMaterials(tex: ProceduralTextureSet): KioskMaterialPalette {
  const terrazzo = new THREE.MeshStandardMaterial({
    map: tex.terrazzoColor,
    roughnessMap: tex.terrazzoRoughness,
    roughness: 0.24,
    metalness: 0.12,
    envMapIntensity: 1.15,
  });

  const oakPlatform = new THREE.MeshStandardMaterial({
    map: tex.oakColor,
    bumpMap: tex.oakBump,
    bumpScale: 0.008,
    roughnessMap: tex.oakRoughness,
    roughness: 0.56,
    metalness: 0.02,
    envMapIntensity: 0.8,
  });

  const oakEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b47f4a'),
    roughness: 0.48,
    metalness: 0.04,
  });

  const matteWhiteCounter = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f6f4f0'),
    map: tex.counterColor,
    bumpMap: tex.counterBump,
    bumpScale: 0.006,
    roughness: 0.4,
    metalness: 0.03,
    envMapIntensity: 0.9,
  });

  const counterTop = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#faf8f5'),
    roughness: 0.22,
    metalness: 0.04,
    envMapIntensity: 1.05,
  });

  const toeKick = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8e857a'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.36,
    metalness: 0.72,
  });

  const ledCove = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffe0a8'),
    emissive: new THREE.Color('#ffaa42'),
    emissiveIntensity: 2.2,
    roughness: 0.2,
    metalness: 0.0,
  });

  const signPanel = new THREE.MeshStandardMaterial({
    map: tex.signColor,
    emissive: new THREE.Color('#ffd394'),
    emissiveMap: tex.signEmissive,
    emissiveIntensity: 1.45,
    roughness: 0.24,
    metalness: 0.12,
  });

  const brushedGold = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d2ae6d'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.003,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 1.35,
  });

  const temperedGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e8f4f2'),
    transparent: true,
    opacity: 0.24,
    roughness: 0.06,
    metalness: 0.08,
    reflectivity: 0.95,
    envMapIntensity: 2.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const glassEdge = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#bfe0d9'),
    transparent: true,
    opacity: 0.55,
    roughness: 0.12,
    metalness: 0.2,
  });

  const stainlessSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8dce0'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.24,
    metalness: 0.88,
    envMapIntensity: 1.25,
  });

  const darkStainless = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a5f66'),
    bumpMap: tex.brushedBump,
    bumpScale: 0.004,
    roughness: 0.34,
    metalness: 0.82,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f0f3f5'),
    roughness: 0.08,
    metalness: 0.98,
    envMapIntensity: 1.5,
  });

  const citrusDiffuser = new THREE.MeshStandardMaterial({
    map: tex.citrusRingColor,
    emissive: new THREE.Color('#ffb83d'),
    emissiveMap: tex.citrusRingEmissive,
    emissiveIntensity: 1.85,
    roughness: 0.22,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const orangeFruit = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f68814'),
    bumpMap: tex.orangeBump,
    bumpScale: 0.012,
    roughness: 0.44,
    metalness: 0.02,
  });

  const juiceOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f78d16'),
    emissive: new THREE.Color('#f67a08'),
    emissiveIntensity: 0.2,
    roughness: 0.16,
    metalness: 0.02,
  });

  const juiceTurmeric = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d9700e'),
    emissive: new THREE.Color('#b55505'),
    emissiveIntensity: 0.16,
    roughness: 0.18,
    metalness: 0.02,
  });

  const juiceMint = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e8a828'),
    emissive: new THREE.Color('#a47a12'),
    emissiveIntensity: 0.14,
    roughness: 0.16,
    metalness: 0.02,
  });

  const bottleGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    transparent: true,
    opacity: 0.34,
    roughness: 0.06,
    metalness: 0.12,
    envMapIntensity: 1.6,
    depthWrite: false,
  });

  const bottleLabel = new THREE.MeshStandardMaterial({
    map: tex.bottleLabelTexture,
    roughness: 0.55,
    metalness: 0.02,
  });

  const posBody = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#222428'),
    roughness: 0.32,
    metalness: 0.35,
  });

  const posScreen = new THREE.MeshStandardMaterial({
    map: tex.posTexture,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex.posTexture,
    emissiveIntensity: 0.65,
    roughness: 0.15,
    metalness: 0.05,
  });

  const menuFace = new THREE.MeshStandardMaterial({
    map: tex.menuTexture,
    roughness: 0.48,
    metalness: 0.02,
  });

  const apronOrange = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e66d14'),
    roughness: 0.78,
    metalness: 0.0,
  });

  const baristaWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f2efe9'),
    roughness: 0.75,
    metalness: 0.0,
  });

  const figureSkin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8b193'),
    roughness: 0.65,
    metalness: 0.0,
  });

  const figureDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#353941'),
    roughness: 0.7,
    metalness: 0.05,
  });

  const curtainGlass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dcecf5'),
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    metalness: 0.14,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const mullionSteel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#666e78'),
    roughness: 0.42,
    metalness: 0.75,
  });

  const ceilingPlaster = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6e8ec'),
    roughness: 0.85,
    metalness: 0.05,
  });

  const juteTextile = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e3cca8'),
    map: tex.juteColor,
    bumpMap: tex.juteBump,
    bumpScale: 0.028,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.55,
  });

  const juteEdgeGlow = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#fff2d2'),
    emissive: new THREE.Color('#ffb340'),
    emissiveIntensity: 2.8,
    roughness: 0.18,
    metalness: 0.0,
  });

  const updateLightingMode = (nightFactor: number) => {
    // Boost warm architectural glow dramatically in Evening mode
    ledCove.emissiveIntensity = THREE.MathUtils.lerp(2.1, 4.4, nightFactor);
    signPanel.emissiveIntensity = THREE.MathUtils.lerp(1.35, 2.75, nightFactor);
    citrusDiffuser.emissiveIntensity = THREE.MathUtils.lerp(1.85, 3.3, nightFactor);
    juteEdgeGlow.emissiveIntensity = THREE.MathUtils.lerp(2.6, 5.4, nightFactor);
    posScreen.emissiveIntensity = THREE.MathUtils.lerp(0.6, 1.15, nightFactor);
    terrazzo.envMapIntensity = THREE.MathUtils.lerp(1.05, 0.85, nightFactor);
    temperedGlass.opacity = THREE.MathUtils.lerp(0.24, 0.3, nightFactor);
    curtainGlass.color.lerpColors(
      new THREE.Color('#dcecf5'),
      new THREE.Color('#182438'),
      nightFactor
    );
    curtainGlass.opacity = THREE.MathUtils.lerp(0.15, 0.28, nightFactor);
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
    updateLightingMode,
  };
}
