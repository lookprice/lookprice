export type ContractLanguagePair = "TR-EN" | "TR-RU" | "TR-DE" | "TR-AR" | "TR-FA";

export interface BilingualClause {
  articleNo: string;
  trArticleNo: string;
  secondArticleNo: string;
  trTitle: string;
  trBody: string;
  secondTitle: string;
  secondBody: string;
}

export interface BilingualContractData {
  pair: ContractLanguagePair;
  secondLangName: string;
  isRtlSecond?: boolean;
  documentTitleTr: string;
  documentTitleSecond: string;
  counterpartSectionBadge: string;
  clauses: BilingualClause[];
}

export const CONTRACT_LANGUAGE_PAIRS: Array<{
  code: ContractLanguagePair;
  label: string;
  secondLangLabel: string;
}> = [
  { code: "TR-EN", label: "Türkçe + İngilizce (TR-EN)", secondLangLabel: "English" },
  { code: "TR-RU", label: "Türkçe + Rusça (TR-RU)", secondLangLabel: "Русский" },
  { code: "TR-DE", label: "Türkçe + Almanca (TR-DE)", secondLangLabel: "Deutsch" },
  { code: "TR-AR", label: "Türkçe + Arapça (TR-AR)", secondLangLabel: "العربية" },
  { code: "TR-FA", label: "Türkçe + Farsça (TR-FA)", secondLangLabel: "فارسی" },
];

