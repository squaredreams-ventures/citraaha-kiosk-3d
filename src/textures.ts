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
  srgb = true,
  anisotropy = 8,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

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
  tokenDisplayTexture: THREE.CanvasTexture;
  wayfindingTexture: THREE.CanvasTexture;
  queueFreshTexture: THREE.CanvasTexture;
  queueGrabTexture: THREE.CanvasTexture;
  bottleLabelTexture: THREE.CanvasTexture;
  juteColor: THREE.CanvasTexture;
  juteBump: THREE.CanvasTexture;
  floorGlowRing: THREE.CanvasTexture;
  floorContactAO: THREE.CanvasTexture;
  skylightPoolDecal: THREE.CanvasTexture;
}

export function generateProceduralTextures(maxAnisotropy = 8): ProceduralTextureSet {
  const rand = mulberry32(202604);
  const aniso = Math.min(16, Math.max(4, maxAnisotropy));

  // 1. Polished Airport Terrazzo (Fine Aggregate + Specular Variation + Brass Expansion Joints)
  const [tColCanvas, tCol] = createCanvas(1024, 1024);
  const [tRghCanvas, tRgh] = createCanvas(1024, 1024);

  tCol.fillStyle = '#adb4bc';
  tCol.fillRect(0, 0, 1024, 1024);
  tRgh.fillStyle = '#3c3c3c'; // polished architectural terrazzo (~0.24 base roughness)
  tRgh.fillRect(0, 0, 1024, 1024);

  // Subtle mineral stone depth clouding
  for (let i = 0; i < 160; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const r = 48 + rand() * 120;
    const grad = tCol.createRadialGradient(x, y, 0, x, y, r);
    const bright = rand() > 0.5;
    grad.addColorStop(0, bright ? 'rgba(222,228,234,0.18)' : 'rgba(128,136,146,0.18)');
    grad.addColorStop(1, 'rgba(173,180,188,0)');
    tCol.fillStyle = grad;
    tCol.fillRect(x - r, y - r, r * 2, r * 2);

    const rGrad = tRgh.createRadialGradient(x, y, 0, x, y, r);
    rGrad.addColorStop(0, bright ? 'rgba(24,24,24,0.22)' : 'rgba(92,92,92,0.2)');
    rGrad.addColorStop(1, 'rgba(60,60,60,0)');
    tRgh.fillStyle = rGrad;
    tRgh.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Fine high-density terrazzo aggregate flecks
  const chipColors = ['#ebe8e0', '#8d959f', '#6b737d', '#d8d0c3', '#9e9588', '#535a63', '#f2f4f6'];
  for (let i = 0; i < 5400; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const sz = 1.0 + rand() * 4.2;
    tCol.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    tCol.globalAlpha = 0.38 + rand() * 0.48;
    tCol.beginPath();
    tCol.moveTo(x, y);
    tCol.lineTo(x + sz, y + (rand() - 0.5) * sz);
    tCol.lineTo(x + sz * 0.55, y + sz);
    tCol.closePath();
    tCol.fill();
  }
  tCol.globalAlpha = 1;

  // Architectural brushed-brass / dark grout expansion joints (2x2 slabs)
  tCol.strokeStyle = 'rgba(116, 108, 94, 0.56)';
  tCol.lineWidth = 2.6;
  tRgh.strokeStyle = '#909090';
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

  // 2. High-Resolution 2048x2048 Natural European Oak Planks (Crisp at Grazing Angles)
  const [oColCanvas, oCol] = createCanvas(2048, 2048);
  const [oBmpCanvas, oBmp] = createCanvas(1024, 1024);
  const [oRghCanvas, oRgh] = createCanvas(1024, 1024);

  const plankCount = 16;
  const plankHCol = 2048 / plankCount;
  const plankHBmp = 1024 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankHCol;
    const yb0 = p * plankHBmp;
    const hueShift = (rand() - 0.5) * 10;
    const lumShift = (rand() - 0.5) * 18;
    const r = Math.min(255, Math.max(0, Math.round(182 + lumShift + hueShift * 0.6)));
    const g = Math.min(255, Math.max(0, Math.round(128 + lumShift * 0.82)));
    const b = Math.min(255, Math.max(0, Math.round(74 + lumShift * 0.6)));

    oCol.fillStyle = `rgb(${r},${g},${b})`;
    oCol.fillRect(0, y0, 2048, plankHCol);

    const baseRgh = Math.round(84 + (rand() - 0.5) * 20);
    oRgh.fillStyle = `rgb(${baseRgh},${baseRgh},${baseRgh})`;
    oRgh.fillRect(0, yb0, 1024, plankHBmp);

    oBmp.fillStyle = '#808080';
    oBmp.fillRect(0, yb0, 1024, plankHBmp);

    // Fine realistic oak grain fibers & cathedral wave streaks
    for (let gLine = 0; gLine < 90; gLine++) {
      const gy = y0 + rand() * plankHCol;
      const gby = yb0 + (gy - y0) * 0.5;
      const dark = rand() > 0.34;
      oCol.strokeStyle = dark
        ? `rgba(${Math.max(0, r - 48)},${Math.max(0, g - 40)},${Math.max(0, b - 30)},${0.16 + rand() * 0.22})`
        : `rgba(${Math.min(255, r + 24)},${Math.min(255, g + 18)},${Math.min(255, b + 12)},${0.12 + rand() * 0.14})`;
      oCol.lineWidth = 1.0 + rand() * 2.8;
      oCol.beginPath();
      const waveAmp = 2.0 + rand() * 5.2;
      const waveFreq = 0.002 + rand() * 0.005;
      const phase = rand() * Math.PI * 2;
      for (let x = 0; x <= 2048; x += 48) {
        const yOff = Math.sin(x * waveFreq + phase) * waveAmp;
        if (x === 0) oCol.moveTo(x, gy + yOff);
        else oCol.lineTo(x, gy + yOff);
      }
      oCol.stroke();

      if (gLine % 2 === 0) {
        oBmp.strokeStyle = dark ? 'rgba(66,66,66,0.28)' : 'rgba(174,174,174,0.2)';
        oBmp.lineWidth = 1.2;
        oBmp.beginPath();
        oBmp.moveTo(0, gby);
        oBmp.lineTo(1024, gby);
        oBmp.stroke();
      }
    }

    // Staggered butt-joint seam
    const jointX = Math.floor((0.14 + rand() * 0.72) * 2048);
    oCol.strokeStyle = 'rgba(64, 38, 16, 0.54)';
    oCol.lineWidth = 2.5;
    oCol.beginPath();
    oCol.moveTo(jointX, y0);
    oCol.lineTo(jointX, y0 + plankHCol);
    oCol.stroke();

    // Horizontal beveled plank groove
    oCol.strokeStyle = 'rgba(58, 34, 14, 0.62)';
    oCol.lineWidth = 3.2;
    oCol.beginPath();
    oCol.moveTo(0, y0);
    oCol.lineTo(2048, y0);
    oCol.stroke();

    oBmp.strokeStyle = '#181818';
    oBmp.lineWidth = 2.8;
    oBmp.beginPath();
    oBmp.moveTo(0, yb0);
    oBmp.lineTo(1024, yb0);
    oBmp.stroke();

    oRgh.strokeStyle = '#c8c8c8';
    oRgh.lineWidth = 2.6;
    oRgh.beginPath();
    oRgh.moveTo(0, yb0);
    oRgh.lineTo(1024, yb0);
    oRgh.stroke();
  }

  // 3. Matte-White Solid-Surface Corian with Subtle Vertical Architectural Panel Seams
  const [cColCanvas, cCol] = createCanvas(1024, 512);
  const [cBmpCanvas, cBmp] = createCanvas(1024, 512);
  cCol.fillStyle = '#f4f1ec';
  cCol.fillRect(0, 0, 1024, 512);
  cBmp.fillStyle = '#888888';
  cBmp.fillRect(0, 0, 1024, 512);

  const panelCount = 16;
  for (let i = 0; i < panelCount; i++) {
    const x = (i / panelCount) * 1024;
    cCol.strokeStyle = 'rgba(176, 172, 164, 0.4)';
    cCol.lineWidth = 2;
    cCol.beginPath();
    cCol.moveTo(x, 0);
    cCol.lineTo(x, 512);
    cCol.stroke();

    cBmp.strokeStyle = '#383838';
    cBmp.lineWidth = 2.5;
    cBmp.beginPath();
    cBmp.moveTo(x, 0);
    cBmp.lineTo(x, 512);
    cBmp.stroke();
  }

  // 4. Brushed Metal Directional Micro-Streaks
  const [bmCanvas, bm] = createCanvas(512, 512);
  bm.fillStyle = '#808080';
  bm.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 108 + Math.floor(rand() * 40);
    bm.fillStyle = `rgb(${v},${v},${v})`;
    bm.fillRect(0, y, 512, 1);
  }

  // 5. Valencia Orange Peel Dimpled Bump
  const [orCanvas, orCtx] = createCanvas(256, 256);
  orCtx.fillStyle = '#909090';
  orCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.2 + rand() * 2.2;
    const grad = orCtx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(38,38,38,0.88)');
    grad.addColorStop(1, 'rgba(144,144,144,0)');
    orCtx.fillStyle = grad;
    orCtx.beginPath();
    orCtx.arc(x, y, r, 0, Math.PI * 2);
    orCtx.fill();
  }

  // 6. Recessed Backlit "citraaha:" Signage (High-Contrast Color + Halo Emissive Map)
  const [sColCanvas, sCol] = createCanvas(2048, 768);
  const [sEmsCanvas, sEms] = createCanvas(2048, 768);

  const drawSign = (ctx: CanvasRenderingContext2D, isEmissive: boolean) => {
    if (isEmissive) {
      ctx.fillStyle = '#140c06';
      ctx.fillRect(0, 0, 2048, 768);
    } else {
      ctx.fillStyle = '#f5efe6';
      ctx.fillRect(0, 0, 2048, 768);
    }

    const edgeGlow = ctx.createRadialGradient(1024, 384, 240, 1024, 384, 1140);
    edgeGlow.addColorStop(0, isEmissive ? 'rgba(255, 220, 165, 0.3)' : 'rgba(255, 244, 226, 0.25)');
    edgeGlow.addColorStop(0.75, isEmissive ? 'rgba(255, 192, 110, 0.65)' : 'rgba(255, 232, 196, 0.5)');
    edgeGlow.addColorStop(1, isEmissive ? 'rgba(255, 205, 130, 0.96)' : 'rgba(255, 236, 204, 0.92)');
    ctx.fillStyle = edgeGlow;
    ctx.fillRect(0, 0, 2048, 768);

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

    const halo = ctx.createRadialGradient(1024, 336, 40, 1024, 336, 760);
    halo.addColorStop(0, isEmissive ? 'rgba(255, 198, 114, 0.94)' : 'rgba(255, 222, 168, 0.72)');
    halo.addColorStop(0.55, isEmissive ? 'rgba(255, 174, 82, 0.45)' : 'rgba(255, 210, 148, 0.3)');
    halo.addColorStop(1, 'rgba(255, 174, 82, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 2048, 768);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 250px -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';

    ctx.save();
    ctx.shadowColor = isEmissive ? 'rgba(255, 174, 64, 1)' : 'rgba(246, 154, 42, 0.88)';
    ctx.shadowBlur = 46;
    ctx.fillStyle = isEmissive ? '#ffae42' : '#bc6e20';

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

    if (!isEmissive) {
      ctx.save();
      const metallicGrad = ctx.createLinearGradient(0, 210, 0, 440);
      metallicGrad.addColorStop(0, '#d88c34');
      metallicGrad.addColorStop(0.5, '#af6218');
      metallicGrad.addColorStop(1, '#8c4c12');
      ctx.fillStyle = metallicGrad;
      let cx = 1024 - totalW / 2;
      for (const ch of chars) {
        const cw = ctx.measureText(ch).width;
        ctx.fillText(ch, cx + cw / 2, 328);
        cx += cw + spacing;
      }
      ctx.restore();
    }

    ctx.save();
    ctx.font = '600 56px -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
    ctx.shadowColor = isEmissive ? 'rgba(255, 194, 110, 0.9)' : 'rgba(246, 158, 52, 0.35)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = isEmissive ? '#e0a564' : '#6e4926';
    const sub = 'COLD-PRESSED ORANGE JUICE';
    const subSpacing = 12;
    const subChars = sub.split('');
    const subTotalW =
      subChars.reduce((acc, ch) => acc + ctx.measureText(ch).width, 0) +
      subSpacing * (subChars.length - 1);
    let sx = 1024 - subTotalW / 2;
    for (const ch of subChars) {
      const cw = ctx.measureText(ch).width;
      ctx.fillText(ch, sx + cw / 2, 514);
      sx += cw + subSpacing;
    }
    ctx.restore();

    ctx.strokeStyle = isEmissive ? 'rgba(255, 224, 168, 0.92)' : 'rgba(202, 160, 96, 0.85)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 2012, 732);
  };

  drawSign(sCol, false);
  drawSign(sEms, true);

  // 7. Overhead Glowing Citrus-Slice Pendant Diffuser Texture (1024x1024)
  const [crColCanvas, crCol] = createCanvas(1024, 1024);
  const [crEmsCanvas, crEms] = createCanvas(1024, 1024);

  const drawCitrusRing = (ctx: CanvasRenderingContext2D, isEmissive: boolean) => {
    const cx = 512;
    const cy = 512;
    ctx.fillStyle = isEmissive ? '#ffca66' : '#ffe3a3';
    ctx.fillRect(0, 0, 1024, 1024);

    const bgGrad = ctx.createRadialGradient(cx, cy, 240, cx, cy, 505);
    bgGrad.addColorStop(0, isEmissive ? '#fff4d4' : '#fff7e0');
    bgGrad.addColorStop(0.14, isEmissive ? '#ffba3b' : '#f8a52c');
    bgGrad.addColorStop(0.55, isEmissive ? '#ffa424' : '#f38e1a');
    bgGrad.addColorStop(0.88, isEmissive ? '#ffbe48' : '#faa832');
    bgGrad.addColorStop(1, isEmissive ? '#fff2cc' : '#fff4d6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1024);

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

    ctx.strokeStyle = isEmissive ? 'rgba(255, 249, 232, 0.96)' : 'rgba(255, 250, 238, 0.94)';
    ctx.lineWidth = 15;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
      ctx.lineTo(cx + Math.cos(a) * 512, cy + Math.sin(a) * 512);
      ctx.stroke();
    }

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

  // 8. Countertop Menu Stand Graphic
  const [mCanvas, mCtx] = createCanvas(512, 680);
  mCtx.fillStyle = '#FAF7F2';
  mCtx.fillRect(0, 0, 512, 680);
  mCtx.strokeStyle = '#D8C7AE';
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

  // 9. High-Contrast Self-Order Touch Pylon UI (Crisp Legible Express Ordering Screen)
  const [pCanvas, pCtx] = createCanvas(512, 680);
  pCtx.fillStyle = '#0f1217';
  pCtx.fillRect(0, 0, 512, 680);
  pCtx.fillStyle = '#191e26';
  pCtx.fillRect(16, 16, 480, 74);
  pCtx.fillStyle = '#F68C1F';
  pCtx.font = '700 30px -apple-system, sans-serif';
  pCtx.fillText('citraaha:', 34, 62);
  pCtx.fillStyle = '#ffffff';
  pCtx.font = '600 18px -apple-system, sans-serif';
  pCtx.fillText('EXPRESS SELF-ORDER · TAP TO PRESS', 184, 61);

  const posCards = [
    { name: 'JustPure', price: '₹249', desc: '100% Pure Valencia · 250ml', col: '#F68C1F', y: 112 },
    { name: 'ZingShield', price: '₹269', desc: 'Ginger · Turmeric · Pepper', col: '#C7670A', y: 248 },
    { name: 'OasisMint', price: '₹259', desc: 'Garden Mint · Fresh Key Lime', col: '#2F5D46', y: 384 },
  ];
  posCards.forEach((c) => {
    pCtx.fillStyle = '#1d222b';
    pCtx.fillRect(20, c.y, 472, 116);
    pCtx.fillStyle = c.col;
    pCtx.fillRect(20, c.y, 14, 116);
    pCtx.fillStyle = '#ffffff';
    pCtx.font = '700 30px -apple-system, sans-serif';
    pCtx.fillText(c.name, 52, c.y + 48);
    pCtx.fillStyle = '#aeb6c2';
    pCtx.font = '500 19px -apple-system, sans-serif';
    pCtx.fillText(c.desc, 52, c.y + 84);
    pCtx.fillStyle = '#ffb14a';
    pCtx.font = '700 30px -apple-system, sans-serif';
    pCtx.fillText(c.price, 392, c.y + 66);
  });

  pCtx.fillStyle = '#F68C1F';
  pCtx.fillRect(20, 530, 472, 124);
  pCtx.fillStyle = '#120d08';
  pCtx.textAlign = 'center';
  pCtx.font = '800 30px -apple-system, sans-serif';
  pCtx.fillText('TAP UPI / CARD · READY IN 45s', 256, 586);
  pCtx.font = '600 20px -apple-system, sans-serif';
  pCtx.fillText('TOKEN #C-409 ISSUED INSTANTLY', 256, 626);

  // 10. High-Contrast Concourse Pickup Token Display (#C-408 · Ready — legible 10–12m away!)
  const [tkCanvas, tkCtx] = createCanvas(1024, 384);
  tkCtx.fillStyle = '#0d1015';
  tkCtx.fillRect(0, 0, 1024, 384);
  tkCtx.strokeStyle = '#d4a353';
  tkCtx.lineWidth = 10;
  tkCtx.strokeRect(8, 8, 1008, 368);

  // Top header bar
  tkCtx.fillStyle = '#1a2029';
  tkCtx.fillRect(14, 14, 996, 84);
  tkCtx.fillStyle = '#F68C1F';
  tkCtx.font = '700 38px -apple-system, sans-serif';
  tkCtx.textAlign = 'left';
  tkCtx.fillText('citraaha:  FRESH PRESS PICKUP', 44, 68);
  tkCtx.fillStyle = '#38d37b';
  tkCtx.textAlign = 'right';
  tkCtx.font = '700 34px -apple-system, sans-serif';
  tkCtx.fillText('● LIVE QUEUE', 980, 68);

  // Primary ready token readout (high-contrast huge numerals readable 12m down concourse)
  tkCtx.fillStyle = '#13221a';
  tkCtx.fillRect(36, 124, 590, 224);
  tkCtx.strokeStyle = '#38d37b';
  tkCtx.lineWidth = 6;
  tkCtx.strokeRect(36, 124, 590, 224);

  tkCtx.fillStyle = '#38d37b';
  tkCtx.textAlign = 'left';
  tkCtx.font = '800 32px -apple-system, sans-serif';
  tkCtx.fillText('READY FOR PICKUP', 66, 174);

  tkCtx.fillStyle = '#ffffff';
  tkCtx.font = '800 118px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  tkCtx.fillText('#C-408', 62, 304);

  // Secondary "Pressing" column
  tkCtx.fillStyle = '#1d1b17';
  tkCtx.fillRect(654, 124, 334, 224);
  tkCtx.strokeStyle = '#f68c1f';
  tkCtx.lineWidth = 4;
  tkCtx.strokeRect(654, 124, 334, 224);

  tkCtx.fillStyle = '#ffb14a';
  tkCtx.font = '700 28px -apple-system, sans-serif';
  tkCtx.fillText('PRESSING NOW', 684, 174);
  tkCtx.fillStyle = '#f4f0e8';
  tkCtx.font = '700 68px -apple-system, sans-serif';
  tkCtx.fillText('#C-409', 684, 258);
  tkCtx.fillStyle = '#a6adb8';
  tkCtx.font = '600 34px -apple-system, sans-serif';
  tkCtx.fillText('#C-410 · 40s', 684, 318);

  // 11. Hanging High-Contrast Airport Wayfinding Signage ("Gates A1–A12 · International Departures")
  const [wfCanvas, wfCtx] = createCanvas(2048, 440);
  wfCtx.fillStyle = '#11151c';
  wfCtx.fillRect(0, 0, 2048, 440);
  // Signature airport departure yellow-amber accent band
  wfCtx.fillStyle = '#f2b705';
  wfCtx.fillRect(0, 0, 2048, 26);
  wfCtx.fillRect(0, 414, 2048, 26);

  // Directional arrow badge on left
  wfCtx.fillStyle = '#f2b705';
  wfCtx.fillRect(46, 74, 210, 292);
  wfCtx.fillStyle = '#11151c';
  wfCtx.textAlign = 'center';
  wfCtx.font = '800 156px -apple-system, sans-serif';
  wfCtx.fillText('↗', 151, 272);

  // Gate numbers & Departures title
  wfCtx.textAlign = 'left';
  wfCtx.fillStyle = '#f2b705';
  wfCtx.font = '800 124px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  wfCtx.fillText('Gates A1–A12', 310, 212);

  wfCtx.fillStyle = '#ffffff';
  wfCtx.font = '600 72px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  wfCtx.fillText('International Departures  ·  Security & Lounges', 314, 326);

  // Plane icon glyph on right
  wfCtx.textAlign = 'right';
  wfCtx.fillStyle = '#f2b705';
  wfCtx.font = '700 140px -apple-system, sans-serif';
  wfCtx.fillText('✈', 1978, 268);

  // 12. Subtle Architectural Floor Queue-Guide Lane Markers ("FRESH PRESS" & "GRAB & GO")
  const makeQueueDecal = (title: string, sub: string, accent: string): THREE.CanvasTexture => {
    const [qc, qctx] = createCanvas(1024, 320);
    qctx.clearRect(0, 0, 1024, 320);
    // Subtle dark architectural floor inlay plate with brass trim
    qctx.fillStyle = 'rgba(18, 22, 28, 0.78)';
    qctx.fillRect(16, 16, 992, 288);
    qctx.strokeStyle = accent;
    qctx.lineWidth = 10;
    qctx.strokeRect(20, 20, 984, 280);

    qctx.fillStyle = accent;
    qctx.fillRect(20, 20, 32, 280);

    qctx.textAlign = 'left';
    qctx.fillStyle = '#ffffff';
    qctx.font = '800 84px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    qctx.fillText(title, 88, 152);

    qctx.fillStyle = accent;
    qctx.font = '700 44px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    qctx.fillText(sub, 90, 232);

    qctx.textAlign = 'right';
    qctx.fillStyle = '#ffffff';
    qctx.font = '800 96px -apple-system, sans-serif';
    qctx.fillText('↑', 956, 188);

    return finalizeTexture(qc, 1, 1, true, aniso, true);
  };

  const queueFreshTexture = makeQueueDecal('FRESH PRESS', 'LIVE VALENCIA BAR · 45s', '#f68c1f');
  const queueGrabTexture = makeQueueDecal('GRAB & GO', 'CHILLED BOTTLES · EXPRESS PAY', '#d6aa56');

  // 13. Miniature Clear Bottle Label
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

  // 14. Procedural Natural Woven Jute / Hessian Textile (Color + Deep Weave Bump)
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
      const r = Math.min(255, Math.max(0, Math.round(188 + tone)));
      const g = Math.min(255, Math.max(0, Math.round(142 + tone * 0.85)));
      const b = Math.min(255, Math.max(0, Math.round(84 + tone * 0.65)));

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

  // 15. Warm Under-Counter Architectural Cove Glow Decal (cast onto oak platform)
  const [fgCanvas, fg] = createCanvas(512, 512);
  const fgGrad = fg.createRadialGradient(256, 256, 118, 256, 256, 252);
  fgGrad.addColorStop(0, 'rgba(255, 165, 52, 0)');
  fgGrad.addColorStop(0.28, 'rgba(255, 182, 72, 0.94)');
  fgGrad.addColorStop(0.5, 'rgba(255, 152, 42, 0.62)');
  fgGrad.addColorStop(0.78, 'rgba(255, 138, 28, 0.18)');
  fgGrad.addColorStop(1, 'rgba(255, 138, 28, 0)');
  fg.fillStyle = fgGrad;
  fg.fillRect(0, 0, 512, 512);

  // 16. Soft Architectural Ground Contact AO Shadow (grounds platforms, benches & planters)
  const [aoCanvas, ao] = createCanvas(512, 512);
  const aoGrad = ao.createRadialGradient(256, 256, 150, 256, 256, 254);
  aoGrad.addColorStop(0, 'rgba(12, 16, 22, 0.48)');
  aoGrad.addColorStop(0.62, 'rgba(12, 16, 22, 0.38)');
  aoGrad.addColorStop(0.82, 'rgba(12, 16, 22, 0.18)');
  aoGrad.addColorStop(1, 'rgba(12, 16, 22, 0)');
  ao.fillStyle = aoGrad;
  ao.fillRect(0, 0, 512, 512);

  // 17. Natural Architectural Skylight Daylight Floor Pool Decal
  const [skCanvas, sk] = createCanvas(512, 512);
  const skGrad = sk.createRadialGradient(256, 256, 24, 256, 256, 250);
  skGrad.addColorStop(0, 'rgba(225, 240, 255, 0.42)');
  skGrad.addColorStop(0.55, 'rgba(215, 234, 255, 0.22)');
  skGrad.addColorStop(1, 'rgba(215, 234, 255, 0)');
  sk.fillStyle = skGrad;
  sk.fillRect(0, 0, 512, 512);

  return {
    terrazzoColor: finalizeTexture(tColCanvas, 12, 12, true, aniso),
    terrazzoRoughness: finalizeTexture(tRghCanvas, 12, 12, false, aniso),
    oakColor: finalizeTexture(oColCanvas, 2.2, 2.2, true, aniso),
    oakBump: finalizeTexture(oBmpCanvas, 2.2, 2.2, false, aniso),
    oakRoughness: finalizeTexture(oRghCanvas, 2.2, 2.2, false, aniso),
    counterColor: finalizeTexture(cColCanvas, 3, 1, true, aniso),
    counterBump: finalizeTexture(cBmpCanvas, 3, 1, false, aniso),
    brushedBump: finalizeTexture(bmCanvas, 2, 2, false, aniso),
    orangeBump: finalizeTexture(orCanvas, 2, 2, false, aniso),
    signColor: finalizeTexture(sColCanvas, 1, 1, true, aniso, true),
    signEmissive: finalizeTexture(sEmsCanvas, 1, 1, true, aniso, true),
    citrusRingColor: finalizeTexture(crColCanvas, 1, 1, true, aniso, true),
    citrusRingEmissive: finalizeTexture(crEmsCanvas, 1, 1, true, aniso, true),
    menuTexture: finalizeTexture(mCanvas, 1, 1, true, aniso, true),
    posTexture: finalizeTexture(pCanvas, 1, 1, true, aniso, true),
    tokenDisplayTexture: finalizeTexture(tkCanvas, 1, 1, true, aniso, true),
    wayfindingTexture: finalizeTexture(wfCanvas, 1, 1, true, aniso, true),
    queueFreshTexture,
    queueGrabTexture,
    bottleLabelTexture: finalizeTexture(bCanvas, 1, 1, true, aniso),
    juteColor: finalizeTexture(jColCanvas, 1, 1, true, aniso),
    juteBump: finalizeTexture(jBmpCanvas, 1, 1, false, aniso),
    floorGlowRing: finalizeTexture(fgCanvas, 1, 1, true, 4, true),
    floorContactAO: finalizeTexture(aoCanvas, 1, 1, true, 4, true),
    skylightPoolDecal: finalizeTexture(skCanvas, 1, 1, true, 4, true),
  };
}
