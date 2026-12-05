import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateProceduralTextures } from './textures';
import { createKioskMaterials } from './materials';
import { createAirportEnvironment } from './environment';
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

  // 1. WebGLRenderer tuned for realistic architectural lighting & high frame rates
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
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // 2. Scene & Camera
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e6ebf0', 22, 74);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.1,
    160
  );

  // 3. Smooth 360° OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.9;
  controls.panSpeed = 0.75;
  controls.minDistance = 2.15;
  controls.maxDistance = 17.5;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.045; // Never clip below terrazzo floor
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.55;

  // 4. Procedural PBR Textures, Locked Brand Palette & Airport Atrium Environment
  const textures = generateProceduralTextures();
  const mats = createKioskMaterials(textures);
  const env = createAirportEnvironment(scene, renderer, mats);

  // 5. Build All 4 Architectural Variations (Default: 360° Circular Island Pod)
  const animatedDrums: THREE.Object3D[] = [];
  const variations = buildAllKioskVariations(mats, animatedDrums);
  const variationOrder: VariationId[] = ['circular', 'linear', 'wave', 'corner'];
  let mountedGroup: THREE.Group | null = null;

  // State
  let activeId: VariationId = 'circular';
  let activePreset: 'overview' | 'customer' | 'barista' | null = 'overview';
  let activeHotspotId: HotspotSpec['id'] | null = null;
  let hotspotsVisible = true;
  let isNight = false;
  let nightFactor = 0;
  let targetNightFactor = 0;
  let tween: CameraTween | null = null;

  // DOM References
  const badgeTitle = document.getElementById('variation-title') as HTMLElement;
  const badgeSpec = document.getElementById('variation-spec') as HTMLElement;
  const variationBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>('[data-variation]')
  );
  const presetBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset]'));
  const lightingBtn = document.getElementById('btn-lighting') as HTMLButtonElement;
  const lightingLabel = document.getElementById('lighting-label') as HTMLElement;
  const lightingIconSun = document.getElementById('icon-sun') as HTMLElement;
  const lightingIconMoon = document.getElementById('icon-moon') as HTMLElement;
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

  // Stop automated camera tween when user takes manual control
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

  // Dynamic 3D-projected Hotspot Pin Elements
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

  // Bind Layout Variation Switcher
  variationBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.variation as VariationId;
      if (id && id !== activeId) {
        selectVariation(id, false);
      }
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

  // Bind Daylight / Evening Terminal Lighting Toggle
  function toggleLighting(): void {
    isNight = !isNight;
    targetNightFactor = isNight ? 1 : 0;
    document.body.classList.toggle('night-mode', isNight);
    lightingBtn.classList.toggle('active', isNight);
    lightingLabel.textContent = isNight ? 'Evening' : 'Daylight';
    lightingIconSun.style.display = isNight ? 'none' : 'block';
    lightingIconMoon.style.display = isNight ? 'block' : 'none';
  }
  lightingBtn.addEventListener('click', toggleLighting);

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
      toggleLighting();
    } else if (e.key === 'Escape') {
      closeSpecCard();
    }
  });

  // Initialize Default View (360° Circular Island Pod)
  selectVariation('circular', true);
  env.setNightFactor(0);

  // Resize Handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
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

    // Smooth Day <-> Evening lighting crossfade
    if (Math.abs(nightFactor - targetNightFactor) > 0.001) {
      nightFactor += (targetNightFactor - nightFactor) * Math.min(1, dt * 4.5);
      env.setNightFactor(nightFactor);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(1.06, 1.18, nightFactor);
    }

    // Subtle breathing glow on active overhead citrus ring light(s)
    const activeVar = variations[activeId];
    const baseRingPower = THREE.MathUtils.lerp(5.8, 11.5, nightFactor);
    const pulse = 1 + Math.sin(elapsed * 1.4) * 0.04;
    for (const rl of activeVar.ringLights) {
      rl.intensity = baseRingPower * pulse;
    }

    // Gentle live rotation of twin commercial orange juicer drums
    for (let i = 0; i < animatedDrums.length; i++) {
      animatedDrums[i].rotation.z += dt * (i % 2 === 0 ? 1.15 : -1.15);
    }

    // Update strolling concourse travelers
    env.update(dt, elapsed);

    controls.update();
    renderer.render(scene, camera);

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
