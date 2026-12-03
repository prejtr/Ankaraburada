import { describe, expect, it } from 'vitest';
import { errorMessage } from './errors';
import { modActionLabel } from './format';

describe('errorMessage', () => {
  it.each([
    [
      { message: 'ERR_VALIDATION: Konum Ankara il sınırları dışında' },
      'Konum Ankara il sınırları dışında',
    ],
    [{ message: 'ERR_FORBIDDEN' }, 'Bu işlem için yetkiniz yok.'],
    [{ code: '42501', message: 'permission denied' }, 'Bu işlem için yetkiniz yok.'],
    [{ message: 'ERR_NOT_FOUND' }, 'Kayıt bulunamadı.'],
    [{ code: '23505', message: 'duplicate key' }, 'Bu kayıt zaten var (ör. aynı kısa ad / slug).'],
    [{ message: 'Invalid login credentials' }, 'E-posta veya şifre hatalı.'],
  ])('%o → Türkçe ileti', (input, expected) => {
    expect(errorMessage(input)).toBe(expected);
  });
  it('bilinmeyen hatada ayrıntı sızdırmaz', () => {
    expect(errorMessage({ message: 'relation "x" does not exist', code: '42P01' })).toBe(
      'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.',
    );
    expect(errorMessage(null)).toMatch(/Beklenmeyen/);
  });
});

describe('modActionLabel', () => {
  it('kodları okunur hale getirir, bilinmeyeni olduğu gibi bırakır', () => {
    expect(modActionLabel('claim.approve')).toBe('Sahiplik başvurusu onaylandı');
    expect(modActionLabel('user.unban')).toBe('Kullanıcı yasağı kaldırıldı');
    expect(modActionLabel('yeni.kod')).toBe('yeni.kod');
  });
});
