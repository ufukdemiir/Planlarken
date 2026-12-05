# Planlarken

**İstediğin zaman aralığı için, kâğıtta güzel görünen, baskıya hazır plan sayfası.**

Bir aralık seç (bir gün, bir hafta, bir yıl, elli yıl), görevlerini tek satırla yaz; Planlarken sayfayı kâğıdın tamamını dolduracak şekilde düzenlesin. Sonucu **vektör PDF** olarak indir ya da doğrudan yazdır. Hesap yok, sunucu yok; her şey tarayıcında çalışır.

🔗 **Canlı site:** <https://ufukdemiir.github.io/Planlarken/>

---

## Neden farklı?

Ölçüt “ekranda güzel” değil, **“kâğıtta güzel ve kullanışlı”**.

- **Sayfa her zaman dolu.** Yerleşim motoru milimetre cinsinden çalışır; seçilen aralığa göre hücreler ve yazılar kâğıdı doldurur, küçük yazı büyür, boş bant kalmaz.
- **Gerçek vektör PDF.** Yazılar seçilebilir, çizgiler her ölçekte keskindir, dosya birkaç on KB’dır. Önizleme, PDF ve tarayıcıdan yazdırma aynı çizim listesinden üretilir; üçü de birebir aynı görünür.
- **Baskı öncesi kontrol.** Önizlemenin üstünde “Baskıya hazır” satırı var. Bir görev sığmadıysa, yazı çok küçük kaldıysa ya da koyu şablon çok mürekkep harcayacaksa nedenini söyler ve tek tıkla çözümünü sunar (ayrıntılı liste sayfası, daha sık sayfa bölme, A3, mürekkep tasarrufu).
- **Tek satırla ekleme.** `yarın 14:00 diş randevusu #sağlık` · `her salı ve perşembe 07:30 koşu` · `3-9 ağustos tatil` · `her ayın 5’i kira ödemesi` · `not: annemi ara`. Tarih, saat, tekrar ve kategori yazarken önizlenir.
- **Tekrarlayan görevler** (günlük, haftalık günlerle, aylık, yıllık, bitiş tarihli); ICS’e tekrar kuralıyla aktarılır.

## Özellikler

- **Her aralık, doğru düzen** — Gün sayfası (saat ızgaralı, öncelik/yapılacak/alışkanlık/not bölümlü) · Birkaç gün · Saatli hafta · Takvim · Ay blokları · Duvar planı (satır başına bir ay ya da hafta) · Yıl tablosu · Zaman çizelgesi · Alışkanlık takibi. Aralığa göre otomatik önerilir; her düzenin canlı küçük önizlemesi seçim kartında görünür.
- **Sayfalara bölme** — Uzun aralık günlere, haftalara, aylara ya da yıllara bölünebilir; başa “genel bakış” sayfası eklenebilir. Sayfa sayısı seçimden önce görünür.
- **Yedi şablon** — Minimalist · Günlük · Magazin · Takvim Yaprağı (yırtmaç takvimi) · Nordik · Orman · Gece; vurgu rengi, yazı tipleri, çizgi stili, zemin deseni, hafta sonu vurgusu, elle yazma çizgileri.
- **Baskı seçenekleri** — A3 · A4 · A5 · Letter, yatay/dikey, kenar boşluğu, delgeç/ciltleme payı, çift taraflı baskıda payın ters çevrilmesi, A4’e iki A5 yan yana (kesim işaretli), “Ayrıntılı liste” ek sayfaları, boş sayfa modu, mürekkep tasarrufu.
- **Türkiye resmî tatilleri ve bayramlar** sayfada işaretlenir (dinî bayramlar 2026–2030 için kayıtlıdır; kaynaklar için `src/lib/holidays.js`).
- **Çıktılar** — PDF · tarayıcıdan yazdırma · PNG/JPEG (150/300/400 dpi) · ICS (takvim) · CSV · JSON yedek (geri yüklenebilir).
- **Geri al** (Ctrl/⌘+Z), açık/koyu arayüz, mobil uyumlu, klavye ile erişilebilir.

## Gizlilik

Planlarken **tamamen ücretsizdir ve verilerini sunucuya göndermez, depolamaz.**

