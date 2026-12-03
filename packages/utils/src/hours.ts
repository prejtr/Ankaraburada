/**
 * Çalışma saatleri mantığı. Tüm saatler Europe/Istanbul yerel saatidir.
 * Veritabanındaki `opening_hours` ve `opening_hour_exceptions` tablolarıyla aynı yapı.
 */

export const ANKARA_TZ = 'Europe/Istanbul';

/** 1 = Pazartesi … 7 = Pazar (ISO 8601) */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface OpeningHoursRow {
  weekday: IsoWeekday;
  /** "HH:MM" */
  opens: string;
  /** "HH:MM"; opens'tan küçük veya eşitse ertesi güne taşar (ör. 18:00–02:00) */
  closes: string;
}

export interface OpeningHoursException {
  /** "YYYY-MM-DD" yerel tarih */
  date: string;
  isClosed: boolean;
  opens?: string | null;
  closes?: string | null;
}

export interface LocalDateTime {
  date: string; // YYYY-MM-DD
  weekday: IsoWeekday;
  minutes: number; // gece yarısından itibaren dakika
}

export function toAnkaraLocal(at: Date): LocalDateTime {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ANKARA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const weekdays: Record<string, IsoWeekday> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    weekday: weekdays[get('weekday')] ?? 1,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

export function parseHHMM(value: string): number {
  const m = /^(\d{2}):(\d{2})/.exec(value);
  if (!m) throw new Error(`Geçersiz saat: ${value}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) throw new Error(`Geçersiz saat: ${value}`);
  return h * 60 + min;
}

function previousDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function prevWeekday(w: IsoWeekday): IsoWeekday {
  return (w === 1 ? 7 : w - 1) as IsoWeekday;
}

/** Bir aralık [opens, closes) içinde mi? Gece yarısını aşan aralıkları ve 24 saat açık (00:00–24:00 veya opens==closes) durumunu destekler. */
function inRange(minutes: number, opens: number, closes: number): boolean {
  if (opens === closes) return true; // 24 saat
  if (closes > opens) return minutes >= opens && minutes < closes;
  return minutes >= opens; // aynı günün gece yarısına kadar olan kısmı
}

/** Önceki günden taşan aralık bu dakikayı kapsıyor mu? */
function inOverflow(minutes: number, opens: number, closes: number): boolean {
  return closes < opens && minutes < closes;
}

type DayRanges = { opens: number; closes: number }[] | 'closed';

function rangesFor(
  date: string,
  weekday: IsoWeekday,
  hours: readonly OpeningHoursRow[],
  exceptions: readonly OpeningHoursException[],
): DayRanges {
  const ex = exceptions.find((e) => e.date === date);
  if (ex) {
    if (ex.isClosed || !ex.opens || !ex.closes) return 'closed';
    return [{ opens: parseHHMM(ex.opens), closes: parseHHMM(ex.closes) }];
  }
  return hours
    .filter((h) => h.weekday === weekday)
    .map((h) => ({ opens: parseHHMM(h.opens), closes: parseHHMM(h.closes) }));
}

/**
 * Mekan verilen anda açık mı?
 * Hiç saat bilgisi yoksa `null` döner (bilinmiyor) – "açık" varsayılmaz.
 */
export function isOpenAt(
  at: Date,
  hours: readonly OpeningHoursRow[],
  exceptions: readonly OpeningHoursException[] = [],
): boolean | null {
  if (hours.length === 0 && exceptions.length === 0) return null;
  const local = toAnkaraLocal(at);

  const today = rangesFor(local.date, local.weekday, hours, exceptions);
  if (today !== 'closed' && today.some((r) => inRange(local.minutes, r.opens, r.closes))) {
    return true;
  }

  const yesterday = rangesFor(
    previousDate(local.date),
    prevWeekday(local.weekday),
    hours,
    exceptions,
  );
  if (
    yesterday !== 'closed' &&
    yesterday.some((r) => inOverflow(local.minutes, r.opens, r.closes))
  ) {
    return true;
  }
  return false;
}
