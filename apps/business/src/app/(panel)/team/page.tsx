import type { Metadata } from 'next';
import { ActionForm } from '@/components/action-form';
import { Button, Card, Field, Input, Notice, PageHeader, Select, Table } from '@/components/ui';
import { requireBusiness, ROLE_LABELS } from '@/lib/business';
import { fmtDate } from '@/lib/format';
import { createClient } from '@/lib/supabase/server';
import { addMember, removeMember, setMemberRole } from './actions';

export const metadata: Metadata = { title: 'Ekip' };

export default async function TeamPage({ searchParams }: PageProps<'/team'>) {
  const { business, user } = await requireBusiness();
  const sp = await searchParams;
  const isOwner = business.role === 'owner';
  const db = await createClient();
  const { data: members } = await db.rpc('business_list_members', { p_business: business.id });

  return (
    <>
      <PageHeader title="Ekip" description="İşletmenizi birlikte yöneteceğiniz kişiler." />
      {sp.updated || sp.removed ? (
        <div className="mb-4">
          <Notice tone="success">
            {sp.removed ? 'Ekip üyesi çıkarıldı.' : 'Rol güncellendi.'}
          </Notice>
        </div>
      ) : null}
      {typeof sp.error === 'string' ? (
        <div className="mb-4">
          <Notice tone="error">{sp.error}</Notice>
        </div>
      ) : null}

      <Card className="mb-6">
        <h2 className="font-bold">Roller</h2>
        <ul className="mt-2 text-sm text-muted">
          <li>
            <b className="text-foreground">Sahip:</b> her şey; sahiplik başvurusu, ekip ve işletme
            bilgileri.
          </li>
          <li>
            <b className="text-foreground">Yönetici:</b> mekanlar, yorumlar, kampanyalar, istatistik
            ve paket bilgisi.
          </li>
          <li>
            <b className="text-foreground">Editör:</b> mekan bilgileri, yorum yanıtları ve kampanya
            taslakları.
          </li>
        </ul>
      </Card>

      <Table>
        <thead>
          <tr>
            <th>Kişi</th>
            <th>Rol</th>
            <th>Eklenme</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(members ?? []).map((m) => (
            <tr key={m.user_id}>
              <td>
                <p className="font-semibold">
                  {m.display_name}{' '}
                  {m.user_id === user.id ? <span className="text-muted">(siz)</span> : null}
                </p>
                {m.email ? <p className="text-xs text-muted">{m.email}</p> : null}
              </td>
              <td>
                {isOwner && m.user_id !== user.id ? (
                  <form action={setMemberRole} className="flex gap-2">
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <Select name="role" defaultValue={m.role} aria-label="Rol">
                      {(['owner', 'manager', 'editor'] as const).map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </Select>
                    <Button type="submit" variant="secondary">
                      Kaydet
                    </Button>
                  </form>
                ) : (
                  ROLE_LABELS[m.role]
                )}
              </td>
              <td className="text-muted">{fmtDate(m.created_at)}</td>
              <td>
                {(isOwner && m.user_id !== user.id) ||
                (m.user_id === user.id && m.role !== 'owner') ? (
                  <form action={removeMember}>
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <Button type="submit" variant="danger" className="min-h-8 px-3">
                      {m.user_id === user.id ? 'Ekipten ayrıl' : 'Çıkar'}
                    </Button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {isOwner ? (
        <Card className="mt-6 max-w-2xl">
          <h2 className="mb-3 font-bold">Ekip üyesi ekle</h2>
          <ActionForm fn={addMember} submit="Ekle" pendingLabel="Ekleniyor…">
            <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Field label="E-posta" hint="Kişinin önce Ankara Burada'ya üye olması gerekir.">
                <Input name="email" type="email" required />
              </Field>
              <Field label="Rol">
                <Select name="role" defaultValue="editor">
                  <option value="editor">Editör</option>
                  <option value="manager">Yönetici</option>
                </Select>
              </Field>
            </div>
          </ActionForm>
        </Card>
      ) : null}
    </>
  );
}
