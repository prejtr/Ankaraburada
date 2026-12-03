import { Card } from '@/components/ui';
import { ctr } from '@/lib/promo-form';
import { createClient } from '@/lib/supabase/server';

/** Son 30 günün gösterim/tıklama serisi (basit çubuk grafik + toplamlar). */
export async function PromoStats({
  kind,
  id,
}: {
  kind: 'advertisement' | 'sponsored_place';
  id: string;
}) {
  const supabase = await createClient();
  const { data } = await supabase.rpc('promotion_stats', { p_kind: kind, p_id: id, p_days: 30 });
  const rows = data ?? [];
  const imp = rows.reduce((s, r) => s + r.impressions, 0);
  const clk = rows.reduce((s, r) => s + r.clicks, 0);
  const max = Math.max(1, ...rows.map((r) => r.impressions));
  return (
    <Card>
      <h2 className="mb-1 text-lg font-bold">Son 30 gün</h2>
      <p className="mb-4 text-sm text-muted">
        Gösterimler cihaz başına 30 dakikada bir, tıklamalar 10 saniyede bir sayılır.
      </p>
      <dl className="mb-4 grid grid-cols-3 gap-4">
        <div>
          <dt className="text-xs text-muted">Gösterim</dt>
          <dd className="text-2xl font-bold">{imp.toLocaleString('tr-TR')}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Tıklama</dt>
          <dd className="text-2xl font-bold">{clk.toLocaleString('tr-TR')}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Tıklama oranı</dt>
          <dd className="text-2xl font-bold">{ctr(imp, clk)}</dd>
        </div>
      </dl>
      {imp === 0 ? (
        <p className="text-sm text-muted">Henüz gösterim yok.</p>
      ) : (
        <div
          className="flex h-24 items-end gap-0.5"
          role="img"
          aria-label="Günlük gösterim grafiği"
        >
          {rows.map((r) => (
            <div
              key={r.day}
              title={`${r.day}: ${r.impressions} gösterim, ${r.clicks} tıklama`}
              className="flex-1 rounded-t bg-primary/70"
              style={{ height: `${Math.max(2, (r.impressions / max) * 100)}%` }}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
