import React from "react";
import {
  ArrowRight,
  X,
  Building2,
  Car,
  ShoppingCart,
  MessageCircle,
  BookOpen,
  Hotel,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { createLandingTxt, LandingLang } from "./landingData";

export interface LandingDemoFormState {
  name: string;
  storeName: string;
  phone: string;
  email: string;
  notes: string;
  storeType: "product" | "real_estate" | "motor_vehicle" | "restaurant" | "bookstore" | "hotel";
}

interface LandingDemoModalProps {
  lang: LandingLang;
  showDemoModal: boolean;
  onClose: () => void;
  demoLoginLoading: string | null;
  onQuickDemoLogin: (email: string, pass: string, targetPath?: string) => void;
  demoForm: LandingDemoFormState;
  setDemoForm: React.Dispatch<React.SetStateAction<LandingDemoFormState>>;
  demoStatus: { type: string; text: string };
  onDemoSubmit: (e: React.FormEvent) => void;
}

export const LandingDemoModal: React.FC<LandingDemoModalProps> = ({
  lang,
  showDemoModal,
  onClose,
  demoLoginLoading,
  onQuickDemoLogin,
  demoForm,
  setDemoForm,
  demoStatus,
  onDemoSubmit,
}) => {
  const txt = createLandingTxt(lang);

  return (
    <AnimatePresence>
      {showDemoModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0A0A0E] rounded-[2rem] border border-white/10 p-6 md:p-8 shadow-2xl z-10 scrollbar-thin scrollbar-thumb-white/10"
          >
            <button
              onClick={onClose}
              className="absolute top-6 right-6 text-white/50 hover:text-white p-1 hover:bg-white/5 rounded-full"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5">
              <div className="inline-flex items-center gap-2 bg-indigo-500/10 px-3 py-1.5 rounded-full border border-indigo-500/20">
                <div className="w-5 h-5 rounded bg-white p-0.5 flex items-center justify-center shrink-0">
                  <img
                    src="/assets/aistudio/1784196421165-Photoroom__3__8e18c7da.png"
                    alt="LookPrice.net"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                  LOOKPRICE DEMO
                </span>
              </div>
              <h3 className="text-2xl font-black mt-3">
                {txt("Canlı Demo & İnceleme", "Live Demo & Showcase", "Ζωντανό Demo & Εξερεύνηση")}
              </h3>
              <p className="text-white/50 text-xs mt-1 font-semibold">
                {txt(
                  "Hazır demo hesaplarımızla sektörel ERP sistemimizi anında canlı test edin.",
                  "Instantly explore our sectoral ERP suite with pre-loaded demo accounts.",
                  "Εξερευνήστε άμεσα το τομεακό ERP μας με έτοιμους λογαριασμούς demo."
                )}
              </p>
            </div>

            {/* Quick Demo Access Cards */}
            <div className="mb-6 space-y-2.5">
              <span className="block text-[10px] font-black uppercase tracking-wider text-white/40">
                {txt(
                  "CANLI DEMO HESAPLARI (TEK TIKLA GİRİŞ)",
                  "LIVE DEMO ACCOUNTS (1-CLICK ACCESS)",
                  "ΛΟΓΑΡΙΑΣΜΟΙ DEMO"
                )}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* autoLP Demo Card */}
                <div className="p-3 bg-gradient-to-br from-blue-950/40 to-slate-900/80 border border-blue-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-black text-blue-400">
                      <Car className="w-3.5 h-3.5" />
                      <span className="truncate">autoLP (Oto Galeri & Filo)</span>
                    </div>
                    <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                      demo@autolp.com
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(demoLoginLoading)}
                    onClick={() =>
                      onQuickDemoLogin("demo@autolp.com", "autolp1234", "/dashboard/autolp-demo?tab=fleet")
                    }
                    className="w-full py-2 px-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    {demoLoginLoading === "demo@autolp.com" ? (
                      <span>{txt("Giriş Yapılıyor...", "Logging In...", "Σύνδεση...")}</span>
                    ) : (
                      <>
                        <span className="truncate">
                          {txt("Oto Demoya Gir", "Open Auto Demo", "Είσοδος")}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </>
                    )}
                  </button>
                </div>

                {/* restateLP Demo Card */}
                <div className="p-3 bg-gradient-to-br from-sky-950/40 to-slate-900/80 border border-sky-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-black text-sky-400">
                      <Building2 className="w-3.5 h-3.5" />
                      <span className="truncate">restateLP (Emlak & Portföy)</span>
                    </div>
                    <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                      demo@restatelp.com
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(demoLoginLoading)}
                    onClick={() =>
                      onQuickDemoLogin(
                        "demo@restatelp.com",
                        "restatelp1234",
                        "/dashboard/restatelp-demo?tab=real_estate"
                      )
                    }
                    className="w-full py-2 px-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    {demoLoginLoading === "demo@restatelp.com" ? (
                      <span>{txt("Giriş Yapılıyor...", "Logging In...", "Σύνδεση...")}</span>
                    ) : (
                      <>
                        <span className="truncate">
                          {txt("Emlak Demoya Gir", "Open RE Demo", "Είσοδος")}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </>
                    )}
                  </button>
                </div>

                {/* horecaLP Demo Card */}
                <div className="p-3 bg-gradient-to-br from-emerald-950/40 to-slate-900/80 border border-emerald-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-black text-emerald-400">
                      <Hotel className="w-3.5 h-3.5" />
                      <span className="truncate">horecaLP (Otel & Restoran)</span>
                    </div>
                    <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                      demo@horecalp.com
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(demoLoginLoading)}
                    onClick={() =>
                      onQuickDemoLogin(
                        "demo@horecalp.com",
                        "horecalp1234",
                        "/dashboard/horecalp-demo?tab=hotel-rooms"
                      )
                    }
                    className="w-full py-2 px-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    {demoLoginLoading === "demo@horecalp.com" ? (
                      <span>{txt("Giriş Yapılıyor...", "Logging In...", "Σύνδεση...")}</span>
                    ) : (
                      <>
                        <span className="truncate">
                          {txt("Otel & POS Demoya Gir", "Open Hotel & POS Demo", "Είσοδος")}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </>
                    )}
                  </button>
                </div>

                {/* bookLP Demo Card */}
                <div className="p-3 bg-gradient-to-br from-amber-950/40 to-slate-900/80 border border-amber-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-400">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span className="truncate">bookLP (Kitabevi & Yayınevi)</span>
                    </div>
                    <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                      demo@booklp.com
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(demoLoginLoading)}
                    onClick={() =>
                      onQuickDemoLogin(
                        "demo@booklp.com",
                        "booklp1234",
                        "/dashboard/booklp-demo?tab=products"
                      )
                    }
                    className="w-full py-2 px-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    {demoLoginLoading === "demo@booklp.com" ? (
                      <span>{txt("Giriş Yapılıyor...", "Logging In...", "Σύνδεση...")}</span>
                    ) : (
                      <>
                        <span className="truncate">
                          {txt("Kitap Demoya Gir", "Open Book Demo", "Είσοδος")}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </>
                    )}
                  </button>
                </div>

                {/* shopLP Demo Card */}
                <div className="p-3 bg-gradient-to-br from-indigo-950/40 to-slate-900/80 border border-indigo-500/30 rounded-xl flex flex-col justify-between gap-2.5 shadow-sm sm:col-span-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-black text-indigo-400">
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span className="truncate">shopLP (Perakende, E-Ticaret & Pazaryeri POS)</span>
                    </div>
                    <p className="text-[10px] text-white/60 font-mono mt-1 truncate">
                      demo@shoplp.com
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(demoLoginLoading)}
                    onClick={() =>
                      onQuickDemoLogin(
                        "demo@shoplp.com",
                        "shoplp1234",
                        "/dashboard/shoplp-demo?tab=products"
                      )
                    }
                    className="w-full py-2 px-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-black transition-all flex items-center justify-center gap-1 shadow-md cursor-pointer disabled:opacity-50 active:scale-95"
                  >
                    {demoLoginLoading === "demo@shoplp.com" ? (
                      <span>{txt("Giriş Yapılıyor...", "Logging In...", "Σύνδεση...")}</span>
                    ) : (
                      <>
                        <span className="truncate">
                          {txt("Perakende Demoya Gir", "Open Shop Demo", "Είσοδος")}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="relative flex py-2 items-center mb-2">
              <div className="flex-grow border-t border-white/10"></div>
              <span className="flex-shrink mx-3 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                {txt(
                  "Veya Özel Demo Randevusu Alın",
                  "Or Request Custom Meeting",
                  "Ή Κλείστε Ραντεβού"
                )}
              </span>
              <div className="flex-grow border-t border-white/10"></div>
            </div>

            {demoStatus.type === "success" ? (
              <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-6 rounded-2xl text-center text-sm font-semibold">
                {demoStatus.text}
              </div>
            ) : (
              <form onSubmit={onDemoSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                    {txt("Adınız Soyadınız", "Your Name", "Ονοματεπώνυμο")}
                  </label>
                  <input
                    type="text"
                    required
                    value={demoForm.name}
                    onChange={(e) => setDemoForm({ ...demoForm, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                    {txt(
                      "İşletme / Mağaza Adı",
                      "Business / Store Name",
                      "Όνομα Επιχείρησης / Καταστήματος"
                    )}
                  </label>
                  <input
                    type="text"
                    required
                    value={demoForm.storeName}
                    onChange={(e) => setDemoForm({ ...demoForm, storeName: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                    {txt("Sektör", "Sector", "Τομέας")}
                  </label>
                  <select
                    value={demoForm.storeType}
                    onChange={(e) =>
                      setDemoForm({ ...demoForm, storeType: e.target.value as any })
                    }
                    className="w-full px-4 py-3 bg-[#0A0A0E] border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                  >
                    <option value="motor_vehicle">
                      {txt("Otomotiv (AutoLP)", "Automotive (AutoLP)", "Αυτοκίνητα (AutoLP)")}
                    </option>
                    <option value="real_estate">
                      {txt(
                        "Gayrimenkul (REstateLP)",
                        "Real Estate (REstateLP)",
                        "Ακίνητα (REstateLP)"
                      )}
                    </option>
                    <option value="product">
                      {txt("Perakende & Mağaza (ShopLP)", "Retail (ShopLP)", "Λιανική (ShopLP)")}
                    </option>
                    <option value="bookstore">
                      {txt(
                        "Kitap & Yayınevi (BookLP)",
                        "Books & Publishing (BookLP)",
                        "Βιβλιοπωλείο & Εκδόσεις (BookLP)"
                      )}
                    </option>
                    <option value="restaurant">
                      {txt(
                        "Cafe & Restoran (HoReCaLP)",
                        "Cafe & Restaurant (HoReCaLP)",
                        "Καφετέρια & Εστιατόριο (HoReCaLP)"
                      )}
                    </option>
                    <option value="hotel">
                      {txt(
                        "Otel & Konaklama (HotelLP)",
                        "Hotel & Accommodation (HotelLP)",
                        "Ξενοδοχείο & Διαμονή (HotelLP)"
                      )}
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                      {txt("Telefon", "Phone", "Τηλέφωνο")}
                    </label>
                    <input
                      type="tel"
                      required
                      value={demoForm.phone}
                      onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value })}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                      {txt("E-posta", "Email", "E-mail")}
                    </label>
                    <input
                      type="email"
                      required
                      value={demoForm.email}
                      onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-white/40 mb-1.5">
                    {txt("Ek Notlar", "Additional Notes", "Επιπλέον Σημειώσεις")}
                  </label>
                  <textarea
                    rows={2}
                    value={demoForm.notes}
                    onChange={(e) => setDemoForm({ ...demoForm, notes: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-indigo-500 transition-all resize-none"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={demoStatus.type === "loading"}
                    className="flex-1 py-4 bg-white hover:bg-indigo-600 hover:text-white text-black rounded-xl font-black text-xs uppercase tracking-widest transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                  >
                    {demoStatus.type === "loading"
                      ? txt("Gönderiliyor...", "Sending...", "Στέλνεται...")
                      : txt("Talebi Gönder", "Send Request", "Υποβολή Αιτήματος")}
                  </button>

                  <a
                    href={`https://wa.me/905488902309?text=${encodeURIComponent(
                      `Merhaba, LookPrice demo randevusu ve bilgi almak istiyorum.${
                        demoForm.name ? `\nAd Soyad: ${demoForm.name}` : ""
                      }${demoForm.storeName ? `\nİşletme: ${demoForm.storeName}` : ""}${
                        demoForm.storeType ? `\nSektör: ${demoForm.storeType}` : ""
                      }`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-4 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-emerald-500/20 cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {txt("WhatsApp", "WhatsApp", "WhatsApp")}
                  </a>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
