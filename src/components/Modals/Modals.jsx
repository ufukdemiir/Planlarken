import { useState } from 'react';
import {
  CalendarRange, ListChecks, Palette, Download, CircleHelp, ShieldAlert, Link2, Bookmark, Check, Copy,
  ExternalLink, ListTodo, Sunrise, Smartphone, Lock, Printer
} from 'lucide-react';
import { Modal } from './Modal';
import { GithubIcon, LinkedinIcon, PinterestIcon } from './BrandIcons';

/* ───────────── Nasıl Kullanılır? ───────────── */

const Step = ({ n, icon: Icon, title, children }) => (
  <div className="step">
    <span className="n">{n}</span>
    <div>
      <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon size={15} style={{ color: 'var(--ui-accent)' }} />{title}</b>
      <p>{children}</p>
    </div>
  </div>
);

export const UsageModal = ({ open, onClose }) => (
  <Modal open={open} onClose={onClose} title="Nasıl Kullanılır?" icon={CircleHelp} wide>
    <Step n={1} icon={CalendarRange} title="Zaman aralığını seçin">
      <b>Plan</b> sekmesinde hazır aralıklardan (bu hafta, bu ay, 3 ay, bu yıl, 5 yıl…) birini seçin ya da tarihleri kendiniz girin.
      Sayfa düzeni aralığa göre önerilir; küçük önizlemelere bakarak değiştirebilir, uzun aralığı haftalara ya da aylara bölebilirsiniz.
      Önizlemenin üstündeki oklar bir sonraki haftaya, aya ya da yıla geçer.
    </Step>
    <Step n={2} icon={ListChecks} title="Görevlerinizi tek satırla ekleyin">
      <b>İçerik</b> sekmesindeki “Hızlı ekle” satırına yazın: <i>yarın 14:00 diş randevusu #sağlık</i>, <i>her salı ve perşembe 07:30 koşu</i>,
      <i>3-9 ağustos tatil</i>, <i>not: annemi ara</i>. Anladığı tarih, saat, tekrar ve kategori yazarken altta görünür. Ayrıntı için “Ayrıntılı görev ekle” var.
    </Step>
    <Step n={3} icon={Palette} title="Tasarımı ayarlayın">
      <b>Tasarım</b> sekmesinde yedi şablondan birini seçin; renk, yazı tipi, çizgi stili ve zemin deseni değiştirilebilir.
      Koyu şablonlarda “Mürekkep tasarrufu” renkleri açar.
    </Step>
    <Step n={4} icon={Download} title="Baskıya hazırlayın">
      <b>Baskı</b> sekmesinde kâğıt boyutunu, yönü, kenar boşluğunu ve (isterseniz) delgeç payını seçin. Önizlemenin üstündeki
      <b> PDF indir</b> ya da <b>Yazdır</b> düğmesi çıktıyı alır. “Baskıya hazır” satırı bir sorun görürse nedenini ve çözümünü yazar.
    </Step>

    <div className="step" style={{ flexDirection: 'column', gap: 8, background: 'var(--ui-accent-soft)' }}>
      <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Printer size={15} style={{ color: 'var(--ui-accent)' }} />İpuçları</b>
      <p>
        Yazıcıda ölçeği <b>%100 / Gerçek boyut</b>, kenar boşluklarını <b>Yok</b> seçin; en güvenilir yol PDF’i indirip oradan yazdırmaktır.
        Yanlış bir şey yaptıysanız <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>Z</kbd> ile geri alın. Pencereleri <kbd>Esc</kbd> ile kapatın.
      </p>
    </div>
  </Modal>
);

/* ───────────── Sorumluluk Reddi ───────────── */

export const DisclaimerModal = ({ open, onClose }) => (
  <Modal open={open} onClose={onClose} title="Sorumluluk Reddi" icon={ShieldAlert}>
    <div className="privacy-card">
      <Lock size={18} />
      <div>
        <b>Verileriniz bizde değil, sizde.</b> Planlarken tamamen tarayıcınızda çalışır. Girdiğiniz hiçbir bilgi bir sunucuya gönderilmez,
        toplanmaz ya da paylaşılmaz; çerez veya izleme aracı kullanılmaz.
      </div>
    </div>
    <div className="step" style={{ flexDirection: 'column', gap: 8 }}>
      <b>Lütfen unutmayın</b>
      <p>
        • Planlarken <b>ücretsizdir</b> ve “olduğu gibi” sunulur; kesintisiz çalışacağına veya her amaca uygun olacağına dair bir garanti verilmez.<br />
        • Planınız, otomatik kayıt açıkken yalnızca bu tarayıcıda saklanır. Tarayıcı verilerini temizlemek, gizli sekme kullanmak ya da cihaz değiştirmek bu kaydı siler;
        önemli planlarınızı <b>JSON yedeği</b> olarak indirmenizi öneririz. Veri kaybından kullanıcı sorumludur.<br />
        • Tarih, saat ve takvim bilgilerinin doğruluğunu kontrol etmek size aittir; sağlık, hukuk, finans gibi kritik kararlar için bu çıktıya tek başına güvenmeyin.<br />
        • Yazdırma ve görsel sonuçları tarayıcıya, yazıcıya ve kâğıda göre küçük farklar gösterebilir.<br />
        • Bağlantı verilen dış sitelerin içeriğinden Planlarken sorumlu değildir.
      </p>
    </div>
  </Modal>
);

