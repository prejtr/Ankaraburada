// Logo SVG'lerinden mobil ikonlarını ve web favicon'larını üretir: `pnpm --filter @ab/brand generate`
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { colors, markSvg, monoSvg } from './marks.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const mobile = join(root, 'apps/mobile/assets/images');

const { andezit, gece, travertin } = colors;

const svgs = {
  'mark.svg': markSvg({ pin: andezit, castle: travertin }),
  'mark-on-dark.svg': markSvg({ pin: travertin, castle: andezit }),
  'app-icon.svg': markSvg({ bg: andezit, pin: travertin, castle: andezit, scale: 0.62 }),
  'mono.svg': monoSvg({ color: gece }),
};
mkdirSync(join(here, 'svg'), { recursive: true });
for (const [name, svg] of Object.entries(svgs)) writeFileSync(join(here, 'svg', name), svg);

async function png(svg, size, out) {
  mkdirSync(dirname(out), { recursive: true });
  await sharp(Buffer.from(svg), { density: 72 * (size / 64) })
    .resize(size, size)
    .png()
    .toFile(out);
  console.log('✓', out.replace(root + '/', ''), `${size}px`);
}

// iOS / genel uygulama ikonu (köşesiz, tam dolu — iOS maskeyi kendisi uygular)
await png(svgs['app-icon.svg'], 1024, join(mobile, 'icon.png'));
// Android adaptive icon: ön plan güvenli alanda (~%66), arka plan düz renk
await png(
  markSvg({ pin: travertin, castle: andezit, scale: 0.5 }),
  512,
  join(mobile, 'android-icon-foreground.png'),
);
await png(
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${andezit}"/></svg>`,
  512,
  join(mobile, 'android-icon-background.png'),
);
await png(
  monoSvg({ color: '#FFFFFF', scale: 0.5 }),
  432,
  join(mobile, 'android-icon-monochrome.png'),
);
// Açılış ekranı ikonu (şeffaf zemin; zemin rengi app.json'da)
await png(svgs['mark.svg'], 400, join(mobile, 'splash-icon.png'));
await png(svgs['app-icon.svg'], 48, join(mobile, 'favicon.png'));

// Web panelleri: Next.js app/icon.png ve app/apple-icon.png kurallarıyla otomatik kullanılır
for (const app of ['admin', 'business']) {
  await png(
    markSvg({ bg: andezit, pin: travertin, castle: andezit, scale: 0.7, radius: 14 }),
    64,
    join(root, `apps/${app}/src/app/icon.png`),
  );
  await png(svgs['app-icon.svg'], 180, join(root, `apps/${app}/src/app/apple-icon.png`));
  writeFileSync(join(root, `apps/${app}/public/logo-mark.svg`), svgs['mark.svg']);
}
