import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TextureLibrary {
  static dinerFloor(repX = 6, repY = 6): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    const size = 64;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const isDark = (x + y) % 2 === 0;
        ctx.fillStyle = isDark ? '#1a1d24' : '#c8c2b4';
        ctx.fillRect(x * size, y * size, size, size);
        // Grime & scratches
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        for (let i = 0; i < 12; i++) {
          ctx.fillRect(
            x * size + Math.random() * size,
            y * size + Math.random() * size,
            3 + Math.random() * 8,
            2
          );
        }
      }
    }
    return makeTex(c, repX, repY);
  }

  static dinerWall(repX = 4, repY = 1): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#2b2520';
    ctx.fillRect(0, 0, 256, 256);
    // Lower wood paneling
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(0, 140, 256, 116);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = '#24160d';
      ctx.fillRect(x, 140, 3, 116);
    }
    // Red diner stripe
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 128, 256, 12);
    // Damp stains
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = 'rgba(10, 15, 12, 0.2)';
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 128, 8 + Math.random() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, repX, repY);
  }

  static poolTile(repX = 4, repY = 4, dark = false): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = dark ? '#113a3d' : '#7dd3c8';
    ctx.fillRect(0, 0, 256, 256);

    const step = 32;
    for (let y = 0; y < 256; y += step) {
      for (let x = 0; x < 256; x += step) {
        const shade = (Math.random() - 0.5) * 18;
        ctx.fillStyle = dark
          ? `rgb(${18 + shade}, ${58 + shade}, ${62 + shade})`
          : `rgb(${120 + shade}, ${205 + shade}, ${196 + shade})`;
        ctx.fillRect(x + 2, y + 2, step - 3, step - 3);
      }
    }
    // Grout lines
    ctx.strokeStyle = dark ? '#081b1d' : '#3a7a75';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    return makeTex(c, repX, repY);
  }

  static mazeWall(repX = 2, repY = 1): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#8b804e';
    ctx.fillRect(0, 0, 256, 256);
    // Vertical retro wallpaper stripes
    ctx.fillStyle = 'rgba(60, 52, 25, 0.25)';
    for (let x = 0; x < 256; x += 24) {
      ctx.fillRect(x, 0, 8, 256);
    }
    // Mold & dampness at bottom
    const grad = ctx.createLinearGradient(0, 160, 0, 256);
    grad.addColorStop(0, 'rgba(15, 18, 12, 0)');
    grad.addColorStop(1, 'rgba(12, 16, 10, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 160, 256, 96);
    return makeTex(c, repX, repY);
  }

  static asphalt(repX = 4, repY = 4): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      const v = 18 + Math.floor(Math.random() * 25);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    // Wet puddle sheen
    ctx.fillStyle = 'rgba(30, 50, 70, 0.25)';
    ctx.beginPath();
    ctx.ellipse(128, 128, 70, 45, 0.3, 0, Math.PI * 2);
    ctx.fill();
    return makeTex(c, repX, repY);
  }

  static rustedMetal(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(128, 128);
    ctx.fillStyle = '#333a40';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(120, 52, 20, 0.35)';
      ctx.beginPath();
      ctx.arc(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    return makeTex(c, 1, 1);
  }

  static wood(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(128, 128);
    ctx.fillStyle = '#4a3121';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.25)';
    for (let y = 0; y < 128; y += 6) {
      ctx.fillRect(0, y, 128, 2);
    }
    return makeTex(c, 1, 1);
  }

  static waterSurface(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 256);
    ctx.fillStyle = 'rgba(22, 120, 130, 0.65)';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(160, 245, 240, 0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 30, 0, Math.PI * 2);
      ctx.stroke();
    }
    return makeTex(c, 8, 8);
  }

  static forgottenHallsPainting(): THREE.CanvasTexture {
    const [c, ctx] = createCanvas(256, 192);
    ctx.fillStyle = '#071316';
    ctx.fillRect(0, 0, 256, 192);
    // Perspective pool corridor
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 45, 136, 102);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(60, 45);
    ctx.moveTo(256, 0); ctx.lineTo(196, 45);
    ctx.moveTo(0, 192); ctx.lineTo(60, 147);
    ctx.moveTo(256, 192); ctx.lineTo(196, 147);
    ctx.stroke();
    // Eerie silhouette in the center
    ctx.fillStyle = '#000';
    ctx.fillRect(118, 80, 20, 55);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(123, 88, 3, 3);
    ctx.fillRect(130, 88, 3, 3);
    return makeTex(c, 1, 1);
  }
}
