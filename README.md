# Planlarken

**Zamanını planla, şık bir sayfaya dök.**

Planlarken; 1 saatten 50 yıla kadar istediğin zaman aralığını seçip görevlerini ve notlarını girdiğin, sonucu **PDF, PNG veya JPEG** olarak indirebildiğin (ya da doğrudan yazdırabildiğin) ücretsiz bir planlayıcı ve takvim oluşturucudur. Etsy'deki yazdırılabilir (printable) takvim ve not sayfalarının yaptığı işi, tamamen tarayıcında ve hesap açmadan yapar.

🔗 **Canlı site:** <https://ufukdemiir.github.io/Planlarken/>

---

## Özellikler

- **Her uzunlukta aralık** — 1 saatlik bir program da, 50 yıllık bir yol haritası da. Hızlı seçenekler: 1 saat, bugün, bu hafta, 2 hafta, bu ay, 3 ay, 6 ay, bu yıl, 5 / 10 / 50 yıl.
- **Aralığa göre akıllı görünüm** — Saatlik program · Günlük akış · Aylık takvim · Zaman çizelgesi (Gantt). Otomatik seçilir, istersen elle değiştirirsin.
- **İki tür içerik**
  - *Görevler:* tarih aralığı, isteğe bağlı saat, kategori, kilometre taşı, tamamlandı işareti, açıklama.
  - *Notlar:* herhangi bir tarihe/saate bağımsız yapışkan notlar.
- **Tam özelleştirme paneli** — 6 tasarım (Minimalist, Günlük/Bullet, Magazin, Nordik, Orman, Gece), vurgu renkleri, 4 yazı tipi ailesi, yazı boyutu, başlık hizası, çerçeve stili, arka plan deseni, yazma çizgileri, A3 / A4 / A5 / Letter, yatay ve dikey.
- **Çok sayfalı çıktı** — Uzun planlar satırları ortadan bölmeden sayfalara ayrılır.
- **Dışa aktarma** — PDF, PNG, JPEG (1×/2×/3× çözünürlük), tarayıcıdan yazdırma; ayrıca ICS (takvim uygulamaları), CSV ve JSON yedek.
- **Açık / koyu arayüz**, mobil uyumlu, klavye ile erişilebilir modallar.

## Gizlilik

Planlarken **tamamen ücretsizdir ve verilerini sunucuya göndermez, depolamaz.**

- Arka uç (backend), hesap, analitik veya takip yoktur; her şey tarayıcında çalışır.
- Yazı tipleri siteyle birlikte sunulur; üçüncü taraf font/CDN isteği yapılmaz.
- İstersen planın yalnızca **kendi tarayıcında** (localStorage) otomatik kaydedilir. Bu seçenek kapatılabilir; kapatıldığında kayıtlı veri silinir. Cihaz değiştirmek için JSON yedeği indirip yükleyebilirsin.

## Geliştirme

Gereksinimler: Node.js 20.19+ veya 22+

```bash
npm install
npm run dev        # geliştirme sunucusu
npm run lint       # oxlint
npm run build      # dist/ klasörüne üretim derlemesi
npm run preview    # derlemeyi yerelde önizle
```

### Teknoloji

Vite · React 19 · saf CSS · lucide-react · jsPDF + html2canvas (dışa aktarma sırasında tembel yüklenir) · PapaParse (CSV) · self-hosted Inter, Playfair Display, Caveat ve JetBrains Mono (`@fontsource-variable`).

### Proje yapısı

```
src/
  App.jsx                 durum, otomatik kayıt, dışa aktarma akışı, yazdırma stilleri
  lib/                    tarih aritmetiği, tema/stil, varsayılanlar, depolama, yerleşim, dışa aktarıcılar
  components/
    Canvas/               yazdırılabilir sayfa ve görünümler (saatlik, günlük, aylık, çizelge)
    Panel/                Plan · İçerik · Tasarım · Dışa aktar sekmeleri
    Modals/               Nasıl Kullanılır?, Sorumluluk Reddi, Bağlantılar, Yer İmi
public/                   favicon, manifest, robots.txt, sitemap.xml, OG görseli
```

Tarihler `YYYY-MM-DD` metinleri olarak tutulur ve UTC tabanlı hesaplanır; saat dilimi kaymaları olmaz. Geçerli yıl aralığı 1900–2200'dür.

## Yayınlama (GitHub Pages)

Depo, `.github/workflows/deploy.yml` ile `main` dalına her push'ta otomatik derlenir ve yayınlanır.

> **Bir kerelik ayar:** GitHub'da *Settings → Pages → Build and deployment → Source* değerini **GitHub Actions** olarak seç.

## Geliştirici

**Ufuk Demir** — [GitHub](https://github.com/ufukdemiir) · [LinkedIn](https://www.linkedin.com/in/ufukdemiir) · [Pinterest](https://tr.pinterest.com/demiirufuk/)

Diğer uygulamalar: [Güne Başlarken](https://ufukdemiir.github.io/GuneBaslarken/) · [Yapılacaklar Listesi](https://ufukdemiir.github.io/YapilacaklarListesi/)

## Sorumluluk reddi

Planlarken "olduğu gibi" sunulur. Çıktıların baskı renkleri ekran ve yazıcıya göre değişebilir; önemli planlarını yazdırmadan önce önizle ve verilerinin yedeğini al.
