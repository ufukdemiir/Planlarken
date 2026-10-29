import { CalendarRange, Palette, StickyNote, ShieldCheck, Gift, ServerOff, Lock } from 'lucide-react';

const FEATURES = [
  {
    icon: CalendarRange,
    title: '1 saatten 50 yıla',
    text: 'Aralığı siz belirlersiniz. Saatlik program, günlük akış, aylık takvim ya da on yılları kapsayan zaman çizelgesi — görünüm aralığa göre otomatik seçilir.'
  },
  {
    icon: Palette,
    title: 'Şık ve özelleştirilebilir',
    text: 'Altı şablon, renk paleti, yazı tipleri, çizgi stilleri, zemin desenleri ve elle yazma çizgileri. Kâğıt boyutunu (A3, A4, A5, Letter) ve yönünü seçin.'
  },
  {
    icon: StickyNote,
    title: 'Tarihe ve saate not',
    text: 'Görevlere ek olarak belirli bir güne ya da saate yapışkan notlar bırakın. Her şey sayfada ilgili hücrede görünür.'
  },
  {
    icon: ShieldCheck,
    title: 'Gizlilik öncelikli',
    text: 'Hesap yok, sunucu yok, takip yok. Planınız yalnızca tarayıcınızda hazırlanır; PDF, PNG ve JPEG çıktıları da cihazınızda üretilir.'
  }
];

const FAQ = [
  {
    q: 'Planlarken ücretsiz mi?',
    a: 'Evet, tamamen ücretsizdir. Üyelik, abonelik ya da gizli bir ücret yoktur.'
  },
  {
    q: 'Girdiğim bilgiler saklanıyor mu?',
    a: 'Sunucularımızda hiçbir şey saklanmaz; veri toplamayız. İsterseniz planınız yalnızca kendi tarayıcınızda otomatik kaydedilir (Çıktı sekmesinden kapatabilirsiniz). Önemli planlar için JSON yedeği indirmenizi öneririz.'
  },
  {
    q: 'Hangi formatlarda çıktı alabilirim?',
    a: 'PDF, PNG ve JPEG olarak indirebilir ya da doğrudan yazdırabilirsiniz. Ayrıca takvim uygulamaları için ICS, tablolar için CSV ve yedekleme için JSON desteklenir.'
  },
  {
    q: 'Çıktıyı duvara asmak için hangi boyutu seçmeliyim?',
    a: 'Masa üstü için A4 ya da A5, duvar için A3 uygundur. Yatay yön aylık takvimler ve uzun zaman çizelgeleri için genellikle daha okunaklıdır. Posterler için “Çok yüksek (4×)” çözünürlüğü kullanın.'
  },
  {
    q: 'Telefonda ya da tablette çalışır mı?',
    a: 'Evet. Arayüz mobil uyumludur; Düzenle ve Önizleme sekmeleri arasında geçiş yaparak planınızı hazırlayabilir, çıktıyı indirebilirsiniz.'
  }
];

export const About = () => (
  <section className="about no-print" aria-labelledby="about-title">
    <h2 id="about-title">Planlarken nedir?</h2>
    <p>
      Planlarken, istediğiniz uzunlukta bir zaman aralığını seçip görevlerinizi ve notlarınızı yerleştirdiğiniz, sonra da duvara asılabilecek ya da masada
      tutulabilecek şık bir sayfa olarak PDF, PNG veya JPEG indirdiğiniz ücretsiz bir yazdırılabilir planlayıcı ve zaman haritası oluşturucudur.
      Hazır şablon satın alıp elle doldurmanıza gerek kalmaz: her şeyi doğrudan burada girin, çıktınızı hemen alın.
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
  <footer className="foot no-print">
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
