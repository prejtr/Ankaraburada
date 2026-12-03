import { ActionForm } from './action-form';
import { Card, Field, Input, Select, Textarea } from './ui';
import { saveCampaign } from '@/app/(panel)/campaigns/actions';

export interface CampaignInitial {
  id?: string;
  place_id?: string;
  starts_at?: string;
  ends_at?: string;
  tr?: { title?: string; body?: string | null };
  en?: { title?: string; body?: string | null };
}

export function CampaignForm({
  initial = {},
  places,
}: {
  initial?: CampaignInitial;
  places: { id: string; name: string }[];
}) {
  return (
    <Card className="max-w-3xl">
      <ActionForm
        fn={saveCampaign}
        submit={initial.id ? 'Kaydet ve onaya gönder' : 'Onaya gönder'}
        pendingLabel="Gönderiliyor…"
      >
        {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Mekan *">
            <Select name="place_id" defaultValue={initial.place_id} required>
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <div />
          <Field label="Başlangıç *" hint="İstanbul saati">
            <Input
              name="starts_at"
              type="datetime-local"
              defaultValue={initial.starts_at}
              required
            />
          </Field>
          <Field label="Bitiş *">
            <Input name="ends_at" type="datetime-local" defaultValue={initial.ends_at} required />
          </Field>
          <Field label="Başlık (Türkçe) *">
            <Input
              name="tr_title"
              defaultValue={initial.tr?.title ?? ''}
              required
              minLength={2}
              maxLength={100}
            />
          </Field>
          <Field label="Başlık (İngilizce)">
            <Input name="en_title" defaultValue={initial.en?.title ?? ''} maxLength={100} />
          </Field>
          <Field label="Açıklama (Türkçe)">
            <Textarea
              name="tr_body"
              defaultValue={initial.tr?.body ?? ''}
              rows={4}
              maxLength={1000}
            />
          </Field>
          <Field label="Açıklama (İngilizce)">
            <Textarea
              name="en_body"
              defaultValue={initial.en?.body ?? ''}
              rows={4}
              maxLength={1000}
            />
          </Field>
        </div>
        <p className="text-xs text-muted">
          Kampanya ekibimiz onayladıktan sonra mekan sayfasında görünür. Onaylı bir kampanyanın
          metni veya tarihleri değişirse yeniden onaya gider. Yanıltıcı fiyat/indirim beyanı
          yayımlanmaz.
        </p>
      </ActionForm>
    </Card>
  );
}
