/* Ankara Burada — yönetim paneli */
(() => {
  'use strict';

  const $ = (s, k = document) => k.querySelector(s);
  document.documentElement.classList.add('betikli');

  // Liste süzgeci: seçim değişince kendiliğinden uygula.
  const suzgec = $('[data-kendiliginden]');
  suzgec?.addEventListener('change', () => suzgec.requestSubmit());

  // Silme onayı
  const silPenceresi = $('#sil');
  document.addEventListener('click', (o) => {
    const sil = o.target.closest('[data-sil]');
    if (sil) {
      $('form', silPenceresi).action = sil.dataset.sil;
      $('[data-sil-ad]').textContent = sil.dataset.ad;
      silPenceresi.showModal();
    } else if (o.target.closest('[data-kapat]')) o.target.closest('dialog').close();
  });

  const form = $('.mekan-formu');
  if (!form) return;

  // Kaydedilmemiş değişiklik uyarısı
  let degisti = false;
  form.addEventListener('input', () => (degisti = true));
  form.addEventListener('submit', () => {
    degisti = false;
    form.querySelector('.kaydet-cubugu .dugme:not(.ikincil)').disabled = true;
  });
  silPenceresi.addEventListener('submit', () => (degisti = false));
  window.addEventListener('beforeunload', (o) => degisti && o.preventDefault());
  window.addEventListener('pageshow', () => {
    form.querySelector('.kaydet-cubugu .dugme:not(.ikincil)').disabled = false;
  });

  // ------------------------------------------------------- harita ve koordinat

  const enlem = form.elements.lat;
  const boylam = form.elements.lng;
  const oku = () => {
    const [a, b] = [enlem, boylam].map((n) => parseFloat(n.value.replace(',', '.')));
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180
      ? [a, b]
      : null;
  };

  let harita;
  let igne;
  function igneKoy(nokta, odakla = true) {
    if (!harita) return;
    if (igne) igne.setLatLng(nokta);
    else {
      igne = L.marker(nokta, {
        draggable: true,
        icon: L.icon({ iconUrl: $('.marka img').src, iconSize: [48, 48], iconAnchor: [24, 45] }),
      }).addTo(harita);
      igne.on('dragend', () => yaz(igne.getLatLng()));
    }
    if (odakla) harita.setView(nokta, Math.max(harita.getZoom(), 15));
  }
  function yaz({ lat, lng }) {
    enlem.value = lat.toFixed(6);
    boylam.value = lng.toFixed(6);
    degisti = true;
  }

  if (window.L) {
    const ilk = oku();
    harita = L.map($('[data-form-harita]')).setView(ilk || [39.9208, 32.8541], ilk ? 15 : 10);
    harita.attributionControl.setPrefix(false);
    L.tileLayer(document.body.dataset.karo, {
      maxZoom: 19,
      attribution: document.body.dataset.kaynak,
    }).addTo(harita);
    if (ilk) igneKoy(ilk, false);
    harita.on('click', (o) => {
      yaz(o.latlng);
      igneKoy(o.latlng, false);
    });
  }

  // "39.925, 32.836" yapıştırılınca iki kutuya böl.
  enlem.addEventListener('paste', (o) => {
    const e = o.clipboardData.getData('text').match(/(-?\d{1,3}\.\d+)[,;\s]+(-?\d{1,3}\.\d+)/);
    if (!e) return;
    o.preventDefault();
    yaz({ lat: Number(e[1]), lng: Number(e[2]) });
    igneKoy(oku());
  });
  for (const kutu of [enlem, boylam])
    kutu.addEventListener('change', () => {
      const n = oku();
      if (n) igneKoy(n);
    });

  // Adresi OpenStreetMap'te ara (yalnızca düğmeye basınca, tek istek)
  const bul = $('[data-adres-bul]');
  bul.addEventListener('click', async () => {
    const sonuc = $('[data-adres-sonuc]');
    const ilce = form.elements.district_id;
    const parcalar = [
      form.elements.address.value.trim() || form.elements.name.value.trim(),
      ilce.value ? ilce.selectedOptions[0].textContent.trim() : '',
      'Ankara',
    ].filter(Boolean);
    if (
      parcalar.length < 2 ||
      !(form.elements.address.value.trim() || form.elements.name.value.trim())
    ) {
      sonuc.textContent = 'Önce adresi ya da mekân adını yazın.';
      return;
    }
    bul.disabled = true;
    sonuc.textContent = 'Aranıyor…';
    try {
      const p = new URLSearchParams({
        q: parcalar.join(', '),
        format: 'json',
        limit: '1',
        countrycodes: 'tr',
        viewbox: '30.7,40.9,34.2,38.6',
        bounded: '1',
        'accept-language': 'tr',
      });
      const yanit = await fetch(`https://nominatim.openstreetmap.org/search?${p}`);
      if (!yanit.ok) throw new Error(yanit.status);
      const [ilk] = await yanit.json();
      if (ilk) {
        yaz({ lat: Number(ilk.lat), lng: Number(ilk.lon) });
        igneKoy(oku());
        sonuc.textContent = `Bulundu: ${ilk.display_name}. İğnenin yerini kontrol edin.`;
      } else sonuc.textContent = 'Adres bulunamadı. Konumu haritaya dokunarak işaretleyin.';
    } catch {
      sonuc.textContent = 'Adres araması şu an çalışmıyor. Konumu haritaya dokunarak işaretleyin.';
    }
    bul.disabled = false;
  });

  // ------------------------------------------------------------------ fotoğraf

  // Telefon fotoğrafları sunucu yükleme sınırını aşmasın diye tarayıcıda küçültülür.
  const EN_UZUN = 2000;
  const dosya = form.elements.foto;
  dosya.addEventListener('change', async () => {
    let f = dosya.files[0];
    if (!f) return;
    try {
      const resim = await createImageBitmap(f, { imageOrientation: 'from-image' });
      const oran = EN_UZUN / Math.max(resim.width, resim.height);
      if (oran < 1 || f.size > 1.5e6) {
        const t = document.createElement('canvas');
        t.width = Math.round(resim.width * Math.min(1, oran));
        t.height = Math.round(resim.height * Math.min(1, oran));
        const c = t.getContext('2d');
        c.fillStyle = '#fff';
        c.fillRect(0, 0, t.width, t.height);
        c.drawImage(resim, 0, 0, t.width, t.height);
        const blob = await new Promise((r) => t.toBlob(r, 'image/jpeg', 0.88));
        f = new File([blob], 'foto.jpg', { type: 'image/jpeg' });
        const aktar = new DataTransfer();
        aktar.items.add(f);
        dosya.files = aktar.files;
      }
    } catch {
      return; // açılamayan dosyayı sunucu açıklamasıyla geri çevirir
    }
    const g = new Image();
    g.alt = 'Seçilen fotoğraf';
    g.src = URL.createObjectURL(f);
    $('[data-foto-onizleme]').replaceChildren(g);
  });
})();
