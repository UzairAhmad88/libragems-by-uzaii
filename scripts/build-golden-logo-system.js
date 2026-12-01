const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const brandingDir = path.resolve(__dirname, '../apps/web/public/images/branding');

async function build() {
  const realGemPath = path.join(brandingDir, 'real-gem-icon.png');
  if (!fs.existsSync(realGemPath)) {
    throw new Error('Missing real-gem-icon.png. Run node scripts/generate-favicons.js first.');
  }

  // Extract untouched wordmark tag from existing libragems-logo.svg
  const rawSvg = fs.readFileSync(path.join(brandingDir, 'libragems-logo.svg'), 'utf8');
  const wordmarkMatch = rawSvg.match(/<image[^>]*x="68"[^>]*\/>/);
  const wordmarkTag = wordmarkMatch ? wordmarkMatch[0] : '';

  const wordmarkMatchB64 = wordmarkTag.match(/data:image\/png;base64,([^"]+)/);
  if (!wordmarkMatchB64) {
    throw new Error('Could not locate wordmark PNG data in libragems-logo.svg');
  }
  const wordmarkBuf = Buffer.from(wordmarkMatchB64[1], 'base64');

  // Embed 128x128 photorealistic emerald into brand SVG deliverables
  const gemSvg128 = await sharp(realGemPath)
    .resize(128, 128, { kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const gemBase64 = gemSvg128.toString('base64');

  const gemImageTag = `<image href="data:image/png;base64,${gemBase64}" x="28" y="16" width="34" height="34" preserveAspectRatio="xMidYMid meet" />`;

  // 1. Transparent SVG
  const transparentLogoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 276 67" width="276" height="67">
  ${gemImageTag}
  ${wordmarkTag}
</svg>`;

  // 2. Off-White SVG (Theme background #F5F3EB)
  const offwhiteLogoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 276 67" width="276" height="67">
  <rect width="276" height="67" fill="#F5F3EB" />
  ${gemImageTag}
  ${wordmarkTag}
</svg>`;

  fs.writeFileSync(path.join(brandingDir, 'libragems-logo.svg'), transparentLogoSvg, 'utf8');
  fs.writeFileSync(path.join(brandingDir, 'libragems-logo-offwhite.svg'), offwhiteLogoSvg, 'utf8');

  // Composite crisp 1x, 4x, 8x PNG deliverables directly using Sharp Lanczos3
  const scales = [
    { name: 'transparent-1x', width: 276, height: 67, bg: { r: 0, g: 0, b: 0, alpha: 0 }, out: 'libragems-logo-transparent.png', gemSize: 34, gemLeft: 28, gemTop: 16 },
    { name: 'transparent-4x', width: 1104, height: 268, bg: { r: 0, g: 0, b: 0, alpha: 0 }, out: 'libragems-logo-transparent-4x.png', gemSize: 136, gemLeft: 112, gemTop: 64 },
    { name: 'offwhite-1x', width: 276, height: 67, bg: { r: 245, g: 243, b: 235, alpha: 1 }, out: 'libragems-logo-offwhite.png', gemSize: 34, gemLeft: 28, gemTop: 16 },
    { name: 'offwhite-4x', width: 1104, height: 268, bg: { r: 245, g: 243, b: 235, alpha: 1 }, out: 'libragems-logo-offwhite-4x.png', gemSize: 136, gemLeft: 112, gemTop: 64 },
    { name: 'master-8x', width: 2208, height: 536, bg: { r: 245, g: 243, b: 235, alpha: 1 }, out: 'libragems-logo-master-hires.png', gemSize: 272, gemLeft: 224, gemTop: 128 },
  ];

  for (const s of scales) {
    const scaleFactor = s.width / 276;
    const gemLayer = await sharp(realGemPath)
      .resize(s.gemSize, s.gemSize, { kernel: 'lanczos3' })
      .png()
      .toBuffer();
    const wordmarkLayer = await sharp(wordmarkBuf)
      .resize(Math.round(208 * scaleFactor), Math.round(67 * scaleFactor), { kernel: 'lanczos3' })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: s.width,
        height: s.height,
        channels: 4,
        background: s.bg,
      },
    })
      .composite([
        { input: gemLayer, left: s.gemLeft, top: s.gemTop },
        { input: wordmarkLayer, left: Math.round(68 * scaleFactor), top: 0 },
      ])
      .png({ compressionLevel: 9 })
      .toFile(path.join(brandingDir, s.out));
  }

  console.log('[logo] Successfully synced brand logo system with real Asscher-cut emerald gemstone!');
}

build().catch((err) => {
  console.error('[logo] Error:', err);
  process.exit(1);
});
