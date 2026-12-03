// Web önizlemesi üzerinde hesap akışı: kayıt → favori → yorum → bildirim → dil → hesap silme.
// Ön koşul: yerel Supabase + 'expo start --web --port 8081'. Çalıştırma: node apps/mobile/e2e/web-account.cjs
// Ekran görüntüleri ./shots6 klasörüne yazılır.
const { chromium } = require('playwright');
const B = 'http://localhost:8081';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    colorScheme: 'light',
    locale: 'tr-TR',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on(
    'response',
    (r) => r.status() === 403 && console.log('403', r.request().method(), r.url()),
  );
  page.on('dialog', (d) => d.accept());
  require('fs').mkdirSync('shots6', { recursive: true });
  const shot = (n) => page.screenshot({ path: `shots6/${n}.png` });
  const step = (s) => console.log('▶', s);
  const email = `e2e${Date.now()}@example.com`;

  step('profil (misafir)');
  await page.goto(B + '/profile', { waitUntil: 'networkidle', timeout: 180000 });
  await page.getByText('Ankara Burada hesabı').waitFor({ timeout: 30000 });
  await shot('01-profile-guest');

  step('kayıt');
  await page.goto(B + '/auth/sign-up', { waitUntil: 'networkidle' });
  await page
    .getByLabel('Adınız')
    .fill('Deneme Kullanıcı')
    .catch(async () => {
      await page.locator('input').nth(0).fill('Deneme Kullanıcı');
    });
  const inputs = page.locator('input');
  await inputs.nth(1).fill(email);
  await inputs.nth(2).fill('Deneme123');
  await page.getByRole('checkbox').nth(0).click();
  await page.getByRole('checkbox').nth(1).click();
  await shot('02-signup');
  await page.getByText('Üye ol', { exact: true }).last().click();
  await page.waitForTimeout(3000);
  await page.goto(B + '/profile', { waitUntil: 'networkidle' });
  await page.getByText(email).waitFor({ timeout: 15000 });
  await page.waitForTimeout(1000);
  await shot('03-profile-signed-in');

  step('favori');
  await page.goto(B + '/place/demo-kent-muzesi', { waitUntil: 'networkidle' });
  await page.getByLabel('Favorilere ekle').first().click();
  await page.getByLabel('Favorilerden çıkar').first().waitFor({ timeout: 10000 });
  await page.goto(B + '/favorites', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await shot('04-favorites');
  await page
    .getByText('Demo Kent Müzesi')
    .filter({ visible: true })
    .first()
    .waitFor({ timeout: 10000 });
  await shot('04-favorites');

  step('yorum');
  await page.goto(B + '/review/demo-kent-muzesi', { waitUntil: 'networkidle' });
  await page.getByTestId('star-4').click();
  await page
    .getByTestId('review-body')
    .fill('Çok güzel bir müze, mutlaka görün. Personel ilgiliydi.');
  await page.getByText('Gönder', { exact: true }).click();
  await page.getByText('Yorumunuz yayımlandı.').waitFor({ timeout: 10000 });
  await shot('05-review');
  await page.goto(B + '/place/demo-kent-muzesi', { waitUntil: 'networkidle' });
  await page.getByText('Personel ilgiliydi', { exact: false }).first().waitFor({ timeout: 10000 });
  await page.getByText('Yorumunu düzenle').waitFor();
  await page.getByText('Personel ilgiliydi', { exact: false }).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await shot('08-detail-review');

  step('bildirim');
  await page.getByText('Bilgi hatalı mı?').last().click();
  await page.getByText('Bildir', { exact: true }).waitFor();
  await page.getByText('Bildir', { exact: true }).click();
  await page.getByText('Teşekkürler! Bildiriminiz alındı.').waitFor({ timeout: 10000 });
  await shot('06-report');

  step('dil değiştir');
  await page.goto(B + '/profile', { waitUntil: 'networkidle' });
  await page.getByText('English').click();
  await page.getByText('Edit profile').waitFor();
  await page.getByText('Türkçe').click();

  step('hesap sil');
  await page.goto(B + '/account/delete', { waitUntil: 'networkidle' });
  await page.locator('input').last().fill('SİL');
  await shot('07-delete');
  await page
    .getByText('Hesabımı kalıcı olarak sil')
    .click()
    .catch(async () => {
      await page.getByRole('button').last().click();
    });
  await page.waitForTimeout(3000);
  await page.goto(B + '/profile', { waitUntil: 'networkidle' });
  await page.getByText('Ankara Burada hesabı').waitFor({ timeout: 10000 });
  console.log('email', email);
  console.log('errors', errors);
  await browser.close();
})().catch((e) => {
  console.error('FAIL', e.message);
  process.exit(1);
});
