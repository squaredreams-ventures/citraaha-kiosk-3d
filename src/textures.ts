import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random for consistent architectural textures
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ProceduralTextureSet {
  terrazzoColor: THREE.CanvasTexture;
  terrazzoRoughness: THREE.CanvasTexture;
  oakColor: THREE.CanvasTexture;
  oakBump: THREE.CanvasTexture;
  oakRoughness: THREE.CanvasTexture;
  counterColor: THREE.CanvasTexture;
  counterBump: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  orangeBump: THREE.CanvasTexture;
  signColor: THREE.CanvasTexture;
  signEmissive: THREE.CanvasTexture;
  citrusRingColor: THREE.CanvasTexture;
  citrusRingEmissive: THREE.CanvasTexture;
  menuTexture: THREE.CanvasTexture;
  posTexture: THREE.CanvasTexture;
  bottleLabelTexture: THREE.CanvasTexture;
  juteColor: THREE.CanvasTexture;
  juteBump: THREE.CanvasTexture;
  floorGlowRing: THREE.CanvasTexture;
  floorContactAO: THREE.CanvasTexture;
}

export function generateProceduralTextures(): ProceduralTextureSet {
  const rand = mulberry32(202604);

  // 1. Terrazzo Airport Floor (Dulled Honed Architectural Charcoal-Grey Stone — Zero Glare)
  const [tColCanvas, tCol] = createCanvas(1024, 1024);
  const [tRghCanvas, tRgh] = createCanvas(1024, 1024);

  tCol.fillStyle = '#5c626a';
  tCol.fillRect(0, 0, 1024, 1024);
  tRgh.fillStyle = '#787878'; // honed satin stone (~0.47 roughness, subtle sheen, zero harsh glare)
  tRgh.fillRect(0, 0, 1024, 1024);

  // Subtle architectural stone tonal variation
  for (let i = 0; i < 180; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const r = 45 + rand() * 130;
    const grad = tCol.createRadialGradient(x, y, 0, x, y, r);
    const bright = rand() > 0.5;
    grad.addColorStop(0, bright ? 'rgba(130,138,146,0.16)' : 'rgba(56,60,66,0.2)');
    grad.addColorStop(1, 'rgba(92,98,106,0)');
    tCol.fillStyle = grad;
    tCol.fillRect(x - r, y - r, r * 2, r * 2);

    const rGrad = tRgh.createRadialGradient(x, y, 0, x, y, r);
    rGrad.addColorStop(0, bright ? 'rgba(90,90,90,0.2)' : 'rgba(145,145,145,0.2)');
    rGrad.addColorStop(1, 'rgba(120,120,120,0)');
    tRgh.fillStyle = rGrad;
    tRgh.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Refined mineral terrazzo aggregate chips
  const chipColors = ['#8c929a', '#6e747c', '#4b5058', '#9c968d', '#7a746c', '#3c4148', '#a6acb4'];
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const sz = 1.2 + rand() * 4.5;
    tCol.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    tCol.globalAlpha = 0.36 + rand() * 0.4;
    tCol.beginPath();
    tCol.moveTo(x, y);
    tCol.lineTo(x + sz, y + (rand() - 0.5) * sz);
    tCol.lineTo(x + sz * 0.6, y + sz);
    tCol.closePath();
    tCol.fill();
  }
  tCol.globalAlpha = 1;

  // Architectural terrazzo slab joints
  tCol.strokeStyle = 'rgba(42, 46, 52, 0.55)';
  tCol.lineWidth = 2.5;
  tRgh.strokeStyle = '#b4b4b4';
  tRgh.lineWidth = 3;
  for (const pos of [0, 512]) {
    tCol.beginPath();
    tCol.moveTo(pos, 0);
    tCol.lineTo(pos, 1024);
    tCol.moveTo(0, pos);
    tCol.lineTo(1024, pos);
    tCol.stroke();

    tRgh.beginPath();
    tRgh.moveTo(pos, 0);
    tRgh.lineTo(pos, 1024);
    tRgh.moveTo(0, pos);
    tRgh.lineTo(1024, pos);
    tRgh.stroke();
  }

  // 2. Rich Warm Natural Oiled European Oak Planks
  const [oColCanvas, oCol] = createCanvas(1024, 1024);
  const [oBmpCanvas, oBmp] = createCanvas(1024, 1024);
  const [oRghCanvas, oRgh] = createCanvas(1024, 1024);

  const plankCount = 12;
  const plankH = 1024 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const hueShift = (rand() - 0.5) * 10;
    const lumShift = (rand() - 0.5) * 18;
    const r = Math.min(255, Math.max(0, Math.round(176 + lumShift + hueShift * 0.6)));
    const g = Math.min(255, Math.max(0, Math.round(121 + lumShift * 0.82)));
    const b = Math.min(255, Math.max(0, Math.round(68 + lumShift * 0.6)));

    oCol.fillStyle = `rgb(${r},${g},${b})`;
    oCol.fillRect(0, y0, 1024, plankH);

    const baseRgh = Math.round(78 + (rand() - 0.5) * 20);
    oRgh.fillStyle = `rgb(${baseRgh},${baseRgh},${baseRgh})`;
    oRgh.fillRect(0, y0, 1024, plankH);

    oBmp.fillStyle = '#808080';
    oBmp.fillRect(0, y0, 1024, plankH);

    // Rich wood grain fibers along X
    for (let gLine = 0; gLine < 65; gLine++) {
      const gy = y0 + rand() * plankH;
      const dark = rand() > 0.32;
      oCol.strokeStyle = dark
        ? `rgba(${Math.max(0, r - 48)},${Math.max(0, g - 42)},${Math.max(0, b - 32)},${0.18 + rand() * 0.22})`
        : `rgba(${Math.min(255, r + 26)},${Math.min(255, g + 20)},${Math.min(255, b + 12)},${0.12 + rand() * 0.14})`;
      oCol.lineWidth = 0.9 + rand() * 2.4;
      oCol.beginPath();
      const waveAmp = 1.4 + rand() * 3.4;
      const waveFreq = 0.004 + rand() * 0.008;
      const phase = rand() * Math.PI * 2;
      for (let x = 0; x <= 1024; x += 32) {
        const yOff = Math.sin(x * waveFreq + phase) * waveAmp;
        if (x === 0) oCol.moveTo(x, gy + yOff);
        else oCol.lineTo(x, gy + yOff);
      }
      oCol.stroke();

      oBmp.strokeStyle = dark ? 'rgba(72,72,72,0.28)' : 'rgba(170,170,170,0.2)';
      oBmp.lineWidth = 1.4;
      oBmp.beginPath();
      oBmp.moveTo(0, gy);
      oBmp.lineTo(1024, gy);
      oBmp.stroke();
    }

    const jointX = Math.floor((0.15 + rand() * 0.7) * 1024);
    oCol.strokeStyle = 'rgba(66, 40, 18, 0.52)';
    oCol.lineWidth = 1.8;
    oCol.beginPath();
    oCol.moveTo(jointX, y0);
    oCol.lineTo(jointX, y0 + plankH);
    oCol.stroke();

    oCol.strokeStyle = 'rgba(62, 36, 15, 0.62)';
    oCol.lineWidth = 2.4;
    oCol.beginPath();
    oCol.moveTo(0, y0);
    oCol.lineTo(1024, y0);
    oCol.stroke();

    oBmp.strokeStyle = '#181818';
    oBmp.lineWidth = 3.2;
    oBmp.beginPath();
    oBmp.moveTo(0, y0);
    oBmp.lineTo(1024, y0);
    oBmp.stroke();

    oRgh.strokeStyle = '#c8c8c8';
    oRgh.lineWidth = 3;
    oRgh.beginPath();
    oRgh.moveTo(0, y0);
    oRgh.lineTo(1024, y0);
    oRgh.stroke();
  }

  // 3. Matte-White Counter with Subtle Architectural Vertical Panel Seams
  const [cColCanvas, cCol] = createCanvas(1024, 512);
  const [cBmpCanvas, cBmp] = createCanvas(1024, 512);
  cCol.fillStyle = '#f5f3ef';
  cCol.fillRect(0, 0, 1024, 512);
  cBmp.fillStyle = '#888888';
  cBmp.fillRect(0, 0, 1024, 512);

  // Subtle architectural panel seams
  const panelCount = 16;
  for (let i = 0; i < panelCount; i++) {
    const x = (i / panelCount) * 1024;
    cCol.strokeStyle = 'rgba(182, 178, 170, 0.38)';
    cCol.lineWidth = 2;
    cCol.beginPath();
    cCol.moveTo(x, 0);
    cCol.lineTo(x, 512);
    cCol.stroke();

    cBmp.strokeStyle = '#3c3c3c';
    cBmp.lineWidth = 2.5;
    cBmp.beginPath();
    cBmp.moveTo(x, 0);
    cBmp.lineTo(x, 512);
    cBmp.stroke();
  }

  // 4. Brushed Metal Directional Bump
  const [bmCanvas, bm] = createCanvas(512, 512);
  bm.fillStyle = '#808080';
  bm.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 112 + Math.floor(rand() * 34);
    bm.fillStyle = `rgb(${v},${v},${v})`;
    bm.fillRect(0, y, 512, 1);
  }

  // 5. Orange Peel Dimpled Bump Texture
  const [orCanvas, orCtx] = createCanvas(256, 256);
  orCtx.fillStyle = '#909090';
  orCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.2 + rand() * 2.2;
    const grad = orCtx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(42,42,42,0.85)');
    grad.addColorStop(1, 'rgba(144,144,144,0)');
    orCtx.fillStyle = grad;
    orCtx.beginPath();
    orCtx.arc(x, y, r, 0, Math.PI * 2);
    orCtx.fill();
  }

  // 6. Recessed Backlit CITRAAHA Signage (Color + Emissive Map)
  const [sColCanvas, sCol] = createCanvas(2048, 768);
  const [sEmsCanvas, sEms] = createCanvas(2048, 768);

  // Warm cream architectural recessed face with perimeter backlight cove
  const drawSign = (ctx: CanvasRenderingContext2D, isEmissive: boolean) => {
    if (isEmissive) {
      ctx.fillStyle = '#181008';
      ctx.fillRect(0, 0, 2048, 768);
    } else {
      ctx.fillStyle = '#f5efe6';
      ctx.fillRect(0, 0, 2048, 768);
    }

    // Perimeter warm halo glow inside recessed frame
    const edgeGlow = ctx.createRadialGradient(1024, 384, 240, 1024, 384, 1140);
    edgeGlow.addColorStop(0, isEmissive ? 'rgba(255, 224, 172, 0.32)' : 'rgba(255, 244, 226, 0.25)');
    edgeGlow.addColorStop(0.75, isEmissive ? 'rgba(255, 198, 120, 0.62)' : 'rgba(255, 232, 196, 0.48)');
    edgeGlow.addColorStop(1, isEmissive ? 'rgba(255, 210, 140, 0.95)' : 'rgba(255, 236, 204, 0.9)');
    ctx.fillStyle = edgeGlow;
    ctx.fillRect(0, 0, 2048, 768);

    // Bright edge strip along all 4 sides of the recessed sign
    const borderGradTop = ctx.createLinearGradient(0, 0, 0, 88);
    borderGradTop.addColorStop(0, isEmissive ? 'rgba(255,235,195,1)' : 'rgba(255,248,232,1)');
    borderGradTop.addColorStop(1, 'rgba(255,220,165,0)');
    ctx.fillStyle = borderGradTop;
    ctx.fillRect(0, 0, 2048, 88);

    const borderGradBot = ctx.createLinearGradient(0, 768, 0, 680);
    borderGradBot.addColorStop(0, isEmissive ? 'rgba(255,235,195,1)' : 'rgba(255,248,232,1)');
    borderGradBot.addColorStop(1, 'rgba(255,220,165,0)');
    ctx.fillStyle = borderGradBot;
    ctx.fillRect(0, 680, 2048, 88);

    // Warm halo bloom behind the wordmark
    const halo = ctx.createRadialGradient(1024, 340, 40, 1024, 340, 760);
    halo.addColorStop(0, isEmissive ? 'rgba(255, 205, 128, 0.92)' : 'rgba(255, 224, 174, 0.72)');
    halo.addColorStop(0.55, isEmissive ? 'rgba(255, 180, 92, 0.44)' : 'rgba(255, 212, 152, 0.3)');
    halo.addColorStop(1, 'rgba(255, 180, 92, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 2048, 768);

    // Crisp bronze/gold sans-serif "citraaha:"
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 248px -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';

    // Backlit soft shadow/halo
    ctx.save();
    ctx.shadowColor = isEmissive ? 'rgba(255, 178, 72, 1)' : 'rgba(246, 158, 52, 0.85)';
    ctx.shadowBlur = 44;
    ctx.fillStyle = isEmissive ? '#ffb454' : '#c67c2e';

    const word = 'citraaha:';
    const spacing = 14;
    const chars = word.split('');
    const totalW =
      chars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0) + spacing * (chars.length - 1);
    let cursorX = 1024 - totalW / 2;
    for (const ch of chars) {
      const cw = ctx.measureText(ch).width;
      ctx.fillText(ch, cursorX + cw / 2, 328);
      cursorX += cw + spacing;
    }
    ctx.restore();

    // Subtle crisp bronze bevel finish on color map
    if (!isEmissive) {
      ctx.save();
      const metallicGrad = ctx.createLinearGradient(0, 220, 0, 440);
      metallicGrad.addColorStop(0, '#d99340');
      metallicGrad.addColorStop(0.5, '#b86e22');
      metallicGrad.addColorStop(1, '#9c5918');
      ctx.fillStyle = metallicGrad;
      let cx = 1024 - totalW / 2;
      for (const ch of chars) {
        const cw = ctx.measureText(ch).width;
        ctx.fillText(ch, cx + cw / 2, 328);
        cx += cw + spacing;
      }
      ctx.restore();
    }

    // Subtext: COLD-PRESSED ORANGE JUICE
    ctx.save();
    ctx.font = '500 56px -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = isEmissive ? 'rgba(255, 194, 110, 0.9)' : 'rgba(246, 158, 52, 0.4)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = isEmissive ? '#e0a564' : '#7b5531';
    const sub = 'COLD-PRESSED ORANGE JUICE';
    const subSpacing = 12;
    const subChars = sub.split('');
    const subTotalW =
      subChars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0) +
      subSpacing * (subChars.length - 1);
    let sx = 1024 - subTotalW / 2;
    for (const ch of subChars) {
      const cw = ctx.measureText(ch).width;
      ctx.fillText(ch, sx + cw / 2, 512);
      sx += cw + subSpacing;
    }
    ctx.restore();

    // Thin subtle recessed gold hairline frame
    ctx.strokeStyle = isEmissive ? 'rgba(255, 225, 170, 0.9)' : 'rgba(202, 166, 108, 0.8)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 2012, 732);
  };

  drawSign(sCol, false);
  drawSign(sEms, true);

  // 7. Overhead Glowing Citrus-Slice Pendant Diffuser Texture (1024x1024 polar ring)
  const [crColCanvas, crCol] = createCanvas(1024, 1024);
  const [crEmsCanvas, crEms] = createCanvas(1024, 1024);

  const drawCitrusRing = (ctx: CanvasRenderingContext2D, isEmissive: boolean) => {
    const cx = 512;
    const cy = 512;
    ctx.fillStyle = isEmissive ? '#ffca66' : '#ffe3a3';
    ctx.fillRect(0, 0, 1024, 1024);

    // Radial amber gradient across the ring cross-section
    const bgGrad = ctx.createRadialGradient(cx, cy, 240, cx, cy, 505);
    bgGrad.addColorStop(0, isEmissive ? '#fff4d4' : '#fff7e0');
    bgGrad.addColorStop(0.14, isEmissive ? '#ffba3b' : '#f8a52c');
    bgGrad.addColorStop(0.55, isEmissive ? '#ffa424' : '#f38e1a');
    bgGrad.addColorStop(0.88, isEmissive ? '#ffbe48' : '#faa832');
    bgGrad.addColorStop(1, isEmissive ? '#fff2cc' : '#fff4d6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // 12 juicy translucent citrus segments with cellular pulp glow
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2 + 0.045;
      const a1 = ((i + 1) / segments) * Math.PI * 2 - 0.045;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 472, a0, a1);
      ctx.arc(cx, cy, 276, a1, a0, true);
      ctx.closePath();

      const segGrad = ctx.createRadialGradient(cx, cy, 276, cx, cy, 472);
      segGrad.addColorStop(0, isEmissive ? '#ffd978' : '#ffc957');
      segGrad.addColorStop(0.45, isEmissive ? '#ff9d1c' : '#f58815');
      segGrad.addColorStop(1, isEmissive ? '#ffb538' : '#f8a224');
      ctx.fillStyle = segGrad;
      ctx.fill();

      // Translucent citrus pulp vesicles inside each segment
      ctx.clip();
      for (let v = 0; v < 52; v++) {
        const ang = a0 + rand() * (a1 - a0);
        const rad = 288 + rand() * 172;
        const vx = cx + Math.cos(ang) * rad;
        const vy = cy + Math.sin(ang) * rad;
        ctx.fillStyle =
          rand() > 0.45 ? 'rgba(255, 240, 195, 0.26)' : 'rgba(220, 110, 10, 0.22)';
        ctx.beginPath();
        ctx.ellipse(vx, vy, 16 + rand() * 20, 6 + rand() * 8, ang, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crisp luminous warm-white pith spokes separating segments
    ctx.strokeStyle = isEmissive ? 'rgba(255, 249, 232, 0.96)' : 'rgba(255, 250, 238, 0.94)';
    ctx.lineWidth = 15;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
      ctx.lineTo(cx + Math.cos(a) * 512, cy + Math.sin(a) * 512);
      ctx.stroke();
    }

    // Inner & outer glowing pith rings
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 272, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 480, 0, Math.PI * 2);
    ctx.stroke();
  };

  drawCitrusRing(crCol, false);
  drawCitrusRing(crEms, true);

  // 8. Countertop Menu Stand Graphic (grounded in siteData.ts!)
  const [mCanvas, mCtx] = createCanvas(512, 680);
  mCtx.fillStyle = '#FAF7F2';
  mCtx.fillRect(0, 0, 512, 680);
  mCtx.strokeStyle = '#E4DACB';
  mCtx.lineWidth = 10;
  mCtx.strokeRect(14, 14, 484, 652);

  mCtx.fillStyle = '#C7670A';
  mCtx.textAlign = 'center';
  mCtx.font = '700 44px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  mCtx.fillText('citraaha:', 256, 84);
  mCtx.fillStyle = '#625449';
  mCtx.font = '600 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  mCtx.fillText('100% COLD-PRESSED VALENCIA MENU', 256, 118);

  mCtx.fillStyle = '#F68C1F';
  mCtx.fillRect(140, 142, 232, 3);

  const items = [
    { name: 'JustPure', sub: '100% Single-Origin Valencia · 250ml', price: '₹249', dot: '#F68C1F' },
    { name: 'ZingShield', sub: 'Valencia + Raw Ginger + Turmeric', price: '₹269', dot: '#C7670A' },
    { name: 'OasisMint', sub: 'Valencia + Garden Spearmint + Lime', price: '₹259', dot: '#2F5D46' },
  ];
  items.forEach((it, idx) => {
    const y = 225 + idx * 124;
    mCtx.fillStyle = it.dot;
    mCtx.beginPath();
    mCtx.arc(64, y - 6, 12, 0, Math.PI * 2);
    mCtx.fill();

    mCtx.textAlign = 'left';
    mCtx.fillStyle = '#1F1812';
    mCtx.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    mCtx.fillText(it.name, 92, y);

    mCtx.fillStyle = '#625449';
    mCtx.font = '400 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    mCtx.fillText(it.sub, 92, y + 30);

    mCtx.textAlign = 'right';
    mCtx.fillStyle = '#C7670A';
    mCtx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    mCtx.fillText(it.price, 458, y);

    if (idx < 2) {
      mCtx.fillStyle = '#E4DACB';
      mCtx.fillRect(54, y + 60, 404, 2);
    }
  });

  mCtx.textAlign = 'center';
  mCtx.fillStyle = '#2F5D46';
  mCtx.font = '600 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  mCtx.fillText('ZERO WATER · ZERO ADDED SUGAR · PRESSED LIVE', 256, 616);

  // 9. POS Touchscreen UI Texture
  const [pCanvas, pCtx] = createCanvas(512, 340);
  pCtx.fillStyle = '#181411';
  pCtx.fillRect(0, 0, 512, 340);
  pCtx.fillStyle = '#251f1a';
  pCtx.fillRect(14, 14, 484, 52);
  pCtx.fillStyle = '#F68C1F';
  pCtx.font = '700 22px -apple-system, sans-serif';
  pCtx.fillText('citraaha: POS · RGIA T1', 28, 48);

  const tiles = [
    { label: 'JustPure', col: '#F68C1F', x: 20, y: 84 },
    { label: 'ZingShield', col: '#C7670A', x: 180, y: 84 },
    { label: 'OasisMint', col: '#2F5D46', x: 340, y: 84 },
  ];
  tiles.forEach((t) => {
    pCtx.fillStyle = t.col;
    pCtx.fillRect(t.x, t.y, 148, 112);
    pCtx.fillStyle = '#ffffff';
    pCtx.font = '700 20px -apple-system, sans-serif';
    pCtx.fillText(t.label, t.x + 14, t.y + 62);
  });
  pCtx.fillStyle = '#2c2520';
  pCtx.fillRect(20, 214, 468, 106);
  pCtx.fillStyle = '#FAF7F2';
  pCtx.font = '600 20px -apple-system, sans-serif';
  pCtx.fillText('Order #418 · 2x JustPure · 1x OasisMint', 36, 256);
  pCtx.fillStyle = '#F68C1F';
  pCtx.fillRect(334, 240, 136, 56);
  pCtx.fillStyle = '#181411';
  pCtx.font = '700 20px -apple-system, sans-serif';
  pCtx.fillText('PAY ₹757', 356, 275);

  // 10. Miniature Clear Bottle Label
  const [bCanvas, bCtx] = createCanvas(512, 192);
  bCtx.fillStyle = '#FAF7F2';
  bCtx.fillRect(0, 0, 512, 192);
  bCtx.fillStyle = '#C7670A';
  bCtx.textAlign = 'center';
  bCtx.font = '700 46px -apple-system, sans-serif';
  bCtx.fillText('citraaha:', 256, 86);
  bCtx.fillStyle = '#625449';
  bCtx.font = '600 22px -apple-system, sans-serif';
  bCtx.fillText('COLD-PRESSED ORANGE', 256, 134);

  // 11. Procedural Natural Woven Jute / Hessian Textile (High-Contrast Color + Deep Weave Bump)
  const [jColCanvas, jCol] = createCanvas(512, 512);
  const [jBmpCanvas, jBmp] = createCanvas(512, 512);

  jCol.fillStyle = '#5c3f20';
  jCol.fillRect(0, 0, 512, 512);
  jBmp.fillStyle = '#1a1a1a';
  jBmp.fillRect(0, 0, 512, 512);

  const cell = 16;
  const colsCount = 512 / cell;
  for (let row = 0; row < colsCount; row++) {
    for (let col = 0; col < colsCount; col++) {
      const x = col * cell;
      const y = row * cell;
      const isWarpOver = (row + col) % 2 === 0;
      const tone = (rand() - 0.5) * 28;
      const r = Math.min(255, Math.max(0, Math.round(186 + tone)));
      const g = Math.min(255, Math.max(0, Math.round(140 + tone * 0.85)));
      const b = Math.min(255, Math.max(0, Math.round(82 + tone * 0.65)));

      if (isWarpOver) {
        const gCol = jCol.createLinearGradient(x, y, x + cell, y);
        gCol.addColorStop(0, `rgb(${Math.max(0, r - 56)},${Math.max(0, g - 48)},${Math.max(0, b - 36)})`);
        gCol.addColorStop(0.5, `rgb(${Math.min(255, r + 22)},${Math.min(255, g + 16)},${Math.min(255, b + 10)})`);
        gCol.addColorStop(1, `rgb(${Math.max(0, r - 56)},${Math.max(0, g - 48)},${Math.max(0, b - 36)})`);
        jCol.fillStyle = gCol;
        jCol.fillRect(x, y + 2, cell, cell - 4);

        const gBmp = jBmp.createLinearGradient(x, y, x + cell, y);
        gBmp.addColorStop(0, '#383838');
        gBmp.addColorStop(0.5, '#fafafa');
        gBmp.addColorStop(1, '#383838');
        jBmp.fillStyle = gBmp;
        jBmp.fillRect(x, y + 2, cell, cell - 4);

        jCol.strokeStyle = `rgba(${Math.max(0, r - 64)},${Math.max(0, g - 52)},${Math.max(0, b - 38)},0.48)`;
        jCol.lineWidth = 1.1;
        jCol.beginPath();
        jCol.moveTo(x, y + cell * 0.4);
        jCol.lineTo(x + cell, y + cell * 0.58);
        jCol.stroke();
      } else {
        const gCol = jCol.createLinearGradient(x, y, x, y + cell);
        gCol.addColorStop(0, `rgb(${Math.max(0, r - 58)},${Math.max(0, g - 50)},${Math.max(0, b - 36)})`);
        gCol.addColorStop(0.5, `rgb(${Math.min(255, r + 18)},${Math.min(255, g + 14)},${Math.min(255, b + 8)})`);
        gCol.addColorStop(1, `rgb(${Math.max(0, r - 58)},${Math.max(0, g - 50)},${Math.max(0, b - 36)})`);
        jCol.fillStyle = gCol;
        jCol.fillRect(x + 2, y, cell - 4, cell);

        const gBmp = jBmp.createLinearGradient(x, y, x, y + cell);
        gBmp.addColorStop(0, '#343434');
        gBmp.addColorStop(0.5, '#f2f2f2');
        gBmp.addColorStop(1, '#343434');
        jBmp.fillStyle = gBmp;
        jBmp.fillRect(x + 2, y, cell - 4, cell);

        jCol.strokeStyle = `rgba(${Math.max(0, r - 60)},${Math.max(0, g - 50)},${Math.max(0, b - 36)},0.48)`;
        jCol.lineWidth = 1.1;
        jCol.beginPath();
        jCol.moveTo(x + cell * 0.4, y);
        jCol.lineTo(x + cell * 0.6, y + cell);
        jCol.stroke();
      }
    }
  }

  for (let i = 0; i < 700; i++) {
    const sx = rand() * 512;
    const sy = rand() * 512;
    const ang = rand() * Math.PI * 2;
    const len = 3 + rand() * 8;
    jCol.strokeStyle = rand() > 0.5 ? 'rgba(232,196,136,0.38)' : 'rgba(84,56,26,0.42)';
    jCol.lineWidth = 0.9;
    jCol.beginPath();
    jCol.moveTo(sx, sy);
    jCol.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    jCol.stroke();
  }

  // 12. Warm Under-Counter Architectural Cove Glow Decal (cast onto oak platform)
  const [fgCanvas, fg] = createCanvas(512, 512);
  const fgGrad = fg.createRadialGradient(256, 256, 128, 256, 256, 252);
  fgGrad.addColorStop(0, 'rgba(255, 165, 52, 0)');
  fgGrad.addColorStop(0.28, 'rgba(255, 178, 68, 0.88)');
  fgGrad.addColorStop(0.46, 'rgba(255, 152, 42, 0.55)');
  fgGrad.addColorStop(0.75, 'rgba(255, 140, 32, 0.14)');
  fgGrad.addColorStop(1, 'rgba(255, 140, 32, 0)');
  fg.fillStyle = fgGrad;
  fg.fillRect(0, 0, 512, 512);

  // 13. Soft Architectural Ground Contact AO Shadow (grounds platform firmly onto terrazzo)
  const [aoCanvas, ao] = createCanvas(512, 512);
  const aoGrad = ao.createRadialGradient(256, 256, 170, 256, 256, 254);
  aoGrad.addColorStop(0, 'rgba(18, 22, 28, 0.42)');
  aoGrad.addColorStop(0.62, 'rgba(18, 22, 28, 0.36)');
  aoGrad.addColorStop(0.8, 'rgba(18, 22, 28, 0.18)');
  aoGrad.addColorStop(1, 'rgba(18, 22, 28, 0)');
  ao.fillStyle = aoGrad;
  ao.fillRect(0, 0, 512, 512);

  const floorGlowRing = new THREE.CanvasTexture(fgCanvas);
  floorGlowRing.colorSpace = THREE.SRGBColorSpace;
  const floorContactAO = new THREE.CanvasTexture(aoCanvas);
  floorContactAO.colorSpace = THREE.SRGBColorSpace;

  return {
    terrazzoColor: finalizeTexture(tColCanvas, 12, 12, true),
    terrazzoRoughness: finalizeTexture(tRghCanvas, 12, 12, false),
    oakColor: finalizeTexture(oColCanvas, 2.2, 2.2, true),
    oakBump: finalizeTexture(oBmpCanvas, 2.2, 2.2, false),
    oakRoughness: finalizeTexture(oRghCanvas, 2.2, 2.2, false),
    counterColor: finalizeTexture(cColCanvas, 3, 1, true),
    counterBump: finalizeTexture(cBmpCanvas, 3, 1, false),
    brushedBump: finalizeTexture(bmCanvas, 2, 2, false),
    orangeBump: finalizeTexture(orCanvas, 2, 2, false),
    signColor: finalizeTexture(sColCanvas, 1, 1, true),
    signEmissive: finalizeTexture(sEmsCanvas, 1, 1, true),
    citrusRingColor: finalizeTexture(crColCanvas, 1, 1, true),
    citrusRingEmissive: finalizeTexture(crEmsCanvas, 1, 1, true),
    menuTexture: finalizeTexture(mCanvas, 1, 1, true),
    posTexture: finalizeTexture(pCanvas, 1, 1, true),
    bottleLabelTexture: finalizeTexture(bCanvas, 1, 1, true),
    juteColor: finalizeTexture(jColCanvas, 1, 1, true),
    juteBump: finalizeTexture(jBmpCanvas, 1, 1, false),
    floorGlowRing,
    floorContactAO,
  };
}