/* ───────────── Bağlantılar ───────────── */

const LinkRow = ({ href, icon: Icon, bg, title, desc }) => (
  <a className="link-row" href={href} target="_blank" rel="noopener noreferrer">
    <span className="link-ic" style={{ background: bg }}><Icon size={20} /></span>
    <span><b>{title}</b><small>{desc}</small></span>
    <ExternalLink size={15} className="ext" aria-hidden="true" />
  </a>
);

export const LinksModal = ({ open, onClose }) => (
  <Modal open={open} onClose={onClose} title="Geliştirici ve Diğer Uygulamalar" icon={Link2}>
    <div className="lbl" style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}>Geliştirici</div>
    <LinkRow href="https://github.com/ufukdemiir" icon={GithubIcon} bg="#24292F" title="GitHub" desc="github.com/ufukdemiir" />
    <LinkRow href="https://www.linkedin.com/in/ufukdemiir" icon={LinkedinIcon} bg="#0A66C2" title="LinkedIn" desc="linkedin.com/in/ufukdemiir" />
    <LinkRow href="https://tr.pinterest.com/demiirufuk/" icon={PinterestIcon} bg="#E60023" title="Pinterest" desc="pinterest.com/demiirufuk" />

    <div className="divider">Diğer uygulamalarım</div>
    <LinkRow href="https://ufukdemiir.github.io/GuneBaslarken/" icon={Sunrise} bg="#F59E0B" title="Güne Başlarken" desc="Güne odaklı ve planlı başlamak için" />
    <LinkRow href="https://ufukdemiir.github.io/YapilacaklarListesi/" icon={ListTodo} bg="#10B981" title="Yapılacaklar Listesi" desc="Sade ve hızlı görev takibi" />
  </Modal>
);

/* ───────────── Yer İmine Ekle ───────────── */

const platformOf = () => {
  const ua = navigator.userAgent || '';
  const p = navigator.userAgentData?.platform || navigator.platform || '';
  const touchMac = /Mac/.test(p) && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Mac/.test(p)) return 'mac';
  return 'other';
};

export const BookmarkModal = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);
  const platform = open ? platformOf() : 'other';
  const keys = platform === 'mac' ? ['⌘', 'D'] : ['Ctrl', 'D'];

  const copy = async () => {
    const url = window.location.origin + window.location.pathname;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* kopyalama desteklenmiyor */ }
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <Modal open={open} onClose={onClose} title="Yer İmine Ekle" icon={Bookmark}>
      <p style={{ color: 'var(--ui-muted)', fontSize: 14 }}>
        Planlarken’e tek tıkla dönmek için sayfayı tarayıcınızın yer imlerine ekleyin; planınız bu cihazda sizi bekler.
      </p>

      {(platform === 'mac' || platform === 'other') && (
        <div className="step" style={{ alignItems: 'center' }}>
          <span className="n"><Bookmark size={15} /></span>
          <div>
            <b>Klavye kısayolu</b>
            <p><kbd>{keys[0]}</kbd> + <kbd>{keys[1]}</kbd> tuşlarına basın.</p>
          </div>
        </div>
      )}
      {platform === 'ios' && (
        <div className="step">
          <span className="n"><Smartphone size={15} /></span>
          <div>
            <b>iPhone / iPad (Safari)</b>
            <p>Alttaki <b>Paylaş</b> düğmesine dokunun → <b>Yer İmi Ekle</b> ya da <b>Ana Ekrana Ekle</b>.</p>
          </div>
        </div>
      )}
      {platform === 'android' && (
        <div className="step">
          <span className="n"><Smartphone size={15} /></span>
          <div>
            <b>Android (Chrome)</b>
            <p>Sağ üstteki <b>⋮</b> menüsü → <b>☆ Yer imi</b> ya da <b>Ana ekrana ekle</b>.</p>
          </div>
        </div>
      )}
      {(platform === 'mac' || platform === 'other') && (
        <p className="hint">Mobil cihazda: tarayıcı menüsünden “Yer imi” veya “Ana ekrana ekle” seçeneğini kullanabilirsiniz.</p>
      )}

      <button type="button" className="btn primary block" onClick={copy}>
        {copied ? <><Check size={16} /> Bağlantı kopyalandı</> : <><Copy size={16} /> Bağlantıyı kopyala</>}
      </button>
    </Modal>
  );
};
