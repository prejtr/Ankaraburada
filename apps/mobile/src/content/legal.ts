import type { Locale } from '@ab/i18n';

/**
 * TASLAK yasal metinler. Hukuki inceleme yapılmadı; [köşeli parantez] içindeki
 * bilgiler (şirket unvanı, adres, iletişim) şirket kurulunca doldurulacak.
 * Yayın öncesi bir avukat tarafından gözden geçirilmesi ZORUNLUDUR.
 */
export type LegalDoc = 'terms' | 'privacy';

interface Section {
  heading: string;
  body: string;
}

const tr: Record<LegalDoc, { title: string; sections: Section[] }> = {
  terms: {
    title: 'Kullanım Koşulları',
    sections: [
      {
        heading: '1. Taraflar',
        body: 'Bu koşullar, Ankara Burada uygulamasını ("Uygulama") işleten [Şirket unvanı] ile Uygulamayı kullanan kişi arasındadır.',
      },
      {
        heading: '2. Hizmet',
        body: "Uygulama Ankara'daki mekanlar ve etkinlikler hakkında bilgi sunar. Bilgiler editörlerimiz, işletmeler ve kullanıcılar tarafından sağlanır; her mekanda bilgi kaynağı ve son doğrulama tarihi gösterilir. Çalışma saatleri ve fiyatlar değişebilir; gitmeden önce teyit etmenizi öneririz.",
      },
      {
        heading: '3. Hesap',
        body: 'Hesap oluştururken doğru bilgi vermeniz ve şifrenizi gizli tutmanız gerekir. Hesabınızı istediğiniz zaman Profil > Hesabımı sil adımlarıyla kalıcı olarak silebilirsiniz.',
      },
      {
        heading: '4. Kullanıcı içerikleri',
        body: 'Yorumlarınızın doğru ve kendi deneyiminize dayalı olması gerekir. Hakaret, spam, reklam, kişisel veri veya telif hakkı ihlali içeren içerikler kaldırılabilir ve hesaplar askıya alınabilir. İşletmeler kendi mekanlarına yorum yazamaz.',
      },
      {
        heading: '5. Sponsorlu içerik',
        body: 'Ücretli tanıtımlar her zaman "Sponsorlu" etiketiyle gösterilir.',
      },
      { heading: '6. Sorumluluk', body: '[Hukuki inceleme sonrası doldurulacak.]' },
      { heading: '7. İletişim', body: '[İletişim e-postası ve adres]' },
    ],
  },
  privacy: {
    title: 'KVKK Aydınlatma Metni',
    sections: [
      {
        heading: 'Veri sorumlusu',
        body: '6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca veri sorumlusu [Şirket unvanı, adres]\'dir.',
      },
      {
        heading: 'İşlenen veriler',
        body: 'Hesap: e-posta adresi, görünen ad, şifrenin özeti (şifrenizin kendisi saklanmaz). Kullanım: favorileriniz, yorumlarınız, bildirimleriniz ve dil tercihiniz. Konum: yalnızca izin verirseniz ve yalnızca cihazınızda "yakınımdakiler" hesaplaması için kullanılır; sunucularımıza kaydedilmez.',
      },
      {
        heading: 'Amaçlar ve hukuki sebepler',
        body: 'Hesabınızın oluşturulması ve hizmetin sunulması (KVKK m.5/2-c, sözleşmenin ifası); içerik güvenliği ve kötüye kullanımın önlenmesi (m.5/2-f, meşru menfaat); yasal yükümlülükler (m.5/2-ç). Pazarlama iletileri yalnızca ayrıca açık rıza verirseniz gönderilir.',
      },
      {
        heading: 'Aktarım',
        body: "Veriler, barındırma hizmeti aldığımız sağlayıcıların Avrupa Birliği'ndeki (Frankfurt) sunucularında saklanır. Yurt dışına aktarım KVKK m.9 kapsamındadır; [aktarım dayanağı hukuki inceleme sonrası belirtilecek].",
      },
      {
        heading: 'Saklama süresi',
        body: 'Hesabınızı sildiğinizde hesap bilgileriniz, favorileriniz ve yorumlarınız kalıcı olarak silinir. Yasal saklama yükümlülükleri saklıdır.',
      },
      {
        heading: 'Haklarınız',
        body: 'KVKK m.11 kapsamında verilerinize erişme, düzeltme, silme ve itiraz haklarına sahipsiniz. Başvurular için: [iletişim e-postası].',
      },
    ],
  },
};

const en: typeof tr = {
  terms: {
    title: 'Terms of Use',
    sections: [
      {
        heading: '1. Parties',
        body: 'These terms are between [Company name], which operates the Ankara Burada app ("App"), and the person using the App.',
      },
      {
        heading: '2. Service',
        body: 'The App provides information about places and events in Ankara. Information comes from our editors, businesses and users; each place shows its source and last verification date. Opening hours and prices may change; please confirm before you go.',
      },
      {
        heading: '3. Account',
        body: 'You must provide accurate information and keep your password secret. You can permanently delete your account at any time via Profile > Delete my account.',
      },
      {
        heading: '4. User content',
        body: 'Reviews must be accurate and based on your own experience. Content containing insults, spam, advertising, personal data or copyright infringement may be removed and accounts may be suspended. Businesses cannot review their own places.',
      },
      { heading: '5. Sponsored content', body: 'Paid promotions are always labelled "Sponsored".' },
      { heading: '6. Liability', body: '[To be completed after legal review.]' },
      { heading: '7. Contact', body: '[Contact email and address]' },
    ],
  },
  privacy: {
    title: 'Privacy Notice (KVKK)',
    sections: [
      {
        heading: 'Data controller',
        body: 'Under Turkish Personal Data Protection Law No. 6698 ("KVKK") the data controller is [Company name, address].',
      },
      {
        heading: 'Data we process',
        body: 'Account: email address, display name, password hash (your password itself is not stored). Usage: your favourites, reviews, notifications and language preference. Location: only if you allow it, and only on your device to compute "nearby"; it is not stored on our servers.',
      },
      {
        heading: 'Purposes and legal bases',
        body: 'Creating your account and providing the service (KVKK art. 5/2-c, performance of contract); content safety and abuse prevention (art. 5/2-f, legitimate interest); legal obligations (art. 5/2-ç). Marketing messages are sent only with your separate explicit consent.',
      },
      {
        heading: 'Transfers',
        body: "Data is stored on our hosting providers' servers in the European Union (Frankfurt). Transfers abroad fall under KVKK art. 9; [the transfer basis will be stated after legal review].",
      },
      {
        heading: 'Retention',
        body: 'When you delete your account, your account data, favourites and reviews are permanently deleted, subject to statutory retention obligations.',
      },
      {
        heading: 'Your rights',
        body: 'Under KVKK art. 11 you have the right to access, rectify, erase and object. Requests: [contact email].',
      },
    ],
  },
};

export function getLegalDoc(doc: LegalDoc, locale: Locale) {
  return (locale === 'en' ? en : tr)[doc];
}
