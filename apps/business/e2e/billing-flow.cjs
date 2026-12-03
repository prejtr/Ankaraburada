// Faturalama (elle ödeme) uçtan uca akışı (yerel ortam; iki panel birlikte):
//   1) psql "$DB_URL" -f apps/business/e2e/billing-fixtures.sql
//   2) pnpm --filter @ab/business dev   ve   pnpm --filter @ab/admin dev
//   3) node apps/business/e2e/billing-flow.cjs
// Admin paket oluşturur → işletme sahibi talep eder → admin onaylar → ödemeyi “ödendi”
// işaretler → fatura numarası girer → sahip paketini, ödemesini ve faturasını görür.
// Ön koşul: admin@ankaraburada.local (yönetici, şifre Panel12345).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BIZ = process.env.BUSINESS_URL || 'http://localhost:3002';
const ADM = process.env.ADMIN_URL || 'http://localhost:3001';
const API = process.env.SUPABASE_URL || 'http://127.0.0.1:54321';
const KEY = fs
  .readFileSync(path.join(__dirname, '..', '.env.local'), 'utf8')
  .match(/SUPABASE_(?:PUBLISHABLE|ANON)_KEY=(.+)/)[1]
  .trim();
const PASS = 'Panel12345';
const SHOTS = process.env.SHOTS_DIR || 'shots-business';
const OWNER = 'e2e-bill-owner@example.com';
const INVOICE = 'E2E2026000000042';

