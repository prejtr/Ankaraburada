import { istanbulNow, todayStatus, weekTable, type HourRange } from '@/data/hours';

const museum: HourRange[] = [2, 3, 4, 5, 6, 7].map((d) => ({
  weekday: d,
  opens: '09:00',
  closes: '17:30',
}));
const cafe: HourRange[] = [
  { weekday: 6, opens: '10:00', closes: '02:00' },
  { weekday: 7, opens: '10:00', closes: '22:00' },
];

describe('istanbulNow', () => {
  it('cihaz saat diliminden bağımsız olarak Türkiye saatini verir', () => {
    // 2026-12-07 Pazartesi 07:30 UTC = 10:30 TSİ
    expect(istanbulNow(new Date('2026-12-07T07:30:00Z'))).toEqual({
      weekday: 1,
      minutes: 630,
      date: '2026-12-07',
    });
    // 2026-12-06 Pazar 22:30 UTC = Pazartesi 01:30 TSİ
    expect(istanbulNow(new Date('2026-12-06T22:30:00Z')).weekday).toBe(1);
  });
});

describe('todayStatus', () => {
  it('kapalı günü bildirir', () => {
    expect(todayStatus(museum, [], { weekday: 1, minutes: 600, date: '2026-12-07' })).toEqual({
      kind: 'closed',
      closedAllDay: true,
    });
  });
  it('açıkken kapanış saatini verir', () => {
    expect(todayStatus(museum, [], { weekday: 2, minutes: 600, date: '2026-12-08' })).toEqual({
      kind: 'open',
      until: '17:30',
    });
  });
  it('mesai bitince kapalı (gün içinde) döner', () => {
    expect(todayStatus(museum, [], { weekday: 2, minutes: 18 * 60, date: '2026-12-08' })).toEqual({
      kind: 'closed',
      closedAllDay: false,
    });
  });
  it('önceki günden taşan gece saatini hesaba katar', () => {
    expect(todayStatus(cafe, [], { weekday: 7, minutes: 90, date: '2026-12-13' })).toEqual({
      kind: 'open',
      until: '02:00',
    });
  });
  it('özel gün kapanışı haftalık saatleri ezer', () => {
    expect(
      todayStatus(museum, [{ date: '2026-12-08', is_closed: true, opens: null, closes: null }], {
        weekday: 2,
        minutes: 600,
        date: '2026-12-08',
      }),
    ).toEqual({ kind: 'closed', closedAllDay: true });
  });
  it('saat bilgisi yoksa bilinmiyor', () => {
    expect(todayStatus([], [], { weekday: 2, minutes: 600, date: '2026-12-08' })).toEqual({
      kind: 'unknown',
    });
  });
  it('24 saat açık yerde kapanış saati göstermez', () => {
    expect(
      todayStatus([{ weekday: 3, opens: '00:00', closes: '24:00' }], [], {
        weekday: 3,
        minutes: 100,
        date: '2026-12-09',
      }),
    ).toEqual({ kind: 'open', until: null });
  });
});

describe('weekTable', () => {
  it('7 günü pazartesiden başlayarak üretir', () => {
    const t = weekTable(museum);
    expect(t).toHaveLength(7);
    expect(t[0]).toEqual({ weekday: 1, ranges: [], allDay: false });
    expect(t[1]?.ranges).toEqual(['09:00–17:30']);
  });
});
