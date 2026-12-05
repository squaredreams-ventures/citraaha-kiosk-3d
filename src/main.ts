import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { generateProceduralTextures } from './textures';
import { createKioskMaterials } from './materials';
import { createAirportEnvironment, LightingMode } from './environment';
import {
  buildAllKioskVariations,
  CameraView,
  HotspotSpec,
  KioskVariationBuild,
  VariationId,
} from './layouts';

interface CameraTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function init(): void {
  const container = document.getElementById('canvas-container') as HTMLDivElement;
  const hotspotLayer = document.getElementById('hotspot-layer') as HTMLDivElement;

  // 1. WebGLRenderer calibrated for presentation-grade architectural lighting & contrast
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
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // 2. Scene & Camera (push fog far out so the kiosk has zero pale haze)
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#cad4df', 34, 98);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    165
  );

  // 3. HDR Post-Processing Pipeline (MSAA HalfFloat + Selective Optical Bloom + ACES Output)
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: renderer.capabilities.isWebGL2 ? 4 : 0,
  });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.28, // selective bloom strength (scaled smoothly per lighting mode)
    0.55, // halo radius
    0.96  // threshold > 0.95 so only true emissive lights & HDR speculars bloom
  );
  composer.addPass(bloomPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // 4. Smooth 360° OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.75;
  controls.minDistance = 2.15;
  controls.maxDistance = 17.5;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.045;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.55;

  // 5. Procedural PBR Textures, Locked Brand Palette & Airport Atrium Environment
  const textures = generateProceduralTextures();
  const mats = createKioskMaterials(textures);
  const env = createAirportEnvironment(scene, renderer, mats);

  // 6. Build All 4 Architectural Variations (Default: 360° Circular Island Pod)
  const animatedDrums: THREE.Object3D[] = [];
  const variations = buildAllKioskVariations(mats, animatedDrums);
  const variationOrder: VariationId[] = ['circular', 'linear', 'wave', 'corner'];
  let mountedGroup: THREE.Group | null = null;

  // State
  let activeId: VariationId = 'circular';
  let activePreset: 'overview' | 'customer' | 'barista' | null = 'overview';
  let activeHotspotId: HotspotSpec['id'] | null = null;
  let hotspotsVisible = true;

  let lightingMode: LightingMode = 'daylight';
  let goldenFactor = 0;
  let targetGoldenFactor = 0;
  let nightFactor = 0;
  let targetNightFactor = 0;
  let tween: CameraTween | null = null;

  // DOM References
  const badgeTitle = document.getElementById('variation-title') as HTMLElement;
  const badgeSpec = document.getElementById('variation-spec') as HTMLElement;
  const variationBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-variation]')
  );
  const lightingBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-lighting]')
  );
  const presetBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset]'));
  const hotspotsBtn = document.getElementById('btn-hotspots') as HTMLButtonElement;
  const orbitBtn = document.getElementById('btn-orbit') as HTMLButtonElement;
  const specCard = document.getElementById('spec-card') as HTMLDivElement;
  const specBadge = document.getElementById('spec-badge') as HTMLElement;
  const specTitle = document.getElementById('spec-title') as HTMLElement;
  const specSubtitle = document.getElementById('spec-subtitle') as HTMLElement;
  const specDims = document.getElementById('spec-dims') as HTMLElement;
  const specDesc = document.getElementById('spec-desc') as HTMLElement;
  const specMaterials = document.getElementById('spec-materials') as HTMLElement;
  const specMetrics = document.getElementById('spec-metrics') as HTMLElement;
  const specClose = document.getElementById('spec-close') as HTMLButtonElement;
  const specPrev = document.getElementById('spec-prev') as HTMLButtonElement;
  const specNext = document.getElementById('spec-next') as HTMLButtonElement;
  const hintToast = document.getElementById('orbit-hint') as HTMLElement;

  controls.addEventListener('start', () => {
    tween = null;
    if (hintToast) hintToast.classList.add('hidden-hint');
  });

  function flyTo(view: CameraView, duration = 0.95): void {
    tween = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...view.position),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...view.target),
      elapsed: 0,
      duration,
    };
  }

  function updatePresetButtons(): void {
    presetBtns.forEach((b) => {
      const p = b.dataset.preset;
      b.classList.toggle('active', p === activePreset);
    });
  }

  function closeSpecCard(): void {
    activeHotspotId = null;
    specCard.classList.remove('open');
    hotspotElements.forEach(({ el }) => el.classList.remove('selected'));
  }

  function openHotspot(hs: HotspotSpec): void {
    activeHotspotId = hs.id;
    activePreset = null;
    updatePresetButtons();
    flyTo(hs.camera, 0.95);

    const v = variations[activeId];
    specBadge.textContent = v.name;
    specTitle.textContent = hs.title;
    specSubtitle.textContent = hs.subtitle;
    specDims.textContent = hs.dimensions;
    specDesc.textContent = hs.description;

    specMaterials.innerHTML = hs.materials
      .map((m) => `<span class="mat-chip">${m}</span>`)
      .join('');

    specMetrics.innerHTML = hs.metrics
      .map(
        (m) => `
        <div class="metric-box">
          <span class="metric-label">${m.label}</span>
          <span class="metric-value">${m.value}</span>
        </div>
      `
      )
      .join('');

    specCard.classList.add('open');

    hotspotElements.forEach(({ spec, el }) => {
      el.classList.toggle('selected', spec.id === hs.id);
    });
  }

  interface HotspotPinEl {
    spec: HotspotSpec;
    pos: THREE.Vector3;
    el: HTMLButtonElement;
  }
  let hotspotElements: HotspotPinEl[] = [];

  function rebuildHotspots(v: KioskVariationBuild): void {
    hotspotLayer.innerHTML = '';
    hotspotElements = v.hotspots.map((hs, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-pin';
      btn.setAttribute('aria-label', `${hs.title} — ${hs.subtitle}`);
      btn.innerHTML = `
        <span class="pin-pulse"></span>
        <span class="pin-dot">${idx + 1}</span>
        <span class="pin-label">${hs.title}</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (activeHotspotId === hs.id) {
          closeSpecCard();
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

    closeSpecCard();
    rebuildHotspots(v);
    activePreset = 'overview';
    updatePresetButtons();

    if (immediate) {
      camera.position.set(...v.cameras.overview.position);
      controls.target.set(...v.cameras.overview.target);
      controls.update();
    } else {
      flyTo(v.cameras.overview, 0.9);
    }
  }

  function setLightingMode(mode: LightingMode): void {
    lightingMode = mode;
    targetGoldenFactor = mode === 'golden' ? 1 : 0;
    targetNightFactor = mode === 'evening' ? 1 : 0;
    document.body.classList.toggle('night-mode', mode === 'evening');
    lightingBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.lighting === mode);
    });
  }

  // Bind Layout Variation Switcher
  variationBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.variation as VariationId;
      if (id && id !== activeId) {
        selectVariation(id, false);
      }
    });
  });

  // Bind 3-Mode Lighting Switcher (Daylight / Golden Hour / Evening)
  lightingBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.lighting as LightingMode;
      if (mode) setLightingMode(mode);
    });
  });

  // Bind Camera Preset Buttons
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.preset as 'overview' | 'customer' | 'barista';
      const v = variations[activeId];
      if (p && v.cameras[p]) {
        activePreset = p;
        updatePresetButtons();
        closeSpecCard();
        flyTo(v.cameras[p], 0.9);
      }
    });
  });

  // Bind Hotspots Visibility Toggle
  hotspotsBtn.addEventListener('click', () => {
    hotspotsVisible = !hotspotsVisible;
    hotspotsBtn.classList.toggle('active', hotspotsVisible);
    hotspotLayer.classList.toggle('pins-hidden', !hotspotsVisible);
    if (!hotspotsVisible) closeSpecCard();
  });

  // Bind Auto-Orbit Turntable Toggle
  orbitBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    orbitBtn.classList.toggle('active', controls.autoRotate);
  });

  // Hotspot Card Controls
  specClose.addEventListener('click', closeSpecCard);
  const stepHotspot = (dir: -1 | 1) => {
    const list = variations[activeId].hotspots;
    const curIdx = list.findIndex((h) => h.id === activeHotspotId);
    const nextIdx = (curIdx + dir + list.length) % list.length;
    openHotspot(list[nextIdx]);
  };
  specPrev.addEventListener('click', () => stepHotspot(-1));
  specNext.addEventListener('click', () => stepHotspot(1));

  // Keyboard Shortcuts
  const lightingCycle: LightingMode[] = ['daylight', 'golden', 'evening'];
  window.addEventListener('keydown', (e) => {
    if (e.key === '1') selectVariation('circular');
    else if (e.key === '2') selectVariation('linear');
    else if (e.key === '3') selectVariation('wave');
    else if (e.key === '4') selectVariation('corner');
    else if (e.key.toLowerCase() === 'o') {
      activePreset = 'overview';
      updatePresetButtons();
      closeSpecCard();
      flyTo(variations[activeId].cameras.overview);
    } else if (e.key.toLowerCase() === 'c') {
      activePreset = 'customer';
      updatePresetButtons();
      closeSpecCard();
      flyTo(variations[activeId].cameras.customer);
    } else if (e.key.toLowerCase() === 'b') {
      activePreset = 'barista';
      updatePresetButtons();
      closeSpecCard();
      flyTo(variations[activeId].cameras.barista);
    } else if (e.key.toLowerCase() === 'l') {
      const next = lightingCycle[(lightingCycle.indexOf(lightingMode) + 1) % lightingCycle.length];
      setLightingMode(next);
    } else if (e.key === 'Escape') {
      closeSpecCard();
    }
  });

  // Initialize Default View (360° Circular Island Pod, High-Contrast Daylight)
  selectVariation('circular', true);
  env.setLightingState(0, 0);
  renderer.shadowMap.needsUpdate = true;

  // Resize Handler
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
  });

  // Animation Loop
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();

  function animate(): void {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    // Smooth camera tween
    if (tween) {
      tween.elapsed += dt;
      const t = Math.min(1, tween.elapsed / tween.duration);
      const e = easeOutCubic(t);
      camera.position.lerpVectors(tween.startPos, tween.endPos, e);
      controls.target.lerpVectors(tween.startTarget, tween.endTarget, e);
      if (t >= 1) tween = null;
    }

    // Smooth Daylight <-> Golden Hour <-> Evening lighting crossfade
    const gDiff = targetGoldenFactor - goldenFactor;
    const nDiff = targetNightFactor - nightFactor;
    if (Math.abs(gDiff) > 0.001 || Math.abs(nDiff) > 0.001) {
      const step = Math.min(1, dt * 4.5);
      goldenFactor += gDiff * step;
      nightFactor += nDiff * step;
      env.setLightingState(goldenFactor, nightFactor);

      // Update shadow map cleanly as sun angle shifts for Golden Hour
      renderer.shadowMap.needsUpdate = true;

      // Dynamic presentation exposure & optical bloom per mood
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(1.02, 1.06, goldenFactor),
        1.14,
        nightFactor
      );
      bloomPass.strength = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.28, 0.4, goldenFactor),
        0.54,
        nightFactor
      );
    }

    // Subtle breathing glow on active overhead citrus ring light(s)
    const activeVar = variations[activeId];
    const warmBoost = Math.max(goldenFactor * 0.6, nightFactor);
    const baseRingPower = THREE.MathUtils.lerp(6.8, 12.5, warmBoost);
    const pulse = 1 + Math.sin(elapsed * 1.4) * 0.035;
    for (const rl of activeVar.ringLights) {
      rl.intensity = baseRingPower * pulse;
    }

    // Gentle live rotation of twin commercial orange juicer drums
    for (let i = 0; i < animatedDrums.length; i++) {
      animatedDrums[i].rotation.z += dt * (i % 2 === 0 ? 1.15 : -1.15);
    }

    env.update(dt, elapsed);

    controls.update();
    composer.render();

    // Project 3D Hotspot Pins into screen space
    if (hotspotsVisible) {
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
