/**
 * Çalışma saati yardımcıları. Tüm hesaplar Türkiye saatine (Europe/Istanbul) göredir;
 * cihazın saat dilimi farklı olsa da mekanın yerel saati esas alınır.
 */
export interface HourRange {
  weekday: number; // 1 = Pazartesi … 7 = Pazar
  opens: string; // "HH:MM"
  closes: string; // "HH:MM" ("24:00" olabilir; opens'tan küçükse gece yarısını geçer)
}
export interface HourException {
  date: string; // YYYY-MM-DD
  is_closed: boolean;
  opens: string | null;
  closes: string | null;
}

export interface LocalNow {
  weekday: number;
  minutes: number;
  date: string;
}

export function istanbulNow(at: Date = new Date()): LocalNow {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Istanbul',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday!) + 1;
  return {
    weekday,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    date: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export type TodayStatus =
  | { kind: 'open'; until: string | null }
  | { kind: 'closed'; closedAllDay: boolean }
  | { kind: 'unknown' };

/** Bugünün durumu ve (açıksa) kapanış saati */
export function todayStatus(
  hours: HourRange[],
  exceptions: HourException[],
  now: LocalNow,
): TodayStatus {
  const exception = exceptions.find((e) => e.date === now.date);
  if (exception?.is_closed) return { kind: 'closed', closedAllDay: true };
  if (hours.length === 0 && !exception) return { kind: 'unknown' };

  const prevDay = now.weekday === 1 ? 7 : now.weekday - 1;
  // Önceki günden taşan gece aralığı (ör. Cumartesi 10:00–02:00 → Pazar 01:30 açık)
  for (const h of hours.filter((x) => x.weekday === prevDay)) {
    if (toMin(h.closes) < toMin(h.opens) && now.minutes < toMin(h.closes)) {
      return { kind: 'open', until: h.closes };
    }
  }

  const today: { opens: string; closes: string }[] = exception
    ? [{ opens: exception.opens ?? '00:00', closes: exception.closes ?? '24:00' }]
    : hours.filter((x) => x.weekday === now.weekday);
  if (today.length === 0) return { kind: 'closed', closedAllDay: true };

  for (const r of today) {
    const o = toMin(r.opens);
    const c = toMin(r.closes);
    const overnight = c < o;
    if (now.minutes >= o && (overnight || now.minutes < c)) {
      return { kind: 'open', until: r.opens === '00:00' && r.closes === '24:00' ? null : r.closes };
    }
  }
  return { kind: 'closed', closedAllDay: false };
}

/** Haftalık tablo: her gün için "09:00–17:30" aralıkları (boş dizi = kapalı) */
export function weekTable(
  hours: HourRange[],
): { weekday: number; ranges: string[]; allDay: boolean }[] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const day = hours
      .filter((h) => h.weekday === weekday)
      .sort((a, b) => toMin(a.opens) - toMin(b.opens));
    return {
      weekday,
      ranges: day.map((h) => `${h.opens}–${h.closes === '24:00' ? '24:00' : h.closes}`),
      allDay: day.length === 1 && day[0]!.opens === '00:00' && day[0]!.closes === '24:00',
    };
  });
}
