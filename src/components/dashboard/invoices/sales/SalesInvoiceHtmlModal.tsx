import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Printer, Loader2, Maximize2, Minimize2, ArrowUp, ArrowDown } from 'lucide-react';

interface SalesInvoiceHtmlModalProps {
  isOpen: boolean;
  onClose: () => void;
  htmlContent: string;
  htmlLoading: boolean;
  isTr: boolean;
}

export const SalesInvoiceHtmlModal: React.FC<SalesInvoiceHtmlModalProps> = ({
  isOpen,
  onClose,
  htmlContent,
  htmlLoading,
  isTr
}) => {
  const [iframeReady, setIframeReady] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  React.useEffect(() => {
    setIframeReady(false);
  }, [htmlContent]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const scrollIframeTo = (pos: 'top' | 'bottom') => {
    const iframe = document.getElementById('sales-invoice-iframe') as HTMLIFrameElement | null;
    if (iframe?.contentWindow) {
      const win = iframe.contentWindow;
      win.scrollTo({
        top: pos === 'top' ? 0 : win.document.documentElement.scrollHeight || 9999,
        behavior: 'smooth'
      });
    }
  };

  const getStyledHtml = (html: string) => {
    if (!html) return '';
    const printStyles = `
      <style id="a4-print-styles">
        @media screen {
          html, body {
            background-color: #f1f5f9 !important;
            margin: 0 !important;
            padding: 12px !important;
          }
          body {
            width: 100% !important;
            max-width: 960px !important;
            margin: 0 auto !important;
            padding: 24px !important;
            background-color: #ffffff !important;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08) !important;
            box-sizing: border-box !important;
            border-radius: 8px !important;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
          }
          table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: auto !important;
            box-sizing: border-box !important;
          }
        }

        @media print {
          @page {
            size: A4 portrait !important;
            margin: 6mm 8mm 6mm 8mm !important;
          }
          html, body {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-size: 10px !important;
            line-height: 1.25 !important;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            box-sizing: border-box !important;
          }
          table {
            width: 100% !important;
            max-width: 100% !important;
            table-layout: auto !important;
            border-collapse: collapse !important;
            box-sizing: border-box !important;
            margin: 0 0 6px 0 !important;
          }
          table tr {
            page-break-inside: avoid !important;
          }
          td, th {
            padding: 3px 4px !important;
            font-size: 9.5px !important;
            line-height: 1.2 !important;
            box-sizing: border-box !important;
            word-break: break-word !important;
          }
          img {
            max-height: 65px !important;
            max-width: 180px !important;
            object-fit: contain !important;
          }
          .invoice-notes-box {
            margin-top: 6px !important;
            padding: 6px 10px !important;
            border: 1px solid #000 !important;
            font-size: 9.5px !important;
            line-height: 1.25 !important;
            page-break-inside: auto !important;
          }
          h1, h2, h3, h4, p, div {
            margin-top: 2px !important;
            margin-bottom: 2px !important;
          }
        }
      </style>
    `;
    if (html.includes("</head>")) {
      return html.replace("</head>", `${printStyles}</head>`);
    } else if (html.includes("<head>")) {
      return html.replace("<head>", `<head>${printStyles}`);
    } else {
      return printStyles + html;
    }
  };

  const modalNode = (
    <AnimatePresence>
      <div
        className={`fixed inset-0 z-[999] operator-compact-layout operator-modal-portal flex items-end sm:items-center justify-center ${isFullscreen ? 'p-0' : 'p-0 sm:p-4'} bg-slate-950/75 backdrop-blur-xs overflow-hidden`}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setIsFullscreen(false);
            onClose();
          }
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className={`bg-white shadow-2xl w-full flex flex-col overflow-hidden transition-all duration-200 ${
            isFullscreen 
              ? 'fixed inset-0 w-screen h-[100dvh] max-w-none max-h-none rounded-none' 
              : 'max-w-6xl h-[100dvh] max-h-[100dvh] sm:h-[88dvh] sm:max-h-[90dvh] rounded-none sm:rounded-2xl border-0 sm:border border-slate-200'
          }`}
        >
          <div className="px-3 py-2.5 sm:px-6 sm:py-3 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 border-b border-slate-800 flex justify-between items-center gap-2 bg-slate-900 text-white shrink-0">
            <h3 className="text-xs sm:text-base font-semibold text-white truncate min-w-0">{isTr ? 'E-Fatura Resmi Görseli' : 'E-Invoice Preview'}</h3>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => scrollIframeTo('top')}
                  className="px-2 py-1 hover:bg-slate-700 rounded text-slate-200 text-xs font-medium flex items-center gap-1 transition cursor-pointer"
                  title={isTr ? 'En Üste Çık' : 'Scroll to Top'}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{isTr ? 'Üst' : 'Top'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollIframeTo('bottom')}
                  className="px-2 py-1 hover:bg-slate-700 rounded text-slate-200 text-xs font-medium flex items-center gap-1 transition cursor-pointer"
                  title={isTr ? 'En Alta İn' : 'Scroll to Bottom'}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{isTr ? 'Alt' : 'Bottom'}</span>
                </button>
              </div>
              <button 
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer"
                title={isFullscreen ? (isTr ? "Pencere Boyutuna Dön" : "Exit Fullscreen") : (isTr ? "Tam Ekran Görünüm" : "Fullscreen")}
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5 text-indigo-400" /> : <Maximize2 className="h-3.5 w-3.5 text-indigo-400" />}
                <span className="hidden sm:inline font-semibold">{isFullscreen ? (isTr ? "Küçült" : "Windowed") : (isTr ? "Tam Ekran" : "Fullscreen")}</span>
              </button>
              <button 
                type="button"
                onClick={() => {
                  const iframe = document.getElementById('sales-invoice-iframe') as HTMLIFrameElement;
                  if (iframe?.contentWindow) {
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                  }
                }} 
                className="px-3 py-1.5 bg-indigo-600 text-white hover:bg-indigo-500 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isTr ? 'Yazdır' : 'Print'}</span>
              </button>
              <button 
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  onClose();
                }} 
                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
                title={isTr ? "Kapat (ESC)" : "Close (ESC)"}
              >
                <X className="h-4 w-4" />
                <span>{isTr ? 'Kapat' : 'Close'}</span>
              </button>
            </div>
          </div>
          
          <div className={`relative flex-1 min-h-0 overflow-auto bg-slate-100/90 ${isFullscreen ? 'p-2 sm:p-4' : 'p-3 sm:p-5'} flex justify-center`}>
            {(htmlLoading || !iframeReady) && (
               <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100/90 backdrop-blur-xs gap-4 z-10 transition-opacity duration-300">
                 <Loader2 className="h-10 w-10 text-indigo-600 animate-spin" />
                 <p className="text-sm font-medium text-slate-500 animate-pulse uppercase tracking-widest">{isTr ? 'Görsel Hazırlanıyor...' : 'Preparing Preview...'}</p>
               </div>
            )}
            <iframe 
              id="sales-invoice-iframe"
              srcDoc={getStyledHtml(htmlContent)}
              onLoad={() => setIframeReady(true)}
              className={`w-full h-full bg-white shadow-md rounded-2xl min-h-[50dvh] border-0 transition-opacity duration-300 ${
                iframeReady && !htmlLoading ? 'opacity-100' : 'opacity-0'
              }`}
              title="Invoice Preview"
              referrerPolicy="no-referrer"
            />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};
