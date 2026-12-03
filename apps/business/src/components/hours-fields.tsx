import { WEEKDAYS } from '@/lib/forms';
import { Input } from './ui';

export function HoursFields({
  hours,
}: {
  hours: { weekday: number; opens: string; closes: string }[];
}) {
  return (
    <div className="flex flex-col gap-2">
      {WEEKDAYS.map((day, i) => {
        const d = i + 1;
        const [a, b] = hours.filter((h) => h.weekday === d);
        return (
          <div
            key={d}
            className="grid grid-cols-[6.5rem_1fr] items-center gap-2 md:grid-cols-[6.5rem_repeat(4,minmax(0,1fr))_auto]"
          >
            <span className="text-sm font-semibold">{day}</span>
            <div className="col-span-1 flex flex-wrap gap-2 md:contents">
              <Input
                name={`h${d}_o1`}
                defaultValue={a?.opens ?? ''}
                placeholder="09:00"
                aria-label={`${day} açılış`}
              />
              <Input
                name={`h${d}_c1`}
                defaultValue={a?.closes ?? ''}
                placeholder="18:00"
                aria-label={`${day} kapanış`}
              />
              <Input
                name={`h${d}_o2`}
                defaultValue={b?.opens ?? ''}
                placeholder="(2. aralık)"
                aria-label={`${day} ikinci açılış`}
              />
              <Input
                name={`h${d}_c2`}
                defaultValue={b?.closes ?? ''}
                aria-label={`${day} ikinci kapanış`}
              />
              <label className="flex items-center gap-1 text-sm">
                <input type="checkbox" name={`h${d}_closed`} className="size-4" /> Kapalı
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}