export function buildBilingualContractContent(params: {
  pair: ContractLanguagePair;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  agencyName: string;
  brokerName: string;
  agencyCountry: string;
  agencyEmail: string;
  commissionRate: number;
  bonusRate: number;
  leadProtectionDays: number;
  optionHoldHours: number;
  contractNumber: string;
  validUntil: string;
}): BilingualContractData {
  const {
    pair,
    companyName,
    companyAddress,
    agencyName,
    brokerName,
    agencyCountry,
    commissionRate,
    bonusRate,
    leadProtectionDays,
    optionHoldHours,
    validUntil,
  } = params;

  const trClauses = [
    {
      no: "MADDE 1",
      title: "Taraflar ve Yetkilendirme Konusu",
      body: `İşbu Uluslararası Proje Satış ve Aracılık Sözleşmesi, ${companyAddress} adresinde mukim ${companyName} ("Geliştirici") ile ${agencyCountry} menşeli ${agencyName} (Yetkili: ${brokerName}, "Acente") arasında, Geliştirici'nin KKTC portföyündeki mevcut ve yeni konut/ticari projelerinin tanıtımı ve aracılık satışları için akdedilmiştir.`,
    },
    {
      no: "MADDE 2",
      title: "Komisyon Oranı, Bonus ve Hak Ediş",
      body: `Acente aracılığıyla satış sözleşmesi imzalanan ve peşinatı Geliştirici hesabına eksiksiz aktarılan her bağımsız bölüm için net satış bedeli üzerinden %${commissionRate} standart aracılık komisyonu ödenir. Yıllık hedef hacminin aşılması halinde ilave %${bonusRate} performans bonusu uygulanır.`,
    },
    {
      no: "MADDE 3",
      title: "Müşteri Zimmetleme (Lead Protection) ve Opsiyon",
      body: `Acente, yatırımcı adayını proje ofisi ziyareti veya online sunum öncesinde ProjeLP Canlı Veri Odası üzerinden kayıt altına almakla yükümlüdür. Onaylanan müşteri kayıtları ${leadProtectionDays} gün boyunca Acente adına korunur. Bağımsız bölüm opsiyon talepleri onay tarihinden itibaren en fazla ${optionHoldHours} saat geçerlidir.`,
    },
    {
      no: "MADDE 4",
      title: "Canlı Veri Odası, Fiyat Bütünlüğü ve Gizlilik",
      body: `Geliştirici'nin tüm güncel fiyat listeleri, kapı numarası müsaitlikleri, 4K medya ve teknik kat planları yalnızca ProjeLP Canlı Veri Odası üzerinden sağlanır. Acente, güncel olmayan belge kullanmamayı, yetkisiz fiyat indirimi taahhüdünde bulunmamayı ve erişim bilgilerini üçüncü şahıslarla paylaşmamayı taahhüt eder.`,
    },
    {
      no: "MADDE 5",
      title: "Süre, Dijital İcra, Erişim Yetkisi ve Yetkili Mahkeme",
      body: `İşbu sözleşme imza tarihinde yürürlüğe girer ve ${validUntil} tarihine kadar geçerlidir. Geliştirici, sözleşme ihlali halinde Acente'nin dijital veri odası erişimini derhal askıya alma hakkını saklı tutar. Taraflar arasındaki uyuşmazlıklarda KKTC Girne Mahkemeleri yetkilidir. İki dil arasında yorum farkı doğması halinde Türkçe metin esas alınır.`,
    },
  ];

  const secondMap: Record<
    ContractLanguagePair,
    {
      langName: string;
      articleWord: string;
      counterpartBadge: string;
      isRtl?: boolean;
      docTitle: string;
      items: Array<{ title: string; body: string }>;
    }
  > = {
    "TR-EN": {
      langName: "English",
      articleWord: "ARTICLE",
      counterpartBadge: "ENGLISH — BINDING COUNTERPART TEXT",
      docTitle: "INTERNATIONAL REAL ESTATE AGENCY & PROJECT BROKERAGE AGREEMENT",
      items: [
        {
          title: "Parties & Scope of Authorization",
          body: `This International Project Sales & Brokerage Agreement is entered into between ${companyName}, located at ${companyAddress} ("Developer"), and ${agencyName} based in ${agencyCountry} (Authorized Representative: ${brokerName}, "Agency"), governing the marketing and sales brokerage of the Developer's current and upcoming residential and commercial developments in Northern Cyprus.`,
        },
        {
          title: "Commission Structure, Bonus & Entitlement",
          body: `For each completed unit sale introduced by the Agency where the sales contract is executed and the down payment is cleared in the Developer's account, the Developer shall pay a standard commission of ${commissionRate}% of the net sales price. Upon exceeding annual volume targets, an additional ${bonusRate}% performance bonus applies.`,
        },
        {
          title: "Client Registration (Lead Protection) & Unit Option",
          body: `The Agency must register prospective investors via the ProjeLP Live Data Room prior to any site visit or online presentation. Approved client registrations remain protected exclusively for the Agency for ${leadProtectionDays} calendar days. Approved unit option holds remain valid for up to ${optionHoldHours} hours.`,
        },
        {
          title: "Live Data Room, Price Integrity & Confidentiality",
          body: `All official price lists, live unit availability, 4K visuals, and technical floor plans are distributed exclusively through the ProjeLP Live Data Room. The Agency undertakes never to circulate outdated price lists, never to promise unauthorized discounts, and to keep portal credentials strictly confidential.`,
        },
        {
          title: "Term, Digital Execution, Access Control & Governing Law",
          body: `This Agreement takes effect upon execution and remains valid until ${validUntil}. In the event of breach, the Developer reserves the right to immediately revoke the Agency's digital Data Room access. This Agreement is governed by the laws of the TRNC with the Courts of Kyrenia (Girne) having exclusive jurisdiction. In case of discrepancy between the two texts, the Turkish text shall prevail.`,
        },
      ],
    },
    "TR-RU": {
      langName: "Русский",
      articleWord: "СТАТЬЯ",
      counterpartBadge: "РУССКИЙ — ЮРИДИЧЕСКИ ОБЯЗАТЕЛЬНЫЙ ТЕКСТ",
      docTitle: "МЕЖДУНАРОДНЫЙ АГЕНТСКИЙ ДОГОВОР ПО ПРОДАЖЕ НЕДВИЖИМОСТИ",
      items: [
        {
          title: "Стороны и предмет полномочий",
          body: `Настоящий Международный агентский договор заключен между компанией ${companyName}, расположенной по адресу ${companyAddress} («Застройщик»), и агентством ${agencyName}, зарегистрированным в ${agencyCountry} (Представитель: ${brokerName}, «Агентство»), в отношении продвижения и продажи жилых и коммерческих проектов Застройщика на Северном Кипре.`,
        },
        {
          title: "Комиссионное вознаграждение и бонусы",
          body: `За каждый проданный при посредничестве Агентства объект, по которому подписан договор купли-продажи и полностью получен первоначальный взнос, Застройщик выплачивает комиссию в размере ${commissionRate}% от чистой цены продажи. При выполнении годового плана применяется дополнительный бонус ${bonusRate}%.`,
        },
        {
          title: "Регистрация клиента и бронирование (опцион)",
          body: `Агентство обязано зарегистрировать потенциального инвестора в системе ProjeLP Live Data Room до визита или онлайн-презентации. Подтвержденная фиксация клиента действует ${leadProtectionDays} дней. Подтвержденный опцион на конкретный объект действует до ${optionHoldHours} часов.`,
        },
        {
          title: "Единая база данных, ценовая политика и конфиденциальность",
          body: `Все актуальные прайс-листы, наличие объектов, 4K-материалы и планировки предоставляются исключительно через ProjeLP Live Data Room. Агентство обязуется не использовать устаревшие файлы, не предлагать несогласованные скидки и не передавать данные доступа третьим лицам.`,
        },
        {
          title: "Срок действия, цифровая подпись и юрисдикция",
          body: `Договор вступает в силу с момента подписания и действует до ${validUntil}. При нарушении условий Застройщик вправе немедленно заблокировать доступ Агентства к порталу. Споры подлежат рассмотрению в судах г. Кирения (ТРСК). При расхождении текстов приоритет имеет текст на турецком языке.`,
        },
      ],
    },
    "TR-DE": {
      langName: "Deutsch",
      articleWord: "ARTIKEL",
      counterpartBadge: "DEUTSCH — VERBINDLICHER VERTRAGSTEXT",
      docTitle: "INTERNATIONALER PROJEKTVERTRIEBS- UND MAKLERVERTRAG",
      items: [
        {
          title: "Vertragsparteien und Vertragsgegenstand",
          body: `Dieser Internationale Vertriebs- und Maklervertrag wird zwischen ${companyName}, ansässig in ${companyAddress} („Bauträger“), und ${agencyName} aus ${agencyCountry} (Vertreten durch: ${brokerName}, „Agentur“) über die Vermarktung und Vermittlung der aktuellen und künftigen Bauprojekte des Bauträgers in Nordzypern geschlossen.`,
        },
        {
          title: "Provision, Bonusregelung und Fälligkeit",
          body: `Für jede durch die Agentur erfolgreich vermittelte Einheit mit unterzeichnetem Kaufvertrag und vollständig eingegangener Anzahlung zahlt der Bauträger eine Provision von ${commissionRate}% auf den Nettoverkaufspreis. Bei Erreichen des Jahresvolumens wird ein zusätzlicher Leistungsbonus von ${bonusRate}% gewährt.`,
        },
        {
          title: "Kundenschutz (Lead Protection) und Einheitenoption",
          body: `Die Agentur verpflichtet sich, Kaufinteressenten vor einer Besichtigung oder Online-Präsentation im ProjeLP Live Data Room zu registrieren. Genehmigte Kundenregistrierungen sind für ${leadProtectionDays} Tage exklusiv geschützt. Reservierungsoptionen für einzelne Einheiten gelten bis zu ${optionHoldHours} Stunden.`,
        },
        {
          title: "Live Data Room, Preisbindung und Vertraulichkeit",
          body: `Sämtliche verbindlichen Preislisten, Verfügbarkeiten, 4K-Medien und Grundrisse werden ausschließlich über den ProjeLP Live Data Room bereitgestellt. Die Agentur verpflichtet sich, keine veralteten Dokumente zu verwenden, keine unautorisierten Rabatte zuzusagen und Zugangsdaten streng vertraulich zu behandeln.`,
        },
        {
          title: "Laufzeit, Digitale Signatur, Sperrrecht und Gerichtsstand",
          body: `Dieser Vertrag tritt mit Unterzeichnung in Kraft und gilt bis zum ${validUntil}. Bei Vertragsverstößen ist der Bauträger berechtigt, den digitalen Portalzugang sofort zu sperren. Es gilt das Recht der TRNZ; ausschließlicher Gerichtsstand ist Girne (Kyrenia). Bei Abweichungen ist die türkische Fassung maßgeblich.`,
        },
      ],
    },
    "TR-AR": {
      langName: "العربية",
      articleWord: "المادة",
      counterpartBadge: "العربية — النص المقابل الملزم قانونياً",
      isRtl: true,
      docTitle: "اتفاقية الوكالة الدولية والوساطة لتسويق المشاريع العقارية",
      items: [
        {
          title: "الأطراف وموضوع التفويض",
          body: `أُبرمت اتفاقية الوساطة العقارية الدولية هذه بين شركة ${companyName} الكائنة في ${companyAddress} ("المطور") وشركة ${agencyName} المسجلة في ${agencyCountry} (الممثل المفوض: ${brokerName}، "الوكالة") لتسويق وبيع المشاريع السكنية والتجارية للمطور في شمال قبرص.`,
        },
        {
          title: "هيكل العمولة والمكافآت والاستحقاق",
          body: `عن كل وحدة عقارية يتم بيعها عن طريق الوكالة بعد توقيع عقد البيع وسداد الدفعة الأولى بالكامل، يدفع المطور عمولة قياسية بنسبة ${commissionRate}% من صافي سعر البيع، بالإضافة إلى مكافأة أداء بنسبة ${bonusRate}% عند تحقيق أهداف المبيعات السنوية.`,
        },
        {
          title: "حماية العملاء وتسجيل الخيارات",
          body: `تلتزم الوكالة بتسجيل بيانات المستثمر المحتمل عبر غرفة البيانات المباشرة ProjeLP قبل أي زيارة أو عرض. تظل حماية العميل سارية لمدة ${leadProtectionDays} يوماً، وتسري فترة حجز الخيار للوحدة لمدة أقصاها ${optionHoldHours} ساعة.`,
        },
        {
          title: "غرفة البيانات المباشرة وسرية المعلومات",
          body: `يتم توفير جميع قوائم الأسعار المحدثة والتوافر الفوري والملفات عالية الدقة حصرياً عبر ProjeLP. تتعهد الوكالة بعدم تداول ملفات قديمة أو تقديم خصومات غير معتمدة أو مشاركة بيانات الدخول مع أطراف ثالثة.`,
        },
        {
          title: "المدة والتوقيع الرقمي والاختصاص القضائي",
          body: `يسري هذا العقد من تاريخ توقيعه وحتى ${validUntil}. يحتفظ المطور بحق إيقاف صلاحية الدخول فوراً في حال المخالفة. تخضع هذه الاتفاقية لقوانين قبرص الشمالية ومحاكم غرنة، وعند الاختلاف يُعتمد النص التركي.`,
        },
      ],
    },
    "TR-FA": {
      langName: "فارسی",
      articleWord: "ماده",
      counterpartBadge: "فارسی — متن هم‌تراز الزام‌آور",
      isRtl: true,
      docTitle: "قرارداد بین‌المللی نمایندگی و فروش پروژه‌های ساختمانی",
      items: [
        {
          title: "طرفین قرارداد و موضوع نمایندگی",
          body: `این قرارداد بین‌المللی میان شرکت ${companyName} به نشانی ${companyAddress} («سازنده») و آژانس ${agencyName} از کشور ${agencyCountry} (نماینده مجاز: ${brokerName}، «آژانس») جهت بازاریابی و فروش پروژه‌های مسکونی و تجاری سازنده در قبرس شمالی منعقد می‌گردد.`,
        },
        {
          title: "ساختار کمیسیون و پاداش فروش",
          body: `بابت هر واحد فروخته‌شده از طریق آژانس پس از امضای قرارداد خرید و واریز کامل پیش‌پرداخت، کمیسیون استاندارد ${commissionRate}% از مبلغ خالص فروش پرداخت می‌گردد و در صورت تحقق هدف سالانه، ${bonusRate}% پاداش عملکرد تعلق می‌گیرد.`,
        },
        {
          title: "ثبت و حفاظت مشتری و رزرو واحد",
          body: `آژانس موظف است پیش از بازدید یا ارائه آنلاین، مشخصات سرمایه‌گذار را در اتاق داده زنده ProjeLP ثبت نماید. حفاظت مشتری به مدت ${leadProtectionDays} روز و رزرو واحد حداکثر به مدت ${optionHoldHours} ساعت معتبر خواهد بود.`,
        },
        {
          title: "اتاق داده زنده، یکپارچگی قیمت و محرمانگی",
          body: `کلیه لیست‌های قیمت به‌روز، وضعیت موجودی واحدها و فایل‌های 4K صرفاً از طریق ProjeLP ارائه می‌شود. آژانس متعهد است از فایل‌های قدیمی استفاده نکند و اطلاعات ورود را محرمانه نگه دارد.`,
        },
        {
          title: "مدت اعتبار، امضای دیجیتال و مرجع قضایی",
          body: `این قرارداد از تاریخ امضا تا ${validUntil} معتبر است. در صورت نقض تعهدات، سازنده حق تعلیق فوری دسترسی آژانس را دارد. دادگاه‌های گیرنه (قبرس شمالی) مرجع حل اختلاف بوده و در صورت تعارض، متن ترکی ملاک خواهد بود.`,
        },
      ],
    },
  };

  const sec = secondMap[pair] || secondMap["TR-EN"];
  return {
    pair,
    secondLangName: sec.langName,
    isRtlSecond: sec.isRtl,
    documentTitleTr: "ULUSLARARASI PROJE SATIŞ VE ACENTE YETKİLENDİRME SÖZLEŞMESİ",
    documentTitleSecond: sec.docTitle,
    counterpartSectionBadge: sec.counterpartBadge,
    clauses: trClauses.map((c, idx) => ({
      articleNo: c.no,
      trArticleNo: c.no,
      secondArticleNo: `${sec.articleWord} ${idx + 1}`,
      trTitle: c.title,
      trBody: c.body,
      secondTitle: sec.items[idx]?.title || c.title,
      secondBody: sec.items[idx]?.body || c.body,
    })),
  };
}

