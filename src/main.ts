import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateProceduralTextures } from './textures';
import { createKioskMaterials } from './materials';
import { createAirportEnvironment, LightingMode } from './environment';
import {
  buildAllKioskVariations,
  CameraPresetId,
  CameraView,
  KioskVariationBuild,
  UpgradeHotspotSpec,
  VariationId,
} from './layouts';

function init(): void {
  const container = document.getElementById('canvas-container') as HTMLDivElement;
  const hotspotLayer = document.getElementById('hotspot-layer') as HTMLDivElement;

  // 1. WebGLRenderer calibrated with ACESFilmicToneMapping, balanced exposure (1.0), SRGBColorSpace & native MSAA
  // (No bloom post-processing washout — crisp natural highlights with zero glare blowout!)
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  // 2. Scene & Camera (Bright airy architectural daylight horizon fog far past kiosk)
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#eef4fa', 36, 110);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    180
  );

  // 3. Smooth 360° OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.75;
  controls.minDistance = 1.45;
  controls.maxDistance = 16.5;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.55;

  // 4. Procedural PBR Textures, Natural Daylight Material Palette & Airport Concourse
  const textures = generateProceduralTextures(maxAnisotropy);
  const mats = createKioskMaterials(textures);
  const env = createAirportEnvironment(scene, renderer, mats);

  // 5. Build All 4 10.0 m² Architectural Variations
  const animatedDrums: THREE.Object3D[] = [];
  const variations = buildAllKioskVariations(mats, animatedDrums);
  const variationOrder: VariationId[] = ['circular', 'linear', 'wave', 'corner'];
  let mountedGroup: THREE.Group | null = null;

  // Application State
  let activeId: VariationId = 'circular';
  let activePreset: CameraPresetId | null = 'overview';
  let activeHotspotId: string | null = null;
  let hotspotsVisible = true;
  let isUpgraded = true;
  let zenMode = false;

  let lightingMode: LightingMode = 'daylight';
  let goldenFactor = 0;
  let targetGoldenFactor = 0;
  let nightFactor = 0;
  let targetNightFactor = 0;

  let desiredCamPos: THREE.Vector3 | null = null;
  let desiredTarget: THREE.Vector3 | null = null;

  // DOM References
  const badgeTitle = document.getElementById('variation-title') as HTMLElement;
  const badgeSpec = document.getElementById('variation-spec') as HTMLElement;
  const modePill = document.getElementById('mode-pill') as HTMLElement;

  const variationBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-variation]'));
  const qualityBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-quality]'));
  const lightingBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lighting]'));
  const presetBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset]'));

  const hotspotsBtn = document.getElementById('btn-hotspots') as HTMLButtonElement;
  const orbitBtn = document.getElementById('btn-orbit') as HTMLButtonElement;
  const zenHideBtn = document.getElementById('btn-zen-hide') as HTMLButtonElement;
  const zenShowBtn = document.getElementById('btn-zen-show') as HTMLButtonElement;

  const critiqueCard = document.getElementById('critique-card') as HTMLElement;
  const critiqueIndex = document.getElementById('critique-index') as HTMLElement;
  const critiqueTitle = document.getElementById('critique-title') as HTMLElement;
  const critiqueSubtitle = document.getElementById('critique-subtitle') as HTMLElement;
  const critiqueGap = document.getElementById('critique-gap') as HTMLElement;
  const critiqueUpgrade = document.getElementById('critique-upgrade') as HTMLElement;
  const critiqueImpact = document.getElementById('critique-impact') as HTMLElement;
  const critiqueClose = document.getElementById('critique-close') as HTMLButtonElement;
  const critiquePrev = document.getElementById('critique-prev') as HTMLButtonElement;
  const critiqueNext = document.getElementById('critique-next') as HTMLButtonElement;
  const critiqueCompareBtn = document.getElementById('critique-compare') as HTMLButtonElement;

  controls.addEventListener('start', () => {
    desiredCamPos = null;
    desiredTarget = null;
  });

  function flyTo(view: CameraView): void {
    desiredCamPos = new THREE.Vector3(...view.position);
    desiredTarget = new THREE.Vector3(...view.target);
  }

  function updatePresetButtons(): void {
    presetBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === activePreset);
    });
  }

  function closeCritiqueCard(): void {
    activeHotspotId = null;
    critiqueCard.classList.remove('open');
    hotspotElements.forEach(({ el }) => el.classList.remove('selected'));
  }

  function openHotspot(hs: UpgradeHotspotSpec): void {
    activeHotspotId = hs.id;
    activePreset = null;
    updatePresetButtons();
    flyTo(hs.camera);

    critiqueIndex.textContent = `UPGRADE 0${hs.index} / 06`;
    critiqueTitle.textContent = hs.title;
    critiqueSubtitle.textContent = hs.subtitle;
    critiqueGap.textContent = hs.gap;
    critiqueUpgrade.textContent = hs.upgrade;
    critiqueImpact.textContent = hs.impact;

    critiqueCard.classList.add('open');

    hotspotElements.forEach(({ spec, el }) => {
      el.classList.toggle('selected', spec.id === hs.id);
    });
  }

  interface HotspotPinEl {
    spec: UpgradeHotspotSpec;
    pos: THREE.Vector3;
    el: HTMLButtonElement;
  }
  let hotspotElements: HotspotPinEl[] = [];

  function rebuildHotspots(v: KioskVariationBuild): void {
    hotspotLayer.innerHTML = '';
    hotspotElements = v.hotspots.map((hs) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-pin';
      btn.setAttribute('aria-label', `${hs.index}. ${hs.title}`);
      btn.innerHTML = `
        <span class="pin-dot">${hs.index}</span>
        <span class="pin-label">${hs.title}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeHotspotId === hs.id) {
          closeCritiqueCard();
        } else {
          openHotspot(hs);
        }
      });
      hotspotLayer.appendChild(btn);
      return {
        spec: hs,
        pos: new THREE.Vector3(...hs.worldPos),
        el: btn,
      };
    });
  }

  function setQualityMode(upgraded: boolean): void {
    isUpgraded = upgraded;
    env.setQualityMode(upgraded);

    for (const vid of variationOrder) {
      for (const obj of variations[vid].upgradedOnlyMeshes) {
        obj.visible = upgraded;
      }
    }

    renderer.shadowMap.needsUpdate = true;

    qualityBtns.forEach((b) => {
      const target = b.dataset.quality === 'upgraded';
      b.classList.toggle('active', target === upgraded);
    });

    modePill.textContent = upgraded ? 'UPGRADED' : 'BASELINE';
    modePill.classList.toggle('is-baseline', !upgraded);
    critiqueCompareBtn.textContent = upgraded ? 'Preview Baseline (B)' : 'Switch to Upgraded (B)';
  }

  function selectVariation(id: VariationId, immediate = false): void {
    activeId = id;
    if (mountedGroup) {
      scene.remove(mountedGroup);
    }
    const v = variations[id];
    mountedGroup = v.group;
    scene.add(mountedGroup);
    renderer.shadowMap.needsUpdate = true;

    badgeTitle.textContent = v.name;
    badgeSpec.textContent = v.footprintSpec;

    variationBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.variation === id);
    });

    closeCritiqueCard();
    rebuildHotspots(v);
    activePreset = 'overview';
    updatePresetButtons();

    if (immediate) {
      desiredCamPos = null;
      desiredTarget = null;
      camera.position.set(...v.cameras.overview.position);
      controls.target.set(...v.cameras.overview.target);
      controls.update();
    } else {
      flyTo(v.cameras.overview);
    }
  }

  function setLightingMode(mode: LightingMode): void {
    lightingMode = mode;
    targetGoldenFactor = mode === 'golden' ? 1 : 0;
    targetNightFactor = mode === 'evening' ? 1 : 0;
    lightingBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.lighting === mode);
    });
  }

  function setZenMode(hidden: boolean): void {
    zenMode = hidden;
    document.body.classList.toggle('zen-mode', hidden);
    if (hidden) {
      closeCritiqueCard();
    }
  }

  variationBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.variation as VariationId;
      if (id && id !== activeId) selectVariation(id, false);
    });
  });

  qualityBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setQualityMode(btn.dataset.quality === 'upgraded');
    });
  });

  lightingBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.lighting as LightingMode;
      if (mode) setLightingMode(mode);
    });
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.preset as CameraPresetId;
      const v = variations[activeId];
      if (p && v.cameras[p]) {
        activePreset = p;
        updatePresetButtons();
        closeCritiqueCard();
        flyTo(v.cameras[p]);
      }
    });
  });

  hotspotsBtn.addEventListener('click', () => {
    hotspotsVisible = !hotspotsVisible;
    hotspotsBtn.classList.toggle('active', hotspotsVisible);
    hotspotLayer.classList.toggle('pins-hidden', !hotspotsVisible);
    if (!hotspotsVisible) closeCritiqueCard();
  });

  orbitBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    orbitBtn.classList.toggle('active', controls.autoRotate);
  });

  zenHideBtn.addEventListener('click', () => setZenMode(true));
  zenShowBtn.addEventListener('click', () => setZenMode(false));

  critiqueClose.addEventListener('click', closeCritiqueCard);
  critiqueCompareBtn.addEventListener('click', () => setQualityMode(!isUpgraded));

  const stepHotspot = (dir: -1 | 1) => {
    const list = variations[activeId].hotspots;
    const curIdx = list.findIndex((h) => h.id === activeHotspotId);
    const nextIdx = (curIdx + dir + list.length) % list.length;
    openHotspot(list[nextIdx]);
  };
  critiquePrev.addEventListener('click', () => stepHotspot(-1));
  critiqueNext.addEventListener('click', () => stepHotspot(1));

  const lightingCycle: LightingMode[] = ['daylight', 'golden', 'evening'];
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (e.key === '1') selectVariation('circular');
    else if (e.key === '2') selectVariation('linear');
    else if (e.key === '3') selectVariation('wave');
    else if (e.key === '4') selectVariation('corner');
    else if (key === 'l') {
      const next = lightingCycle[(lightingCycle.indexOf(lightingMode) + 1) % lightingCycle.length];
      setLightingMode(next);
    } else if (key === 'b') {
      setQualityMode(!isUpgraded);
    } else if (key === 'o') {
      activePreset = 'overview';
      updatePresetButtons();
      closeCritiqueCard();
      flyTo(variations[activeId].cameras.overview);
    } else if (key === 's') {
      activePreset = 'sightline';
      updatePresetButtons();
      closeCritiqueCard();
      flyTo(variations[activeId].cameras.sightline);
    } else if (key === 'c') {
      activePreset = 'customer';
      updatePresetButtons();
      closeCritiqueCard();
      flyTo(variations[activeId].cameras.customer);
    } else if (key === 'p') {
      activePreset = 'barista';
      updatePresetButtons();
      closeCritiqueCard();
      flyTo(variations[activeId].cameras.barista);
    } else if (key === 'h') {
      setZenMode(!zenMode);
    } else if (e.key === 'Escape') {
      if (zenMode) setZenMode(false);
      else closeCritiqueCard();
    }
  });

  // Initialize Default View (360° Circular Island Pod, 10.0 m², Natural Daylight)
  selectVariation('circular', true);
  setQualityMode(true);
  env.setLightingState(0, 0);
  renderer.shadowMap.needsUpdate = true;

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();

  function animate(): void {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    if (desiredCamPos && desiredTarget) {
      const lambda = 5.8;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, lambda, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, lambda, dt);

      if (
        camera.position.distanceToSquared(desiredCamPos) < 0.0004 &&
        controls.target.distanceToSquared(desiredTarget) < 0.0004
      ) {
        camera.position.copy(desiredCamPos);
        controls.target.copy(desiredTarget);
        desiredCamPos = null;
        desiredTarget = null;
      }
    }

    const gDiff = targetGoldenFactor - goldenFactor;
    const nDiff = targetNightFactor - nightFactor;
    if (Math.abs(gDiff) > 0.001 || Math.abs(nDiff) > 0.001) {
      const step = Math.min(1, dt * 4.5);
      goldenFactor += gDiff * step;
      nightFactor += nDiff * step;
      env.setLightingState(goldenFactor, nightFactor);
      renderer.shadowMap.needsUpdate = true;

      // Balanced toneMappingExposure strictly in 0.98–1.05 range across all moods
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(1.0, 0.98, goldenFactor),
        1.04,
        nightFactor
      );
    }

    // Very gentle overhead citrus ring fill (0.35 in Daylight so zero glare blowout on juicers!)
    const activeVar = variations[activeId];
    const baseRingPower = isUpgraded
      ? THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.35, 0.65, goldenFactor), 1.6, nightFactor)
      : 0.2;
    for (const rl of activeVar.ringLights) {
      rl.intensity = baseRingPower;
    }

    for (let i = 0; i < animatedDrums.length; i++) {
      animatedDrums[i].rotation.z += dt * (i % 2 === 0 ? 1.15 : -1.15);
    }

    env.update(dt, elapsed);
    controls.update();
    renderer.render(scene, camera);

    if (hotspotsVisible && !zenMode) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const item of hotspotElements) {
        projVec.copy(item.pos).project(camera);
        const visible = projVec.z < 1 && projVec.z > -1;
        if (!visible) {
          item.el.style.opacity = '0';
          item.el.style.pointerEvents = 'none';
        } else {
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          item.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
          item.el.style.opacity = '1';
          item.el.style.pointerEvents = 'auto';
        }
      }
    }
  }

  animate();
}

init();
