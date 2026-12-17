import * as THREE from 'three';

/**
 * Procedural, network-free textures used to give the 3D theater a
 * physically-plausible, tactile look (velvet, carpet, acoustic fabric).
 */

const cache = new Map<string, THREE.Texture>();

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function finalize(canvas: HTMLCanvasElement, repeat: [number, number], srgb: boolean) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Fine woven fabric bump map — gives seats a velvet / upholstery micro-surface. */
export function getFabricBump(repeat: [number, number] = [3, 3]): THREE.Texture {
  const key = `fabric-${repeat.join('x')}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const rand = seededRandom(42);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const weave = (Math.sin(x * 1.6) * 0.5 + 0.5) * 0.5 + (Math.sin(y * 1.6) * 0.5 + 0.5) * 0.5;
      const v = 110 + weave * 70 + (rand() - 0.5) * 60;
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = finalize(canvas, repeat, false);
  cache.set(key, tex);
  return tex;
}

/** Patterned cinema carpet (albedo). */
export function getCarpetTexture(repeat: [number, number] = [6, 1]): THREE.Texture {
  const key = `carpet-${repeat.join('x')}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1a0d12';
  ctx.fillRect(0, 0, size, size);

  // Subtle geometric luxury pattern
  ctx.strokeStyle = 'rgba(214, 168, 79, 0.10)';
  ctx.lineWidth = 3;
  const step = 64;
  for (let y = 0; y <= size; y += step) {
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 22);
      ctx.lineTo(x + 22, y);
      ctx.lineTo(x, y + 22);
      ctx.lineTo(x - 22, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Pile noise
  const img = ctx.getImageData(0, 0, size, size);
  const rand = seededRandom(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 26;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n * 0.7));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n * 0.8));
  }
  ctx.putImageData(img, 0, 0);

  const tex = finalize(canvas, repeat, true);
  cache.set(key, tex);
  return tex;
}

/** Acoustic wall fabric with vertical channel stitching. */
export function getAcousticTexture(repeat: [number, number] = [1, 1]): THREE.Texture {
  const key = `acoustic-${repeat.join('x')}`;
  if (cache.has(key)) return cache.get(key)!;

  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#1b1d26');
  grad.addColorStop(0.5, '#23252f');
  grad.addColorStop(1, '#1b1d26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const rand = seededRandom(99);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 18;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, 3, size);
  ctx.fillRect(size - 3, 0, 3, size);

  const tex = finalize(canvas, repeat, true);
  cache.set(key, tex);
  return tex;
}

/** Glowing EXIT sign face. */
export function getExitSignTexture(): THREE.Texture {
  const key = 'exit-sign';
  if (cache.has(key)) return cache.get(key)!;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#062b14';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#4dff8f';
  ctx.font = 'bold 64px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 128, 52);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export interface ScreenFrame {
  texture: THREE.CanvasTexture;
  averageColor: THREE.Color;
}

/**
 * Composes the projected "movie frame": the film backdrop (if it can be loaded
 * with CORS) plus a cinematic title card, letterboxed and graded.
 */
export function createScreenFrame(
  backdropUrl: string | undefined,
  title: string,
  subtitle: string,
  onReady: (frame: ScreenFrame) => void
): () => void {
  let cancelled = false;
  const W = 2048;
  const H = 880;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const draw = (img?: HTMLImageElement) => {
    // Base gradient (fallback when no image)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b1730');
    bg.addColorStop(0.5, '#1b2f5e');
    bg.addColorStop(1, '#3a0b16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (img) {
      const scale = Math.max(W / img.width, H / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    }

    // Film grade: teal shadows / warm highlights + vignette
    ctx.fillStyle = 'rgba(10, 30, 45, 0.18)';
    ctx.fillRect(0, 0, W, H);
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    const low = ctx.createLinearGradient(0, H * 0.45, 0, H);
    low.addColorStop(0, 'rgba(0,0,0,0)');
    low.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = low;
    ctx.fillRect(0, 0, W, H);

    // Title card
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    let fontSize = 132;
    ctx.font = `800 ${fontSize}px Outfit, Inter, Arial, sans-serif`;
    const text = title.toUpperCase();
    while (ctx.measureText(text).width > W * 0.82 && fontSize > 48) {
      fontSize -= 6;
      ctx.font = `800 ${fontSize}px Outfit, Inter, Arial, sans-serif`;
    }
    ctx.fillText(text, W / 2, H * 0.7);

    ctx.shadowBlur = 12;
    ctx.fillStyle = '#e8c477';
    ctx.font = `600 40px Inter, Arial, sans-serif`;
    ctx.fillText(subtitle, W / 2, H * 0.82);
    ctx.shadowBlur = 0;

    // Average color for the screen's light spill
    const avg = new THREE.Color('#6d86d8');
    try {
      const small = document.createElement('canvas');
      small.width = 8;
      small.height = 4;
      const sctx = small.getContext('2d')!;
      sctx.drawImage(canvas, 0, 0, 8, 4);
      const d = sctx.getImageData(0, 0, 8, 4).data;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) {
        r += d[i];
        g += d[i + 1];
        b += d[i + 2];
      }
      const n = d.length / 4;
      avg.setRGB(r / n / 255, g / n / 255, b / n / 255, THREE.SRGBColorSpace);
      const hsl = { h: 0, s: 0, l: 0 };
      avg.getHSL(hsl);
      avg.setHSL(hsl.h, Math.min(1, hsl.s * 1.2), Math.max(0.55, hsl.l));
    } catch {
      /* tainted canvas — keep default tint */
    }

    texture.needsUpdate = true;
    if (!cancelled) onReady({ texture, averageColor: avg });
  };

  const fontsReady = (document as Document & { fonts?: FontFaceSet }).fonts?.ready ?? Promise.resolve();

  if (backdropUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => fontsReady.then(() => !cancelled && draw(img));
    img.onerror = () => fontsReady.then(() => !cancelled && draw());
    img.src = backdropUrl;
  } else {
    fontsReady.then(() => !cancelled && draw());
  }

  return () => {
    cancelled = true;
  };
}
