/**
 * Ankara Burada yasal metinleri (mobil uygulama ve herkese açık web sitesi ortak kullanır).
 *
 * TASLAKTIR: hukuki inceleme yapılmadı. Yayın öncesi bir avukat / mali müşavir tarafından
 * gözden geçirilmesi gerekir. [Köşeli parantez] içindeki bilgiler yalnızca `OPERATOR`
 * nesnesinden doldurulur; metinlerin içine elle yazılmaz.
 *
 * Metinler koddaki gerçek davranışla uyumlu tutulmalıdır (docs/PRIVACY-DATA.md):
 * - Konum: yalnızca izin verilirse; "yakınımdakiler" sıralaması için arama isteğiyle sunucuya
 *   gönderilir, kaydedilmez ve günlüklenmez.
 * - Ölçüm: cihazda rastgele üretilen kimlik; sunucu yalnızca tuzlu karmasını saklar, hesapla
 *   eşleştirilmez; ham olaylar 90 gün sonra silinir. IP adresi yalnızca kötüye kullanımı
 *   sınırlamak için günlük tuzla karma alınarak en çok 1 saat tutulur.
 */

export type LegalLocale = 'tr' | 'en';
export type LegalDocKey = 'terms' | 'privacy' | 'deletion';

export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocument {
  title: string;
  summary: string;
  sections: LegalSection[];
}

/** Yayıncı bilgileri. Uygulama şahıs adına yayımlanır. */
export const OPERATOR = {
  name: '[Ad Soyad]',
  email: '[destek e-postası]',
  address: '[Yazışma adresi]',
  /** Metinlerin son güncellenme tarihi (YYYY-AA-GG) */
  updatedAt: '2026-12-06',
  /** Hukuki inceleme yapılınca false yapılır; taslak uyarısı kalkar. */
  isDraft: true,
} as const;

const o = OPERATOR;

