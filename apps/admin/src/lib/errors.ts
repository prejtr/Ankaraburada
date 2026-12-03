/** Veritabanı/Auth hatalarını panelde gösterilecek Türkçe iletiye çevirir. */
export function errorMessage(error: unknown): string {
  const e = (error ?? {}) as { message?: string; code?: string };
  const msg = e.message ?? '';
  if (msg.startsWith('ERR_VALIDATION')) return msg.replace(/^ERR_VALIDATION:\s*/, '');
  if (msg.includes('ERR_FORBIDDEN') || e.code === '42501') return 'Bu işlem için yetkiniz yok.';
  if (msg.includes('ERR_NOT_FOUND')) return 'Kayıt bulunamadı.';
  if (msg.includes('ERR_PROTECTED_FIELD')) return 'Bu alan değiştirilemez.';
  if (msg.includes('ERR_')) return msg.replace(/^ERR_[A-Z_]+:\s*/, '');
  if (e.code === '23505') return 'Bu kayıt zaten var (ör. aynı kısa ad / slug).';
  if (e.code === '23514' || e.code === '22P02' || e.code === '22007' || e.code === '22008')
    return 'Girilen değerlerden biri geçersiz. Biçimleri kontrol edin.';
  if (e.code === '23503')
    return 'Bağlı bir kayıt bulunamadı veya kayıt başka verilerce kullanılıyor.';
  if (msg === 'Invalid login credentials') return 'E-posta veya şifre hatalı.';
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
}

export type ActionState = { ok: boolean; message: string } | null;
