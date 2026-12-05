import { CalendarRange, Palette, Printer, Sparkles, ShieldCheck, Gift, ServerOff, Lock } from 'lucide-react';

const FEATURES = [
  {
    icon: Printer,
    title: 'Kâğıtta güzel',
    text: 'Her sayfa kâğıdı baştan sona doldurur; boşluk bırakmaz, küçük yazıyı büyütür. PDF gerçek vektördür: yazılar seçilebilir, yazıcıda keskin çıkar.'
  },
  {
    icon: CalendarRange,
    title: 'İstediğiniz zaman aralığı',
    text: 'Bir günden 50 yıla kadar. Aralığa göre doğru düzen seçilir: gün sayfası, saatli hafta, takvim, duvar planı, yıl tablosu, zaman çizelgesi, alışkanlık takibi.'
  },
  {
    icon: Sparkles,
    title: 'Tek satırla ekleme',
    text: '“Her salı 07:30 koşu #spor” ya da “3-9 ağustos tatil” yazın; tarih, saat, tekrar ve kategori kendiliğinden yerleşir.'
  },
  {
    icon: Palette,
    title: 'Yedi şablon, tam denetim',
    text: 'Renk, yazı tipi, çizgi ve zemin deseni; A3, A4, A5, Letter; ciltleme payı, çift taraflı baskı ve A4’e iki A5 (kesim işaretli).'
  },
  {
    icon: ShieldCheck,
    title: 'Gizlilik öncelikli',
    text: 'Hesap yok, sunucu yok, takip yok. Planınız, PDF’iniz ve görselleriniz yalnızca cihazınızda hazırlanır.'
  }
];

const FAQ = [
  {
    q: 'Planlarken ücretsiz mi?',
    a: 'Evet, tamamen ücretsizdir. Üyelik, abonelik ya da gizli bir ücret yoktur.'
  },
  {
    q: 'Girdiğim bilgiler saklanıyor mu?',
    a: 'Sunucularımızda hiçbir şey saklanmaz; veri toplamayız. İsterseniz planınız yalnızca kendi tarayıcınızda otomatik kaydedilir (Baskı sekmesinden kapatabilirsiniz). Önemli planlar için JSON yedeği indirmenizi öneririz.'
  },
  {
    q: 'Yazıcıdan çıktı alırken nelere dikkat etmeliyim?',
    a: 'En güvenilir yol PDF’i indirip PDF okuyucudan yazdırmaktır. Yazdırma penceresinde ölçeği “Gerçek boyut / %100”, kenar boşluklarını “Yok” seçin; sayfa kâğıdın tamamını kendisi düzenler. Önizlemenin üstündeki “Baskıya hazır” satırı, yazı çok küçük kaldığında ya da bir öğe sığmadığında sizi uyarır.'
  },
  {
    q: 'Çok görev eklersem sığmazsa ne olur?',
    a: 'Sığmayan öğeler sessizce kaybolmaz: önizlemede hangi öğelerin sığmadığı yazılır ve tek tıkla “Ayrıntılı liste” sayfası eklenebilir, daha sık sayfa bölünebilir ya da kâğıt A3’e çıkarılabilir.'
  },
  {
    q: 'Dinî bayramlar ve resmî tatiller gösteriliyor mu?',
    a: 'Evet. Sabit tarihli resmî tatiller her yıl gösterilir. Dinî bayramların tarihleri yalnızca 2026–2030 için kayıtlıdır; 2029 Diyanet takviminden, diğer yıllar haber ve takvim sitelerinden alınmıştır. Önemli kararlar için resmî duyuruyu kontrol edin. Tatilleri Tasarım sekmesinden kapatabilirsiniz.'
  },
  {
    q: 'Takvim uygulamama aktarabilir miyim?',
    a: 'Evet. Baskı sekmesindeki ICS dosyası Google, Apple ve Outlook takvimlerine aktarılır; tekrarlayan görevler tekrar kuralıyla birlikte gider.'
  },
  {
    q: 'Duvara asmak için hangi boyutu seçmeliyim?',
    a: 'Masa üstü için A4 ya da A5, duvar için A3 uygundur. Yıllık duvar planı ve zaman çizelgeleri için genellikle yatay yön daha okunaklıdır.'
  },
  {
    q: 'Telefonda ya da tablette çalışır mı?',
    a: 'Evet. Düzenle ve Önizleme sekmeleri arasında geçiş yaparak planınızı hazırlayabilir, PDF’i indirebilirsiniz.'
  }
];

export const About = () => (
  <section className="about" aria-labelledby="about-title">
    <h2 id="about-title">Planlarken nedir?</h2>
    <p>
      Planlarken, istediğiniz zaman aralığı için kâğıtta güzel görünen, baskıya hazır bir plan sayfası hazırlar. Aralığı seçin, görevlerinizi tek satırla yazın;
      sayfa kâğıdı dolduracak şekilde düzenlenir ve PDF olarak indirilir ya da doğrudan yazdırılır. Boş bırakıp elle doldurmak için “Boş sayfa” da var.
    </p>
    <div className="feat-grid">
      {FEATURES.map(({ icon: Icon, title, text }) => (
        <div className="feat" key={title}>
          <Icon size={22} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>

    <h2 style={{ fontSize: 22 }}>Sık sorulan sorular</h2>
    <div className="faq">
      {FAQ.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  </section>
);

const YEAR = new Date().getFullYear();

export const Footer = () => (
  <footer className="foot">
    <div className="foot-in">
      <div className="foot-badges">
        <span><Gift size={14} aria-hidden="true" /> Tamamen ücretsiz</span>
        <span><ServerOff size={14} aria-hidden="true" /> Sunucu yok, veri saklamaz</span>
        <span><Lock size={14} aria-hidden="true" /> Verileriniz yalnızca cihazınızda</span>
      </div>
      <div>
        © {YEAR} Planlarken · <a href="https://github.com/ufukdemiir" target="_blank" rel="noopener noreferrer">Ufuk Demir</a>
      </div>
    </div>
  </footer>
);
