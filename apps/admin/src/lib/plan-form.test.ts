import { describe, expect, it } from 'vitest';
import { parsePlanForm, parsePrice } from './plan-form';

const fd = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const base = {
  code: 'Pro_Aylik',
  price: '499',
  billing_interval: 'month',
  tr_name: 'Pro',
  max_photos: '30',
  campaigns_per_month: '4',
  is_active: 'on',
  analytics: 'on',
};

describe('parsePrice', () => {
  it('Türkçe ve İngilizce ondalık biçimlerini okur', () => {
    expect(parsePrice('1.499,90')).toBe(1499.9);
    expect(parsePrice('1499.90')).toBe(1499.9);
    expect(parsePrice('499 ₺')).toBe(499);
    expect(parsePrice('0')).toBe(0);
  });
  it('geçersiz ve negatif fiyatı reddeder', () => {
    expect(parsePrice('')).toBeNull();
    expect(parsePrice('-5')).toBeNull();
    expect(parsePrice('abc')).toBeNull();
  });
});

describe('parsePlanForm', () => {
  it('kodu küçük harfe çevirir, işaretlenmeyen kutuları false yapar', () => {
    const r = parsePlanForm(fd(base));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.code).toBe('pro_aylik');
    expect(r.value.is_public).toBe(false);
    expect(r.value.features).toEqual({
      max_photos: 30,
      campaigns_per_month: 4,
      analytics: true,
      review_replies: false,
      priority_listing: false,
    });
  });
  it('eksik ad, hatalı kod ve aralık dışı limitleri bildirir', () => {
    const r = parsePlanForm(fd({ ...base, code: 'pro paket', tr_name: '', max_photos: '500' }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(3);
  });
});