- Arka uç (backend), hesap, analitik veya takip yoktur; her şey tarayıcında çalışır.
- Yazı tipleri siteyle birlikte sunulur; üçüncü taraf font/CDN isteği yapılmaz. PDF de tarayıcında üretilir.
- İstersen planın yalnızca **kendi tarayıcında** (localStorage) otomatik kaydedilir. Bu seçenek kapatılabilir; kapatıldığında kayıtlı veri silinir. Cihaz değiştirmek için JSON yedeği indirip yükleyebilirsin.

## Geliştirme

Gereksinimler: Node.js 20.19+ veya 22+

```bash
npm install
npm run dev        # geliştirme sunucusu
npm test           # birim ve yerleşim testleri (node --test)
npm run lint       # oxlint
npm run build      # dist/ klasörüne üretim derlemesi
npm run preview    # derlemeyi yerelde önizle
```

### Teknoloji

Vite · React 19 · saf CSS · lucide-react · jsPDF (yalnızca PDF istenince yüklenir) · PapaParse (CSV). Yazı tipleri (Inter, Playfair Display, Caveat, JetBrains Mono, Oswald) siteyle birlikte, Türkçe ve Latin karakterlere indirgenmiş alt kümeler olarak sunulur; üçüncü taraf font/CDN isteği yapılmaz (üretim betiği: `scripts/build_fonts.py`, lisans: `src/print/fonts/OFL.txt`).

### Mimari

Her sayfa önce **çizim listesine** (dikdörtgen, çizgi, daire, çokgen, yazı) dönüştürülür; üç çıktı bu listeyi okur:

```
veri ──► src/print/document.js ──► sayfalar (Sheet: milimetre cinsinden çizim listesi)
                                      ├─► render/SheetSvg.js   önizleme ve tarayıcıdan yazdırma (SVG)
                                      ├─► render/pdf.js         vektör PDF (jsPDF)
                                      └─► render/canvas.js      PNG / JPEG
```

Yazı genişlikleri, yazı tipi dosyalarından üretilen `metrics.json` ile **belirleyici** hesaplanır; böylece taşma/sığma kararı tarayıcıdan bağımsızdır ve testler Node’da çalışır.

```
src/
  App.jsx                 durum, geri alma, otomatik kayıt, çıktı akışı
  lib/                    tarihler, tekrar, tatiller, stil/şablonlar, görünüm kuralları,
                          hızlı ekleme çözümleyicisi, depolama, ICS/CSV/JSON
  print/
    document.js           aralık → sayfalar (bölme, genel bakış, ek liste, iki yan yana)
    layouts/              gün · günler · saatli hafta · takvim · ay blokları · duvar planı ·
                          yıl tablosu · zaman çizelgesi · alışkanlık · ayrıntılı liste
    render/               SVG · PDF · canvas
    preflight.js          baskı öncesi kontrol
    fonts/                yazı tipi alt kümeleri + metrikler
  components/             Panel (Plan · İçerik · Tasarım · Baskı), Stage (önizleme), Modals
tests/                    node --test
```

Tarihler `YYYY-MM-DD` metinleri olarak tutulur ve UTC tabanlı hesaplanır; saat dilimi kaymaları olmaz. Geçerli yıl aralığı 1900–2200’dür. Veri şeması sürüm 4’tür; eski (v2/v3) kayıtlar ve yedekler otomatik taşınır.

## Yayınlama (GitHub Pages)

Depo, `.github/workflows/deploy.yml` ile `main` dalına her push'ta otomatik derlenir ve yayınlanır.

> **Bir kerelik ayar:** GitHub'da *Settings → Pages → Build and deployment → Source* değerini **GitHub Actions** olarak seç.

## Geliştirici

**Ufuk Demir** — [GitHub](https://github.com/ufukdemiir) · [LinkedIn](https://www.linkedin.com/in/ufukdemiir) · [Pinterest](https://tr.pinterest.com/demiirufuk/)

Diğer uygulamalar: [Güne Başlarken](https://ufukdemiir.github.io/GuneBaslarken/) · [Yapılacaklar Listesi](https://ufukdemiir.github.io/YapilacaklarListesi/)

## Sorumluluk reddi

Planlarken "olduğu gibi" sunulur. Çıktıların baskı renkleri ekran ve yazıcıya göre değişebilir; önemli planlarını yazdırmadan önce önizle ve verilerinin yedeğini al.
