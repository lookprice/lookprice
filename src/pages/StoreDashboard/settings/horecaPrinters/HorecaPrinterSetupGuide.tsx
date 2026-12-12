import React from "react";
import { Download, Usb, Network, BookOpen, HelpCircle, Check } from "lucide-react";

export interface HorecaPrinterSetupGuideProps {
  showGuide: boolean;
  setShowGuide: React.Dispatch<React.SetStateAction<boolean>>;
  guideTab: "usb" | "lan" | "bridge" | "faq";
  setGuideTab: (tab: "usb" | "lan" | "bridge" | "faq") => void;
}

export const HorecaPrinterSetupGuide: React.FC<HorecaPrinterSetupGuideProps> = ({
  showGuide,
  setShowGuide,
  guideTab,
  setGuideTab,
}) => {
  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-700 shadow-lg overflow-hidden">
      <div className="px-4 py-3 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
            <BookOpen className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider">
              HorecaLP Yazıcı Bağlantı & Kurulum Yönergesi (Yeni Mağazalar İçin Adım Adım Rehber)
            </h4>
            <p className="text-[11px] text-slate-300">
              1 PC + 2 USB Termal Yazıcı veya Ethernet/LAN ağ yazıcılarının 5 dakikada sorunsuz kurulumu
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="px-2.5 py-1 bg-white/10 hover:bg-white/15 text-slate-100 rounded-lg text-[11px] font-bold cursor-pointer"
        >
          {showGuide ? "Rehberi Gizle" : "Rehberi Aç"}
        </button>
      </div>

      {showGuide && (
        <div className="p-4 space-y-3">
          {/* Guide Step Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: "usb", label: "1. USB ile 2 Yazıcı (1 PC)", icon: Usb },
              { id: "lan", label: "2. Ethernet / LAN (IP:9100)", icon: Network },
              { id: "bridge", label: "3. Köprü Kurulumu & Oto-Başlatma", icon: Download },
              { id: "faq", label: "4. Sorun Giderme & İpuçları", icon: HelpCircle },
            ] as const).map((t) => {
              const TabIcon = t.icon;
              const active = guideTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGuideTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? "bg-indigo-500 text-white shadow-sm"
                      : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {guideTab === "usb" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-200">
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                <div className="font-black text-emerald-300 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>Adım 1–2: USB Bağlantı & Windows Yazıcı İsimlendirme</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                  <li>Her iki termal yazıcıyı da kasa bilgisayarına USB kablo ile bağlayın ve üretici (Xprinter, Rongta, Posclass, Epson, Bixolon vb.) Windows sürücülerini kurun.</li>
                  <li>Windows <strong>Ayarlar → Bluetooth ve Cihazlar → Yazıcılar ve Tarayıcılar</strong> bölümünü açın.</li>
                  <li>Mutfak yazıcısının özelliklerine girip adını <code className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-mono">MUTFAK</code>, Bar yazıcısının adını <code className="px-1.5 py-0.5 rounded bg-slate-950 text-sky-300 font-mono">BAR</code> yapın (veya mevcut adlarını not alın).</li>
                  <li>Windows test sayfası basarak iki yazıcının da doğru fiziksel cihaza gittiğinden emin olun.</li>
                </ol>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                <div className="font-black text-indigo-300 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>Adım 3–4: Panelde Seçim & Test Fişi</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                  <li>Kasa PC&apos;de <strong>LP-Hardware-Bridge v2.0</strong> çalıştığında, Windows&apos;taki tüm yazıcılar yukarıdaki <strong>&quot;Algılananlardan Seç&quot;</strong> kutusunda otomatik görünür.</li>
                  <li>Mutfak kartında <strong>USB</strong> seçip mutfak yazıcınızı, Bar kartında <strong>USB</strong> seçip bar yazıcınızı seçin.</li>
                  <li><strong>Ayarları Kaydet</strong> butonuna basın ve her iki kartta <strong>&quot;Test Fişi Yazdır&quot;</strong> ile Türkçe karakter (ÇĞİÖŞÜ) ve otomatik kağıt kesimi doğrulayın.</li>
                  <li>Artık Kasa PC, Garson mobil cihazları ve Müşteri QR menüsünden gelen tüm siparişler saniyeler içinde doğru yazıcıdan çıkar!</li>
                </ol>
              </div>
            </div>
          )}

          {guideTab === "lan" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-200">
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                <div className="font-black text-sky-300">Adım 1–2: Yazıcılara Sabit (Statik) IP Atama</div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                  <li>Termal yazıcıları Ethernet (RJ45) kablo ile mağaza modemine/switch&apos;ine bağlayın.</li>
                  <li>Yazıcı kapalıyken <strong>FEED</strong> tuşuna basılı tutup güç düğmesini açın; çıkan <em>Self-Test</em> kağıdında yazıcının mevcut IP adresini görün.</li>
                  <li>Modem DHCP sabitleme veya yazıcının IP ayar aracı ile Mutfak için örn. <code className="px-1 bg-slate-950 text-amber-300">192.168.1.201</code>, Bar için <code className="px-1 bg-slate-950 text-sky-300">192.168.1.202</code> sabit IP tanımlayın.</li>
                </ol>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
                <div className="font-black text-emerald-300">Adım 3–4: TCP Port 9100 & Hibrit Kullanım</div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
                  <li>Yukarıdaki kartlarda bağlantı tipini <strong>Ethernet / LAN (IP)</strong> seçin, IP adresini ve standart ESC/POS portu olan <strong>9100</strong> değerini girin.</li>
                  <li>Hibrit kurulum da desteklenir: Örneğin Bar yazıcısı kasa yanında <strong>USB</strong>, Mutfak yazıcısı uzak noktada <strong>Ethernet LAN</strong> olabilir.</li>
                  <li>Kasa PC (LP-Hardware-Bridge çalışan bilgisayar) ile yazıcıların aynı yerel ağda (örn. 192.168.1.x) olması yeterlidir; ekstra Windows yazıcı sürücüsü gerekmez!</li>
                </ol>
              </div>
            </div>
          )}

          {guideTab === "bridge" && (
            <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2 text-[11px] text-slate-200 leading-relaxed">
              <div className="font-black text-amber-300 text-xs">Kasa Bilgisayarında 1 Kerelik LP-Hardware-Bridge v2.0 Kurulumu</div>
              <ol className="list-decimal list-inside space-y-1.5">
                <li>Kasa bilgisayarında <strong>Node.js LTS (v18 veya üzeri)</strong> kurulu değilse <span className="underline text-sky-300">nodejs.org</span> adresinden indirip &quot;İleri → İleri&quot; diyerek kurun.</li>
                <li>Yukarıdaki <strong>&quot;LP-Hardware-Bridge v2.0 İndir (.ZIP)&quot;</strong> butonuna tıklayın (ZIP dosyasının içinde mağazanızın güvenlik token&apos;ı hazır gömülü gelir).</li>
                <li>İndirilen ZIP dosyasını <code className="px-1.5 py-0.5 rounded bg-slate-950 text-emerald-300">C:\LP-Hardware-Bridge</code> gibi sabit bir klasöre çıkartın.</li>
                <li>İlk doğrulama için <strong>start-bridge.bat</strong> dosyasına çift tıklayın. Siyah pencerede <code className="text-emerald-300">WebSocket connected</code> ve <code className="text-sky-300">Detected local printers</code> satırlarını gördüğünüzde kurulum tamamdır.</li>
                <li>Bilgisayar her sabah açıldığında arka planda otomatik ve sessiz çalışması için klasördeki <strong>install-autostart-windows.bat</strong> dosyasına <strong>bir kez çift tıklayın</strong>.</li>
              </ol>
            </div>
          )}

          {guideTab === "faq" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-200">
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1.5">
                <div className="font-black text-white">Garson veya Müşteri QR Siparişi Nasıl Yazdırılıyor?</div>
                <p className="text-slate-300 leading-relaxed">
                  Garson telefonundan veya müşteri masadaki QR koddan sipariş verdiğinde sunucu ürünleri kategorisine göre Mutfak ve Bar olarak ayırır ve internet üzerinden kasa bilgisayarındaki <strong>LP-Hardware-Bridge</strong> servisine anında iletir. Kasa PC kendi USB/LAN yazıcılarından fişi 1 saniye içinde basar.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-1.5">
                <div className="font-black text-white">Kağıt Biterse veya Bağlantı Koparsa Sipariş Kaybolur mu?</div>
                <p className="text-slate-300 leading-relaxed">
                  Hayır! Her fiş <strong>Canlı Yazdırma Kuyruğu</strong>na kaydedilir. Hata oluşan fişler Hızlı POS ekranında kırmızı uyarı rozeti ile görünür; kağıdı taktıktan sonra tek tıkla <strong>&quot;Tekrar Bas&quot;</strong> yapabilirsiniz.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
