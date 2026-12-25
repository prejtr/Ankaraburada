// Tarayıcıda uçtan uca denetim. Boş bir "_test" veritabanına bağlı çalışan sunucu ister; ayrıntı: README.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const U = process.env.TEST_URL || 'http://localhost:8081';
const ANAHTAR = process.env.KURULUM_ANAHTARI;
const PAROLA = 'uzun-bir-parola-1';
const KIZILAY = { latitude: 39.9208, longitude: 32.8541, accuracy: 15 };

let say = 0;
const adim = (ad) => console.log(`✓ ${(say++, ad)}`);

(async () => {
  const tarayici = await chromium.launch();
  const hatalar = [];
  const ac = async (secenek) => {
    const c = await tarayici.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'tr-TR',
      ...secenek,
    });
    // Karolar dış sunucudan gelir; testte 1 piksellik görsel yeter.
    await c.route('https://tile.openstreetmap.org/**', (r) =>
      r.fulfill({
        contentType: 'image/gif',
        body: Buffer.from('R0lGODlhAQABAIAAAO3t7wAAACwAAAAAAQABAAACAkQBADs=', 'base64'),
      }),
    );
    c.setDefaultTimeout(8000);
    const s = await c.newPage();
    s.on('pageerror', (e) => hatalar.push(e.message));
    s.on('console', (m) => /Content Security Policy/.test(m.text()) && hatalar.push(m.text()));
    return s;
  };

  // ------------------------------------------------------------- yönetim
  const y = await ac({});
  await y.goto(`${U}/yonetim`);
  assert.match(y.url(), /\/yonetim\/giris$/);
  adim('oturumsuz panel girişe yönlenir');

  const kurulum = async (anahtar, p2 = PAROLA) => {
    await y.goto(`${U}/yonetim/kurulum`);
    await y.fill('[name=anahtar]', anahtar);
    await y.fill('[name=kullanici]', 'editor');
    await y.fill('[name=parola]', PAROLA);
    await y.fill('[name=parola2]', p2);
    await y.click('main .dugme');
  };
  await kurulum('yanlis-anahtar');
  assert.match(await y.textContent('.hata-kutu'), /anahtarı hatalı/);
  await kurulum(ANAHTAR, 'baska-parola-x');
  assert.match(await y.textContent('.hata-kutu'), /aynı değil/);
  await kurulum(ANAHTAR);
  await y.waitForURL(/\/yonetim$/);
  assert.equal((await y.goto(`${U}/yonetim/kurulum`)).status(), 404);
  adim('kurulum yalnızca doğru anahtarla ve bir kez çalışır');

  const cerez = (await y.context().cookies()).find((c) => c.name === 'ab_yonetim');
  assert.ok(cerez.httpOnly && cerez.sameSite === 'Strict' && cerez.path === '/yonetim');
  adim('oturum çerezi HttpOnly + SameSite=Strict');

  const gorsel = Buffer.from(
    await y.evaluate(async () => {
      const t = Object.assign(document.createElement('canvas'), { width: 3000, height: 2000 });
      const c = t.getContext('2d');
      c.fillStyle = '#4a7';
      c.fillRect(0, 0, 3000, 2000);
      return t.toDataURL('image/jpeg').split(',')[1];
    }),
    'base64',
  );
  const ekle = async ({ ad, kategori, ilce, yapistir, foto, yayinda = true }) => {
    await y.goto(`${U}/yonetim/mekan/yeni`);
    await y.fill('[name=name]', ad);
    await y.selectOption('[name=category_id]', { label: kategori });
    await y.selectOption('[name=district_id]', { label: ilce });
    await y.fill('[name=summary]', 'Uçtan uca test için kısa açıklama.');
    if (yapistir) {
      await y.evaluate((m) => {
        const v = new DataTransfer();
        v.setData('text', m);
        document
          .querySelector('[name=lat]')
          .dispatchEvent(new ClipboardEvent('paste', { clipboardData: v, cancelable: true }));
      }, yapistir);
    } else await y.click('[data-form-harita]', { position: { x: 60, y: 60 } });
    if (foto) {
      await y.setInputFiles('[name=foto]', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: foto });
      await y.waitForSelector('[data-foto-onizleme] img');
    }
    if (!yayinda) await y.uncheck('[name=is_published]');
    await y.click('.kaydet-cubugu .dugme:not(.ikincil)');
  };

  await y.goto(`${U}/yonetim/mekan/yeni`);
  await y.fill('[name=name]', 'Yarım kayıt');
  await y.click('.kaydet-cubugu .dugme:not(.ikincil)');
  assert.ok((await y.locator('.alan-hata').count()) >= 4);
  assert.equal(await y.inputValue('[name=name]'), 'Yarım kayıt');
  adim('eksik form hataları gösterir, yazılanı korur');

  await ekle({
    ad: 'Simit Bahçesi',
    kategori: 'Kahvaltı',
    ilce: 'Çankaya',
    yapistir: '39.925000, 32.854100',
    foto: gorsel,
  });
  await y.waitForURL(/\/yonetim$/);
  assert.match(await y.textContent('.bildirim'), /Simit Bahçesi.*eklendi/);
  assert.ok(
    await y
      .locator('.satir-foto img')
      .evaluate((i) => i.decode().then(() => i.naturalWidth === 640)),
  );
  adim('mekân fotoğrafla ve yapıştırılan koordinatla eklenir');

  await ekle({ ad: 'Haritadan Park', kategori: 'Parklar', ilce: 'Altındağ' });
  await y.waitForURL(/\/yonetim$/);
  adim('konum haritaya dokunarak seçilir');

  await ekle({
    ad: '<img src=x onerror=alert(1)>',
    kategori: 'Kafe',
    ilce: 'Gölbaşı',
    yapistir: '39.7900, 32.8060',
  });
  await ekle({
    ad: 'Işıklı Müze',
    kategori: 'Müzeler',
    ilce: 'Altındağ',
    yapistir: '39.9400, 32.8541',
  });
  await ekle({
    ad: 'Gizli Taslak',
    kategori: 'Kafe',
    ilce: 'Çankaya',
    yapistir: '39.9209, 32.8541',
    yayinda: false,
  });
  await ekle({ ad: 'Ters', kategori: 'Kafe', ilce: 'Çankaya', yapistir: '32.8541, 39.9209' });
  assert.match(await y.textContent('#hata-konum, .alan-hata'), /Ankara sınırlarının dışında/);
  adim('Ankara dışındaki koordinat reddedilir');

  // ------------------------------------------------------------- ziyaretçi
  const z = await ac({ geolocation: KIZILAY, permissions: ['geolocation'] });
  const adlar = () => z.locator('.kart h3').allTextContents();
  const bekleKart = (n) =>
    z.waitForFunction(
      (k) =>
        document.querySelectorAll('.kart').length === k && !document.querySelector('.yukleniyor'),
      n,
    );
  await z.goto(U);
  await z.waitForSelector('.kart .mesafe');
  const sira = await adlar();
  assert.equal(sira[0], 'Simit Bahçesi');
  assert.equal(await z.locator('.mesafe').first().textContent(), '470 m');
  assert.ok(!sira.includes('Gizli Taslak'));
  assert.ok(sira.includes('<img src=x onerror=alert(1)>'));
  adim('GPS alınır, en yakın mekân başta; taslak görünmez, HTML kaçışlanır');

  await z.context().setGeolocation({ latitude: 39.791, longitude: 32.806, accuracy: 10 });
  await z.click('[data-yenile]');
  await z.waitForFunction(() => document.querySelector('.kart h3').textContent.includes('<img'));
  adim('konum yenilenince sıralama değişir');
  await z.context().setGeolocation(KIZILAY);
  await z.click('[data-yenile]');
  await z.waitForFunction(() => document.querySelector('.kart h3').textContent === 'Simit Bahçesi');

  await z.click('[data-mesafe="1"]');
  await bekleKart(1);
  await z.click('[data-mesafe="3"]');
  await bekleKart(2);
  assert.deepEqual(await adlar(), ['Simit Bahçesi', 'Işıklı Müze']);
  adim('1 km ve 3 km süzgeci');
  await z.click('.cip[data-kategori=muzeler]');
  await bekleKart(1);
  assert.match(z.url(), /\/kategori\/muzeler\?mesafe=3$/);
  assert.equal(await z.textContent('h1'), 'Müzeler');
  await z.goBack();
  await bekleKart(2);
  adim('kategori süzgeci, adres çubuğu ve geri tuşu');
  await z.click('[data-mesafe="0"]');
  await z.selectOption('.arama [name=ilce]', 'golbasi');
  await bekleKart(1);
  await z.selectOption('.arama [name=ilce]', '');
  await z.fill('.arama [name=q]', 'isikli');
  await bekleKart(1);
  assert.deepEqual(await adlar(), ['Işıklı Müze']);
  await z.fill('.arama [name=q]', 'yokboyleyer');
  await z.waitForSelector('[data-bos]:not([hidden])');
  await z.click('[data-temizle]');
  await bekleKart(4);
  adim('ilçe süzgeci, isim araması, boş sonuç');

  await z.click('.kart [data-tarif]');
  assert.match(
    await z.getAttribute('[data-tarif-google]', 'href'),
    /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=39\.925,32\.8541$/,
  );
  assert.match(
    await z.getAttribute('[data-tarif-apple]', 'href'),
    /^https:\/\/maps\.apple\.com\/\?daddr=39\.925,32\.8541/,
  );
  await z.click('#tarif [data-kapat]');
  adim('yol tarifi Google Maps ve Apple Haritalar');

  await z.click('.alt-gezinme [data-gorunum=harita]');
  await z.waitForSelector('.ben');
  await z.click('.cip[data-kategori=muzeler]'); // tek işaret kalsın, küme oluşmasın
  await z.click('.leaflet-marker-icon[title="Işıklı Müze"]');
  assert.match(await z.textContent('[data-harita-kart]'), /Işıklı Müze.*2,1 km/s);
  await z.waitForTimeout(400);
  const igne = await z.locator('.igne.secili').boundingBox();
  const kart = await z.locator('[data-harita-kart]').boundingBox();
  assert.ok(igne.y + igne.height <= kart.y, 'seçili iğne kartın üstünde görünmeli');
  await z.click('[data-harita-kart] .ikincil');
  await z.waitForURL(/\/mekan\/isikli-muze$/);
  assert.equal(await z.textContent('[data-detay-mesafe] b'), '2,1 km');
  await z.waitForSelector('[data-detay-harita] .igne');
  JSON.parse(await z.textContent('script[type="application/ld+json"]'));
  adim('harita: konumum, mekân kartı, detay sayfası');

  // İzin verilmeyen ziyaretçi
  const r = await ac({});
  await r.goto(U);
  await r.waitForSelector('#konum[open]');
  assert.match(await r.textContent('[data-konum-mesaj]'), /izni verilmedi/);
  await r.selectOption('[data-ilce-konum]', { label: 'Gölbaşı' });
  await r.waitForSelector('.kart .mesafe');
  assert.match(await r.locator('.kart h3').first().textContent(), /<img/);
  assert.equal(await r.textContent('.konum-hap [data-konum-ad]'), 'Gölbaşı merkezi');
  adim('izin reddi: ilçe seçimiyle sıralama');
  await r.click('.konum-hap');
  await r.click('[data-haritadan-sec]');
  await r.waitForSelector('.secici-harita.leaflet-container');
  await r.waitForTimeout(300);
  await r.mouse.move(195, 300);
  await r.mouse.down();
  await r.mouse.move(195, 500, { steps: 5 });
  await r.mouse.up();
  await r.waitForTimeout(400);
  await r.click('[data-secici-onay]');
  await r.waitForFunction(
    () => document.querySelector('[data-konum-ad]').textContent === 'Seçtiğim konum',
  );
  const k = await r.evaluate(() => JSON.parse(localStorage.konum));
  assert.ok(k.lat > 39.795, `kaydırma konumu değiştirmeli: ${k.lat}`);
  adim('izin reddi: haritadan konum seçimi');

  // ------------------------------------------------------------- düzenle, sil, güvenlik
  await y.goto(`${U}/yonetim?q=simit`);
  await y.click('.satir-ad a');
  await y.fill('[name=name]', 'Simit Sarayı Bahçesi');
  const eskiFoto = await y.getAttribute('[data-foto-onizleme] img', 'src');
  await y.check('[name=foto_kaldir]');
  await y.click('.kaydet-cubugu .dugme:not(.ikincil)');
  await y.waitForURL(/\/yonetim$/);
  assert.equal((await y.request.get(U + eskiFoto)).status(), 404);
  assert.match(
    await (await y.request.get(`${U}/mekan/simit-bahcesi`)).text(),
    /Simit Sarayı Bahçesi/,
  );
  adim('düzenleme; adres sabit kalır, kaldırılan fotoğraf silinir');

  await y.goto(`${U}/yonetim?q=simit`);
  const formAdresi = await y.getAttribute('[data-sil]', 'data-sil');
  assert.equal((await y.request.post(U + formAdresi, { form: { csrf: 'sahte' } })).status(), 403);
  assert.equal((await r.request.post(U + formAdresi, { form: {}, maxRedirects: 0 })).status(), 303);
  assert.equal((await y.request.get(`${U}/mekan/simit-bahcesi`)).status(), 200);
  adim('CSRF anahtarı olmadan ya da oturumsuz silinemez');
  await y.click('[data-sil]');
  await y.click('#sil .dugme:not(.ikincil)');
  await y.waitForURL(/\/yonetim$/);
  assert.equal((await y.request.get(`${U}/mekan/simit-bahcesi`)).status(), 404);
  adim('silme');

  await y.click('.yonetim-gezinme button');
  await y.waitForURL(/giris$/);
  const giris = async (parola) => {
    await y.fill('[name=kullanici]', 'editor');
    await y.fill('[name=parola]', parola);
    await y.click('main .dugme');
  };
  await giris(PAROLA);
  await y.waitForURL(/\/yonetim$/);
  await y.click('.yonetim-gezinme button');
  await y.waitForURL(/giris$/);
  for (let i = 0; i < 5; i++) {
    await giris('yanlis');
    await y.waitForSelector('.hata-kutu');
  }
  await giris(PAROLA);
  assert.match(await y.textContent('.hata-kutu'), /Çok fazla/);
  adim('çıkış, giriş ve deneme sınırı');

  assert.deepEqual(hatalar, []);
  adim('tarayıcı hatası ve CSP ihlali yok');
  await tarayici.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
