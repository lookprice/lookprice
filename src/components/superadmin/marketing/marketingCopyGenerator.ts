import { SECTOR_CONFIGS } from './marketingSectorConfigs';
import type { MarketingCopyParams } from './marketingTypes';

// Format URLs cleanly for visual brochure/PDF display so long preview hostnames never overflow
export function formatBrochureDisplayUrl(rawUrl: string): string {
  if (!rawUrl) return 'lookprice.net';
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const isInternalPreview =
      host.includes('run.app') ||
      host.includes('replit') ||
      host.includes('localhost') ||
      host.includes('127.0.0.1') ||
      host.includes('aistudio');
    const cleanHost = isInternalPreview ? 'lookprice.net' : parsed.host;
    return `${cleanHost}${parsed.pathname === '/' ? '' : parsed.pathname}`;
  } catch {
    return rawUrl.replace(/^https?:\/\//i, '');
  }
}

// Generate clean, corporate, emoji-free copy following the 3-stage narrative
export function generateMarketingCopy(params: MarketingCopyParams): { subject: string; body: string } {
  const {
    selectedSector,
    selectedTone,
    activeChannel,
    businessName,
    contactPerson,
    branchCount,
    city,
    customWebDemoUrl,
    customSectorDemoUrl,
    demoLoginEmail,
    demoLoginPass,
    includeCredentials,
    senderName,
    senderPhone,
    baseOrigin
  } = params;

  const cfg = SECTOR_CONFIGS[selectedSector];
  const cleanBiz = businessName.trim() || 'Değerli İşletmemiz';
  const cleanPerson = contactPerson.trim() ? `Sayın ${contactPerson.trim()}` : `${cleanBiz} Yönetimi`;
  const cleanCity = city.trim() ? `${city.trim()} bölgesindeki ` : '';
  const branchPhrase = branchCount > 1 ? `${branchCount} şubeli yapınız` : 'işletmeniz';

  const customizationSummaryLines = cfg.customizationSteps
    .map((s) => `${s.stepNumber}. ${s.title}: ${s.desc}`)
    .join('\n');

  const pillarsSummaryLines = cfg.valuePillars
    .slice(0, 5)
    .map((p) => `— ${p.title}: ${p.desc}`)
    .join('\n');

  const credentialsBlock = includeCredentials
    ? `\n YÖNETİM PANELİ CANLI TEST GİRİŞİ:\nPanel Giriş Adresi: ${baseOrigin}/login\nKullanıcı E-Posta: ${demoLoginEmail}\nŞifre: ${demoLoginPass}`
    : '';

  const demoLinksBlock = `CANLI VİTRİN & SİSTEM DEMOLARI:\n— Kurumsal Web Vitrini: ${customWebDemoUrl}\n— ${cfg.shortLabel} Sektörel Vitrin: ${customSectorDemoUrl}${credentialsBlock}`;

  if (activeChannel === 'whatsapp') {
    let intro = '';
    if (selectedTone === 'direct_hook') {
      intro = `Merhaba ${cleanPerson},\n\n${cleanCity}${cleanBiz} için kurumsal web sitenizi hazırladık. Web siteniz şu an teslime ve yayına hazır durumda.\n\nSize ulaşmamızın ilk sebebi; dışarıdan ajans beklemeye veya kod yazmaya gerek kalmadan, hazırladığımız bu kurumsal web sitesini kendi yönetim panelinizden dakikalar içinde nasıl kişiselleştirebileceğinizi göstermektir:`;
    } else if (selectedTone === 'consultative') {
      intro = `Merhaba ${cleanPerson},\n\n${cleanCity}${cleanBiz} markanızın dijital vitrinini inceledik ve işletmeniz için modern, yönetim panelli kurumsal web sitenizi hazırladık.\n\nKurumsal web sitenizi teslim aldığınızda, tamamen kendi kontrolünüzde olan yönetim panelinizden şu 3 adımla sitenizi dilediğiniz an kişiselleştirebilirsiniz:`;
    } else if (selectedTone === 'executive') {
      intro = `Sayın ${cleanPerson},\n\n${cleanBiz} için yönetim panelli kurumsal web siteniz hazırlandı. Aylarca süren tasarım süreçleri olmadan, sitenizi kendi panelinizden markanıza göre hemen özelleştirip yayına alabilirsiniz:`;
    } else {
      intro = `Merhaba ${cleanPerson},\n\n${cleanCity}${cleanBiz} (${branchPhrase}) için hem kurumsal web sitenizi hazır hale getirdik hem de tüm şubelerinizi tek merkezden yönetebileceğiniz bulut altyapısını kurguladık.\n\nÖncelikle, hazır olan kurumsal web sitenizi kendi panelinizden nasıl kişiselleştirebilirsiniz?`;
    }

    const body = `${intro}

WEB SİTENİZİ NASIL KİŞİSELLEŞTİRİRSİNİZ?
${customizationSummaryLines}

PEKİ DAHA FAZLASI MI LAZIM? BÜYÜK RESMİ KEŞFEDİN:
${cfg.sweetenerLead}

${pillarsSummaryLines}

${demoLinksBlock}

Uygun olduğunuzda 10 dakikalık kısa bir çevrimiçi veya yüz yüze görüşmede, ${cleanBiz} için hazırladığımız web vitrinini ve çok şubeli yönetim panelini canlı olarak göstermek isteriz.

Saygılarımızla,
${senderName}
İletişim: ${senderPhone}
Web: https://lookprice.net`;

    return {
      subject: `${cleanBiz} — Kurumsal Web Siteniz Hazır (Kişiselleştirme & ${cfg.productBrand})`,
      body
    };
  }

  if (activeChannel === 'instagram') {
    const body = `Merhaba ${cleanBiz} Ekibi,

Markanız için yönetim panelli kurumsal web sitenizi hazırladık. Sitenizi herhangi bir teknik bilgiye ihtiyaç duymadan; kendi logonuz, kurumsal renkleriniz, çoklu dil (TR/EN/EL) desteğiniz ve kendi alan adınızla (domain) yönetim panelinizden dakikalar içinde kişiselleştirerek teslim alabilirsiniz.

Üstelik web sitenizi yönettiğiniz bu panel, ${branchPhrase} için geleneksel masaüstü programların ötesinde tam kapsamlı bir bulut yönetim gücü sunar:
— ${cfg.valuePillars[0].title}
— ${cfg.valuePillars[1].title}
— ${cfg.valuePillars[2].title}
— ${cfg.valuePillars[4].title}

Hazırladığımız canlı örnekleri incelemek için:
Kurumsal Web: ${customWebDemoUrl}
${cfg.shortLabel} Vitrini: ${customSectorDemoUrl}${
      includeCredentials ? `\nPanel Test Girişi (${baseOrigin}/login): ${demoLoginEmail} / Şifre: ${demoLoginPass}` : ''
    }

Size özel kurguladığımız web sitenizi ve yönetim panelini paylaşabilmemiz için yetkilinizin WhatsApp veya telefon numarasını iletebilir misiniz?

${senderName} | lookprice.net`;

    return {
      subject: `${cleanBiz} Kurumsal Web Vitrini`,
      body
    };
  }

  // Email channel
  const subject = `${cleanBiz} | Kurumsal Web Siteniz Teslime Hazır — Kişiselleştirme ve Çok Şubeli Yönetim Çözümü`;
  const body = `Sayın ${cleanPerson},

${cleanCity}${cleanBiz} markanız için modern, mobil uyumlu ve yönetim panelli kurumsal web sitenizi hazırladık.

Size ulaşmamızın temel amacı; hiçbir ajans bağımlılığı veya teknik kodlama süreci olmadan, hazır durumdaki kurumsal web sitenizi kendi yönetim panelinizden nasıl kişiselleştirebileceğinizi ve ardından bu altyapıyla ${branchPhrase} operasyonlarını nasıl tek merkezden yönetebileceğinizi paylaşmaktır.

------------------------------------------------------------------------
1. BÖLÜM: KURUMSAL WEB SİTENİZ HAZIR — NASIL KİŞİSELLEŞTİRİRSİNİZ?
------------------------------------------------------------------------
Size teslim edeceğimiz yönetim paneline giriş yaptığınız andan itibaren web sitenizin tüm kontrolü sizdedir:

${customizationSummaryLines}

------------------------------------------------------------------------
2. BÖLÜM: BÜYÜK RESİM — WEB SİTENİZİN ARKASINDAKİ ${cfg.productBrand.toUpperCase()} GÜCÜ
------------------------------------------------------------------------
${cfg.sweetenerLead}

${cfg.valuePillars.map((p) => `[${p.code}] ${p.title}\n${p.desc}`).join('\n\n')}

------------------------------------------------------------------------
CANLI İNCELEME VE TEST BAĞLANTILARI
------------------------------------------------------------------------
${demoLinksBlock}

${cleanBiz} yönetimine özel hazırladığımız bu yapıyı, kendi kurumsal logonuz ve örnek verilerinizle canlı olarak sunmak üzere bu hafta içinde 15 dakikalık bir tanışma toplantısı planlamaktan memnuniyet duyarız.

Çalışmalarınızda başarılar dileriz.

Saygılarımızla,
${senderName}
Telefon / WhatsApp: ${senderPhone}
Kurumsal Web: https://lookprice.net`;

  return { subject, body };
}
