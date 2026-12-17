import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Building2, User } from 'lucide-react';

interface QuickCariModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTr: boolean;
  onSubmit: (data: {
    type: 'company' | 'customer';
    title: string; // matches title for company / name for customer
    phone?: string;
    email?: string;
    tax_office?: string;
    tax_number?: string;
    currency?: string;
    address?: string;
    delivery_address?: string;
  }) => void;
  initialValue?: string;
}

export const QuickCariModal: React.FC<QuickCariModalProps> = ({
  isOpen,
  onClose,
  isTr,
  onSubmit,
  initialValue = "",
}) => {
  const [type, setType] = useState<'company' | 'customer'>('company');
  const [title, setTitle] = useState(initialValue);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [taxOffice, setTaxOffice] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [currency, setCurrency] = useState("TRY");
  const [address, setAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  React.useEffect(() => {
    setTitle(initialValue);
  }, [initialValue]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      type,
      title: title.trim(),
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      tax_office: type === 'company' ? taxOffice.trim() || undefined : undefined,
      tax_number: type === 'company' ? taxNumber.trim() || undefined : undefined,
      currency,
      address: address.trim() || undefined,
      delivery_address: type === 'company' ? deliveryAddress.trim() || undefined : undefined,
    });
    // Reset form
    setPhone("");
    setEmail("");
    setTaxOffice("");
    setTaxNumber("");
    setCurrency("TRY");
    setAddress("");
    setDeliveryAddress("");
  };

  const modalNode = (
    <AnimatePresence>
      <div className="fixed inset-0 z-[1050] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative w-full max-w-md h-[100dvh] max-h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col bg-white rounded-none sm:rounded-2xl shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-3 border-b border-slate-800 bg-slate-900 text-white shrink-0 gap-2">
            <h3 className="text-sm sm:text-base font-semibold uppercase tracking-wider flex items-center gap-2 truncate min-w-0">
              <Building2 className="h-4 w-4 sm:h-5 sm:w-5 text-rose-400 shrink-0" />
              <span className="truncate">{isTr ? "Hızlı Cari Kart Oluştur" : "Quick Add Cari Account"}</span>
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>{isTr ? "Kapat" : "Close"}</span>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="flex-1 min-h-0 p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3.5 overflow-y-auto overscroll-contain">
            {/* Cari Type Selector */}
            <div>
              <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "Cari Türü" : "Cari Type"}</label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setType('company')}
                  className={`py-2 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${type === 'company' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  {isTr ? "Kurumsal (Firma)" : "Corporate (Company)"}
                </button>
                <button
                  type="button"
                  onClick={() => setType('customer')}
                  className={`py-2 px-3 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 ${type === 'customer' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  <User className="h-3.5 w-3.5" />
                  {isTr ? "Bireysel (Müşteri)" : "Individual (Customer)"}
                </button>
              </div>
            </div>

            {/* Account Title or Customer Name */}
            <div>
              <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">
                {type === 'company' 
                  ? (isTr ? "Cari Hesap / Ticari Ünvan *" : "Business Title *") 
                  : (isTr ? "Müşteri Adı Soyadı *" : "Customer Name *")}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'company' ? (isTr ? "örn: Akdeniz İnşaat Ltd." : "Company name") : (isTr ? "örn: Ahmet Yılmaz" : "Customer name")}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
              />
            </div>

            {/* Contact Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "Telefon" : "Phone"}</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+90 (548) 000 0000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "E-Posta" : "Email"}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@e-mail.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
                />
              </div>
            </div>

            {/* Currency */}
            <div>
              <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "Cari Para Birimi" : "Currency"}</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none bg-white font-medium text-slate-700 text-sm"
              >
                <option value="TRY">TRY (₺)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            {/* Address Details */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "Fatura Adresi" : "Billing Address"}</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isTr ? "Cari hesabın resmi fatura adresi" : "Physical billing address"}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
                />
              </div>

              {type === 'company' && (
                <div>
                  <label className="text-[10px] font-medium text-rose-500 uppercase tracking-wider block mb-1.5">{isTr ? "Sevk Adresi (2. Alternatif Adres)" : "Delivery / Dispatch Address"}</label>
                  <textarea
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder={isTr ? "Sevkiyat ve irsaliyeler için ikinci alternatif sevk adresi" : "Alternative delivery address"}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
                  />
                </div>
              )}
            </div>

            {/* Tax specs (rendered ONLY for Corporate) */}
            {type === 'company' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "Vergi Dairesi" : "Tax Office"}</label>
                  <input
                    type="text"
                    value={taxOffice}
                    onChange={(e) => setTaxOffice(e.target.value)}
                    placeholder={isTr ? "Lefkoşa Vergi Dairesi" : "Tax Office Location"}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block mb-1.5">{isTr ? "Vergi Numarası" : "Tax Number / VKN"}</label>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="12345678"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none font-medium text-slate-700 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-medium uppercase tracking-widest text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                {isTr ? "İptal" : "Cancel"}
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-medium uppercase tracking-widest text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-md active:scale-95"
              >
                {isTr ? "Cariyi Kaydet" : "Register Cari"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