export function printBilingualContractPdf(params: {
  pair: ContractLanguagePair;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  agencyName: string;
  brokerName: string;
  agencyCountry: string;
  agencyEmail: string;
  commissionRate: number;
  bonusRate: number;
  leadProtectionDays?: number;
  optionHoldHours?: number;
  contractNumber: string;
  validUntil: string;
  signedAt?: string | null;
  signerName?: string | null;
  signerIp?: string | null;
  signatureData?: string | null;
}) {
  const doc = buildBilingualContractContent({
    ...params,
    leadProtectionDays: params.leadProtectionDays || 60,
    optionHoldHours: params.optionHoldHours || 72,
  });

  const win = window.open("", "_blank", "width=1020,height=1150");
  if (!win) return;

  const rtlAttr = doc.isRtlSecond ? 'dir="rtl" style="text-align:right;"' : "";
  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>${params.contractNumber} — ${params.companyName} & ${params.agencyName}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; color: #0f172a; background: #fff; font-size: 9pt; line-height: 1.45; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px; }
    .brand { font-size: 16pt; font-weight: 800; color: #0f172a; }
    .meta { text-align: right; font-size: 8pt; color: #475569; }
    .titles { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 10px 12px; border-radius: 6px; margin-bottom: 14px; }
    .titles h1 { margin: 0; font-size: 9.5pt; font-weight: 800; color: #0f172a; }
    .clause-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; border-bottom: 1px solid #e2e8f0; padding: 9px 0; page-break-inside: avoid; }
    .clause-title { font-size: 8.5pt; font-weight: 800; color: #0f172a; margin-bottom: 3px; text-transform: uppercase; }
    .clause-body { font-size: 8.3pt; color: #334155; margin: 0; }
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 18px; page-break-inside: avoid; }
    .sig-box { border: 1px solid #94a3b8; border-radius: 6px; padding: 10px 12px; min-height: 92px; }
    .sig-lbl { font-size: 7.5pt; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 6px; }
    .seal { margin-top: 14px; background: #0f172a; color: #f8fafc; padding: 8px 12px; border-radius: 6px; font-size: 7.5pt; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="brand">${params.companyName}</div>
      <div style="font-size:8pt; color:#475569;">${params.companyAddress} · ${params.companyPhone}</div>
    </div>
    <div class="meta">
      <div><strong>Sözleşme No:</strong> ${params.contractNumber}</div>
      <div><strong>Dil Çifti:</strong> ${doc.pair} (Çift Dilli Bağlayıcı)</div>
      <div><strong>Geçerlilik:</strong> ${params.validUntil}</div>
    </div>
  </div>

  <div class="titles">
    <div><h1>TÜRKÇE METİN — ${doc.documentTitleTr}</h1></div>
    <div ${rtlAttr}><h1>${doc.secondLangName.toUpperCase()} — ${doc.documentTitleSecond}</h1></div>
  </div>

  ${doc.clauses
    .map(
      (c) => `
    <div class="clause-row">
      <div>
        <div class="clause-title">${c.trArticleNo} · ${c.trTitle}</div>
        <p class="clause-body">${c.trBody}</p>
      </div>
      <div ${rtlAttr}>
        <div class="clause-title">${c.secondArticleNo} · ${c.secondTitle}</div>
        <p class="clause-body">${c.secondBody}</p>
      </div>
    </div>
  `
    )
    .join("")}

  <div class="sig-grid">
    <div class="sig-box">
      <div class="sig-lbl">Geliştirici Firma / Developer</div>
      <div style="font-weight:800;">${params.companyName}</div>
      <div style="font-size:8pt; color:#475569; margin-top:4px;">Yetkili Onay & Kurumsal Mühür</div>
    </div>
    <div class="sig-box">
      <div class="sig-lbl">Yetkili Emlak Ofisi / Authorized Agency</div>
      <div style="font-weight:800;">${params.agencyName}</div>
      <div style="font-size:8pt; color:#334155;">Yetkili: ${params.signerName || params.brokerName} (${params.agencyCountry})</div>
      ${
        params.signatureData
          ? `<img src="${params.signatureData}" style="max-height:46px; margin-top:6px; display:block;" />`
          : `<div style="margin-top:26px; border-top:1px dashed #94a3b8; font-size:7.5pt; color:#64748b; padding-top:3px;">İmza / Signature & Kaşe</div>`
      }
    </div>
  </div>

  <div class="seal">
    <div><strong>Dijital Doğrulama:</strong> ${
      params.signedAt
        ? `İmzalandı · ${new Date(params.signedAt).toLocaleString("tr-TR")} · IP: ${params.signerIp || "Kayıtlı"}`
        : "İmza Bekliyor / Taslak Kopya"
    }</div>
    <div><strong>Komisyon:</strong> %${params.commissionRate} + %${params.bonusRate} Bonus · ${params.leadProtectionDays || 60} Gün Koruma</div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 300); };</script>
</body>
</html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
}
