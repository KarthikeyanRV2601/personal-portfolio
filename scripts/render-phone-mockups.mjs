import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const [source = 'docs/screenshots/mobile', destination = 'docs/screenshots'] = process.argv.slice(2);
const views = ['home', 'projects', 'about', 'skills', 'chat', 'light'];

// The display has 50 px above and 40 px below the capture. Even at its
// rounded corners the bezel and system controls never cover a page pixel.
function frame(background, ink) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="490" height="1004">
    <defs>
      <linearGradient id="rail" x2="0" y2="1">
        <stop stop-color="#d4d9e0"/><stop offset=".04" stop-color="#66707f"/>
        <stop offset=".1" stop-color="#dce1e8"/><stop offset=".26" stop-color="#6f7883"/>
        <stop offset=".65" stop-color="#414954"/><stop offset=".91" stop-color="#929ba6"/>
        <stop offset=".97" stop-color="#4c535f"/><stop offset="1" stop-color="#c4cbd3"/>
      </linearGradient>
      <linearGradient id="key">
        <stop stop-color="#555b64"/><stop offset=".43" stop-color="#c5c9cf"/><stop offset="1" stop-color="#434750"/>
      </linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>
    </defs>
    <rect x="36" y="28" width="418" height="962" rx="54" filter="url(#blur)" opacity=".22"/>
    <g fill="url(#key)" stroke="#393d46" stroke-width=".6">
      <rect x="33" y="154" width="6" height="32" rx="2"/>
      <rect x="33" y="221" width="6" height="65" rx="2"/>
      <rect x="33" y="304" width="6" height="65" rx="2"/>
      <rect x="451" y="260" width="6" height="102" rx="2"/>
    </g>
    <rect x="36" y="20" width="418" height="962" rx="54" fill="url(#rail)" stroke="#484f58"/>
    <rect x="39" y="23" width="412" height="956" rx="51" fill="#050506" stroke="#292c30"/>
    <rect x="50" y="34" width="390" height="934" rx="40" fill="${background}"/>
    <rect x="189" y="44" width="112" height="31" rx="15.5" stroke="#141516"/>
    <circle cx="285" cy="59.5" r="5" fill="#0e121a"/>
    <circle cx="284" cy="58.5" r="2" fill="#1c2b43"/>
    <g fill="${ink}">
      <text x="89" y="65" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="bold">9:41</text>
      <path d="M329 65v-4h3v4zm5 0v-7h3v7zm5 0v-10h3v10zm5 0v-12h3v12z"/>
      <path d="M355 56q8-7 16 0m-13 3q5-4 10 0m-7 3q2-1 4 0" fill="none" stroke="${ink}" stroke-width="2.3"/>
      <circle cx="363" cy="64.5" r="1.2"/>
      <rect x="378" y="53.5" width="24" height="11" rx="3" fill="none" stroke="${ink}" opacity=".65"/>
      <rect x="379.5" y="55" width="21" height="8" rx="2"/>
      <rect x="403.5" y="57" width="1.5" height="4" rx=".75"/>
      <rect x="180" y="951" width="130" height="5" rx="2.5"/>
    </g>
  </svg>`);
}

const captures = await Promise.all(views.map(async view => {
  const file = path.join(source, `mobile-${view}.jpg`);
  const image = sharp(file);
  const { width, height } = await image.metadata();
  if (width !== 390 || height !== 844) throw new Error(`${file}: expected 390 × 844, got ${width} × ${height}`);
  // The left gutter gives the actual page color, even with a chat overlay.
  const pixel = await image.extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer();
  return { file, view, background: `#${pixel.toString('hex')}`, ink: pixel[1] > 128 ? '#101114' : '#f8f9fb' };
}));

await mkdir(destination, { recursive: true });
for (const { file, view, background, ink } of captures) {
  await sharp(frame(background, ink))
    .composite([{ input: file, left: 50, top: 84 }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(destination, `mobile-${view}-iphone.png`));
}

// Keep the shareable contact sheet in the same order as the README.
const tiles = await Promise.all(views.map(async (view, index) => ({
  input: await sharp(path.join(destination, `mobile-${view}-iphone.png`))
    .resize(245, 502).png().toBuffer(),
  left: (index % 3) * 245,
  top: Math.floor(index / 3) * 502,
})));
await sharp({ create: { width: 735, height: 1004, channels: 3, background: '#e9edf5' } })
  .composite(tiles)
  .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
  .toFile(path.join(destination, 'mobile-preview.jpg'));
