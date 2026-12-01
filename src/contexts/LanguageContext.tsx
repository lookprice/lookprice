import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';

type Language = 'tr' | 'en' | 'el';
type LanguageScope = 'panel' | 'storefront' | 'platform';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  scope: LanguageScope;
}

const STORAGE_KEYS: Record<LanguageScope, string> = {
  panel: 'panel_lang',
  storefront: 'storefront_lang',
  platform: 'platform_lang',
};

const VALID_LANGS: Language[] = ['tr', 'en', 'el'];

function readScopedLang(scope: LanguageScope): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS[scope]) as Language | null;
    if (saved && VALID_LANGS.includes(saved)) {
      return saved;
    }
  } catch {}
  return 'tr';
}

function isCustomStoreDomain(): boolean {
  if (typeof window === 'undefined') return false;
  if ((window as any).__CUSTOM_STORE_SLUG__) return true;
  const host = window.location.hostname.toLowerCase();
  if (!host) return false;
  if (host === 'enrakipsiz.com' || host === 'www.enrakipsiz.com') return false;
  const mainDomains = [
    'lookprice.net',
    'www.lookprice.net',
    'localhost',
    '0.0.0.0',
    '127.0.0.1',
    'onrender.com',
  ];
  const isPlatformHost =
    mainDomains.some((d) => host === d || host.endsWith(`.${d}`)) ||
    host.includes('.run.app') ||
    host.includes('.google.com') ||
    host.includes('webcontainer');
  return !isPlatformHost;
}

export function getLanguageScope(pathname: string): LanguageScope {
  const path = (pathname || '/').toLowerCase();

  // 1. Management / Operator / Admin / Staff Panels — strictly isolated from storefront language
  if (
    path.startsWith('/dashboard') ||
    path.startsWith('/admin') ||
    path.startsWith('/superadmin') ||
    path.startsWith('/personel') ||
    /^\/s\/[^/]+\/personel(\/|$)/.test(path)
  ) {
    return 'panel';
  }

  // 2. Explicit Storefront / Public Store / Customer Showcase Routes
  if (
    path.startsWith('/s/') ||
    path.startsWith('/store/') ||
    path.startsWith('/magaza/') ||
    path.startsWith('/p/') ||
    path.startsWith('/scan/') ||
    path.startsWith('/digital-menu') ||
    path.startsWith('/mulk-takip') ||
    path.startsWith('/quotation/') ||
    path.startsWith('/guest-checkout') ||
    path.startsWith('/checkout/') ||
    path.startsWith('/portal') ||
    path === '/profile' ||
    path === '/orders' ||
    path === '/return'
  ) {
    return 'storefront';
  }

  // 3. Custom domain root / store subpaths (excluding platform auth & legal routes)
  if (
    isCustomStoreDomain() &&
    !path.startsWith('/login') &&
    !path.startsWith('/register') &&
    !path.startsWith('/forgot-password') &&
    !path.startsWith('/reset-password') &&
    !path.startsWith('/contract/') &&
    !path.startsWith('/privacy') &&
    !path.startsWith('/terms') &&
    !path.startsWith('/data-deletion')
  ) {
    return 'storefront';
  }

  // 4. Platform landing pages, auth, and global routes
  return 'platform';
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const scope = useMemo(() => getLanguageScope(location.pathname), [location.pathname]);

  const [panelLang, setPanelLang] = useState<Language>(() => readScopedLang('panel'));
  const [storefrontLang, setStorefrontLang] = useState<Language>(() => readScopedLang('storefront'));
  const [platformLang, setPlatformLang] = useState<Language>(() => readScopedLang('platform'));

  const lang: Language =
    scope === 'panel' ? panelLang : scope === 'storefront' ? storefrontLang : platformLang;

  const setLang = useCallback(
    (nextLang: Language) => {
      if (!VALID_LANGS.includes(nextLang)) return;
      try {
        localStorage.setItem(STORAGE_KEYS[scope], nextLang);
      } catch {}
      if (scope === 'panel') setPanelLang(nextLang);
      else if (scope === 'storefront') setStorefrontLang(nextLang);
      else setPlatformLang(nextLang);
    },
    [scope]
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, scope }), [lang, setLang, scope]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

