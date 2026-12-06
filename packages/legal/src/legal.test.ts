import { describe, expect, it } from 'vitest';
import { findPlaceholders, getLegalDoc, isLegalDocKey, LEGAL_DOC_KEYS } from './index';

describe('yasal metinler', () => {
  it('her belge iki dilde aynı sayıda bölüme sahip', () => {
    for (const key of LEGAL_DOC_KEYS) {
      const tr = getLegalDoc(key, 'tr');
      const en = getLegalDoc(key, 'en');
      expect(tr.sections.length).toBeGreaterThan(0);
      expect(en.sections).toHaveLength(tr.sections.length);
    }
  });

  it('konum metni gerçek davranışı anlatır: sunucuya gider, saklanmaz', () => {
    const body = getLegalDoc('privacy', 'tr').sections.find((s) => s.heading === 'Konum')!.body;
    expect(body).toMatch(/sunucuya gönderilir/);
    expect(body).toMatch(/kaydedilmez/);
  });

  it('anonim ölçüm ve 90 günlük silme anlatılır', () => {
    const tr = getLegalDoc('privacy', 'tr')
      .sections.map((s) => s.body)
      .join(' ');
    expect(tr).toMatch(/rastgele bir kimlik/);
    expect(tr).toMatch(/90 gün/);
  });

  it('belge anahtarı doğrulaması', () => {
    expect(isLegalDocKey('privacy')).toBe(true);
    expect(isLegalDocKey('x')).toBe(false);
  });

  it('yayın öncesi doldurulacak yer tutucuları listeler', () => {
    expect(findPlaceholders()).toContain('[Ad Soyad]');
  });
});
