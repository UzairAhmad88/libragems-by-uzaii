const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Master real photorealistic Asscher-cut natural emerald gemstone photograph
const sourceCandidate =
  'C:/Users/Dell/.gemini/antigravity/brain/2aa29747-a771-4713-9b7e-906e4d12baab/libragems_emerald_icon_1796157334318.jpg';
const fallbackCandidate = path.resolve(
  __dirname,
  '../apps/web/public/images/branding/real-gem-master.jpg'
);

/**
 * Packs multiple PNG buffers (e.g., 16x16, 32x32, 48x48) into a valid multi-resolution ICO binary.
 */
function createIcoFromPngs(pngBuffers) {
  const count = pngBuffers.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + dirEntrySize * count;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(count, 4); // image count

  const dirEntries = [];
  for (const img of pngBuffers) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(img.width >= 256 ? 0 : img.width, 0);
    entry.writeUInt8(img.height >= 256 ? 0 : img.height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(img.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += img.buffer.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngBuffers.map((p) => p.buffer)]);
}

/**
 * Removes ONLY the exterior dark studio background using corner-seeded BFS flood-fill,
 * preserving every dark internal depth facet inside the gemstone at 100% opacity,
 * followed by smooth 2px distance-feathered anti-aliasing and halo un-premultiplication.
 */
async function extractTransparentGemstone(inputPath) {
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const totalPixels = width * height;

  // Mask of pixels identified as exterior background (1 = exterior bg, 0 = gemstone)
  const isBg = new Uint8Array(totalPixels);
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const isBackgroundColor = (idx) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    // Pure black / near-black studio backdrop
    return maxC <= 26;
  };

  // Seed BFS from all 4 image edges
  const tryEnqueue = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBackgroundColor(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = (curr - cx) / width;

    if (cx > 0) tryEnqueue(cx - 1, cy);
    if (cx + 1 < width) tryEnqueue(cx + 1, cy);
    if (cy > 0) tryEnqueue(cx, cy - 1);
    if (cy + 1 < height) tryEnqueue(cx, cy + 1);
  }

  // Compute alpha + anti-alias boundary pixels (pixels adjacent to exterior background)
  const alphaBuf = new Uint8Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    alphaBuf[i] = isBg[i] ? 0 : 255;
  }

  // Smooth 1-2px edge anti-aliasing and un-premultiplication against black background
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (isBg[idx]) continue;

      let bgNeighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (isBg[(y + dy) * width + (x + dx)]) bgNeighbors++;
        }
      }

      if (bgNeighbors > 0) {
        const p = idx * 4;
        const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
        const coverage = Math.max(0.25, Math.min(1, (maxC - 16) / 60)) * (1 - bgNeighbors * 0.08);
        alphaBuf[idx] = Math.round(coverage * 255);
        // Un-premultiply dark edge halo so it looks razor-clean on #F5F3EB light ivory header
        const boost = 1 / Math.max(0.45, coverage);
        data[p] = Math.min(255, Math.round(data[p] * boost));
        data[p + 1] = Math.min(255, Math.round(data[p + 1] * boost));
        data[p + 2] = Math.min(255, Math.round(data[p + 2] * boost));
      }
    }
  }

  // Calculate tight gemstone bounding box
  let minX = width;
  let maxX = 0;
  let minY = height;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alphaBuf[y * width + x] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Square crop with tight 2.5% luxury breathing margin so icon fills header & tab cleanly
  const gemW = maxX - minX + 1;
  const gemH = maxY - minY + 1;
  const size = Math.max(gemW, gemH);
  const pad = Math.round(size * 0.025);
  const totalSize = size + pad * 2;
  const centerX = Math.round((minX + maxX) / 2);
  const centerY = Math.round((minY + maxY) / 2);
  const startX = centerX - Math.round(totalSize / 2);
  const startY = centerY - Math.round(totalSize / 2);

  const outBuf = Buffer.alloc(totalSize * totalSize * 4);
  for (let outY = 0; outY < totalSize; outY++) {
    for (let outX = 0; outX < totalSize; outX++) {
      const srcX = startX + outX;
      const srcY = startY + outY;
      const outIdx = (outY * totalSize + outX) * 4;

      if (srcX < 0 || srcX >= width || srcY < 0 || srcY >= height) {
        continue;
      }

      const idx = srcY * width + srcX;
      const alpha = alphaBuf[idx];
      if (alpha === 0) continue;

      const p = idx * 4;
      outBuf[outIdx] = data[p];
      outBuf[outIdx + 1] = data[p + 1];
      outBuf[outIdx + 2] = data[p + 2];
      outBuf[outIdx + 3] = alpha;
    }
  }

  return sharp(outBuf, { raw: { width: totalSize, height: totalSize, channels: 4 } });
}

