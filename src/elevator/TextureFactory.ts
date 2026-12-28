import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#585f68';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 850; i++) {
    const y = Math.random() * 256;
    const len = 25 + Math.random() * 130;
    const x = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, len, 1);
  }
  for (let i = 0; i < 24; i++) {
    ctx.strokeStyle = 'rgba(10,12,15,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const sx = Math.random() * 256;
    const sy = Math.random() * 256;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (Math.random() - 0.5) * 50, sy + (Math.random() - 0.5) * 50);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodPanelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#47362b';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(20,12,8,0.16)' : 'rgba(110,82,60,0.1)';
    ctx.fillRect(Math.random() * 256, 0, 1 + Math.random() * 3, 256);
  }
  ctx.strokeStyle = 'rgba(10,8,6,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallpaperTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4e473c';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(x, 0, 14, 256);
  }
  // Baseboard molding at bottom
  ctx.fillStyle = '#241e18';
  ctx.fillRect(0, 230, 256, 26);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClinicWallTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#aebec7';
  ctx.fillRect(0, 0, 256, 256);

  // Subway tile grid
  ctx.strokeStyle = 'rgba(40,55,65,0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
    }
  }
  // Lower teal wainscot band
  ctx.fillStyle = 'rgba(35,88,105,0.35)';
  ctx.fillRect(0, 175, 256, 81);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHazardWallTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#323438';
  ctx.fillRect(0, 0, 256, 256);

  // Industrial concrete seams
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 252, 252);

  // Yellow-black hazard stripe near bottom
  ctx.fillStyle = '#c99418';
  ctx.fillRect(0, 200, 256, 28);
  ctx.fillStyle = '#141518';
  for (let x = -32; x < 280; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 200);
    ctx.lineTo(x + 14, 200);
    ctx.lineTo(x + 2, 228);
    ctx.lineTo(x - 12, 228);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createConcreteWallTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3c403a';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Dampness gradient
  const grad = ctx.createLinearGradient(0, 140, 0, 256);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(10,14,10,0.65)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 140, 256, 116);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTileFloorTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const size = 64;
  for (let y = 0; y < 256; y += size) {
    for (let x = 0; x < 256; x += size) {
      const dark = ((x + y) / size) % 2 === 0;
      ctx.fillStyle = dark ? '#202328' : '#32363e';
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = '#121418';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, size, size);
    }
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodFloorTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4a3829';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createExitSignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64);
  ctx.fillStyle = '#0b1e14';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#2ee67a';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 122, 58);
  ctx.fillStyle = '#4bff96';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ÇIKIŞ', 64, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** PDF Step 4: Procedural tangent-space Normal Map from a grayscale height canvas */
export function createNormalMapFromTexture(sourceTex: THREE.CanvasTexture, strength = 2.2): THREE.CanvasTexture {
  const srcImg = sourceTex.image as HTMLCanvasElement;
  const w = srcImg.width;
  const h = srcImg.height;
  const sCtx = srcImg.getContext('2d')!;
  const srcData = sCtx.getImageData(0, 0, w, h).data;

  const [c, ctx] = makeCanvas(w, h);
  const out = ctx.createImageData(w, h);
  const dst = out.data;

  const heightAt = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    const i = (cy * w + cx) * 4;
    return (srcData[i] + srcData[i + 1] + srcData[i + 2]) / (3 * 255);
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (heightAt(x + 1, y) - heightAt(x - 1, y)) * strength;
      const dy = (heightAt(x, y + 1) - heightAt(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);

  const normTex = new THREE.CanvasTexture(c);
  normTex.wrapS = sourceTex.wrapS;
  normTex.wrapT = sourceTex.wrapT;
  normTex.repeat.copy(sourceTex.repeat);
  return normTex;
}

/** PDF Step 5: Wet puddle roughness map (dark = glossy wet puddle, bright = dry matte floor) */
export function createWetPuddleRoughnessMap(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c8c8c8'; // Dry matte base
  ctx.fillRect(0, 0, 256, 256);

  // Glossy wet puddles along the center corridor
  for (let i = 0; i < 9; i++) {
    const px = 45 + Math.random() * 166;
    const py = 20 + Math.random() * 216;
    const r = 18 + Math.random() * 34;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
    grad.addColorStop(0, 'rgba(22, 22, 22, 0.95)');
    grad.addColorStop(0.65, 'rgba(45, 45, 45, 0.8)');
    grad.addColorStop(1, 'rgba(200, 200, 200, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 10);
  return tex;
}
