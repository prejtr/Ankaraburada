import type { LegalDocKey, LegalLocale } from '@ab/legal';

export type PageKey = 'home' | LegalDocKey | 'support';

/** Sayfa adresleri. Mağaza kayıtlarında bu adresler kullanılır; değiştirmeyin. */
export const PATHS: Record<LegalLocale, Record<PageKey, string>> = {
  tr: {
    home: '/',
    privacy: '/gizlilik/',
    terms: '/kosullar/',
    deletion: '/hesap-silme/',
    support: '/destek/',
  },
  en: {
    home: '/en/',
    privacy: '/en/privacy/',
    terms: '/en/terms/',
    deletion: '/en/account-deletion/',
    support: '/en/support/',
  },
};

export function otherLocale(locale: LegalLocale): LegalLocale {
  return locale === 'tr' ? 'en' : 'tr';
}

export const UI: Record<
  LegalLocale,
  {
    nav: Record<Exclude<PageKey, 'home'>, string>;
    switchTo: string;
    draft: string;
    updated: string;
    tagline: string;
    heroTitle: string;
    heroBody: string;
    soon: string;
    features: { title: string; body: string }[];
    business: { title: string; body: string };
    supportTitle: string;
    supportIntro: string;
    supportItems: { q: string; a: string }[];
    contact: string;
    rights: string;
  }
> = {
  tr: {
    nav: {
      privacy: 'Gizlilik',
      terms: 'Kullanım koşulları',
      deletion: 'Hesap silme',
      support: 'Destek',
    },
    switchTo: 'English',
    draft: 'TASLAK — Bu metin hukuki inceleme bekliyor ve yayın öncesi güncellenecektir.',
    updated: 'Son güncelleme',
    tagline: "Ankara'nın gezi ve etkinlik rehberi",
    heroTitle: "Ankara'da bugün nereye gidiyoruz?",
    heroBody:
      'Müzeler, parklar, tarihi yerler, kafeler, kamp ve piknik alanları ile şehirdeki etkinlikler tek uygulamada. Şu an açık olanları, ücretsiz yerleri ve çocuklarla gidilecek mekanları kolayca bulun.',
    soon: "App Store ve Google Play'de yakında",
    features: [
      {
        title: 'Güncel bilgi',
        body: 'Her mekanda çalışma saatleri, bilgi kaynağı ve son doğrulama tarihi.',
      },
      {
        title: 'Yakınındakiler',
        body: 'İzin verirseniz size en yakın yerler; konumunuz kaydedilmez.',
      },
      { title: 'Etkinlikler', body: 'Konserler, sergiler ve hafta sonu planları tek takvimde.' },
      { title: 'Şeffaf tanıtım', body: 'Ücretli tanıtımlar her zaman "Sponsorlu" etiketli.' },
    ],
    business: {
      title: 'İşletme sahibi misiniz?',
      body: 'Mekanınızı sahiplenin, bilgilerinizi güncelleyin ve ziyaretçi istatistiklerinizi görün. İşletme panelinde ücretsiz hesap açarak başvurabilir veya bize yazabilirsiniz.',
    },
    supportTitle: 'Destek',
    supportIntro: 'Sık sorulan sorular ve bize ulaşma yolları.',
    supportItems: [
      {
        q: 'Bir mekanın bilgisi yanlış, ne yapmalıyım?',
        a: 'Mekan sayfasındaki "Bilgi hatalı mı?" bağlantısıyla bize bildirin. Editörlerimiz kontrol edip düzeltir.',
      },
      {
        q: 'Hesabımı nasıl silerim?',
        a: 'Uygulamada Profil > Hesabımı sil adımını izleyin. Ayrıntılar Hesap silme sayfasında.',
      },
      {
        q: 'Şifremi unuttum.',
        a: 'Giriş ekranındaki "Şifremi unuttum" bağlantısıyla e-posta adresinize sıfırlama bağlantısı gönderilir.',
      },
      {
        q: 'Uygunsuz bir yorum gördüm.',
        a: 'Mekanın adını ve yorumu yazanın görünen adını destek e-postamıza gönderin. Bildirimler moderasyon ekibimizce incelenir.',
      },
      {
        q: 'Mekanımı nasıl ekletirim veya sahiplenirim?',
        a: 'Mekanınız listedeyse işletme panelinde ücretsiz hesap açıp sahiplik başvurusu yapın; başvurular belge ve telefonla doğrulanır. Listede olmayan bir mekanı eklemek için bize e-posta gönderin.',
      },
    ],
    contact: 'Bize ulaşın',
    rights: 'Tüm hakları saklıdır.',
  },
  en: {
    nav: {
      privacy: 'Privacy',
      terms: 'Terms of use',
      deletion: 'Account deletion',
      support: 'Support',
    },
    switchTo: 'Türkçe',
    draft: 'DRAFT — This text is awaiting legal review and will be updated before launch.',
    updated: 'Last updated',
    tagline: 'Your guide to places and events in Ankara',
    heroTitle: 'Where are we heading in Ankara today?',
    heroBody:
      "Museums, parks, historic sites, cafés, camping and picnic areas plus the city's events in one app. Easily find what's open now, free places and family-friendly spots.",
    soon: 'Coming soon to the App Store and Google Play',
    features: [
      {
        title: 'Up-to-date info',
        body: 'Opening hours, information source and last verification date for every place.',
      },
      {
        title: 'Nearby',
        body: 'If you allow it, the closest places to you; your location is not stored.',
      },
      { title: 'Events', body: 'Concerts, exhibitions and weekend plans in one calendar.' },
      { title: 'Honest promotion', body: 'Paid promotions are always labelled "Sponsored".' },
    ],
    business: {
      title: 'Own a business?',
      body: 'Claim your place, keep its details up to date and see visitor statistics. Open a free account in the business panel to apply, or write to us.',
    },
    supportTitle: 'Support',
    supportIntro: 'Frequently asked questions and how to reach us.',
    supportItems: [
      {
        q: 'Information about a place is wrong. What should I do?',
        a: 'Use the "Information wrong?" link on the place page. Our editors will check and fix it.',
      },
      {
        q: 'How do I delete my account?',
        a: 'In the app go to Profile > Delete my account. See the Account deletion page for details.',
      },
      {
        q: 'I forgot my password.',
        a: 'Use "Forgot password" on the sign-in screen to receive a reset link by email.',
      },
      {
        q: 'I saw an inappropriate review.',
        a: "Email our support address with the place name and the reviewer's display name. Reports are reviewed by our moderation team.",
      },
      {
        q: 'How do I add or claim my place?',
        a: 'If your place is listed, open a free account in the business panel and submit an ownership claim; claims are verified by document and phone. To add a place that is not listed, email us.',
      },
    ],
    contact: 'Contact us',
    rights: 'All rights reserved.',
  },
};
