import { Field, Input } from './ui';

export interface BusinessInfo {
  display_name?: string | null;
  legal_name?: string | null;
  tax_number?: string | null;
  tax_office?: string | null;
  email?: string | null;
  phone?: string | null;
}

/** İşletme hesabı bilgileri (açılış ve ayarlar formlarında ortak). */
export function BusinessFields({ initial = {} }: { initial?: BusinessInfo }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="İşletme adı *" hint="Panelde ve başvurularda görünür.">
        <Input
          name="display_name"
          defaultValue={initial.display_name ?? ''}
          required
          minLength={2}
          maxLength={120}
        />
      </Field>
      <Field label="Ticari unvan">
        <Input name="legal_name" defaultValue={initial.legal_name ?? ''} maxLength={200} />
      </Field>
      <Field label="Vergi no / TC kimlik no">
        <Input
          name="tax_number"
          defaultValue={initial.tax_number ?? ''}
          inputMode="numeric"
          pattern="\d{10,11}"
        />
      </Field>
      <Field label="Vergi dairesi">
        <Input name="tax_office" defaultValue={initial.tax_office ?? ''} maxLength={80} />
      </Field>
      <Field label="İletişim e-postası">
        <Input name="email" type="email" defaultValue={initial.email ?? ''} />
      </Field>
      <Field label="İletişim telefonu">
        <Input name="phone" type="tel" defaultValue={initial.phone ?? ''} />
      </Field>
    </div>
  );
}
