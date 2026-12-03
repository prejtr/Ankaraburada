// Reklam ve sponsorluk uçtan uca akışı (yerel ortam):
//   1) psql ... -f apps/admin/e2e/ads-fixtures.sql   2) pnpm --filter @ab/admin dev
//   3) node apps/admin/e2e/ads-flow.cjs
// Yönetim panelinde reklam + sponsorluk oluşturur, herkese açık uç noktalardan sunumu ve
// `track` Edge Function'ı ile ölçümü doğrular, sonuçların panelde göründüğünü kontrol eder.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const B = process.env.ADMIN_URL || 'http://localhost:3001';
const API = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || readKey();
const PASS = process.env.ADMIN_TEST_PASSWORD || 'Panel12345';
const SHOTS = process.env.SHOTS_DIR || 'shots-admin';

function readKey() {
  const env = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8');
  return env.match(/SUPABASE_(?:PUBLISHABLE|ANON)_KEY=(.+)/)[1].trim();
}
// İstanbul saatiyle datetime-local değeri
const local = (offsetDays) =>
  new Date(Date.now() + 3 * 3600e3 + offsetDays * 864e5).toISOString().slice(0, 16);
const rpc = async (fn, body) => {
  const r = await fetch(`${API}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${await r.text()}`);
  return r.json();
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  // 1×1 PNG (gerçek PNG baytları; sunucu içeriğe bakarak tür doğrular)
  const png = path.join(os.tmpdir(), 'e2e-reklam.png');
  fs.writeFileSync(
    png,
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    ),
  );
  const browser = await chromium.launch();
  const errors = [];
  const step = (s) => console.log('▶', s);
  let page;

  async function login(email) {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'tr-TR',
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.goto(B + '/login', { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    await p.fill('input[name=email]', email);
    await p.fill('input[name=password]', PASS);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
    return p;
  }
  const expectText = (p, text) =>
    p
      .locator('main')
      .getByText(text, { exact: false })
      .locator('visible=true')
      .first()
      .waitFor({ timeout: 10000 });

  try {
    page = await login('admin@ankaraburada.local');

    step('reklam listesi boş durumu');
    await page.goto(B + '/ads', { waitUntil: 'networkidle' });
    await expectText(page, 'Reklam yok');

    step('hatalı reklam formu reddedilir ve girilenler korunur');
    await page.goto(B + '/ads/new', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await page.fill('input[name=tr_title]', 'E2E Müze Haftası');
    await page.fill('input[name=en_title]', 'E2E Museum Week');
    await page.fill('input[name=tr_cta]', 'Bilet al');
    await page.fill('input[name=advertiser_name]', 'E2E Kent Müzesi');
    await page.setInputFiles('input[name=image]', png);
    await page.selectOption('select[name=place_slug]', 'demo-kent-muzesi');
    await page.selectOption('select[name=status]', 'active');
    await page.fill('input[name=starts_at]', local(1));
    await page.fill('input[name=ends_at]', local(-1)); // ters tarih
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === 'POST'),
      page.click('button:has-text("Kaydet")'),
    ]);
    await expectText(page, 'Bitiş başlangıçtan sonra olmalı.');
    if ((await page.inputValue('input[name=tr_title]')) !== 'E2E Müze Haftası')
      throw new Error('form girdisi kayboldu');

    step('geçerli reklam kaydedilir (görsel yüklenir)');
    await page.fill('input[name=starts_at]', local(-1));
    await page.fill('input[name=ends_at]', local(10));
    await page.setInputFiles('input[name=image]', png);
    await page.click('button:has-text("Kaydet")');
    await page.waitForURL(/\/ads\/[0-9a-f-]{36}\?saved=1/, { timeout: 15000 });
    const adId = page.url().match(/ads\/([0-9a-f-]{36})/)[1];
    await expectText(page, 'Henüz gösterim yok');
    const img = await page.locator('img[alt="Mevcut reklam görseli"]').getAttribute('src');
    const imgRes = await fetch(img);
    if (!imgRes.ok || !imgRes.headers.get('content-type').startsWith('image/png'))
      throw new Error('reklam görseli herkese açık değil: ' + imgRes.status);

    step('sponsorlu mekan (kategori) kaydedilir');
    await page.goto(B + '/ads/sponsorships/new', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    await page.selectOption('select[name=place_slug]', 'demo-kent-muzesi');
    await page.selectOption('select[name=scope]', 'category');
    const detail = await rpc('get_place_detail', { p_slug: 'demo-kent-muzesi', p_locale: 'tr' });
    await page.selectOption('select[name=category_id]', detail.primary_category_id);
    await page.selectOption('select[name=status]', 'active');
    await page.fill('input[name=starts_at]', local(-1));
    await page.fill('input[name=ends_at]', local(10));
    await page.click('button:has-text("Kaydet")');
    await page.waitForURL(/\/ads\/sponsorships\/[0-9a-f-]{36}\?saved=1/, { timeout: 15000 });
    const spId = page.url().match(/sponsorships\/([0-9a-f-]{36})/)[1];

    step('herkese açık sunum: ana sayfa reklamı ve kategori sponsorluğu');
    const feed = await rpc('get_home_feed', { p_locale: 'en' });
    const slot = feed.find((s) => s.kind === 'ad_slot');
    if (!slot || slot.items[0].ad_id !== adId || slot.items[0].title !== 'E2E Museum Week')
      throw new Error('ana sayfada reklam yok: ' + JSON.stringify(slot));
    const sp = await rpc('get_sponsored_cards', {
      p_scope: 'category',
      p_category: detail.primary_category_id,
      p_locale: 'tr',
    });
    if (sp[0]?.sponsorship_id !== spId) throw new Error('kategori sponsorluğu yok');

    step('ölçüm: track uç noktası tekrarı eler');
    const send = (events) =>
      fetch(`${API}/functions/v1/track`, {
        method: 'POST',
        headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ device_id: 'e2e-device-0000000001', events }),
      }).then((r) => r.json());
    const ev = [
      {
        kind: 'impression',
        subject_type: 'advertisement',
        subject_id: adId,
        placement_key: 'home_feed',
      },
      { kind: 'impression', subject_type: 'advertisement', subject_id: adId },
      { kind: 'click', subject_type: 'advertisement', subject_id: adId },
      { kind: 'impression', subject_type: 'sponsored_place', subject_id: spId },
    ];
    const res = await send(ev);
    if (res.accepted !== 3) throw new Error('beklenen 3 olay: ' + JSON.stringify(res));
    const again = await send(ev.slice(0, 2));
    if (again.accepted !== 0) throw new Error('tekrar sayıldı: ' + JSON.stringify(again));

    step('sonuçlar panelde görünür');
    await page.goto(B + '/ads', { waitUntil: 'networkidle' });
    const row = page.locator('tr', { hasText: 'E2E Müze Haftası' });
    await row.waitFor();
    const cells = await row.locator('td').allInnerTexts();
    if (cells[3] !== '1' || cells[4] !== '1' || cells[5] !== '%100')
      throw new Error('liste sayıları yanlış: ' + cells.join(' | '));
    await page.screenshot({ path: `${SHOTS}/ads-01-list.png` });
    await page.goto(B + `/ads/${adId}`, { waitUntil: 'networkidle' });
    await page.locator('[aria-label="Günlük gösterim grafiği"]').waitFor();
    await page.screenshot({ path: `${SHOTS}/ads-02-edit.png`, fullPage: true });
    await page.goto(B + '/ads?tab=sponsored', { waitUntil: 'networkidle' });
    await expectText(page, 'Ana sayfa');
    await page.screenshot({ path: `${SHOTS}/ads-03-sponsored.png` });

    step('moderatör reklam yönetemez');
    const mod = await login('moderator@ankaraburada.local');
    await mod.goto(B + '/ads', { waitUntil: 'networkidle' });
    if (
      new URL(mod.url()).pathname === '/ads' &&
      (await mod.locator('main >> text=Reklam ve sponsorluk').count())
    )
      throw new Error('moderatör reklam sayfasını gördü');
    if (await mod.locator('nav a[href="/ads"]').count())
      throw new Error('moderatör menüsünde reklam var');

    if (errors.length) throw new Error('konsol hataları: ' + errors.join('\n'));
    console.log('✅ reklam akışı tamam');
  } catch (e) {
    if (page) await page.screenshot({ path: `${SHOTS}/ads-FAIL.png`, fullPage: true });
    console.error('❌', e.message);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
