import { describe, expect, it } from 'vitest';
import tr from './locales/tr.json';
import en from './locales/en.json';
import { pickTranslation, resolveLocale, translate } from './index';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('i18n', () => {
  it('tr ve en aynı anahtarlara sahip', () => {
    expect(keys(en).sort()).toEqual(keys(tr).sort());
  });

  it('boş çeviri yok', () => {
    for (const k of keys(en)) expect(translate('en', k as never)).not.toBe('');
  });

  it('cihaz dilini çözümler', () => {
    expect(resolveLocale(['en-US'])).toBe('en');
    expect(resolveLocale(['de-DE', 'tr-TR'])).toBe('tr');
    expect(resolveLocale(['fr'])).toBe('tr');
    expect(resolveLocale([])).toBe('tr');
  });

  it('içerik çevirisinde tr dilinine geri düşer', () => {
    const rows = [{ locale: 'tr', name: 'Anıtkabir' }];
    expect(pickTranslation(rows, 'en')?.name).toBe('Anıtkabir');
    expect(pickTranslation([...rows, { locale: 'en', name: 'Anitkabir' }], 'en')?.name).toBe(
      'Anitkabir',
    );
  });

  it('tipli anahtarla çevirir', () => {
    expect(translate('tr', 'tabs.explore')).toBe('Keşfet');
    expect(translate('en', 'tabs.explore')).toBe('Explore');
  });
});

describe('translate parametreleri', () => {
  it('yer tutucuları doldurur', () => {
    expect(translate('tr', 'dev.comingSoonPhase', { phase: 5 })).toBe('Aşama 5 ile gelecek.');
    expect(translate('en', 'events.fromPrice', { price: '₺100' })).toBe('From ₺100');
  });
  it('eksik parametreyi olduğu gibi bırakır', () => {
    expect(translate('tr', 'dev.comingSoonPhase')).toBe('Aşama {phase} ile gelecek.');
  });
});
