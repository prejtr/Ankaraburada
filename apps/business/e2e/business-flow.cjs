// İşletme paneli uçtan uca akışı (yerel ortam; yönetim paneliyle birlikte):
//   1) psql "$DB_URL" -f apps/business/e2e/fixtures.sql
//   2) pnpm --filter @ab/business dev   ve   pnpm --filter @ab/admin dev
//   3) node apps/business/e2e/business-flow.cjs
// Ön koşul: admin@ankaraburada.local (yönetici, şifre Panel12345).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const BIZ = process.env.BUSINESS_URL || 'http://localhost:3002';
const ADM = process.env.ADMIN_URL || 'http://localhost:3001';
const DB_URL = process.env.DB_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const PASS = 'Panel12345';
const SHOTS = process.env.SHOTS_DIR || 'shots-business';
const OWNER = 'e2e-biz-owner@example.com';
const EDITOR = 'e2e-biz-editor@example.com';

const sql = (q) => execFileSync('psql', ['-tA', DB_URL, '-c', q], { encoding: 'utf8' }).trim();
let current = null;

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-e2e-'));
  // Geçerli küçük PDF ve PNG (dosya türü içerikten doğrulanır)
  const pdf = path.join(tmp, 'vergi-levhasi.pdf');
  fs.writeFileSync(pdf, '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
  const browser = await chromium.launch();
  const errors = [];
  const step = (s) => console.log('▶', s);

  async function context() {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'tr-TR',
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    current = page;
    return page;
  }
  async function login(page, base, email) {
    await page.goto(base + '/login', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800); // hidrasyon
    await page.fill('input[name=email]', email);
    await page.fill('input[name=password]', PASS);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
  }
  const see = (page, text) =>
    page
      .locator('main')
      .getByText(text, { exact: false })
      .locator('visible=true')
      .first()
      .waitFor({ timeout: 15000 });
  const shot = (page, n) => page.screenshot({ path: `${SHOTS}/${n}.png` });
  async function submit(page, form, label) {
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === 'POST', { timeout: 20000 }),
      form.locator(`button[type=submit]:has-text("${label}")`).click(),
    ]);
  }

  step('kayıt ol → işletme hesabı aç');
  const owner = await context();
  await owner.goto(BIZ + '/signup', { waitUntil: 'networkidle' });
  await owner.waitForTimeout(800);
  await owner.fill('input[name=display_name]', 'E2E Sahip');
  await owner.fill('input[name=email]', OWNER);
  await owner.fill('input[name=password]', PASS);
  await owner.check('input[name=terms]');
  await owner.check('input[name=kvkk]');
  await owner.click('button:has-text("Hesap oluştur")');
  await owner.waitForURL(/\/onboarding/, { timeout: 15000 });
  await owner.waitForTimeout(500);
  await owner.fill('input[name=display_name]', 'E2E İşletme Müze');
  await owner.fill('input[name=tax_number]', '1234567890');
  await owner.click('button:has-text("İşletme hesabı aç")');
  await owner.waitForURL(/\/claims\?welcome=1/, { timeout: 15000 });

  step('mekanı bul ve belgeyle sahiplik başvurusu yap');
  await owner.fill('input[name=q]', 'kent müzesi');
  await owner.click('button:has-text("Ara")');
  await owner.click('a:has-text("Bu mekan benim")');
  await owner.waitForURL(/\/claims\/new/);
  await owner.waitForTimeout(500);
  await owner.fill('input[name=contact_name]', 'E2E Sahip');
  await owner.fill('input[name=contact_phone]', '+90 312 555 00 00');
  await owner.setInputFiles('input[name=evidence]', pdf);
  await owner.click('button:has-text("Başvuruyu gönder")');
  await owner.waitForURL(/\/claims\?sent=1/, { timeout: 20000 });
  await see(owner, 'Onay bekliyor');
  await shot(owner, '01-claims');
  if (
    sql(
      `select count(*) from storage.objects where bucket_id='business-docs' and owner_id = (select id::text from auth.users where email='${OWNER}')`,
    ) !== '1'
  )
    throw new Error('belge business-docs kovasına yüklenmedi');

  step('yönetici başvuruyu onaylar');
  const admin = await context();
  await login(admin, ADM, 'admin@ankaraburada.local');
  await admin.goto(ADM + '/moderation/claims', { waitUntil: 'networkidle' });
  const claimCard = admin.locator('main div.rounded-2xl', { hasText: 'E2E İşletme Müze' });
  await claimCard.locator('select[name=method]').selectOption('document');
  await claimCard.locator('button[name=decision][value=approve]').click();
  await see(admin, 'Sahiplik onaylandı');

  step('sahip: hemen yayına giren bilgiler');
  current = owner;
  await owner.goto(BIZ + '/', { waitUntil: 'networkidle' });
  await see(owner, 'Kent Müzesi');
  await shot(owner, '02-dashboard');
  await owner.locator('main a', { hasText: 'Kent Müzesi' }).first().click();
  await owner.waitForURL(/\/places\/[0-9a-f-]{36}/);
  const placeId = owner.url().split('/places/')[1].split('?')[0];
  await owner.waitForLoadState('networkidle');
  const free = owner.locator('form', { has: owner.locator('input[name=phone]') });
  await free.locator('input[name=phone]').fill('+90 312 555 11 22');
  await free.locator('input[name=instagram]').fill('@e2emuze');
  await free.locator('input[name=h5_o1]').fill('12:00');
  await free.locator('input[name=h5_c1]').fill('01:00');
  await submit(owner, free, 'Kaydet');
  await see(owner, 'Değişiklikler uygulamada hemen görünür');
  if (
    sql(`select phone || '|' || instagram from places where id='${placeId}'`) !==
    '+90 312 555 11 22|e2emuze'
  )
    throw new Error('serbest alanlar kaydedilmedi');

  step('sahip: onay gerektiren değişiklik (hatalı → doğru)');
  const edit = owner.locator('form', { has: owner.locator('input[name=tr_name]') });
  await edit.locator('input[name=lat]').fill('41.0');
  await submit(owner, edit, 'Onaya gönder');
  await see(owner, 'Ankara il sınırları dışında');
  if ((await edit.locator('input[name=lat]').inputValue()) !== '41.0')
    throw new Error('hata sonrası form sıfırlandı');
  const origLat = sql(
    `select round(st_y(location::geometry)::numeric, 6) from places where id='${placeId}'`,
  );
  await edit.locator('input[name=lat]').fill(origLat);
  await edit.locator('input[name=address]').fill('E2E Caddesi No: 7, Kızılay');
  await edit.locator('input[name=tr_short_description]').fill('E2E: şehrin hafızası');
  await edit.locator('button:has-text("Onaya gönder")').click();
  await owner.waitForURL(/requested=1/, { timeout: 15000 });
  await see(owner, 'Onay bekleyen talep');
  await shot(owner, '03-place');
  const changes = JSON.parse(
    sql(`select changes from place_edit_requests where place_id='${placeId}' and status='pending'`),
  );
  if (Object.keys(changes).sort().join() !== 'address,translations')
    throw new Error('talepte gereksiz alan var: ' + JSON.stringify(changes));

  step('sahip: fotoğraf yükler');
  const png = path.join(tmp, 'mekan.png');
  await owner.screenshot({ path: png, clip: { x: 0, y: 0, width: 400, height: 300 } });
  const up = owner.locator('form', { has: owner.locator('input[name=photo]') });
  await up.locator('input[name=photo]').setInputFiles(png);
  await up.locator('input[name=caption]').fill('E2E salon');
  await submit(owner, up, 'Fotoğraf yükle');
  await see(owner, 'ekibimiz onayladıktan sonra');

  step('yönetici: düzenleme talebini ve fotoğrafı onaylar (fotoğraf yayına taşınır)');
  current = admin;
  await admin.goto(ADM + '/moderation/edit-requests', { waitUntil: 'networkidle' });
  await admin
    .locator('main div.rounded-2xl', { hasText: 'E2E Caddesi No: 7' })
    .locator('button[name=decision][value=approve]')
    .click();
  await see(admin, 'Değişiklikler mekana uygulandı.');
  await admin.goto(ADM + '/moderation/photos', { waitUntil: 'networkidle' });
  await admin
    .locator('main div.rounded-2xl', { hasText: 'E2E salon' })
    .locator('button[name=decision][value=approve]')
    .click();
  await see(admin, 'Fotoğraf onaylandı ve yayına taşındı.');
  const photo = sql(
    `select storage_bucket || '|' || storage_path from place_photos where place_id='${placeId}' and caption='E2E salon'`,
  );
  if (!photo.startsWith('place-media|places/'))
    throw new Error('fotoğraf yayına taşınmadı: ' + photo);
  if (sql(`select address from places where id='${placeId}'`) !== 'E2E Caddesi No: 7, Kızılay')
    throw new Error('talep uygulanmadı');

  step('sahip: kapak seçer, yoruma yanıt verir');
  current = owner;
  await owner.goto(BIZ + `/places/${placeId}`, { waitUntil: 'networkidle' });
  await owner.click('button:has-text("Kapak yap")');
  await see(owner, 'Kapak fotoğrafı güncellendi.');
  await owner.goto(BIZ + '/reviews?filter=unreplied', { waitUntil: 'networkidle' });
  const review = owner.locator('main div.rounded-2xl', { hasText: 'Sergiler çok iyiydi' });
  await review.locator('textarea[name=body]').fill('Teşekkür ederiz, yine bekleriz!');
  await review.locator('button:has-text("Yanıtı yayımla")').click();
  await owner.waitForURL(/replied=1/, { timeout: 15000 });
  await see(owner, 'Yanıtınız yayımlandı.');
  await see(owner, 'Teşekkür ederiz, yine bekleriz!');
  await shot(owner, '04-reviews');
  if (
    sql(
      `select count(*) from notifications where type='review.replied' and user_id='00000000-0000-0000-0000-00000000b201'`,
    ) !== '1'
  )
    throw new Error('yorum sahibine bildirim gitmedi');

  step('kampanya: ücretsiz pakette kapalı, paket atanınca açılır');
  await owner.goto(BIZ + '/campaigns', { waitUntil: 'networkidle' });
  await see(owner, 'Paketiniz kampanya içermiyor');
  sql(`insert into business_subscriptions (business_id, plan_id, status, current_period_start, current_period_end)
       select b.id, p.id, 'active', now() - interval '1 day', now() + interval '29 days'
       from business_accounts b, subscription_plans p where b.display_name = 'E2E İşletme Müze' and p.code = 'e2e_pro'`);
  await owner.goto(BIZ + '/campaigns/new', { waitUntil: 'networkidle' });
  await owner.waitForTimeout(500);
  await owner.fill('input[name=starts_at]', '2027-02-01T10:00');
  await owner.fill('input[name=ends_at]', '2027-02-14T22:00');
  await owner.fill('input[name=tr_title]', 'E2E Müze gecesi');
  await owner.fill('textarea[name=tr_body]', 'Gece rehberli tur.');
  await owner.click('button:has-text("Onaya gönder")');
  await owner.waitForURL(/\/campaigns\?saved=1/, { timeout: 15000 });
  await see(owner, 'E2E Müze gecesi');
  await owner.goto(BIZ + '/stats', { waitUntil: 'networkidle' });
  await see(owner, 'Günlük görüntülenme');

  step('ekip: editör ekle; editörün yetkileri sınırlı');
  const key = fs
    .readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
    .match(/PUBLISHABLE_KEY=(.+)/)[1]
    .trim();
  const res = await fetch('http://127.0.0.1:54321/auth/v1/signup', {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: EDITOR,
      password: PASS,
      data: { display_name: 'E2E Editör', terms_accepted: true, kvkk_notice_accepted: true },
    }),
  });
  if (!res.ok) throw new Error('editör hesabı açılamadı');
  await owner.goto(BIZ + '/team', { waitUntil: 'networkidle' });
  await owner.waitForTimeout(500);
  const add = owner.locator('form', { has: owner.locator('input[name=email]') });
  await add.locator('input[name=email]').fill('olmayan@example.com');
  await submit(owner, add, 'Ekle');
  await see(owner, 'kayıtlı bir kullanıcı yok');
  await add.locator('input[name=email]').fill(EDITOR);
  await submit(owner, add, 'Ekle');
  await see(owner, 'Ekip üyesi eklendi');
  await shot(owner, '05-team');

  const editor = await context();
  await login(editor, BIZ, EDITOR);
  if (await editor.getByRole('link', { name: 'Sahiplik başvurusu' }).count())
    throw new Error('editör başvuru menüsünü görmemeli');
  if (await editor.getByRole('link', { name: 'İstatistikler' }).count())
    throw new Error('editör istatistik menüsünü görmemeli');
  await editor.goto(BIZ + '/settings', { waitUntil: 'networkidle' });
  await see(editor, 'Bu sayfa için yetkiniz yok');
  await editor.goto(BIZ + `/places/${placeId}`, { waitUntil: 'networkidle' });
  await see(editor, 'Hemen yayına giren bilgiler');

  step("yabancı kullanıcı mekanı açamaz, işletmesiz kullanıcı onboarding'e gider");
  const stranger = await context();
  await login(stranger, BIZ, 'moderator@ankaraburada.local');
  await stranger.waitForURL(/\/onboarding/, { timeout: 15000 }).catch(() => {});
  if (!stranger.url().includes('/onboarding'))
    throw new Error("işletmesiz kullanıcı onboarding'e gitmedi: " + stranger.url());
  const r404 = await stranger.goto(BIZ + `/places/${placeId}`);
  if (!stranger.url().includes('/onboarding') && r404.status() !== 404)
    throw new Error('yabancı mekan sayfasını açtı');

  console.log('errors', errors);
  await browser.close();
  if (errors.length) process.exit(1);
})().catch(async (e) => {
  console.error('FAIL', e.message);
  if (current) await current.screenshot({ path: `${SHOTS}/FAIL.png` }).catch(() => {});
  process.exit(1);
});
