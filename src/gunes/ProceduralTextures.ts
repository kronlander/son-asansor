import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export function createWoodFloorTexture(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#3b2618';
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 32;
  for (let y = 0; y < 256; y += plankH) {
    const shade = (Math.random() - 0.5) * 14;
    ctx.fillStyle = `rgb(${58 + shade}, ${37 + shade * 0.7}, ${23 + shade * 0.5})`;
    ctx.fillRect(0, y, 256, plankH - 2);
    ctx.fillStyle = '#1f120a';
    ctx.fillRect(0, y + plankH - 2, 256, 2);
    const jointX = ((y / plankH) * 97) % 256;
    ctx.fillRect(jointX, y, 2, plankH);

    ctx.strokeStyle = 'rgba(20, 10, 5, 0.22)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.moveTo(0, y + 6 + g * 8);
      ctx.lineTo(256, y + 7 + g * 8);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTileTexture(repeatX = 5, repeatY = 5): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#30363c';
  ctx.fillRect(0, 0, 256, 256);

  const step = 64;
  for (let x = 0; x < 256; x += step) {
    for (let y = 0; y < 256; y += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = alt ? '#3a4148' : '#32383e';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRugTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#4f1e22';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#c49a52';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.strokeRect(28, 28, 200, 200);

  ctx.fillStyle = '#7c2d32';
  ctx.beginPath();
  ctx.moveTo(128, 54);
  ctx.lineTo(192, 128);
  ctx.lineTo(128, 202);
  ctx.lineTo(64, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d4af6a';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWallPlasterTexture(baseHex: string, repeatX = 3, repeatY = 2): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralNormalMap(
  size = 128,
  repeatX = 4,
  repeatY = 4,
  strength = 1.6,
  gridStep = 0
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = (Math.sin(x * 0.25) * Math.cos(y * 0.25) * 0.3 + Math.random() * 0.7) * 0.5;
      if (gridStep > 0 && (x % gridStep < 2 || y % gridStep < 2)) {
        h = 0.0;
      }
      heights[y * size + x] = h;
    }
  }

  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const len = Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createRoughnessNoiseMap(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    const v = 135 + Math.floor(Math.random() * 90);
    const idx = i * 4;
    img.data[idx] = v;
    img.data[idx + 1] = v;
    img.data[idx + 2] = v;
    img.data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}