async function generate() {
  const publicDir = path.resolve(__dirname, '../apps/web/public');
  const appDir = path.resolve(__dirname, '../apps/web/src/app');
  const brandingDir = path.join(publicDir, 'images/branding');

  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
  if (!fs.existsSync(brandingDir)) fs.mkdirSync(brandingDir, { recursive: true });

  const inputPhoto = fs.existsSync(sourceCandidate) ? sourceCandidate : fallbackCandidate;
  if (!fs.existsSync(inputPhoto)) {
    throw new Error(`Real gemstone photograph not found at: ${inputPhoto}`);
  }

  const permanentMaster = path.join(brandingDir, 'real-gem-master.jpg');
  if (path.resolve(inputPhoto) !== path.resolve(permanentMaster)) {
    fs.copyFileSync(inputPhoto, permanentMaster);
  }

  console.log('[favicon] Extracting photorealistic Asscher-cut emerald with flood-fill transparency...');
  const transparentGem = await extractTransparentGemstone(permanentMaster);

  // 1. 512x512 Master PNG (Header emblem + PWA icon)
  const gem512 = await transparentGem
    .clone()
    .resize(512, 512, { kernel: 'lanczos3' })
    .sharpen({ sigma: 0.9, m1: 1.1, m2: 0.5 })
    .png({ compressionLevel: 9 })
    .toBuffer();

  fs.writeFileSync(path.join(brandingDir, 'real-gem-icon.png'), gem512);
  fs.writeFileSync(path.join(brandingDir, 'gemstone-emblem.png'), gem512);
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), gem512);

  // 2. 128x128 Master PNG (Embedded inside icon.svg for fast 4x Retina HiDPI browser tabs)
  const gem128 = await transparentGem
    .clone()
    .resize(128, 128, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.0, m1: 1.3, m2: 0.5 })
    .png({ compressionLevel: 9 })
    .toBuffer();

  // 3. 192x192 (PWA Icon)
  const gem192 = await transparentGem
    .clone()
    .resize(192, 192, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.0, m1: 1.2, m2: 0.5 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), gem192);

  // 4. 180x180 (Apple Touch Icon on luxury deep forest green #173D30 background)
  const gem148ForApple = await transparentGem
    .clone()
    .resize(148, 148, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.0, m1: 1.2, m2: 0.5 })
    .png()
    .toBuffer();

  const apple180 = await sharp({
    create: {
      width: 180,
      height: 180,
      channels: 4,
      background: { r: 23, g: 61, b: 48, alpha: 1 }, // Brand Forest Green #173D30
    },
  })
    .composite([{ input: gem148ForApple, left: 16, top: 16 }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), apple180);
  fs.writeFileSync(path.join(appDir, 'apple-icon.png'), apple180);

  // 5. Crisp multi-size browser tab icons (48x48, 32x32, 16x16)
  const gem48 = await transparentGem
    .clone()
    .resize(48, 48, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.0, m1: 1.5, m2: 0.6 })
    .png({ compressionLevel: 9 })
    .toBuffer();

  const gem32 = await transparentGem
    .clone()
    .resize(32, 32, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.0, m1: 1.8, m2: 0.7 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), gem32);

  const gem16 = await transparentGem
    .clone()
    .resize(16, 16, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.0, m1: 2.0, m2: 0.7 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), gem16);

  console.log('[favicon] Packing multi-resolution Windows ICO (16px, 32px, 48px)...');
  const icoBuffer = createIcoFromPngs([
    { width: 16, height: 16, buffer: gem16 },
    { width: 32, height: 32, buffer: gem32 },
    { width: 48, height: 48, buffer: gem48 },
  ]);
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
  fs.writeFileSync(path.join(appDir, 'favicon.ico'), icoBuffer);

  console.log('[favicon] Writing SVG wrappers embedding the photorealistic gemstone...');
  const base64Data = gem128.toString('base64');
  const realGemSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <image href="data:image/png;base64,${base64Data}" x="0" y="0" width="128" height="128" preserveAspectRatio="xMidYMid meet" />
</svg>`;

  fs.writeFileSync(path.join(publicDir, 'icon.svg'), realGemSvg, 'utf8');
  fs.writeFileSync(path.join(appDir, 'icon.svg'), realGemSvg, 'utf8');
  fs.writeFileSync(path.join(brandingDir, 'gemstone-emblem.svg'), realGemSvg, 'utf8');

  console.log('[favicon] Successfully generated all real gemstone icons and favicons!');
}

generate().catch((err) => {
  console.error('[favicon] Error:', err);
  process.exit(1);
});