const tr: Record<LegalDocKey, LegalDocument> = {
  terms: {
    title: 'Kullanım Koşulları',
    summary: 'Ankara Burada uygulamasını ve web panellerini kullanma koşulları.',
    sections: [
      {
        heading: '1. Taraflar',
        body: `Bu koşullar, Ankara Burada mobil uygulamasını ve web panellerini ("Hizmet") yayımlayan ${o.name} ("biz") ile Hizmeti kullanan kişi ("siz") arasındadır. Hizmeti kullanarak bu koşulları kabul etmiş olursunuz.`,
      },
      {
        heading: '2. Hizmetin kapsamı',
        body: 'Hizmet, Ankara\'daki mekanlar ve etkinlikler hakkında bilgi sunar. Bilgiler editörlerimiz, işletmeler ve kullanıcılar tarafından sağlanır; her mekanda bilgi kaynağı ve son doğrulama tarihi gösterilir. Çalışma saatleri, fiyatlar ve etkinlik bilgileri değişebilir; gitmeden önce teyit etmenizi öneririz. Deneme amaçlı içerikler "Demo" etiketiyle gösterilir.',
      },
      {
        heading: '3. Hesap',
        body: 'Bazı özellikler (favoriler, yorum yazma, işletme paneli) için hesap gerekir. Doğru bilgi vermeniz ve şifrenizi gizli tutmanız gerekir. Hesabınızı istediğiniz zaman uygulamada Profil > Hesabımı sil adımıyla kalıcı olarak silebilirsiniz.',
      },
      {
        heading: '4. Kullanıcı içerikleri',
        body: 'Yorumlarınız ve bildirimleriniz doğru ve kendi deneyiminize dayalı olmalıdır. Hakaret, nefret söylemi, spam, reklam, başkasına ait kişisel veri veya telif hakkı ihlali içeren içerikler kaldırılabilir; tekrarlayan ihlallerde hesap askıya alınabilir. İşletme sahipleri kendi mekanlarına yorum yazamaz. Paylaştığınız içeriği Hizmet içinde gösterme hakkını bize vermiş olursunuz; içeriğinizi istediğiniz zaman silebilirsiniz.',
      },
      {
        heading: '5. İşletme hesapları',
        body: 'İşletme sahipliği talepleri belge ve telefonla doğrulanır. İşletme bilgilerinde yapılan bazı değişiklikler (ad, adres, konum, kategori, açıklama) yayımlanmadan önce incelenir. Ücretli paketler ve reklamlar ayrı bir sözleşme / sipariş formu ile sunulur; ödeme şekli ve faturalama o belgede yer alır.',
      },
      {
        heading: '6. Sponsorlu içerik',
        body: 'Ücretli tanıtımlar her zaman "Sponsorlu" veya "Reklam" etiketiyle gösterilir. Kullanıcı yorumları ve puanları ücret karşılığında değiştirilmez.',
      },
      {
        heading: '7. Sorumluluk',
        body: 'Bilgilerin doğru ve güncel olması için makul çabayı gösteririz; ancak üçüncü kişilerce sağlanan bilgilerin eksiksizliğini garanti edemeyiz. Mekanlarda ve etkinliklerde yaşanan durumlardan ilgili işletme veya düzenleyici sorumludur. [Sorumluluk sınırları hukuki inceleme sonrası netleştirilecek.]',
      },
      {
        heading: '8. Değişiklikler',
        body: 'Bu koşulları güncelleyebiliriz. Önemli değişiklikleri uygulama içinden duyururuz. Güncel metin her zaman bu sayfadadır.',
      },
      {
        heading: '9. Uygulanacak hukuk ve iletişim',
        body: `Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Sorularınız için: ${o.email} · ${o.address}`,
      },
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası ve KVKK Aydınlatma Metni',
    summary: 'Hangi kişisel verileri neden işlediğimiz, ne kadar sakladığımız ve haklarınız.',
    sections: [
      {
        heading: 'Veri sorumlusu',
        body: `6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca veri sorumlusu ${o.name}'dır (${o.address}). İletişim: ${o.email}`,
      },
      {
        heading: 'Hesap verileri',
        body: 'Hesap açarsanız e-posta adresiniz, görünen adınız ve şifrenizin özeti (şifrenin kendisi saklanmaz) işlenir. Google veya Apple ile giriş yaparsanız bu sağlayıcıların bize ilettiği e-posta adresi ve ad bilgisi kullanılır.',
      },
      {
        heading: 'Kullanım verileri',
        body: 'Favorileriniz, yorumlarınız, verdiğiniz puanlar, bilgi hatası ve yorum bildirimleriniz, engellediğiniz kullanıcılar, dil tercihiniz ve kullanım koşullarını kabul ettiğiniz tarih hesabınızla birlikte saklanır.',
      },
      {
        heading: 'Konum',
        body: 'Konum izni isteğe bağlıdır ve yalnızca uygulamayı kullanırken alınır. İzin verirseniz konumunuz, size yakın mekanları sıralamak ve uzaklıkları hesaplamak için arama isteğiyle birlikte sunucuya gönderilir; kaydedilmez, günlüklenmez ve hesabınızla ilişkilendirilmez. Arka planda konum alınmaz.',
      },
      {
        heading: 'Anonim ölçüm',
        body: 'Mekan sayfası görüntüleme, yol tarifi/arama/web sitesi tıklamaları ile reklam ve sponsorlu içerik gösterim/tıklamalarını saymak için cihazınızda rastgele bir kimlik üretilir. Reklam kimliği (IDFA/AAID) kullanılmaz ve uygulamalar arası takip yapılmaz. Sunucu bu kimliğin yalnızca tuzlu karmasını saklar, hesabınızla eşleştirmez. Ham olaylar 90 gün sonra silinir; yalnızca günlük toplam sayılar kalır. Kötüye kullanımı sınırlamak için IP adresinizin günlük tuzla alınmış karması en çok 1 saat tutulur.',
      },
      {
        heading: 'İşletme hesapları',
        body: 'İşletme sahipliği başvurusunda ad-soyad, telefon, işletmedeki görev ve sahipliği gösteren belge işlenir. Belgeler yalnızca doğrulama için yetkili ekip tarafından görüntülenir ve başvuru sonuçlandıktan sonra [saklama süresi hukuki inceleme sonrası belirtilecek] süreyle saklanır. Fatura gerektiren işlemlerde fatura bilgileri yasal süre boyunca saklanır.',
      },
      {
        heading: 'Amaçlar ve hukuki sebepler',
        body: 'Hesabınızın oluşturulması ve hizmetin sunulması (KVKK m.5/2-c, sözleşmenin kurulması ve ifası); içerik güvenliği, kötüye kullanımın önlenmesi ve hizmetin iyileştirilmesi için anonim ölçüm (m.5/2-f, meşru menfaat); vergi ve ticaret mevzuatından doğan yükümlülükler (m.5/2-ç). Pazarlama iletisi gönderilmez; ileride gönderilirse ayrıca açık rızanız alınır.',
      },
      {
        heading: 'Hizmet sağlayıcılar ve yurt dışına aktarım',
        body: "Veriler Supabase'in Avrupa Birliği (Frankfurt) bölgesindeki sunucularında saklanır. Uygulama güncellemeleri Expo (EAS Update), web panelleri Vercel üzerinden sunulur; bu sağlayıcılar teknik olarak IP adresi ve cihaz bilgisi işleyebilir. Haritalar Apple Haritalar (iOS) ve Google Haritalar (Android) ile gösterilir. Yurt dışına aktarım KVKK m.9 kapsamındadır; [aktarım dayanağı (standart sözleşme vb.) hukuki inceleme sonrası belirtilecek].",
      },
      {
        heading: 'Saklama süreleri',
        body: 'Hesap verileri hesabınız açık kaldığı sürece saklanır. Hesabınızı sildiğinizde hesap bilgileriniz, favorileriniz, yorumlarınız ve oturumlarınız kalıcı olarak silinir; yasal saklama yükümlülüğü olan kayıtlar (ör. fatura) saklıdır. Anonim ölçüm olayları 90 gün sonra silinir.',
      },
      {
        heading: 'Çocuklar',
        body: 'Hizmet 13 yaşından küçük çocuklara yönelik değildir ve bilerek bu yaştaki çocuklardan veri toplamayız.',
      },
      {
        heading: 'Haklarınız',
        body: `KVKK m.11 kapsamında verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltme, silme, itiraz ve zararın giderilmesini isteme haklarına sahipsiniz. Başvurularınızı ${o.email} adresine iletebilirsiniz; en geç 30 gün içinde yanıtlarız. Kişisel Verileri Koruma Kurulu'na şikâyet hakkınız saklıdır.`,
      },
    ],
  },
  deletion: {
    title: 'Hesap ve Veri Silme',
    summary: 'Ankara Burada hesabınızı ve verilerinizi nasıl silebileceğiniz.',
    sections: [
      {
        heading: 'Uygulamadan silme',
        body: 'Ankara Burada uygulamasında Profil > Hesabımı sil adımını izleyin ve onaylayın. Hesabınız, favorileriniz, yorumlarınız ve oturumlarınız hemen ve kalıcı olarak silinir. Bu işlem geri alınamaz.',
      },
      {
        heading: 'Uygulamaya erişemiyorsanız',
        body: `Hesabınızda kayıtlı e-posta adresinden ${o.email} adresine "Hesap silme talebi" konulu bir e-posta gönderin. Kimliğinizi doğruladıktan sonra hesabınızı en geç 30 gün içinde sileriz ve size bilgi veririz.`,
      },
      {
        heading: 'Silinen ve saklanan veriler',
        body: 'Silinir: e-posta adresi, görünen ad, şifre özeti, favoriler, yorumlar ve puanlar, bildirimler, engel listesi, oturumlar. Saklanabilir: yasal zorunluluk gereği fatura kayıtları; hesapla ilişkilendirilmemiş anonim ölçüm olayları (90 gün sonra kendiliğinden silinir).',
      },
      {
        heading: 'Hesabı silmeden veri silme',
        body: 'Tek tek yorumlarınızı ve favorilerinizi uygulamadan istediğiniz zaman kaldırabilirsiniz. Diğer veriler için e-posta ile talepte bulunabilirsiniz.',
      },
    ],
  },
};

const en: Record<LegalDocKey, LegalDocument> = {
  terms: {
    title: 'Terms of Use',
    summary: 'Terms for using the Ankara Burada app and web panels.',
    sections: [
      {
        heading: '1. Parties',
        body: `These terms are between ${o.name} ("we"), who publishes the Ankara Burada mobile app and web panels (the "Service"), and the person using the Service ("you"). By using the Service you accept these terms.`,
      },
      {
        heading: '2. The Service',
        body: 'The Service provides information about places and events in Ankara. Information comes from our editors, businesses and users; each place shows its source and last verification date. Opening hours, prices and event details may change; please confirm before you go. Sample content is labelled "Demo".',
      },
      {
        heading: '3. Account',
        body: 'Some features (favourites, reviews, the business panel) require an account. You must provide accurate information and keep your password secret. You can permanently delete your account at any time in the app via Profile > Delete my account.',
      },
      {
        heading: '4. User content',
        body: "Reviews and reports must be accurate and based on your own experience. Content containing insults, hate speech, spam, advertising, other people's personal data or copyright infringement may be removed; repeated violations may lead to suspension. Business owners cannot review their own places. You grant us the right to display your content within the Service; you can delete it at any time.",
      },
      {
        heading: '5. Business accounts',
        body: 'Ownership claims are verified by document and phone. Some changes to business details (name, address, location, category, description) are reviewed before publication. Paid plans and advertising are offered under a separate agreement / order form, which sets out payment and invoicing.',
      },
      {
        heading: '6. Sponsored content',
        body: 'Paid promotions are always labelled "Sponsored" or "Ad". User reviews and ratings are never changed for payment.',
      },
      {
        heading: '7. Liability',
        body: 'We make reasonable efforts to keep information accurate and up to date, but cannot guarantee the completeness of information provided by third parties. The relevant business or organiser is responsible for what happens at places and events. [Liability limits to be finalised after legal review.]',
      },
      {
        heading: '8. Changes',
        body: 'We may update these terms. We announce significant changes in the app. The current version is always on this page.',
      },
      {
        heading: '9. Governing law and contact',
        body: `These terms are governed by the laws of the Republic of Türkiye. Questions: ${o.email} · ${o.address}`,
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy and KVKK Notice',
    summary: 'What personal data we process and why, how long we keep it, and your rights.',
    sections: [
      {
        heading: 'Data controller',
        body: `Under Turkish Personal Data Protection Law No. 6698 ("KVKK") the data controller is ${o.name} (${o.address}). Contact: ${o.email}`,
      },
      {
        heading: 'Account data',
        body: 'If you create an account we process your email address, display name and a hash of your password (the password itself is never stored). If you sign in with Google or Apple, we use the email address and name these providers share with us.',
      },
      {
        heading: 'Usage data',
        body: 'Your favourites, reviews, ratings, information-error and review reports, the users you have blocked, language preference and the date you accepted the terms are stored with your account.',
      },
      {
        heading: 'Location',
        body: 'Location permission is optional and only used while you use the app. If you allow it, your location is sent to our server with search requests to sort nearby places and calculate distances; it is not stored, not logged and not linked to your account. Location is never collected in the background.',
      },
      {
        heading: 'Anonymous measurement',
        body: 'To count place page views, direction/call/website taps and ad or sponsored-content impressions and clicks, a random identifier is generated on your device. No advertising identifier (IDFA/AAID) is used and there is no cross-app tracking. Our server stores only a salted hash of this identifier and does not link it to your account. Raw events are deleted after 90 days; only daily totals remain. To limit abuse, a daily salted hash of your IP address is kept for at most 1 hour.',
      },
      {
        heading: 'Business accounts',
        body: 'For ownership claims we process your name, phone number, role at the business and a document proving ownership. Documents are viewed only by the authorised team for verification and kept for [retention period to be stated after legal review] after the claim is decided. Invoicing details are kept for the statutory period.',
      },
      {
        heading: 'Purposes and legal bases',
        body: 'Creating your account and providing the service (KVKK art. 5/2-c, performance of contract); content safety, abuse prevention and service improvement through anonymous measurement (art. 5/2-f, legitimate interest); tax and commercial law obligations (art. 5/2-ç). We do not send marketing messages; if we ever do, we will ask for your separate explicit consent.',
      },
      {
        heading: 'Service providers and transfers abroad',
        body: 'Data is stored on Supabase servers in the European Union (Frankfurt). App updates are delivered via Expo (EAS Update) and the web panels via Vercel; these providers may technically process IP addresses and device information. Maps are shown with Apple Maps (iOS) and Google Maps (Android). Transfers abroad fall under KVKK art. 9; [the transfer basis (e.g. standard contract) will be stated after legal review].',
      },
      {
        heading: 'Retention',
        body: 'Account data is kept while your account is open. When you delete your account, your account details, favourites, reviews and sessions are permanently deleted; records subject to statutory retention (e.g. invoices) are kept. Anonymous measurement events are deleted after 90 days.',
      },
      {
        heading: 'Children',
        body: 'The Service is not directed to children under 13 and we do not knowingly collect data from them.',
      },
      {
        heading: 'Your rights',
        body: `Under KVKK art. 11 you may ask whether your data is processed, request information, rectification, erasure, object, and claim compensation for damages. Send requests to ${o.email}; we respond within 30 days. You may also complain to the Turkish Personal Data Protection Authority.`,
      },
    ],
  },
  deletion: {
    title: 'Account and Data Deletion',
    summary: 'How to delete your Ankara Burada account and data.',
    sections: [
      {
        heading: 'Delete in the app',
        body: 'In the Ankara Burada app go to Profile > Delete my account and confirm. Your account, favourites, reviews and sessions are deleted immediately and permanently. This cannot be undone.',
      },
      {
        heading: "If you can't access the app",
        body: `Email ${o.email} from the address registered to your account with the subject "Account deletion request". After verifying your identity we delete your account within 30 days and let you know.`,
      },
      {
        heading: 'What is deleted and what is kept',
        body: 'Deleted: email address, display name, password hash, favourites, reviews and ratings, reports, block list, sessions. May be kept: invoice records required by law; anonymous measurement events not linked to your account (automatically deleted after 90 days).',
      },
      {
        heading: 'Deleting data without deleting the account',
        body: 'You can remove individual reviews and favourites in the app at any time. For other data, send a request by email.',
      },
    ],
  },
};

const DOCS: Record<LegalLocale, Record<LegalDocKey, LegalDocument>> = { tr, en };

export const LEGAL_DOC_KEYS: readonly LegalDocKey[] = ['terms', 'privacy', 'deletion'];

export function isLegalDocKey(value: unknown): value is LegalDocKey {
  return typeof value === 'string' && (LEGAL_DOC_KEYS as readonly string[]).includes(value);
}

export function getLegalDoc(doc: LegalDocKey, locale: LegalLocale): LegalDocument {
  return DOCS[locale === 'en' ? 'en' : 'tr'][doc];
}

/** Metinlerde hâlâ doldurulmamış [yer tutucu] var mı? (yayın öncesi kontrol) */
export function findPlaceholders(): string[] {
  const found = new Set<string>();
  for (const locale of Object.values(DOCS)) {
    for (const doc of Object.values(locale)) {
      for (const s of doc.sections) {
        for (const m of s.body.matchAll(/\[[^\]]+\]/g)) found.add(m[0]);
      }
    }
  }
  return [...found];
}
