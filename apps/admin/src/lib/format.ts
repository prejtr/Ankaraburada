const tz = 'Europe/Istanbul';

export function fmtDate(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeZone: tz }).format(
    new Date(iso),
  );
}

export function fmtDateTime(iso: string | null | undefined) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: tz,
  }).format(new Date(iso));
}

/** ISO zamanı <input type="datetime-local"> değerine (İstanbul yerel saati) çevirir. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return '';
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
  return parts.replace(' ', 'T');
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Taslak',
  pending: 'Onay bekliyor',
  published: 'Yayında',
  rejected: 'Reddedildi',
  archived: 'Arşivde',
  hidden: 'Gizlendi',
  removed: 'Kaldırıldı',
  open: 'Açık',
  in_review: 'İnceleniyor',
  resolved: 'Çözüldü',
  dismissed: 'Reddedildi',
  approved: 'Onaylandı',
  cancelled: 'İptal',
  active: 'Aktif',
  paused: 'Duraklatıldı',
  ended: 'Bitti',
  trialing: 'Deneme',
  past_due: 'Ek süre (ödeme bekleniyor)',
  canceled: 'Kapatıldı',
  expired: 'Süresi doldu',
  succeeded: 'Ödendi',
  failed: 'Başarısız',
  refunded: 'İade edildi',
  issued: 'Kesildi',
};

/** Para tutarı (ör. 1.497,00 ₺) */
export function fmtMoney(amount: number | string, currency = 'TRY') {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency }).format(Number(amount));
}

/** datetime-local değerini İstanbul saatiyle (Türkiye sabit UTC+3) ISO'ya çevirir. */
export function fromIstanbulLocal(value: string) {
  return value ? `${value}:00+03:00` : '';
}

/** moderation_logs.action kodlarının okunur karşılıkları (bilinmeyen kod olduğu gibi gösterilir). */
const MOD_VERBS: Record<string, string> = {
  approve: 'onaylandı',
  approved: 'onaylandı',
  reject: 'reddedildi',
  rejected: 'reddedildi',
  published: 'yayımlandı',
  hidden: 'gizlendi',
  removed: 'kaldırıldı',
  resolved: 'çözüldü',
  dismissed: 'geçersiz sayıldı',
  ban: 'yasaklandı',
  unban: 'yasağı kaldırıldı',
  deleted: 'silindi',
  assign: 'başlatıldı',
  extend: 'uzatıldı',
  cancel: 'kapatıldı',
  cancel_at_end: 'dönem sonunda kapanacak',
  succeeded: 'ödendi olarak işaretlendi',
  failed: 'başarısız olarak işaretlendi',
  refunded: 'iade edildi',
  issued: 'kesildi',
};
const MOD_SUBJECTS: Record<string, string> = {
  review: 'Yorum',
  photo: 'Fotoğraf',
  campaign: 'Kampanya',
  report: 'Şikayet',
  claim: 'Sahiplik başvurusu',
  edit_request: 'Düzenleme talebi',
  suggestion: 'Mekan önerisi',
  user: 'Kullanıcı',
  account: 'Hesap',
  role: 'Rol',
  subscription: 'Abonelik',
  plan_request: 'Paket talebi',
  payment: 'Ödeme',
  invoice: 'Fatura',
};
export function modActionLabel(code: string): string {
  const [subject, verb] = code.split('.');
  const s = subject ? MOD_SUBJECTS[subject] : undefined;
  const v = verb ? MOD_VERBS[verb] : undefined;
  return s && v ? `${s} ${v}` : code;
}