async function api(pathname, body, token) {
  const r = await fetch(API + pathname, {
    method: 'POST',
    headers: {
      apikey: KEY,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${pathname}: ${r.status} ${await r.text()}`);
  return r.json();
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const step = (s) => console.log('▶', s);
  const errors = [];

  step('işletme sahibi ve işletme hesabı (API ile)');
  const signup = await api('/auth/v1/signup', {
    email: OWNER,
    password: PASS,
    data: { display_name: 'E2E Fatura Sahibi' },
  });
  await api(
    '/rest/v1/rpc/create_business_account',
    { p_display_name: 'E2E Fatura Kafe' },
    signup.access_token,
  );

  const browser = await chromium.launch();
  async function login(base, email) {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'tr-TR',
    });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('pageerror ' + e.message));
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.goto(base + '/login', { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    await p.fill('input[name=email]', email);
    await p.fill('input[name=password]', PASS);
    await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
    return p;
  }
  const see = (p, text) =>
    p
      .locator('main')
      .getByText(text, { exact: false })
      .locator('visible=true')
      .first()
      .waitFor({ timeout: 15000 });
  const click = (p, locator) =>
    Promise.all([
      p.waitForResponse((r) => r.request().method() === 'POST', { timeout: 20000 }),
      locator.click(),
    ]).then(() => p.waitForLoadState('networkidle'));
  const shot = (p, n) => p.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true });

  let adm, own;
  try {
    adm = await login(ADM, 'admin@ankaraburada.local');

    step('admin: hatalı paket formu reddedilir');
    await adm.goto(ADM + '/billing/plans/new', { waitUntil: 'networkidle' });
    await adm.waitForTimeout(800);
    await adm.fill('input[name=tr_name]', 'E2E Fatura Paketi');
    await adm.fill('input[name=code]', 'e2e_fatura');
    await adm.fill('input[name=price]', 'bedava');
    await adm.fill('input[name=max_photos]', '25');
    await adm.fill('input[name=campaigns_per_month]', '3');
    await click(adm, adm.locator('button[type=submit]:has-text("Kaydet")'));
    await see(adm, 'Geçerli bir fiyat girin');
    if ((await adm.inputValue('input[name=tr_name]')) !== 'E2E Fatura Paketi')
      throw new Error('form değerleri korunmadı');

    step('admin: paket kaydedilir');
    await adm.fill('input[name=price]', '1.250,50');
    await adm.check('input[name=analytics]');
    await adm.check('input[name=review_replies]');
    await click(adm, adm.locator('button[type=submit]:has-text("Kaydet")'));
    await adm.waitForURL(/\/billing\/plans\/[0-9a-f-]{36}\?saved=1/, { timeout: 15000 });
    await see(adm, 'Kaydedildi');
    await adm.goto(ADM + '/billing/plans', { waitUntil: 'networkidle' });
    await see(adm, 'E2E Fatura Paketi');
    await see(adm, '1.250,50');
    await shot(adm, 'billing-plans');

    step('işletme: paketi talep eder');
    own = await login(BIZ, OWNER);
    await own.goto(BIZ + '/plan', { waitUntil: 'networkidle' });
    await see(own, 'Online ödeme henüz yok');
    const card = own.locator('form', { has: own.locator('input[name=note]') }).filter({
      has: own.locator(`input[aria-label="E2E Fatura Paketi talep notu"]`),
    });
    await card.locator('input[name=note]').fill('E2E: havale ile ödeyeceğiz');
    await click(own, card.locator('button:has-text("Bu paketi talep et")'));
    await see(own, 'Talebiniz alındı');
    await see(own, 'Talebiniz inceleniyor');
    await shot(own, 'billing-business-request');

    step('admin: talep sayacı ve onay');
    await adm.goto(ADM + '/billing/requests', { waitUntil: 'networkidle' });
    await see(adm, 'E2E Fatura Kafe');
    await see(adm, 'E2E: havale ile ödeyeceğiz');
    const req = adm.locator('form', { has: adm.locator('button[value=approve]') }).first();
    await req.locator('input[name=months]').fill('2');
    await req.locator('input[name=note]').fill('IBAN bilgisi e-postayla gönderildi');
    await click(adm, req.locator('button[value=approve]'));
    await see(adm, 'Talep onaylandı');

    step('admin: abonelik listede, bekleyen ödeme 2.501,00');
    await adm.goto(ADM + '/billing/subscriptions', { waitUntil: 'networkidle' });
    await see(adm, 'E2E Fatura Kafe');
    await see(adm, 'Bekleyen ödeme: ₺2.501,00');
    await shot(adm, 'billing-subscriptions');

    step('admin: ödeme alındı ve fatura numarası');
    await adm.goto(ADM + '/billing/payments', { waitUntil: 'networkidle' });
    const pay = adm
      .locator('div.rounded-2xl', { hasText: 'E2E Fatura Kafe' })
      .filter({ has: adm.locator('button[value=succeeded]') })
      .first();
    await pay.locator('input[name=reference]').fill('EFT-E2E-1');
    await click(adm, pay.locator('button[value=succeeded]'));
    await see(adm, 'Ödeme alındı olarak işaretlendi');
    await adm.goto(ADM + '/billing/payments?status=succeeded', { waitUntil: 'networkidle' });
    const paid = adm.locator('div.rounded-2xl', { hasText: 'E2E Fatura Kafe' }).first();
    await paid.locator('input[name=invoice_number]').fill(INVOICE);
    await click(adm, paid.locator('button:has-text("Fatura numarası kaydet")'));
    await see(adm, 'Fatura numarası kaydedildi');
    await see(adm, INVOICE);
    await shot(adm, 'billing-payments');

    step('işletme: paket etkin, ödeme ve fatura görünür');
    await own.goto(BIZ + '/plan', { waitUntil: 'networkidle' });
    await see(own, 'Mevcut paketiniz');
    await see(own, 'Ödendi');
    await see(own, `Fatura ${INVOICE}`);
    await see(own, '25');

    step('işletme: dönem sonunda sonlandır ↔ sürdür');
    await click(own, own.locator('button:has-text("Dönem sonunda sonlandır")'));
    await see(own, 'dönem sonunda sona erecek');
    await click(own, own.locator('button:has-text("Paketi sürdür")'));
    await see(own, 'Paketiniz devam edecek');
    await shot(own, 'billing-business-plan');
  } catch (e) {
    errors.push('FAIL ' + e.message);
    for (const [n, p] of [
      ['adm', adm],
      ['own', own],
    ])
      if (p)
        await p
          .screenshot({ path: `${SHOTS}/billing-fail-${n}.png`, fullPage: true })
          .catch(() => {});
  }
  await browser.close();
  console.log('errors', errors);
  process.exit(errors.length ? 1 : 0);
})();
