// Ankara Burada logo işareti: harita iğnesinin içinde Ankara Kalesi silueti.
// viewBox 0 0 64 64. Tüm ikon ve SVG çıktıları bu tek kaynaktan üretilir.
export const PIN =
  'M32 6C20.95 6 12 14.95 12 26c0 14.5 20 32 20 32s20-17.5 20-32C52 14.95 43.05 6 32 6z';
export const CASTLE = 'M22 34V18h4.5v3.5h3V18h5v3.5h3V18h4.5v16z';
export const DOOR = 'M29 34v-4a3 3 0 0 1 6 0v4z';

export const colors = {
  andezit: '#B5584A',
  gece: '#14213D',
  travertin: '#F4EFE6',
};

/** İğne + kale + kapı; renkler parametrik. scale: işaretin tuvale oranı. */
export function markSvg({ size = 64, bg = null, pin, castle, door = pin, scale = 1, radius = 0 }) {
  const t = (64 - 64 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
${bg ? `<rect width="64" height="64" rx="${radius}" fill="${bg}"/>` : ''}
<g transform="translate(${t} ${t + 2 * scale}) scale(${scale})">
<path d="${PIN}" fill="${pin}"/><path d="${CASTLE}" fill="${castle}"/><path d="${DOOR}" fill="${door}"/>
</g></svg>`;
}

/** Tek renkli (Android monochrome): kale boşluk olarak kesilir (evenodd). */
export function monoSvg({ size = 64, color = '#FFFFFF', scale = 1 }) {
  const t = (64 - 64 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
<g transform="translate(${t} ${t + 2 * scale}) scale(${scale})">
<path fill-rule="evenodd" d="${PIN}${CASTLE}${DOOR}" fill="${color}"/>
</g></svg>`;
}
