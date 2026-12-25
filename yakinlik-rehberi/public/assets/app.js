/* Ankara Burada — yakınlık rehberi (ziyaretçi tarafı) */
(() => {
  'use strict';

  const $ = (s, k = document) => k.querySelector(s);
  const $$ = (s, k = document) => [...k.querySelectorAll(s)];
  const govde = document.body;
  const taban = govde.dataset.taban;
  const KIZILAY = [39.9208, 32.8541];

  // ---------------------------------------------------------------- mesafe

  /** İki nokta arası kuş uçuşu mesafe, metre (app/Geo.php ile aynı formül). */
  function haversine(lat1, lng1, lat2, lng2) {
    const r = Math.PI / 180;
    const a =
      Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
      Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lng2 - lng1) * r) / 2) ** 2;
    return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  function mesafeMetni(m) {
    const yuvarlak = Math.max(10, Math.round(m / 10) * 10);
    if (yuvarlak < 1000) return `${yuvarlak} m`;
    const km = m / 1000;
    return `${km < 9.95 ? String(Math.round(km * 10) / 10).replace('.', ',') : Math.round(km)} km`;
  }

  // ----------------------------------------------------------------- depo

  // Gizli sekmede ya da kapalıysa depolama hata verebilir; site yine çalışmalı.
  const depo = (alan) => ({
    al(ad) {
      try {
        return JSON.parse(window[alan].getItem(ad));
      } catch {
        return null;
      }
    },
    yaz(ad, deger) {
      try {
        if (deger === null) window[alan].removeItem(ad);
        else window[alan].setItem(ad, JSON.stringify(deger));
      } catch {
        /* saklanamadı */
      }
    },
  });
  const kalici = depo('localStorage');
  const oturum = depo('sessionStorage');

  // ----------------------------------------------------------- pencereler

  function ac(id) {
    const p = document.getElementById(id);
    if (p && !p.open) p.showModal();
    return p;
  }
  document.addEventListener('click', (o) => {
    const acan = o.target.closest('[data-ac]');
    if (acan) {
      if (acan.dataset.ac === 'konum') konumMesaji();
      ac(acan.dataset.ac);
      return;
    }
    if (o.target.closest('[data-kapat]')) {
      o.target.closest('dialog').close();
      return;
    }
    // Yaprağın dışına (arka plana) dokununca kapat.
    if (o.target.matches('dialog.yaprak')) {
      const k = o.target.getBoundingClientRect();
      if (o.clientY < k.top || o.clientY > k.bottom || o.clientX < k.left || o.clientX > k.right)
        o.target.close();
      return;
    }
    const tarif = o.target.closest('[data-tarif]');
    if (tarif && !o.ctrlKey && !o.metaKey) {
      o.preventDefault();
      $('[data-tarif-ad]').textContent = tarif.dataset.tarif;
      $('[data-tarif-google]').href = tarif.href;
      $('[data-tarif-apple]').href = tarif.dataset.apple;
      ac('tarif');
      return;
    }
    if (o.target.closest('#tarif a')) $('#tarif').close();
  });

  // ---------------------------------------------------------------- konum

  /** @type {{lat:number,lng:number,tur:'gps'|'harita'|'ilce',ad:string,sapma?:number}|null} */
  let konum = kalici.al('konum');
  if (konum && !(Number.isFinite(konum.lat) && Number.isFinite(konum.lng))) konum = null;

  function konumuAyarla(yeni) {
    konum = yeni;
    kalici.yaz('konum', yeni);
    konumAdiniYaz();
    document.dispatchEvent(new CustomEvent('konumdegisti'));
  }

  function konumAdiniYaz(metin) {
    $$('[data-konum-ad]').forEach((n) => {
      n.textContent = metin || (konum ? konum.ad : 'Konum seç');
    });
  }

  const VARSAYILAN_MESAJ = $('[data-konum-mesaj]').textContent;
  function konumMesaji(metin) {
    $('[data-konum-mesaj]').textContent = metin || VARSAYILAN_MESAJ;
  }

  function gpsIste(secenek) {
    return new Promise((tamam, olmadi) =>
      navigator.geolocation.getCurrentPosition(tamam, olmadi, secenek),
    );
  }

  /**
   * Cihazın gerçek konumunu alır. Yüksek doğruluk zaman aşımına uğrarsa
   * (kapalı mekân) bir kez de ağ tabanlı konumla dener.
   */
  let suren = null;
  function gpsKonumu({ taze = false } = {}) {
    if (suren) return suren;
    suren = (async () => {
      if (!window.isSecureContext || !navigator.geolocation) throw { code: 0 };
      konumAdiniYaz('Konum alınıyor…');
      const yas = taze ? 0 : 60000;
      let sonuc;
      try {
        sonuc = await gpsIste({ enableHighAccuracy: true, timeout: 12000, maximumAge: yas });
      } catch (hata) {
        if (hata.code === 1) throw hata;
        sonuc = await gpsIste({ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
      }
      const { latitude: lat, longitude: lng, accuracy } = sonuc.coords;
      konumuAyarla({ lat, lng, tur: 'gps', ad: 'Konumum', sapma: Math.round(accuracy) });
    })().finally(() => {
      suren = null;
      konumAdiniYaz();
    });
    return suren;
  }

  const GPS_HATASI = {
    0: 'Tarayıcın konum özelliğini desteklemiyor ya da bağlantı güvenli değil. Haritadan veya ilçe listesinden seçebilirsin.',
    1: 'Konum izni verilmedi. Yakınındaki yerleri görmek için haritadan ya da ilçe listesinden seç. İzni sonradan tarayıcının site ayarlarından açabilirsin.',
    2: 'Konumun şu an bulunamadı. Haritadan ya da ilçe listesinden seçebilirsin.',
    3: 'Konum almak çok uzun sürdü. Tekrar dene ya da haritadan seç.',
  };

  async function gpsDugmesi(taze) {
    const dugme = $('[data-gps]');
    dugme.disabled = true;
    $('span', dugme).textContent = 'Konum alınıyor…';
    try {
      await gpsKonumu({ taze });
      $('#konum').close();
    } catch (hata) {
      konumMesaji(GPS_HATASI[hata.code] || GPS_HATASI[2]);
      ac('konum');
    } finally {
      dugme.disabled = false;
      $('span', dugme).textContent = 'Mevcut konumumu kullan';
    }
  }

  $('[data-gps]').addEventListener('click', () => gpsDugmesi(true));
  $('[data-ilce-konum]').addEventListener('change', (o) => {
    const secenek = o.target.selectedOptions[0];
    if (!secenek.value) return;
    const [lat, lng] = secenek.value.split(',').map(Number);
    konumuAyarla({ lat, lng, tur: 'ilce', ad: `${secenek.textContent.trim()} merkezi` });
    o.target.value = '';
    $('#konum').close();
  });
  $('#konum').addEventListener('close', () => oturum.yaz('konumSoruldu', true));

  /** Açılışta: elle seçilmiş konum varsa ona saygı göster, yoksa GPS iste. */
  async function acilisKonumu() {
    if (konum && konum.tur !== 'gps') return;
    try {
      await gpsKonumu();
    } catch (hata) {
      if (hata.code === 1 && konum) konumuAyarla(null); // izin geri alınmış
      if (!konum && !oturum.al('konumSoruldu')) {
        konumMesaji(GPS_HATASI[hata.code] || GPS_HATASI[2]);
        if (!$('dialog[open]')) ac('konum');
      }
    }
  }

  // --------------------------------------------------------------- Leaflet

  let leafletSozu;
  /** Harita kitaplığı yalnızca ilk ihtiyaçta iner. */
  function leaflet() {
    const betik = (src) =>
      new Promise((tamam, olmadi) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = tamam;
        s.onerror = olmadi;
        document.head.append(s);
      });
    const stil = (href) =>
      new Promise((tamam, olmadi) => {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = href;
        l.onload = tamam;
        l.onerror = olmadi;
        document.head.prepend(l); // site stilleri sonra gelsin
      });
    leafletSozu ??= (async () => {
      const [js, css, kumeJs, kumeCss] = govde.dataset.leaflet.split('|');
      await Promise.all([betik(js), stil(css), stil(kumeCss)]);
      await betik(kumeJs);
      return window.L;
    })().catch((hata) => {
      leafletSozu = undefined;
      throw hata;
    });
    return leafletSozu;
  }

  function haritaKur(L, dugum, merkez, yakinlik, secenek = {}) {
    const h = L.map(dugum, { zoomControl: false, ...secenek }).setView(merkez, yakinlik);
    h.attributionControl.setPrefix(false);
    L.tileLayer(govde.dataset.karo, { maxZoom: 19, attribution: govde.dataset.kaynak }).addTo(h);
    return h;
  }

  function ikon(ad) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'ikon');
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', `${govde.dataset.ikonlar}#${ad}`);
    s.append(u);
    return s;
  }

  function igneIkonu(L, ad, secili = false) {
    const d = document.createElement('div');
    d.className = `igne${secili ? ' secili' : ''}`;
    d.append(ikon(ad));
    return L.divIcon({ html: d, className: '', iconSize: [38, 38], iconAnchor: [19, 45] });
  }

  const benIkonu = (L) =>
    L.divIcon({ html: '<div class="ben"></div>', className: '', iconSize: [22, 22] });

  // --------------------------------------------------- haritadan konum seçme

  let secici;
  $('[data-haritadan-sec]').addEventListener('click', async () => {
    let L;
    try {
      L = await leaflet();
    } catch {
      konumMesaji('Harita yüklenemedi. Bağlantını denetle ya da ilçe listesinden seç.');
      return;
    }
    $('#konum').close();
    ac('secici');
    const merkez = konum ? [konum.lat, konum.lng] : KIZILAY;
    if (secici) {
      secici.invalidateSize();
      secici.setView(merkez, konum ? 15 : 12);
    } else {
      secici = haritaKur(L, $('[data-secici-harita]'), merkez, konum ? 15 : 12);
    }
  });
  $('[data-secici-onay]').addEventListener('click', () => {
    const { lat, lng } = secici.getCenter().wrap();
    konumuAyarla({ lat, lng, tur: 'harita', ad: 'Seçtiğim konum' });
    $('#secici').close();
  });

  // ---------------------------------------------------------- detay sayfası

  function detaySayfasi(kok) {
    const lat = Number(kok.dataset.lat);
    const lng = Number(kok.dataset.lng);
    const goster = () => {
      const kutu = $('[data-detay-mesafe]');
      kutu.hidden = !konum;
      $('[data-mesafe-sor]').hidden = !!konum;
      if (!konum) return;
      $('b', kutu).textContent = mesafeMetni(haversine(konum.lat, konum.lng, lat, lng));
      $('span', kutu).textContent =
        konum.tur === 'gps' ? 'uzağında, kuş uçuşu' : `uzakta, ${konum.ad} noktasından kuş uçuşu`;
    };
    goster();
    document.addEventListener('konumdegisti', goster);

    const kutu = $('[data-detay-harita]');
    new IntersectionObserver(
      async (g, gozcu) => {
        if (!g.some((x) => x.isIntersecting)) return;
        gozcu.disconnect();
        const L = await leaflet();
        const h = haritaKur(L, kutu, [lat, lng], 15, {
          scrollWheelZoom: false,
          dragging: !L.Browser.mobile,
        });
        L.marker([lat, lng], { icon: igneIkonu(L, 'map-pin'), keyboard: false }).addTo(h);
      },
      { rootMargin: '200px' },
    ).observe(kutu);
  }

  // ---------------------------------------------------------- liste + harita

  function rehberSayfasi(kok) {
    const s = JSON.parse(kok.dataset.rehber); // {kategori, ilce, q, mesafe}
    const kartlar = $('[data-kartlar]');
    let sayfa = 1;
    let istek = 0; // yalnızca son isteğin yanıtı çizilir
    let harita; // {h, kume, ben, L}
    let isaretler = [];

    const haritada = () => kok.classList.contains('haritada');

    async function gonder(uc, ek = {}) {
      const yanit = await fetch(`${taban}/api/${uc}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...s, lat: konum?.lat, lng: konum?.lng, ...ek }),
      });
      if (!yanit.ok) throw new Error(yanit.status);
      return yanit.json();
    }

    function uyar(parcalar) {
      const kutu = $('[data-uyari]');
      kutu.hidden = !parcalar;
      if (parcalar) kutu.replaceChildren(...parcalar);
    }
    function yaziDugmesi(metin, is) {
      const d = document.createElement('button');
      d.type = 'button';
      d.textContent = metin;
      d.addEventListener('click', is);
      return d;
    }

    function ozetYaz(v) {
      $('#baslik').textContent = v.baslik;
      $('[data-ozet]').textContent =
        `${v.toplam} mekân` + (konum && v.toplam > 1 ? ', en yakından en uzağa' : '');
      $('[data-yenile]').hidden = !konum;
      $('[data-bos]').hidden = v.toplam > 0;
      $('[data-bos-metin]').textContent = s.mesafe
        ? `${s.mesafe} km içinde uygun mekân bulamadık. Uzaklığı artırabilirsin.`
        : 'Farklı bir kategori ya da ilçe deneyebilirsin.';
      // En yakın mekân bile çok uzaksa büyük olasılıkla ziyaretçi Ankara'da değil.
      const suzgecsiz = !s.kategori && !s.ilce && !s.q && !s.mesafe;
      if (suzgecsiz && v.enYakinM > 100000) {
        uyar([
          `Ankara'ya uzak görünüyorsun (en yakın mekân ${mesafeMetni(v.enYakinM)}). `,
          yaziDugmesi("Ankara'dan bir nokta seç", () => (konumMesaji(), ac('konum'))),
        ]);
      } else if (!konum) {
        uyar([
          'Uzaklıkları görmek için ',
          yaziDugmesi('konumunu paylaş ya da seç', () => (konumMesaji(), ac('konum'))),
          '.',
        ]);
      } else uyar(null);
    }

    async function listele(devam = false) {
      const no = ++istek;
      if (!devam) {
        sayfa = 1;
        kartlar.classList.add('yukleniyor');
      }
      try {
        const v = await gonder('mekanlar', {
          sayfa: devam ? sayfa + 1 : 1,
          halka: devam ? ($$('.halka', kartlar).pop()?.dataset.halka ?? '') : '',
        });
        if (no !== istek) return;
        if (devam) {
          sayfa++;
          kartlar.insertAdjacentHTML('beforeend', v.html);
        } else kartlar.innerHTML = v.html;
        $('[data-devam]').hidden = !v.devam;
        ozetYaz(v);
      } catch {
        if (no !== istek) return;
        uyar(['Mekânlar yüklenemedi. ', yaziDugmesi('Yeniden dene', () => listele())]);
      } finally {
        if (no === istek) kartlar.classList.remove('yukleniyor');
      }
    }

    // --- harita

    function kartiKapat() {
      const kutu = $('[data-harita-kart]');
      kutu.hidden = true;
      if (kutu.secili) kutu.secili.setIcon(igneIkonu(harita.L, kutu.secili.mekan.ikon));
      kutu.secili = null;
    }

    function kartiAc(isaret) {
      const m = isaret.mekan;
      const kutu = $('[data-harita-kart]');
      kartiKapat();
      isaret.setIcon(igneIkonu(harita.L, m.ikon, true));
      kutu.secili = isaret;

      const el = (etiket, sinif, metin) => {
        const n = document.createElement(etiket);
        if (sinif) n.className = sinif;
        if (metin) n.textContent = metin;
        return n;
      };
      const ic = el('div', 'harita-kart-ic');
      const foto = el('a', 'kart-foto');
      foto.href = m.adres;
      foto.tabIndex = -1;
      foto.setAttribute('aria-hidden', 'true');
      if (m.foto) {
        const g = el('img');
        g.src = m.foto;
        g.alt = '';
        foto.append(g);
      } else foto.append(ikon(m.ikon));
      const yazi = el('div');
      const ad = el('h3');
      const bag = el('a', '', m.ad);
      bag.href = m.adres;
      ad.append(bag);
      yazi.append(ad, el('p', 'kart-tur', `${m.kategori} · ${m.ilce}`));
      if (m.mesafe) yazi.append(el('p', 'mesafe', m.mesafe));
      ic.append(foto, yazi);

      const dugmeler = el('div', 'kart-dugmeler');
      const tarif = el('a', 'dugme', 'Yol tarifi');
      tarif.prepend(ikon('navigation'));
      tarif.href = `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;
      tarif.target = '_blank';
      tarif.rel = 'noopener';
      tarif.dataset.tarif = m.ad;
      tarif.dataset.apple = `https://maps.apple.com/?daddr=${m.lat},${m.lng}&q=${encodeURIComponent(m.ad)}`;
      const detay = el('a', 'dugme ikincil', 'Detaylar');
      detay.href = m.adres;
      dugmeler.append(tarif, detay);

      const kapat = el('button', 'yuvarlak');
      kapat.type = 'button';
      kapat.setAttribute('aria-label', 'Kapat');
      kapat.append(ikon('x'));
      kapat.addEventListener('click', kartiKapat);

      kutu.replaceChildren(ic, el('p', 'kart-ozet', m.ozet), dugmeler, kapat);
      kutu.hidden = false;
      // Seçilen iğne açılan kartın altında kalmasın.
      harita.h.panInside(isaret.getLatLng(), {
        paddingTopLeft: [30, 60],
        paddingBottomRight: [30, kutu.offsetHeight + 40],
      });
    }

    function beniGoster() {
      const { L, h } = harita;
      harita.ben?.remove();
      harita.ben = null;
      if (!konum) return;
      const katman = [
        L.marker([konum.lat, konum.lng], {
          icon: benIkonu(L),
          zIndexOffset: 1000,
          interactive: false,
          keyboard: false,
        }),
      ];
      if (s.mesafe || konum.sapma > 50) {
        katman.unshift(
          L.circle([konum.lat, konum.lng], {
            radius: s.mesafe ? s.mesafe * 1000 : konum.sapma,
            color: '#2563a8',
            weight: 1.5,
            fillOpacity: 0.06,
            interactive: false,
          }),
        );
      }
      harita.ben = L.layerGroup(katman).addTo(h);
    }

    /** Konumu ve en yakın birkaç mekânı birlikte kadraja alır. */
    function kadrajla() {
      const { L, h } = harita;
      const noktalar = isaretler.map((i) => i.getLatLng());
      const secilen = konum ? [[konum.lat, konum.lng], ...noktalar.slice(0, 5)] : noktalar;
      if (secilen.length)
        h.fitBounds(L.latLngBounds(secilen), { padding: [48, 56], maxZoom: 15, animate: false });
      else h.setView(KIZILAY, 11, { animate: false });
    }

    async function haritayiCiz() {
      const no = ++istek;
      try {
        const [L, v] = await Promise.all([leaflet(), gonder('harita')]);
        if (no !== istek || !haritada()) return;
        if (!harita) {
          const h = haritaKur(L, $('[data-harita]'), konum ? [konum.lat, konum.lng] : KIZILAY, 12);
          const kume = L.markerClusterGroup({
            showCoverageOnHover: false,
            maxClusterRadius: 44,
            animate: false,
            iconCreateFunction: (k) =>
              L.divIcon({
                html: `<div class="kume">${k.getChildCount()}</div>`,
                className: '',
                iconSize: [44, 44],
              }),
          }).addTo(h);
          h.on('click', kartiKapat);
          harita = { L, h, kume };
        }
        harita.h.invalidateSize();
        kartiKapat();
        harita.kume.clearLayers();
        isaretler = v.mekanlar.map((m) => {
          const i = L.marker([m.lat, m.lng], {
            icon: igneIkonu(L, m.ikon),
            title: m.ad,
            alt: m.ad,
          });
          i.mekan = m;
          i.on('click', () => kartiAc(i));
          return i;
        });
        harita.kume.addLayers(isaretler);
        beniGoster();
        kadrajla();
      } catch {
        if (no !== istek) return;
        $('[data-harita-kart]').hidden = false;
        $('[data-harita-kart]').replaceChildren(
          'Harita yüklenemedi. ',
          yaziDugmesi('Yeniden dene', () => {
            $('[data-harita-kart]').hidden = true;
            haritayiCiz();
          }),
        );
      }
    }

    $('[data-haritada-ben]').addEventListener('click', () => {
      if (konum && harita) harita.h.setView([konum.lat, konum.lng], 15);
      else ac('konum');
    });

    // --- durum ve adres çubuğu

    function adres() {
      const p = new URLSearchParams();
      let yol = '/';
      if (s.kategori) {
        yol = `/kategori/${s.kategori}`;
        if (s.ilce) p.set('ilce', s.ilce);
      } else if (s.ilce) yol = `/ilce/${s.ilce}`;
      if (s.q) p.set('q', s.q);
      if (s.mesafe) p.set('mesafe', s.mesafe);
      if (haritada()) p.set('gorunum', 'harita');
      return taban + yol + (p.size ? `?${p}` : '');
    }

    function durumuGoster() {
      $$('.cip').forEach((c) => {
        const secili = c.dataset.kategori === s.kategori;
        secili ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current');
        if (secili) {
          const serit = c.parentElement;
          serit.scrollLeft = c.offsetLeft - serit.offsetLeft - 60;
        }
      });
      $$('[data-mesafe]').forEach((d) =>
        d.setAttribute('aria-pressed', String(Number(d.dataset.mesafe) === s.mesafe)),
      );
      $('.arama [name=ilce]').value = s.ilce;
      if (document.activeElement !== $('.arama [name=q]')) $('.arama [name=q]').value = s.q;
      $$('[data-gorunum]').forEach((g) => {
        const secili = (g.dataset.gorunum === 'harita') === haritada();
        secili ? g.setAttribute('aria-current', 'page') : g.removeAttribute('aria-current');
      });
    }

    function yenile({ gecmis = 'pushState' } = {}) {
      durumuGoster();
      if (gecmis) history[gecmis]({ s: { ...s }, harita: haritada() }, '', adres());
      return haritada() ? haritayiCiz() : listele();
    }

    function gorunumSec(harita_) {
      if (harita_ === haritada()) return false;
      kok.classList.toggle('haritada', harita_);
      window.scrollTo(0, 0);
      return true;
    }

    document.addEventListener('click', (o) => {
      if (o.ctrlKey || o.metaKey || o.shiftKey) return;
      const kat = o.target.closest('a[data-kategori]');
      const gor = o.target.closest('a[data-gorunum]');
      if (kat) {
        o.preventDefault();
        s.kategori = kat.dataset.kategori;
        $('#kategoriler').close();
        yenile();
      } else if (gor) {
        o.preventDefault();
        if (gorunumSec(gor.dataset.gorunum === 'harita')) yenile();
        else window.scrollTo({ top: 0 });
      }
    });

    $$('[data-mesafe]').forEach((d) =>
      d.addEventListener('click', () => {
        s.mesafe = Number(d.dataset.mesafe);
        yenile({ gecmis: 'replaceState' });
        if (s.mesafe && !konum) {
          konumMesaji('Uzaklığa göre süzmek için önce konumunu belirle.');
          ac('konum');
        }
      }),
    );
    $('.arama [name=ilce]').addEventListener('change', (o) => {
      s.ilce = o.target.value;
      yenile();
    });
    let bekleme;
    $('.arama [name=q]').addEventListener('input', (o) => {
      clearTimeout(bekleme);
      bekleme = setTimeout(() => {
        s.q = o.target.value.trim();
        yenile({ gecmis: 'replaceState' });
      }, 250);
    });
    $('.arama').addEventListener('submit', (o) => {
      o.preventDefault();
      clearTimeout(bekleme);
      const kutu = $('[name=q]', o.target);
      kutu.blur();
      s.q = kutu.value.trim();
      yenile({ gecmis: 'replaceState' });
    });
    $('[data-temizle]').addEventListener('click', () => {
      Object.assign(s, { kategori: '', ilce: '', q: '', mesafe: 0 });
      yenile();
    });
    $('[data-devam] button').addEventListener('click', async (o) => {
      o.target.disabled = true;
      await listele(true);
      o.target.disabled = false;
    });
    $('[data-yenile]').addEventListener('click', () => gpsDugmesi(true));

    window.addEventListener('popstate', (o) => {
      if (!o.state?.s) return;
      Object.assign(s, o.state.s);
      gorunumSec(o.state.harita);
      yenile({ gecmis: null });
    });
    document.addEventListener('konumdegisti', () => yenile({ gecmis: null }));

    history.replaceState({ s: { ...s }, harita: haritada() }, '');
    // Sunucu listeyi konumsuz çizdi; kayıtlı konum varsa hemen mesafeli hâlini getir.
    if (konum || haritada()) yenile({ gecmis: null });
    else
      ozetYaz({
        baslik: $('#baslik').textContent,
        toplam: parseInt($('[data-ozet]').textContent, 10),
        enYakinM: null,
      });
    durumuGoster();
    acilisKonumu();
  }

  // ------------------------------------------------------------- başlangıç

  konumAdiniYaz();
  const rehber = $('[data-rehber]');
  const detay = $('.detay');
  if (rehber) rehberSayfasi(rehber);
  if (detay) detaySayfasi(detay);
})();
