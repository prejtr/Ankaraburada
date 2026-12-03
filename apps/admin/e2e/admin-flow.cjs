// Yönetim paneli uçtan uca akışı (yerel ortam):
//   1) psql ... -f apps/admin/e2e/fixtures.sql   2) pnpm --filter @ab/admin dev
//   3) node apps/admin/e2e/admin-flow.cjs
// Ön koşul: admin@ankaraburada.local (admin) ve moderator@ankaraburada.local (moderatör), şifre Panel12345.
const { chromium } = require('playwright');
let current = null; // hata anında ekran görüntüsü için
const B = process.env.ADMIN_URL || 'http://localhost:3001';
const PASS = process.env.ADMIN_TEST_PASSWORD || 'Panel12345';
const SHOTS = process.env.SHOTS_DIR || 'shots-admin';

(async () => {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  const step = (s) => console.log('▶', s);

  async function login(email) {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'tr-TR',
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto(B + '/login', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800); // hidrasyon
    await page.fill('input[name=email]', email);
    await page.fill('input[name=password]', PASS);
    await page.click('button[type=submit]');
    await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
    current = page;
    return page;
  }
  const expectText = (page, text) =>
    page
      .locator('main')
      .getByText(text, { exact: false })
      .locator('visible=true')
      .first()
      .waitFor({ timeout: 10000 });
  const shot = (page, n) => page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: false });

  step('girişsiz erişim giriş sayfasına yönlenir');
  {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await p.goto(B + '/moderation/reviews');
    if (!p.url().includes('/login?next=')) throw new Error('girişsiz yönlendirme yok: ' + p.url());
    await ctx.close();
  }

  const admin = await login('admin@ankaraburada.local');
  await shot(admin, '01-dashboard');

  step('yeni mekan oluştur (taslak) ve yayımla');
  await admin.goto(B + '/places/new', { waitUntil: 'networkidle' });
  await admin.fill('input[name=tr_name]', 'E2E Test Kitabevi');
  await admin.fill('input[name=slug]', 'e2e-test-kitabevi');
  await admin.selectOption('select[name=primary_category_id]', { index: 1 });
  await admin.selectOption('select[name=district_id]', { index: 1 });
  await admin.fill('input[name=address]', 'Karanfil Sokak No: 1, Kızılay');
  await admin.fill('input[name=lat]', '39.9208, 32.8541');
  await admin.fill('input[name=en_name]', 'E2E Test Bookstore');
  await admin.fill('input[name=h1_o1]', '09:00');
  await admin.fill('input[name=h1_c1]', '24:00');
  await admin.fill('input[name=h6_o1]', '10:00');
  await admin.fill('input[name=h6_c1]', '02:00');
  await admin.selectOption('select[name=verify_method]', 'phone_call');
  await admin.click('button:has-text("Mekanı oluştur")');
  await admin.waitForURL(/\/places\/[0-9a-f-]{36}\?saved=1/, { timeout: 15000 });
  await expectText(admin, 'Kaydedildi.');
  await expectText(admin, 'Telefonla arandı');
  await admin.selectOption('select[name=status]', 'published');
  await Promise.all([
    admin.waitForResponse((r) => r.request().method() === 'POST'),
    admin.click('button:has-text("Değişiklikleri kaydet")'),
  ]);
  await admin.waitForLoadState('networkidle');
  await admin.locator('main header, main h1').first().waitFor();
  await admin.getByText('Yayında', { exact: true }).locator('visible=true').first().waitFor();
  await admin.waitForLoadState('networkidle');
  await shot(admin, '02-place-edit');

  step('hatalı form sunucu doğrulamasıyla reddedilir');
  await admin.fill('input[name=lat]', '41.5');
  await admin.fill('input[name=lng]', '29.0');
  await admin.click('button:has-text("Değişiklikleri kaydet")');
  await expectText(admin, 'Ankara il sınırları dışında');
  if ((await admin.inputValue('input[name=lat]')) !== '41.5')
    throw new Error('hatadan sonra form sıfırlandı');

  step('etkinlik oluştur');
  await admin.goto(B + '/events/new', { waitUntil: 'networkidle' });
  await admin.fill('input[name=tr_title]', 'E2E Söyleşi');
  await admin.fill('input[name=slug]', 'e2e-soylesi');
  await admin.fill('input[name=starts_at]', '2027-01-15T19:30');
  await admin.selectOption('select[name=place_id]', { label: 'E2E Test Kitabevi' });
  await admin.check('input[name=is_free]');
  await admin.selectOption('select[name=status]', 'published');
  await admin.click('button:has-text("Etkinliği oluştur")');
  await admin.waitForURL(/\/events\/[0-9a-f-]{36}\?saved=1/, { timeout: 15000 });
  if ((await admin.inputValue('input[name=starts_at]')) !== '2027-01-15T19:30')
    throw new Error('etkinlik saati İstanbul saatine göre korunmadı');

  step('yorum moderasyonu: incelemedeki yorumu yayımla');
  await admin.goto(B + '/moderation/reviews', { waitUntil: 'networkidle' });
  await expectText(admin, 'www.ornek.com');
  await shot(admin, '03-reviews');
  await admin.click('button[name=decision][value=published]');
  await expectText(admin, 'Yorum yayımlandı.');

  step('şikayet çöz (varsa)');
  await admin.goto(B + '/moderation/reports', { waitUntil: 'networkidle' });
  if (await admin.locator('button[name=decision][value=resolved]').count()) {
    await admin.fill('input[name=note]', 'E2E: bilgiler kontrol edildi');
    await admin.locator('button[name=decision][value=resolved]').first().click();
    await expectText(admin, 'çözüldü olarak kapatıldı');
  }

  step('sahiplik başvurusu: yöntem seçmeden onay reddedilir, yöntemle onaylanır');
  await admin.goto(B + '/moderation/claims', { waitUntil: 'networkidle' });
  await expectText(admin, 'E2E Sahip');
  await shot(admin, '04-claims');
  await admin.click('button[name=decision][value=approve]');
  await admin.locator('[role=alert]').first().waitFor({ timeout: 10000 });
  await admin.selectOption('select[name=method]', 'phone_callback');
  await admin.click('button[name=decision][value=approve]');
  await expectText(admin, 'Sahiplik onaylandı');

  step('düzenleme talebi onayla');
  await admin.goto(B + '/moderation/edit-requests', { waitUntil: 'networkidle' });
  await expectText(admin, 'Gölbaşı Sahil Yolu No: 5 (E2E)');
  await shot(admin, '05-edit-requests');
  await admin.click('button[name=decision][value=approve]');
  await expectText(admin, 'Değişiklikler mekana uygulandı.');

  step('kampanya onayla, öneri reddet');
  await admin.goto(B + '/moderation/campaigns', { waitUntil: 'networkidle' });
  await expectText(admin, 'E2E Hafta sonu çay ikramı');
  await admin.click('button[name=decision][value=approve]');
  await expectText(admin, 'Kampanya onaylandı.');
  await admin.goto(B + '/moderation/suggestions', { waitUntil: 'networkidle' });
  await expectText(admin, 'E2E Önerilen Kitapçı');
  await admin.fill('input[name=note]', 'E2E: mekan zaten eklendi');
  await admin.click('button[name=decision][value=rejected]');
  await expectText(admin, 'Öneri reddedildi.');

  step('kullanıcı yasakla / yasağı kaldır');
  await admin.goto(B + '/users?q=e2e-yorumcu', { waitUntil: 'networkidle' });
  await admin.fill('input[name=reason]', 'E2E: spam');
  await admin.click('button:has-text("Yasakla")');
  await expectText(admin, 'Kullanıcı yasaklandı.');
  await expectText(admin, 'Yasaklı');
  await admin.click('button:has-text("Yasağı kaldır")');
  await expectText(admin, 'Yasak kaldırıldı.');

  step('ana sayfa düzeni kaydet');
  await admin.goto(B + '/home-sections', { waitUntil: 'networkidle' });
  await admin.click('button:has-text("Düzeni kaydet")');
  await expectText(admin, 'Ana sayfa düzeni kaydedildi.');

  step('işlem kayıtları');
  await admin.goto(B + '/audit?tab=moderation', { waitUntil: 'networkidle' });
  await expectText(admin, 'Sahiplik başvurusu onaylandı');
  await shot(admin, '06-audit');

  step('moderatör: rol yönetimi ve işlem kayıtları görünmez');
  const mod = await login('moderator@ankaraburada.local');
  if (await mod.getByRole('link', { name: 'İşlem kayıtları' }).count())
    throw new Error('moderatör işlem kayıtlarını görmemeli');
  await mod.goto(B + '/users', { waitUntil: 'networkidle' });
  if (await mod.locator('button:has-text("Yönetici yap")').count())
    throw new Error('moderatör rol veremez');
  await mod.goto(B + '/audit', { waitUntil: 'networkidle' });
  if (!mod.url().includes('/no-access')) throw new Error('moderatör /audit erişimi engellenmedi');

  console.log('errors', errors);
  await browser.close();
  if (errors.length) process.exit(1);
})().catch(async (e) => {
  console.error('FAIL', e.message);
  if (current) await current.screenshot({ path: `${SHOTS}/FAIL.png` }).catch(() => {});
  process.exit(1);
});
