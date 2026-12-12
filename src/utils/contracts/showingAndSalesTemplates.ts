import { ContractPlaceholderValues, ContractTemplate } from "./types";
import {
  parseCustomClauseLines,
  renderCustomClausesHtml,
  renderCustomClausesMarkdown,
  renderSignatureOrStamp,
  getCurrencyMeta,
  parseNumericAmount,
  numberToTurkishWords,
  formatDepositWithWords,
  getPropertyNatureInflections,
  formatOfferPriceWithWords,
  computeRemainingSaleAmount,
  formatSaleContractAmount,
} from "./helpers";

export const showingAndSalesTemplates: ContractTemplate[] = [
  {
    id: "showing_agreement",
    titleTr: "Yer Gösterme Sözleşmesi",
    titleEn: "Property Showing Agreement",
    descriptionTr: "Müşteriye gösterilen satılık/kiralık taşınmazlar için KKTC resmi yer gösterme sözleşmesi.",
    descriptionEn: "Official KKTC property showing agreement for both sale and rental properties.",
    getTemplate: (v) => {
      const rawBrokerTitle = (v.agentAndCompany || v.storeName || "").trim();
      const brokerTitle =
        !rawBrokerTitle ||
        rawBrokerTitle.toLowerCase().includes("seçkin") ||
        rawBrokerTitle.toLowerCase().includes("premium vip")
          ? "Rodel investment EMRAH CEYHAN"
          : rawBrokerTitle;
      const brokerIdentity = (v.authorizedPersonIdentity || "1170237140").trim();
      const brokerAddr = (
        v.brokerAddress || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa"
      ).trim();
      const rawBrokerPhone = (v.storePhone || "").trim();
      const brokerPhone =
        !rawBrokerPhone || rawBrokerPhone.includes("5XX")
          ? "0 542 865 5000"
          : rawBrokerPhone;

      const cleanClientName =
        v.clientName && !v.clientName.startsWith("[")
          ? v.clientName.trim()
          : "....................................................................................";
      const cleanClientIdentity =
        v.clientIdentity && !v.clientIdentity.startsWith("[")
          ? v.clientIdentity.trim()
          : "..................................................";
      const cleanClientAddress =
        v.clientAddress && v.clientAddress.trim()
          ? v.clientAddress.trim()
          : "..........................................................................................................................................";
      const cleanClientPhone =
        v.clientPhone && !v.clientPhone.startsWith("[")
          ? v.clientPhone.trim()
          : "..........................................................................................................................................";

      const rawComm = (v.commissionRate || "").trim();
      const isNumericOrPercent = /^%?\s*\d+([.,]\d+)?\s*%?$/.test(rawComm);
      const saleCommText = isNumericOrPercent
        ? rawComm.startsWith("%")
          ? rawComm
          : `%${rawComm.replace(/%/g, "").trim()}`
        : "%5";
      const rentCommText =
        !isNumericOrPercent && rawComm
          ? rawComm
          : "1 aylık kira bedeli";

      const defaultItem1Details = (
        v.showingItem1Details ||
        v.propertyTitle ||
        [v.propertyLocation, v.propertyAddress, v.propertyBlockPlot ? `Ada/Parsel: ${v.propertyBlockPlot}` : ""].filter(Boolean).join(" • ")
      ).trim();

      const item1Details = (v.showingItem1Details || defaultItem1Details).trim();
      const item1Price = (v.showingItem1Price || v.propertyPrice || "").trim();
      const item2Details = (v.showingItem2Details || "").trim();
      const item2Price = (v.showingItem2Price || "").trim();

      const renderTableMiniSignature = (hasRowContent: boolean) => {
        if (!hasRowContent) return "";
        if (v.isSigned) {
          if (v.signatureImage) {
            return `
              <div style="text-align: center;">
                <img src="${v.signatureImage}" alt="İmza" style="max-height: 34px; max-width: 110px; margin: 0 auto; display: block;" />
                <span style="font-size: 8px; font-weight: 900; color: #166534;">✔ İMZALANDI</span>
              </div>
            `;
          }
          return `<span style="font-size: 9px; font-weight: 900; color: #166534;">✔ DİJİTAL ONAYLI</span>`;
        }
        return `<span style="font-size: 9px; color: #94a3b8; font-style: italic;">İmza</span>`;
      };

      const html = `
<div style="font-family: 'Times New Roman', Times, serif; max-width: 820px; margin: 0 auto; padding: 32px 36px; color: #0f172a; line-height: 1.55; background-color: #ffffff; border: 1px solid #cbd5e1;">
  <div style="text-align: center; margin-bottom: 18px; border-bottom: 2px solid #0f172a; padding-bottom: 10px;">
    <h1 style="font-size: 20px; font-weight: 900; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.04em;">YER GÖSTERME SÖZLEŞMESİ</h1>
  </div>

  <div style="margin-bottom: 14px; font-size: 13px;">
    <div style="font-weight: 900; font-size: 13.5px; text-transform: uppercase; margin-bottom: 6px; text-decoration: underline;">1- TARAFLAR</div>
    
    <div style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background-color: #f8fafc; margin-bottom: 10px;">
      <div style="font-weight: 900; color: #0f172a; margin-bottom: 3px;">Emlak Komisyoncusu</div>
      <div><strong>Adı, Soyadı — Ünvanı :</strong> ${brokerTitle}</div>
      <div><strong>KKTC Kimlik No:</strong> ${brokerIdentity}</div>
      <div><strong>Adres:</strong> ${brokerAddr}</div>
      <div><strong>Telefon:</strong> ${brokerPhone}</div>
      <div style="font-style: italic; margin-top: 2px;">( Bundan böyle <strong>Emlak Komisyoncusu</strong> olarak anılacaktır.)</div>
    </div>

    <div style="padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background-color: #ffffff;">
      <div style="font-weight: 900; color: #0f172a; margin-bottom: 4px;">Alıcı / Kiracı Adayı</div>
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-bottom: 4px;">
        <div style="flex: 1; min-width: 240px;"><strong>Adı, Soyadı-Ünvanı :</strong> ${cleanClientName}</div>
        <div><strong>K / P / MŞ NO:</strong> ${cleanClientIdentity}</div>
      </div>
      <div style="margin-bottom: 4px;"><strong>Adresi :</strong> ${cleanClientAddress}</div>
      <div style="margin-bottom: 4px;"><strong>Telefonu :</strong> ${cleanClientPhone}</div>
      <div style="font-style: italic;">Bundan sonra <strong>"Müşteri"</strong> olarak anılacaktır.</div>
    </div>
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; text-align: justify;">
    <div style="font-weight: 900; font-size: 13.5px; text-transform: uppercase; margin-bottom: 4px; text-decoration: underline;">SÖZLEŞMENİN KONUSU:</div>
    <p style="margin: 0;">
      Müşterinin Emlak Komisyoncusunun; bulup müşteriye gösterdiği, aşağıda adresleri yazılı taşınmazlara ilişkin olarak, sadece emlak komisyoncusu ile satın alma ve/veya kiralama için çalışılması.
    </p>
  </div>

  <div style="margin-bottom: 16px; font-size: 12.5px; text-align: justify;">
    <div style="font-weight: 900; font-size: 13.5px; text-transform: uppercase; margin-bottom: 6px; text-decoration: underline;">SÖZLEŞMENİN ŞARTLARI:</div>
    <p style="margin: 0 0 7px 0;">
      <strong>A-</strong> Emlak komisyoncusu tarafından kendisine gösterilen, aşağıdaki adres ve/veya adresleri karşısında müşterinin imzalarının bulunduğu taşınmazların, işbu sözleşmenin imzalanmasından itibaren 1 yıl içinde; her ne suretle olursa olsun müşteri adına ve üçüncü dereceye kadar akrabalarının adına ve paydaşı olduğu veya temsil ettiği şirket ve kuruluşlar adına veya sair ilişkiler içinde bulunduğu kurum, eş, dost, akraba gibi üçüncü şahıslar adına Satın Alınması/Kiraya Tutulması halinde ; aşağıda taşınmazların adresleri karşısında belirtilen ortalama bedel üzerinden satışlarda <strong>${saleCommText}</strong> Kiralıklarda <strong>${rentCommText}</strong> olan tutarı "Emlak Komisyonculuğu" ücreti ödemeyi kabul ve taahhüt eder.
    </p>
    <p style="margin: 0 0 7px 0;">
      <strong>B-</strong> (A) fıkrasında belirtilen şartların, Emlak Komisyoncusu devre dışı bırakılmak suretiyle gerçekleşmesi halinde müşteri; kendisine ve taşınmaz mal sahibine ait komisyon ücretinin tamamını ödemekle yükümlüdür. Şayet müşteri "Emlak Komisyoncusunun sözleşme süresi içinde görevini yerine getirmediği veya taşınmaz sahibi ile irtibata geçip anlaşma zemini sağlayamadığı" iddiasını ileri sürecek olursa bu iddiasını, yazılı delil veya noterden çektiği ihtarnamelerle ispatlamak zorundadır.
    </p>
    <p style="margin: 0 0 7px 0;">
      <strong>C-</strong> Emlak Komisyoncusunun işbu sözleşmeden doğacak alacaklarının zamanında ödenmemesi halinde aylık %10 temerrüt faizi uygulanır.
    </p>
    <p style="margin: 0 0 7px 0;">
      <strong>D-</strong> İşbu sözleşme, A maddesinde sayılan kişi ve kurumlarca taşınmaz Satın Alınmadığı/Kiralanmadığı takdirde geçersizdir.
    </p>
    <p style="margin: 0 0 7px 0;">
      <strong>E-</strong> İşbu sözleşmeden doğacak uyuşmazlıkların çözümünde, KKTC Mahkemeleri ve İcra Daireleri yetkilidir.
    </p>
    <p style="margin: 0;">
      <strong>F-</strong> İşbu sözleşme 1 nüsha düzenlenmiş olup; taraflarca birer nüshası tevdi edilmiştir. <strong>${v.contractDate || "..../..../202..."}</strong>
    </p>
  </div>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 20px; margin-bottom: 24px; display: flex; justify-content: space-between; gap: 28px; page-break-inside: avoid;">
    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background-color: #f8fafc; text-align: center; min-height: 150px; display: flex; flex-direction: column; justify-content: space-between;">
      <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase;">MÜŞTERİ</div>
      ${renderSignatureOrStamp(v.clientName, v.isSigned, v.signatureImage, "Müşteri İmzası Bekleniyor")}
      <div style="font-size: 10px; color: #475569; font-weight: bold;">${v.clientName && !v.clientName.startsWith("[") ? v.clientName : "Alıcı / Kiracı Adayı"}</div>
    </div>

    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background-color: #f8fafc; text-align: center; min-height: 150px; display: flex; flex-direction: column; justify-content: space-between;">
      <div style="font-size: 12px; font-weight: 900; color: #0f172a; text-transform: uppercase;">EMLAK KOMİSYONCUSU</div>
      <div style="font-size: 13px; font-weight: 900; color: #0f172a; margin: 16px 0;">
        ${brokerTitle}
      </div>
      <div style="font-size: 10px; color: #475569; font-weight: bold;">Kaşe & İmza</div>
    </div>
  </div>

  <div style="margin-top: 14px; page-break-inside: avoid;">
    <div style="font-weight: 900; font-size: 13px; color: #0f172a; margin-bottom: 6px;">
      Emlak Komisyoncusu Tarafından Müşteriye Gösterilen Yerler (Gayrimenkuller):
    </div>
    <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
      <thead>
        <tr style="background-color: #f1f5f9;">
          <th style="border: 1px solid #0f172a; padding: 7px 8px; width: 48px; text-align: center; font-weight: 900;">Sıra</th>
          <th style="border: 1px solid #0f172a; padding: 7px 8px; text-align: left; font-weight: 900;">Gayrimenkul Adres ve bilgiler</th>
          <th style="border: 1px solid #0f172a; padding: 7px 8px; width: 135px; text-align: center; font-weight: 900;">Ortalama Değeri</th>
          <th style="border: 1px solid #0f172a; padding: 7px 8px; width: 95px; text-align: center; font-weight: 900;">Tarih</th>
          <th style="border: 1px solid #0f172a; padding: 7px 8px; width: 120px; text-align: center; font-weight: 900;">İmza</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="border: 1px solid #0f172a; padding: 10px 8px; text-align: center; font-weight: 900;">1-</td>
          <td style="border: 1px solid #0f172a; padding: 10px 8px; font-weight: bold;">${item1Details}</td>
          <td style="border: 1px solid #0f172a; padding: 10px 8px; text-align: center; font-weight: 900;">${item1Price}</td>
          <td style="border: 1px solid #0f172a; padding: 10px 8px; text-align: center;">${v.contractDate || ""}</td>
          <td style="border: 1px solid #0f172a; padding: 8px; text-align: center;">${renderTableMiniSignature(true)}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #0f172a; padding: 12px 8px; text-align: center; font-weight: 900;">2-</td>
          <td style="border: 1px solid #0f172a; padding: 12px 8px; font-weight: bold;">${item2Details}</td>
          <td style="border: 1px solid #0f172a; padding: 12px 8px; text-align: center; font-weight: 900;">${item2Price}</td>
          <td style="border: 1px solid #0f172a; padding: 12px 8px; text-align: center;">${item2Details ? (v.contractDate || "") : ""}</td>
          <td style="border: 1px solid #0f172a; padding: 8px; text-align: center;">${renderTableMiniSignature(Boolean(item2Details))}</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>
`;
      const markdown = `
# YER GÖSTERME SÖZLEŞMESİ

## 1- TARAFLAR
**Emlak Komisyoncusu**
- **Adı, Soyadı — Ünvanı :** ${brokerTitle}
- **KKTC Kimlik No:** ${brokerIdentity}
- **Adres:** ${brokerAddr}
- **Telefon:** ${brokerPhone}
(Bundan böyle Emlak Komisyoncusu olarak anılacaktır.)

**Alıcı / Kiracı Adayı**
- **Adı, Soyadı-Ünvanı :** ${cleanClientName}
- **K / P / MŞ NO:** ${cleanClientIdentity}
- **Adresi :** ${cleanClientAddress}
- **Telefonu :** ${cleanClientPhone}
Bundan sonra "Müşteri" olarak anılacaktır.

## SÖZLEŞMENİN KONUSU:
Müşterinin Emlak Komisyoncusunun; bulup müşteriye gösterdiği, aşağıda adresleri yazılı taşınmazlara ilişkin olarak, sadece emlak komisyoncusu ile satın alma ve/veya kiralama için çalışılması.

## SÖZLEŞMENİN ŞARTLARI:
A- Emlak komisyoncusu tarafından kendisine gösterilen, aşağıdaki adres ve/veya adresleri karşısında müşterinin imzalarının bulunduğu taşınmazların, işbu sözleşmenin imzalanmasından itibaren 1 yıl içinde; her ne suretle olursa olsun müşteri adına ve üçüncü dereceye kadar akrabalarının adına ve paydaşı olduğu veya temsil ettiği şirket ve kuruluşlar adına veya sair ilişkiler içinde bulunduğu kurum, eş, dost, akraba gibi üçüncü şahıslar adına Satın Alınması/Kiraya Tutulması halinde ; aşağıda taşınmazların adresleri karşısında belirtilen ortalama bedel üzerinden satışlarda ${saleCommText} Kiralıklarda ${rentCommText} olan tutarı "Emlak Komisyonculuğu" ücreti ödemeyi kabul ve taahhüt eder.
B- (A) fıkrasında belirtilen şartların, Emlak Komisyoncusu devre dışı bırakılmak suretiyle gerçekleşmesi halinde müşteri; kendisine ve taşınmaz mal sahibine ait komisyon ücretinin tamamını ödemekle yükümlüdür. Şayet müşteri "Emlak Komisyoncusunun sözleşme süresi içinde görevini yerine getirmediği veya taşınmaz sahibi ile irtibata geçip anlaşma zemini sağlayamadığı" iddiasını ileri sürecek olursa bu iddiasını, yazılı delil veya noterden çektiği ihtarnamelerle ispatlamak zorundadır.
C- Emlak Komisyoncusunun işbu sözleşmeden doğacak alacaklarının zamanında ödenmemesi halinde aylık %10 temerrüt faizi uygulanır.
D- İşbu sözleşme, A maddesinde sayılan kişi ve kurumlarca taşınmaz Satın Alınmadığı/Kiralanmadığı takdirde geçersizdir.
E- İşbu sözleşmeden doğacak uyuşmazlıkların çözümünde, KKTC Mahkemeleri ve İcra Daireleri yetkilidir.
F- İşbu sözleşme 1 nüsha düzenlenmiş olup; taraflarca birer nüshası tevdi edilmiştir. ${v.contractDate}
${renderCustomClausesMarkdown(v.customClauses)}

## Emlak Komisyoncusu Tarafından Müşteriye Gösterilen Yerler (Gayrimenkuller):
1- ${item1Details} | Ortalama Değeri: ${item1Price} | Tarih: ${v.contractDate}
${item2Details ? `2- ${item2Details} | Ortalama Değeri: ${item2Price} | Tarih: ${v.contractDate}` : "2-"}
`;
      return { html, markdown };
    }
  },
  {
    id: "exclusivity_agreement",
    titleTr: "Tek Yetki Kiralama Sözleşmesi",
    titleEn: "Exclusive Rental Mandate",
    descriptionTr: "Mülk sahibinin gayrimenkul kiralama yetkisini tek bir ofise devrettiği resmi sözleşme.",
    descriptionEn: "Exclusive mandate from owner granting sole rights to market and rent property.",
    getTemplate: (v) => {
      const rawDate = (v.contractDate || new Date().toLocaleDateString("tr-TR")).trim();
      const slashDate = rawDate.replace(/\./g, "/");

      const ownerFullName = (
        v.clientName && !v.clientName.startsWith("[")
          ? v.clientName
          : v.ownerName || "Mülk Sahibi"
      ).trim();
      const ownerIdStr = (
        v.clientIdentity && !v.clientIdentity.startsWith("[")
          ? v.clientIdentity
          : v.sellerIdentity || ""
      ).trim();
      const ownerAddrStr = (v.clientAddress || "").trim();
      const ownerPhoneStr = (
        v.clientPhone && !v.clientPhone.startsWith("[")
          ? v.clientPhone
          : v.ownerPhone || ""
      ).trim();

      const rawBrokerTitle = (
        v.sellerSigningName ||
        (v.ownerName && v.ownerName !== ownerFullName ? v.ownerName : "") ||
        v.agentAndCompany ||
        v.storeName ||
        ""
      ).trim();
      const brokerTitle =
        !rawBrokerTitle ||
        rawBrokerTitle.toLowerCase().includes("seçkin") ||
        rawBrokerTitle.toLowerCase().includes("premium vip")
          ? "Rodel investment EMRAH CEYHAN"
          : rawBrokerTitle;

      const brokerIdentity = (
        v.authorizedPersonIdentity ||
        (v.sellerIdentity && !v.sellerIdentity.startsWith("[") ? v.sellerIdentity : "") ||
        "1170237140"
      ).trim();
      const brokerAddr = (
        v.brokerAddress || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa"
      ).trim();
      const rawBrokerPhone = (v.ownerPhone || v.storePhone || "").trim();
      const brokerPhone =
        !rawBrokerPhone || rawBrokerPhone.includes("5XX")
          ? "0 542 865 5000"
          : rawBrokerPhone;

      // KİRALIK PORTFÖY TEK YETKİ SÖZLEŞMESİ: "KİRALIK GAYRİMENKUL TEK YETKİLİ KİRALAMA SÖZLEŞMESİ"
      if (v.exclusivityIntent === "rent") {
        const rawPropAddr = [
          v.propertyAddress && v.propertyAddress !== "Belirtilmemiş adres" ? v.propertyAddress.trim() : "",
          v.propertyLocation && (!v.propertyAddress || !v.propertyAddress.includes(v.propertyLocation)) ? v.propertyLocation.trim() : "",
          v.kocanNo ? `Koçan No: ${v.kocanNo}` : "",
          v.adaNo ? `Ada/Blok: ${v.adaNo}` : "",
          v.parselNo ? `Parsel: ${v.parselNo}` : v.propertyBlockPlot ? `Parsel: ${v.propertyBlockPlot}` : ""
        ]
          .filter(Boolean)
          .join(" • ");

        const propAddrDisplay =
          rawPropAddr ||
          "......................................................................................................................................";

        const selectedCat = (v.authPropertyCategory || "APT.DAİRESİ").toUpperCase().trim();
        const catOtherText = (v.authPropertyCategoryOther || "").trim();
        const renderCatBox = (catCode: string, label: string) => {
          const isChecked = selectedCat === catCode;
          return `<span style="display: inline-flex; align-items: center; gap: 4px; margin-right: 12px; font-weight: ${isChecked ? "900" : "bold"}; color: ${isChecked ? "#0f172a" : "#334155"};">
            <span>${label}</span>
            <span style="display: inline-block; min-width: 22px; text-align: center; border-bottom: 1.5px solid #0f172a; font-weight: 900; color: #0f172a;">${isChecked ? "X" : "&nbsp;&nbsp;"}</span>
            <span>\\</span>
          </span>`;
        };

        const otherLineDisplay =
          selectedCat === "DİĞER"
            ? catOtherText || v.authPropertyTypeFeatures || "............................................................"
            : catOtherText || "............................................................";

        const rentCurr = (v.rentCurrency || "GBP").toUpperCase();
        const currMeta = getCurrencyMeta(rentCurr);
        const rawRentNum = parseNumericAmount(v.rentPriceRaw ?? v.propertyPrice);
        const minRentDisplay =
          rawRentNum > 0
            ? `${rawRentNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${numberToTurkishWords(rawRentNum)} ${currMeta.wordLabel})`
            : "............................................................";

        const paymentMethodDisplay =
          (v.rentPaymentMethod || "").trim() ||
          "..............................................................................";
        const depositDisplay =
          (v.depositAmount || "").trim() ||
          "......................................................................................";

        const feePayerDisplay =
          (v.authServiceFeePayer || (ownerFullName && ownerFullName !== "Mülk Sahibi" ? ownerFullName : "")).trim() ||
          ".........................................";
        const feeReceiverDisplay =
          (v.authServiceFeeReceiver || brokerTitle).trim() ||
          "..............................................";

        const showingDay = (v.authShowingDayType || "TÜMÜ").toUpperCase().trim();
        const showingHoursDisplay = (v.authShowingHours || "09:00 - 18:00").trim();
        const renderShowingDayItem = (code: string, label: string) => {
          const isMatch = showingDay === code;
          return `<span style="margin-right: 14px;">
            <strong>${label}</strong>
            <span style="display: inline-block; min-width: 28px; text-align: center; border-bottom: 1.5px solid #0f172a; font-weight: 900;">${isMatch ? "X" : "&nbsp;&nbsp;"}</span>
          </span>`;
        };

        const rawDurationDays = (v.authDurationDays || v.contractDuration || "90").toString().trim();
        const cleanedDays = rawDurationDays
          .replace(/\/\s*12\s*Months/gi, "")
          .replace(/\b(gündür|gundur|gün|gun)\b/gi, "")
          .trim() || "90 (Doksan)";

        const w1Line = [v.witness1Name, v.witness1Identity].filter(Boolean).join(" - ").trim();
        const w2Line = [v.witness2Name, v.witness2Identity].filter(Boolean).join(" - ").trim();

        const signerOwnerLabel =
          v.signingName && !v.signingName.startsWith("[")
            ? v.signingName.trim()
            : ownerFullName || "Gayrimenkul Sahibi / Vekili";

        const html = `
<div style="font-family: 'Times New Roman', Georgia, serif; max-width: 800px; margin: 0 auto; padding: 28px 34px; color: #0f172a; line-height: 1.55; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
  <div style="text-align: center; margin-bottom: 12px;">
    <div style="font-size: 16px; font-weight: bold; color: #0f172a; text-transform: uppercase; letter-spacing: 0.04em;">
      KİRALIK GAYRİMENKUL
    </div>
    <h1 style="font-size: 19px; font-weight: bold; color: #0f172a; margin: 2px 0 0 0; text-transform: uppercase; letter-spacing: 0.04em; text-decoration: underline;">
      TEK YETKİLİ KİRALAMA SÖZLEŞMESİ
    </h1>
  </div>

  <div style="text-align: right; font-size: 13px; font-weight: bold; color: #0f172a; margin-bottom: 10px;">
    Tarih: ${slashDate}
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a; padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">1-Gayrimenkul sahibinin bilgileri:</div>
    <div><strong>ADI SOYADI:</strong> ${ownerFullName || "...................................................................................................."}</div>
    <div><strong>P./K./MŞ. NO:</strong> ${ownerIdStr || "...................................................................................................."}</div>
    <div><strong>ADRES:</strong> ${ownerAddrStr || "...................................................................................................."}</div>
    <div><strong>TELEFON:</strong> ${ownerPhoneStr || "...................................................................................................."}</div>
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a; padding: 8px 12px; background: #ffffff; border: 1.5px solid #0f172a; border-radius: 6px;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">2- Gayrimenkulün bilgileri:</div>
    <div style="margin-bottom: 6px;"><strong>ADRES:</strong> ${propAddrDisplay}</div>
    <div style="margin-bottom: 8px; line-height: 1.8;">
      <strong>ÇEŞİT:</strong>
      ${renderCatBox("EV", "EV")}
      ${renderCatBox("APT.DAİRESİ", "APT.DAİRESİ")}
      ${renderCatBox("BİNA", "BİNA")}
      ${renderCatBox("DEPO", "DEPO")}
      ${renderCatBox("BÜRO", "BÜRO")}
      ${renderCatBox("DÜKKAN", "DÜKKAN")}
      <span><strong>DİĞER:</strong> ${otherLineDisplay}</span>
    </div>
    <p style="margin: 0; text-align: justify;">
      Sayın <strong>${ownerFullName || "................................................"}</strong> (kiraya veren) ve <strong>${brokerTitle || "......................................."}</strong> (komisyoncu) yukarıda yazılı olan gayrimenkule kiracı bulunup kiraya verilmesi için aşağıdaki şekilde anlaşmışlardır.
    </p>
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a; padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; line-height: 1.65;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">3- İşlem bilgileri:</div>
    <div><strong>Minimum kira bedeli:</strong> ${minRentDisplay} / ay.</div>
    <div><strong>Ödeme şekli:</strong> ${paymentMethodDisplay}</div>
    <div><strong>Depozit:</strong> ${depositDisplay}</div>
    <div><strong>Hizmet bedeli:</strong> 1 aylık kira bedeli + KDV'dir</div>
    <div>
      İş bu hizmet bedeli <strong>${feePayerDisplay}</strong> tarafından <strong>${feeReceiverDisplay}</strong>'a ödenecektir.
    </div>
    <div style="margin-top: 4px;">
      <div style="font-weight: bold;">GÖSTERİM ZAMANI:</div>
      <div>
        ${renderShowingDayItem("HAFTA İÇİ", "HAFTA İÇİ")}
        ${renderShowingDayItem("HAFTA SONU", "HAFTA SONU")}
        ${renderShowingDayItem("TÜMÜ", "TÜMÜ")}
        <span><strong>SAAT:</strong> ${showingHoursDisplay || "........................."}</span>
      </div>
    </div>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">4- Yetki ve sorumluluklar:</div>
    <p style="margin: 0 0 5px 0;">
      Gayrimenkulü kiraya vermek için yapılması gereken pazarlama faaliyetlerinin tüm masraflarını komisyoncu karşılayacaktır.
    </p>
    <p style="margin: 0 0 5px 0;">
      Müşteri, bu anlaşma ile gayrimenkulün kiralanması için pazarlanması ve/veya tanıtımı amacıyla gayrimenkule giriş-çıkış iznini ve gayrimenkulün kiralanması ve pazarlanması için temsil haklarını komisyoncuya vermiştir.
    </p>
    <p style="margin: 0;">
      Müşteri, sözleşme süresince kendisine gelen potansiyel kiracıları ve/veya kiralama taleplerini komisyoncuya yönlendirir. Müşteri, bu kişi veya kuruluşları komisyoncuya yönlendirmeyip kiralama işlemini kendisi yapması halinde 1 (bir) aylık kira bedeli + KDV tutarı kadar hizmet bedelini komisyoncuya ödemeyi kabul ve taahhüt eder.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">5- Yetki süresi:</div>
    <p style="margin: 0 0 4px 0;">
      Bu sözleşmenin yetki süresi imza tarihinden itibaren <strong>${cleanedDays}</strong> gündür.
    </p>
    <p style="margin: 0;">
      Sözleşme süresinin bitiminden sonra, taraflar sözleşmeyi uzatıp uzatmamak konusunda serbesttir.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">6- Sözleşme süresi sonrası:</div>
    <p style="margin: 0;">
      Müşteri, bu sözleşmenin bitim tarihinden sonraki 120 gün içerisinde, komisyoncunun kendisine sözleşme süresinde tanıştırmış olduğu herhangi bir müşteriye, ortağına veya idarecisi bulunduğu şirkete, şirketin ortak olduğu kuruluşlara ya da kan ve sihri hısımlarına gayrimenkulünü kiraya verdiği taktirde, 1 (bir) aylık kira bedeli + KDV tutarı kadar hizmet bedelini komisyoncuya ödemeyi kabul ve taahhüt eder.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">7- Vazgeçme durumu:</div>
    <p style="margin: 0;">
      Müşteri, sözleşme süresince herhangi bir nedenle gayrimenkulünü kiraya vermekten vazgeçerse, 1 (bir) aylık kira bedeli + KDV tutarı kadar hizmet bedelini komisyoncuya ödemeyi kabul ve taahhüt eder.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">8- Anlaşmazlık</div>
    <p style="margin: 0;">
      Sözleşme kapsamında doğabilecek anlaşmazlıkların çözümü için KKTC Mahkemeleri yetkilidir.
    </p>
  </div>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 18px; display: flex; justify-content: space-between; gap: 24px; page-break-inside: avoid;">
    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 185px; font-size: 12.5px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; text-align: center; text-decoration: underline; margin-bottom: 6px;">
          GAYRİMENKUL SAHİBİ/VEKİLİ
        </div>
        <div><strong>ADI SOYADI:</strong> ${ownerFullName || "................................................"}</div>
        <div><strong>P./K./MŞ. NO:</strong> ${ownerIdStr || "................................................"}</div>
        <div><strong>ADRES:</strong> ${ownerAddrStr || "................................................"}</div>
        <div><strong>TEL:</strong> ${ownerPhoneStr || "................................................"}</div>
      </div>
      <div style="margin-top: 6px;">
        <div style="font-weight: bold; color: #0f172a;">İMZA:</div>
        ${renderSignatureOrStamp(
          signerOwnerLabel,
          v.isSigned,
          v.signatureImage,
          "1. Öncelik: Gayrimenkul Sahibi İmzası Bekleniyor"
        )}
      </div>
      <div style="font-size: 10px; color: #64748b; text-align: center;">1. İmza (Öncelikli) • Gayrimenkul Sahibi / Vekili</div>
    </div>

    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 185px; font-size: 12.5px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; text-align: center; text-decoration: underline; margin-bottom: 6px;">
          KOMİSYONCU
        </div>
        <div><strong>ADI SOYADI:</strong> ${brokerTitle}</div>
        <div><strong>P./K./MŞ. NO:</strong> ${brokerIdentity}</div>
        <div><strong>ADRES:</strong> ${brokerAddr}</div>
        <div><strong>TEL:</strong> ${brokerPhone}</div>
      </div>
      <div style="margin-top: 6px;">
        <div style="font-weight: bold; color: #0f172a;">İMZA:</div>
        ${renderSignatureOrStamp(
          brokerTitle,
          v.sellerSigned,
          v.sellerSignatureImage,
          v.isSigned ? "Komisyoncu Final Onayı Bekleniyor" : "Önce Gayrimenkul Sahibi İmzası Bekleniyor"
        )}
      </div>
      <div style="font-size: 10px; color: #64748b; text-align: center;">2. İmza (Final Onay) • Komisyoncu</div>
    </div>
  </div>

  <div style="margin-top: 18px; padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 12.5px; color: #0f172a; page-break-inside: avoid;">
    <div style="font-weight: bold; margin-bottom: 4px;">Şahitler:</div>
    <div style="margin-bottom: 3px;"><strong>1.</strong> ${w1Line || "..........................................................................."}</div>
    <div><strong>2.</strong> ${w2Line || "..........................................................................."}</div>
  </div>
</div>
`;

        const markdown = `# KİRALIK GAYRİMENKUL TEK YETKİLİ KİRALAMA SÖZLEŞMESİ
**Tarih:** ${slashDate}
**1- Gayrimenkul Sahibinin Bilgileri:** ${ownerFullName} (P./K./MŞ. No: ${ownerIdStr}) - Adres: ${ownerAddrStr} - Tel: ${ownerPhoneStr}
**2- Gayrimenkulün Bilgileri:** Adres: ${propAddrDisplay} | Çeşit: ${selectedCat} ${catOtherText ? `(${catOtherText})` : ""}
**3- İşlem Bilgileri:** Minimum Kira: ${minRentDisplay} / ay | Ödeme Şekli: ${paymentMethodDisplay} | Depozit: ${depositDisplay} | Hizmet Bedeli: 1 aylık kira bedeli + KDV (${feePayerDisplay} -> ${feeReceiverDisplay}) | Gösterim: ${showingDay} (${showingHoursDisplay})
**5- Yetki Süresi:** ${cleanedDays} gün
${renderCustomClausesMarkdown(v.customClauses)}`;

        return { html, markdown };
      }

      // SATILIK PORTFÖY TEK YETKİ / YETKİLİ SATIŞ SÖZLEŞMESİ
      const rawPropAddr = [
        v.propertyAddress && v.propertyAddress !== "Belirtilmemiş adres" ? v.propertyAddress.trim() : "",
        v.propertyLocation && (!v.propertyAddress || !v.propertyAddress.includes(v.propertyLocation)) ? v.propertyLocation.trim() : ""
      ]
        .filter(Boolean)
        .join(" • ");

      const propAddrDisplay =
        rawPropAddr ||
        "......................................................................................................................................";

      const selectedCat = (v.authPropertyCategory || "APT.DAİRESİ").toUpperCase().trim();
      const catOtherText = (v.authPropertyCategoryOther || "").trim();
      const renderCatBox = (catCode: string, label: string) => {
        const isChecked = selectedCat === catCode;
        return `<span style="display: inline-flex; align-items: center; gap: 4px; margin-right: 12px; font-weight: ${isChecked ? "900" : "bold"}; color: ${isChecked ? "#0f172a" : "#334155"};">
          <span>${label}</span>
          <span style="display: inline-block; min-width: 22px; text-align: center; border-bottom: 1.5px solid #0f172a; font-weight: 900; color: #0f172a;">${isChecked ? "X" : "&nbsp;&nbsp;"}</span>
          <span>\\</span>
        </span>`;
      };

      const otherLineDisplay =
        selectedCat === "DİĞER"
          ? catOtherText || v.authPropertyTypeFeatures || "............................................................"
          : catOtherText || "............................................................";

      const kocanVal = (v.kocanNo || "").trim() || "........................";
      const districtVal =
        (v.rentalDistrict || (v.propertyLocation ? v.propertyLocation.split("/")[0].trim() : "")).trim() ||
        "...................";
      const mahalleVal =
        (
          v.rentalTownVillage ||
          (v.propertyLocation && v.propertyLocation.includes("/") ? v.propertyLocation.split("/")[1].trim() : "")
        ).trim() || ".............................";
      const adaVal = (v.adaNo || "").trim() || "...............................";
      const paftaVal = (v.paftaNo || "").trim() || "........................";
      const parselVal = (v.parselNo || v.propertyBlockPlot || "").trim() || "..........................................";

      const saleCurr = (v.saleCurrency || "GBP").toUpperCase();
      const saleCurrMeta = getCurrencyMeta(saleCurr);
      const rawSaleNum = parseNumericAmount(v.salePriceRaw ?? v.propertyPrice);
      const minSaleDisplay =
        rawSaleNum > 0
          ? `${rawSaleNum.toLocaleString("tr-TR")} ${saleCurrMeta.codeLabel} (${numberToTurkishWords(rawSaleNum)} ${saleCurrMeta.wordLabel})`
          : "..................................................................................";

      const rawCommNum = (v.commissionRate || "5").toString().replace(/[^\d.,]/g, "").trim() || "5";

      const rawDurationDays = (v.authDurationDays || v.contractDuration || "90 (Doksan)").toString().trim();
      const cleanedDays =
        rawDurationDays
          .replace(/\/\s*12\s*Months/gi, "")
          .replace(/\b(gündür|gundur|gün|gun)\b/gi, "")
          .trim() || "90 (Doksan)";

      const w1Line = [v.witness1Name, v.witness1Identity].filter(Boolean).join(" - ").trim();
      const w2Line = [v.witness2Name, v.witness2Identity].filter(Boolean).join(" - ").trim();

      const signerOwnerLabel =
        v.signingName && !v.signingName.startsWith("[")
          ? v.signingName.trim()
          : ownerFullName || "Gayrimenkul Sahibi / Vekili";

      const html = `
<div style="font-family: 'Times New Roman', Georgia, serif; max-width: 800px; margin: 0 auto; padding: 28px 34px; color: #0f172a; line-height: 1.55; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
  <div style="text-align: center; margin-bottom: 12px;">
    <div style="font-size: 16px; font-weight: bold; color: #0f172a; text-transform: uppercase; letter-spacing: 0.04em;">
      SATILIK GAYRİMENKUL
    </div>
    <h1 style="font-size: 19px; font-weight: bold; color: #0f172a; margin: 2px 0 0 0; text-transform: uppercase; letter-spacing: 0.04em; text-decoration: underline;">
      YETKİLİ SATIŞ SÖZLEŞMESİ
    </h1>
    <div style="font-size: 13px; font-weight: bold; color: #334155; margin-top: 2px;">
      (hizmet bedeli eklenerek)
    </div>
  </div>

  <div style="text-align: right; font-size: 13px; font-weight: bold; color: #0f172a; margin-bottom: 10px;">
    Tarih: ${slashDate}
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a; padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">1-Gayrimenkul sahibinin bilgileri:</div>
    <div><strong>ADI SOYADI:</strong> ${ownerFullName || "...................................................................................................."}</div>
    <div><strong>P./K./MŞ. NO:</strong> ${ownerIdStr || "...................................................................................................."}</div>
    <div><strong>ADRES:</strong> ${ownerAddrStr || "...................................................................................................."}</div>
    <div><strong>TELEFON:</strong> ${ownerPhoneStr || "...................................................................................................."}</div>
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a; padding: 8px 12px; background: #ffffff; border: 1.5px solid #0f172a; border-radius: 6px;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">2- Gayrimenkulün bilgileri:</div>
    <div style="margin-bottom: 6px;"><strong>ADRES:</strong> ${propAddrDisplay}</div>
    <div style="margin-bottom: 6px; line-height: 1.8;">
      <strong>ÇEŞİT:</strong>
      ${renderCatBox("EV", "EV")}
      ${renderCatBox("APT.DAİRESİ", "APT.DAİRESİ")}
      ${renderCatBox("BİNA", "BİNA")}
      ${renderCatBox("DEPO", "DEPO")}
      ${renderCatBox("BÜRO", "BÜRO")}
      ${renderCatBox("DÜKKAN", "DÜKKAN")}
      <span><strong>DİĞER:</strong> ${otherLineDisplay}</span>
    </div>
    <div style="margin-bottom: 4px; line-height: 1.7;">
      <strong>Koçan bilgileri:</strong>&nbsp;&nbsp;
      <span><strong>Koçan no:</strong> ${kocanVal}</span>&nbsp;&nbsp;&nbsp;
      <span><strong>Kaza:</strong> ${districtVal}</span>&nbsp;&nbsp;&nbsp;
      <span><strong>Mahalle:</strong> ${mahalleVal}</span>
    </div>
    <div style="margin-bottom: 8px; line-height: 1.7;">
      <span><strong>Ada:</strong> ${adaVal}</span>&nbsp;&nbsp;&nbsp;
      <span><strong>Pafta/Harita:</strong> ${paftaVal}</span>&nbsp;&nbsp;&nbsp;
      <span><strong>Parsel:</strong> ${parselVal}</span>
    </div>
    <p style="margin: 0; text-align: justify;">
      Sayın <strong>${ownerFullName || "................................................"}</strong> (Gayrimenkul sahibi) ve <strong>${brokerTitle || "......................................."}</strong> (komisyoncu) yukarıda yazılı olan gayrimenkulün satışı maksadıyla pazarlama, tanıtma ve aracılık işlemleri için aşağıdaki şekilde anlaşmışlardır.
    </p>
  </div>

  <div style="margin-bottom: 12px; font-size: 12.5px; color: #0f172a; padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; line-height: 1.65; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">3- İşlem bilgileri:</div>
    <p style="margin: 0 0 4px 0;">
      <strong>Gayrimenkulün minimum satış bedeli:</strong> <strong>${minSaleDisplay}</strong>
    </p>
    <p style="margin: 0 0 4px 0;">
      Stopaj vergisi gayrimenkul sahibine, devir harcı alıcıya aittir.
    </p>
    <p style="margin: 0 0 4px 0;">
      Komisyoncu gayrimenkulü, yukarıda belirlenmiş bulunan minimum satış bedelinin üstüne <strong>% ${rawCommNum}</strong> hizmet bedeli ekleyerek piyasaya sunacaktır.
    </p>
    <p style="margin: 0 0 4px 0;">
      Gayrimenkul sahibi, herhangi bir nedenle yukarıda talep etmiş olduğu minimum satış bedelinden bir indirim yapmayı kendi insiyatifi ile kabul edebilir.
    </p>
    <p style="margin: 0;">
      Bu durumda, mülk sahibi, kendi insiyatifiyle kabul ettiği indirimli satış fiyatı üzerinden komisyoncuya <strong>% ${rawCommNum} + KDV</strong> ödemeyi kabul ve taahhüt eder.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">4- Yetki ve sorumluluklar:</div>
    <p style="margin: 0 0 4px 0;">
      Yetki veren, bu anlaşma ile gayrimenkulün pazarlanması ve/veya tanıtımı amacıyla potansiyel müşterilerin gayrimenkulü ziyaretlerinde giriş - çıkış için gereken kolaylığı göstereceğini kabul eder.
    </p>
    <p style="margin: 0 0 4px 0;">
      Yetki veren, yetkilendirilen kendi alt acente kanalını oluşturma hakkına sahip olduğunu kabul ve beyan eder.
    </p>
    <p style="margin: 0 0 4px 0;">
      Yetki alan, yetki verene gayrimenkulü ziyaret eden potansiyel alıcıların bilgilerini bildirecektir.
    </p>
    <p style="margin: 0 0 4px 0;">
      Taraflar işbu sözleşmede belirtilen şartlara uymadığı ve/veya sözleşmeyi ihlal ettiği ve/veya diğer tarafı kasten zarara uğrattığı takdirde ortaya çıkacak olan genel ve özel zarar ziyanı karşılayacağını kabul ve/veya taahhüt eder.
    </p>
    <p style="margin: 0;">
      İleri tetkik gerektiren hallerde 3. kişi veya kişilerin çalıştırılması ve/veya ayrı ve özerk bir pazarlama programı yapılacak olması durumunda taraflar bunların ücret ve/veya masraflarını aralarında anlaşarak karşılayacaktır.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">5- Yetki süresi:</div>
    <p style="margin: 0 0 4px 0;">
      Bu sözleşmenin yetki süresi imza tarihinden itibaren <strong>${cleanedDays}</strong> gündür.
    </p>
    <p style="margin: 0;">
      Anlaşma süresinin bitiminden sonra, taraflar sözleşmeyi uzatıp uzatmamak konusunda serbesttir. Böyle bir uzatma tarafların imzaladığı yazılı bir mütabakat veya anlaşma ile yapılır.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">6- Sözleşme süresi sonrası:</div>
    <p style="margin: 0;">
      Müşteri, bu anlaşma süresinin bitim tarihinden sonraki 180 gün içerisinde, komisyoncunun kendisine anlaşma süresinde tanıştırmış olduğu - veya aynı süre içerisinde kendisinin yönlendirmiş olduğu - alıcıya, ortağına veya idarecisi bulunduğu şirkete, şirketin ortak olduğu kuruluşlara ya da kan ve sihri hısımlarına doğrudan satış yaptığı taktirde, yukarıda belirtilen minimum satış bedeli üzerinden <strong>% ${rawCommNum} + KDV</strong> tutarı kadar profesyonel hizmet bedelini komisyoncuya ödemeyi kabul ve taahhüt eder.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">7-Hizmet bedeli ödeme şekli</div>
    <p style="margin: 0;">
      Hizmet bedeli ödemesi, satış sözleşmesi yapılıp tamamlandığında veya tapu devir esnasında komisyoncuya ödenir. Satış sözleşmesi veya tapu devir işlemi hangisi daha önce ise, önce olan işlem hizmet bedeline hak kazanıldığını ifade eder.
    </p>
  </div>

  <div style="margin-bottom: 10px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 4px;">8- Anlaşmazlık</div>
    <p style="margin: 0;">
      Anlaşma kapsamında doğabilecek anlaşmazlıkların çözümü için KKTC Mahkemeleri yetkilidir.
    </p>
  </div>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 18px; display: flex; justify-content: space-between; gap: 24px; page-break-inside: avoid;">
    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 185px; font-size: 12.5px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; text-align: center; text-decoration: underline; margin-bottom: 6px;">
          GAYRİMENKUL SAHİBİ/VEKİLİ
        </div>
        <div><strong>ADI SOYADI:</strong> ${ownerFullName || "................................................"}</div>
        <div><strong>P./K./MŞ. NO:</strong> ${ownerIdStr || "................................................"}</div>
        <div><strong>ADRES:</strong> ${ownerAddrStr || "................................................"}</div>
        <div><strong>TEL:</strong> ${ownerPhoneStr || "................................................"}</div>
      </div>
      <div style="margin-top: 6px;">
        <div style="font-weight: bold; color: #0f172a;">İMZA:</div>
        ${renderSignatureOrStamp(
          signerOwnerLabel,
          v.isSigned,
          v.signatureImage,
          "1. Öncelik: Gayrimenkul Sahibi İmzası Bekleniyor"
        )}
      </div>
      <div style="font-size: 10px; color: #64748b; text-align: center;">1. İmza (Öncelikli) • Gayrimenkul Sahibi / Vekili</div>
    </div>

    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px 14px; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 185px; font-size: 12.5px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; text-align: center; text-decoration: underline; margin-bottom: 6px;">
          KOMİSYONCU
        </div>
        <div><strong>ADI SOYADI:</strong> ${brokerTitle}</div>
        <div><strong>P./K./MŞ. NO:</strong> ${brokerIdentity}</div>
        <div><strong>ADRES:</strong> ${brokerAddr}</div>
        <div><strong>TEL:</strong> ${brokerPhone}</div>
      </div>
      <div style="margin-top: 6px;">
        <div style="font-weight: bold; color: #0f172a;">İMZA:</div>
        ${renderSignatureOrStamp(
          brokerTitle,
          v.sellerSigned,
          v.sellerSignatureImage,
          v.isSigned ? "Komisyoncu Final Onayı Bekleniyor" : "Önce Gayrimenkul Sahibi İmzası Bekleniyor"
        )}
      </div>
      <div style="font-size: 10px; color: #64748b; text-align: center;">2. İmza (Final Onay) • Komisyoncu</div>
    </div>
  </div>

  <div style="margin-top: 18px; padding-top: 10px; border-top: 1px dashed #cbd5e1; font-size: 12.5px; color: #0f172a; page-break-inside: avoid;">
    <div style="font-weight: bold; margin-bottom: 4px;">Şahitler:</div>
    <div style="margin-bottom: 3px;"><strong>1.</strong> ${w1Line || "..........................................................................."}</div>
    <div><strong>2.</strong> ${w2Line || "..........................................................................."}</div>
  </div>
</div>
`;
      const markdown = `# SATILIK GAYRİMENKUL YETKİLİ SATIŞ SÖZLEŞMESİ (HİZMET BEDELİ EKLENEREK)
**Tarih:** ${slashDate}
**1- Gayrimenkul Sahibinin Bilgileri:** ${ownerFullName} (P./K./MŞ. No: ${ownerIdStr}) - Adres: ${ownerAddrStr} - Tel: ${ownerPhoneStr}
**2- Gayrimenkulün Bilgileri:** Adres: ${propAddrDisplay} | Çeşit: ${selectedCat} ${catOtherText ? `(${catOtherText})` : ""} | Koçan No: ${kocanVal} | Kaza: ${districtVal} | Mahalle: ${mahalleVal} | Ada: ${adaVal} | Pafta/Harita: ${paftaVal} | Parsel: ${parselVal}
**3- İşlem Bilgileri:** Minimum Satış Bedeli: ${minSaleDisplay} | Hizmet Bedeli: % ${rawCommNum} + KDV
**5- Yetki Süresi:** ${cleanedDays} gün
${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
  {
    id: "sales_authorization",
    titleTr: "Yetkili Satış Sözleşmesi (Hizmet Bedeli Eklenerek)",
    titleEn: "Authorized Sales Agreement (With Service Fee Added)",
    descriptionTr: "Satılık gayrimenkuller için mülk sahibi ile komisyoncu arasında imzalanan resmi KKTC yetkili satış sözleşmesi (hizmet bedeli eklenerek).",
    descriptionEn: "Official KKTC authorized sales mandate between property owner and broker with service fee added.",
    getTemplate: (v) => {
      const exclTpl = showingAndSalesTemplates.find((t) => t.id === "exclusivity_agreement");
      if (exclTpl) {
        return exclTpl.getTemplate({ ...v, exclusivityIntent: "sale" });
      }
      return { html: "", markdown: "" };
    }
  },
  {
    id: "sales_brokerage",
    titleTr: "Satış Sözleşmesi",
    titleEn: "Real Estate Sales Agreement",
    descriptionTr: "Satıcı (Mülk Sahibi) ve Alıcı arasında akdedilen resmi gayrimenkul satış ve kapora sözleşmesi.",
    descriptionEn: "Official real estate sales and deposit agreement executed between Seller and Buyer.",
    getTemplate: (v) => {
      const rawDate = (v.contractDate || new Date().toLocaleDateString("tr-TR")).trim();
      const slashDate = rawDate.replace(/\./g, "/");
      const dotDate = rawDate.replace(/\//g, ".");

      const sellerName = (v.ownerName || v.sellerSigningName || "MÜLK SAHİBİ / SATICI").trim();
      const sellerId = (v.sellerIdentity || "Belirtilmedi").trim();
      const sellerIdType = (v.sellerIdType || "KKTC Kimlik Kartı").trim();

      const buyerName = (v.clientName || v.signingName || "ALICI").trim();
      const buyerId = (v.clientIdentity || "Belirtilmedi").trim();
      const buyerIdType = (v.buyerIdType || "KKTC KİMLİK").trim();

      const propClauseText = (
        v.salePropertyDetails ||
        `${v.propertyLocation || "KKTC"}’da ${v.kocanNo ? `${v.kocanNo} koçan numaralı, ` : ""}${
          v.paftaNo ? `${v.paftaNo} Pafta / Haritalı ` : ""
        }${v.adaNo ? `${v.adaNo} Ada/Blok ` : ""}${v.parselNo ? `${v.parselNo} Parsel numarada kain ` : ""}${
          v.apartmentUnitInfo || v.propertyTitle || "taşınmaz"
        }`
      ).trim();

      const currCode = (v.saleCurrency || "GBP").toUpperCase();
      const totalAmountRaw = v.salePriceRaw !== undefined && v.salePriceRaw !== "" ? v.salePriceRaw : v.propertyPrice;
      const depositRaw = v.depositAmount || "0";
      const remainingNum = computeRemainingSaleAmount(totalAmountRaw, depositRaw);

      const formattedTotal = formatSaleContractAmount(totalAmountRaw, currCode, true);
      const formattedDeposit = formatSaleContractAmount(depositRaw, currCode, false);
      const formattedRemaining = formatSaleContractAmount(remainingNum, currCode, false);

      const depositDateStr = (v.depositDate || dotDate).replace(/\//g, ".");
      const deedTransferDateStr = (v.deedTransferDate || dotDate).replace(/\//g, ".");
      const deadlineMonths = (v.paymentDeadlineMonths || "4 (dört) ay").trim();
      const graceDays = (v.gracePeriodDays || "14").toString().replace(/[^\d]/g, "") || "14";

      const taxResponsibilities = (
        v.taxClauseText ||
        "Satıcı Belediye Emlak Vergisi (varsa KDV yi) ve Stopaj Ödeyecek, Alıcı ise Tapu Devir Harcı’nı ödeyecektir."
      ).trim();

      const brokerName = (
        v.agentAndCompany ||
        `${v.storeName || "Seçkin Emlak"}${v.authorizedPersonName ? ` ${v.authorizedPersonName}` : ""}`
      ).trim();
      const commRateClean = (v.commissionRate || "%5").includes("%")
        ? v.commissionRate
        : `%${v.commissionRate || "5"}`;

      const w1Name = (v.witness1Name || v.authorizedPersonName || "").trim();
      const w1Id = (v.witness1Identity || v.authorizedPersonIdentity || "").trim();
      const w2Name = (v.witness2Name || "").trim();
      const w2Id = (v.witness2Identity || "").trim();

      const html = `
<div style="font-family: 'Times New Roman', Georgia, serif; max-width: 800px; margin: 0 auto; padding: 32px 36px; color: #0f172a; line-height: 1.65; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
  <div style="text-align: left; font-size: 14px; font-weight: bold; color: #0f172a; margin-bottom: 6px;">
    ${slashDate}
  </div>

  <div style="text-align: center; margin-bottom: 18px;">
    <h1 style="font-size: 20px; font-weight: bold; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.04em; text-decoration: underline;">SATIŞ SÖZLEŞMESİ</h1>
  </div>

  <p style="font-size: 14px; text-align: justify; margin: 0 0 18px 0; color: #0f172a;">
    Bir taraftan <strong>${sellerId}</strong> numaralı ${sellerIdType} hamili <strong>${sellerName}</strong> (Bundan Sonra <strong>SATICI</strong> olarak anılacaktır), diğer taraftan <strong>${buyerId}</strong> numaralı ${buyerIdType} Hamili <strong>${buyerName}</strong> (bundan sonra <strong>ALICI</strong> olarak anılacaktır). Bugün <strong>${slashDate}</strong> tarihinde işbu satış sözleşmesini akdederler.
  </p>

  <div style="font-size: 14px; font-weight: bold; color: #0f172a; margin-bottom: 10px; text-decoration: underline;">
    ŞARTLAR:
  </div>

  <ol style="font-size: 13.5px; color: #0f172a; padding-left: 22px; text-align: justify; margin: 0 0 20px 0;">
    <li style="margin-bottom: 10px;">
      Satıcı sahibi ve/veya satış yetkilisi olduğu <strong>${propClauseText}</strong> taşınmazı alıcıya satmayı ve alıcıda satın almayı kabul ve deruhte ederler.
    </li>
    <li style="margin-bottom: 10px;">
      Taşınmazın satış bedeli <strong>${formattedTotal}</strong> olup, alıcı satıcıya <strong>${depositDateStr}</strong> tarihinde <strong>${formattedDeposit}</strong> Kapora olarak ödemiştir. Geriye kalan <strong>${formattedRemaining}</strong> En geç <strong>${deedTransferDateStr}</strong> Tapu devri öncesi veya tapu devir esnasında ödenecektir.
    </li>
    <li style="margin-bottom: 10px;">
      Satıcı alıcıya ve/veya alıcının göstereceği gerçek ve/veya tüzel kişi veya kuruluşa koçanı en geç <strong>${deedTransferDateStr}</strong> tarihinde geriye kalan tutarı aldıktan sonra yasal işemlere başlayıp tapu devir günü devretmekle ve taşınmazı teslim etmekle yükümlüdür.
    </li>
    <li style="margin-bottom: 10px;">
      Alıcı, en geç <strong>${deadlineMonths}</strong> içerisinde ödemeyi tam olarak aldıktan sonra tapu devir işlemini yapmak üzere hazır bulunmadığı takdirde Satıcının koşulsuz olarak sözleşmeyi tek taraflı fesih edip , verilen kapora miktarını irad edeceğini kabul ve deruhte eder. Bu tarihten itibaren satıcı konu edilen taşınmaz mal ile her istediğini yapabilir. Doğabilecek aksilikler göz önünde bulundurularak tarafların isteği üzerine <strong>${graceDays}</strong> Gün lütuf süresi duruma göre eklenebilir.
    </li>
    <li style="margin-bottom: 10px;">
      Koçan devri için taraflar yasal vergilerini şu şekilde ödemekle yükümlüdürler. (${taxResponsibilities})<br/>
      Satıcı aracılık eden Emlakçı <strong>${brokerName}</strong>’a Sözleşme günü (<strong>${dotDate}</strong>) satış bedelinin <strong>${commRateClean}</strong> oranında Emlak Komisyonu Ödeyecektir.
    </li>
    <li style="margin-bottom: 10px;">
      Taraflar, bugünden itibaren sözleşmedeki karşılıklı yükümlülüklerin tamamen yerine getirilmesine değin işbu satış sözleşmesinde konu edilen taşınmaz malı her ne suretle olursa olsun 3. Şahıslara satmamayı, devretmemeyi veya yükümlülük altına koymamayı kabul ve taahhüt ederler.
    </li>
    <li style="margin-bottom: 10px;">
      Satıcı, söz konusu malı alıcılara devretmezse ve/veya sözleşmeden cayarsa ve/veya satmaktan vazgeçerse alıcıdan aldığı tüm meblağı yasal faizleriyle birlikte iade etmeyi ve tüm aldığı miktarı kadar ödemeyide cezai işlem olarak ödemeyi, Alıcı sözleşmeden cayarsa ve/veya vazgeçerse ödemiş oldukları meblağı geri talep etmeyeceğini kabul ve taahhüt ederler.
    </li>
    <li style="margin-bottom: 10px;">
      Taraflardan herhangi birisinin sözleşmeden cayması ve konunun mahkemeye intikal etmesi halinde kusurlu taraf tüm avukat, dava ve mahkeme masrafları’nıda ödemekle yükümlü olacaktır.
    </li>
    <li style="margin-bottom: 10px;">
      İşbu satış sözleşmesi, tarafları, tarafların mirasçılarını ve bu sözleşmedeki hak ve yükümlülükleri yasal olarak devralabilecek kişileride bağlayıcıdır.
    </li>
  </ol>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 28px; display: flex; justify-content: space-between; gap: 28px; page-break-inside: avoid;">
    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; text-align: center; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 165px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; letter-spacing: 0.05em;">SATICI</div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; margin-top: 2px;">${sellerName}</div>
        <div style="font-size: 12px; color: #334155;">${sellerId}</div>
      </div>
      ${renderSignatureOrStamp(
        v.sellerSigningName || sellerName,
        v.sellerSigned,
        v.sellerSignatureImage,
        v.isSigned ? "Satıcı Onayı / İmza Bekleniyor" : "Önce Alıcı İmzası Bekleniyor"
      )}
      <div style="font-size: 10px; color: #64748b;">2. İmza (Final Onay) • Satıcı</div>
    </div>

    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; text-align: center; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 165px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; letter-spacing: 0.05em;">ALICI</div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; margin-top: 2px;">${buyerName}</div>
        <div style="font-size: 12px; color: #334155;">${buyerId}</div>
      </div>
      ${renderSignatureOrStamp(
        v.signingName || buyerName,
        v.isSigned,
        v.signatureImage,
        "1. Öncelik: Alıcı İmzası Bekleniyor"
      )}
      <div style="font-size: 10px; color: #64748b;">1. İmza (Öncelikli) • Alıcı</div>
    </div>
  </div>

  <div style="margin-top: 24px; padding-top: 14px; border-top: 1px dashed #cbd5e1; font-size: 13px; color: #0f172a; page-break-inside: avoid;">
    <div style="font-weight: bold; margin-bottom: 8px;">Yukarıdaki imzaların tümüne şahitler;</div>
    <div style="display: flex; justify-content: space-between; gap: 24px; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 200px;">
        <strong>1</strong> ${w1Name} ${w1Id}
      </div>
      <div style="flex: 1; min-width: 200px;">
        <strong>2</strong> ${w2Name} ${w2Id}
      </div>
    </div>
  </div>
</div>
`;
      const markdown = `
# SATIŞ SÖZLEŞMESİ
**Tarih:** ${slashDate}
**SATICI:** ${sellerName} (${sellerIdType} - ${sellerId})
**ALICI:** ${buyerName} (${buyerIdType} - ${buyerId})
**Taşınmaz:** ${propClauseText}
**Satış Bedeli:** ${formattedTotal}
**Kapora:** ${formattedDeposit} (${depositDateStr})
**Kalan Bakiye:** ${formattedRemaining} (En geç ${deedTransferDateStr})
**Emlak Komisyonu:** ${commRateClean} (${brokerName})
${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
  {
    id: "inter_branch_split",
    titleTr: "Ortak Satış & Paylaşım Sözleşmesi",
    titleEn: "Co-Brokerage & Split Agreement",
    descriptionTr: "Farklı şubelerin veya danışmanların portföy ve müşteriyi birleştirerek haklarını güvenceye alma protokolü.",
    descriptionEn: "Protects commission split rights between collaborating branches or agents.",
    getTemplate: (v) => {
      const rawRatio = v.splitRatio || "50 / 50";
      const matches = rawRatio.match(/\d+/g);
      let displayRatio = rawRatio;
      let detailedClauseText = `taraflar arasında <strong>${rawRatio}</strong> oranında`;

      if (matches && matches.length >= 2) {
        const p1 = matches[0];
        const p2 = matches[1];
        displayRatio = `%${p1} / %${p2}`;
        detailedClauseText = `<strong>%${p1} (Yüzde ${p1})</strong> Portföy Sahibi Şubeye ve <strong>%${p2} (Yüzde ${p2})</strong> Müşteri Getiren Şubeye/Danışmana`;
      } else {
        if (!displayRatio.includes('%')) {
          displayRatio = `%${displayRatio}`;
        }
      }

      const html = `
<div style="font-family: sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #1e293b; line-height: 1.6;">
  <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px double #cbd5e1; padding-bottom: 20px;">
    <h1 style="font-size: 20px; font-weight: 950; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.05em;">ŞUBELER ARASI PORTFÖY ORTAK SATIŞ VE KOMİSYON PAYLAŞIM PROTOKOLÜ</h1>
    <h2 style="font-size: 11px; font-weight: bold; color: #64748b; margin: 5px 0 0 0; text-transform: uppercase; letter-spacing: 0.1em;">INTER-BRANCH CO-BROKERAGE & COMMISSION SPLIT PROTOCOL</h2>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px;">
    <tr style="background-color: #f8fafc;">
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; width: 30%;">PORTFÖY SAHİBİ ŞUBE</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0;">${v.storeName} (Portföy Yetkilisi)</td>
    </tr>
    <tr>
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">MÜŞTERİ GETİREN ŞUBE/DANIŞMAN</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>${v.clientName || 'İş Ortağı / Misafir Şube Yetkilisi'}</strong> ${v.clientPhone ? `(Tel: ${v.clientPhone})` : ''}</td>
    </tr>
    <tr style="background-color: #f8fafc;">
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">ORTAK İŞLEM TAŞINMAZI</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0;">
        <strong>${v.propertyTitle}</strong> (${v.propertyLocation})
        ${v.propertyAddress ? `<div style="margin-top: 4px; font-size: 10px; color: #64748b;"><strong>Mülk Adresi / Property Address:</strong> ${v.propertyAddress}</div>` : ''}
      </td>
    </tr>
    <tr>
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">TOPLAM TAŞINMAZ BEDELİ</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #1d4ed8;">${v.propertyPrice}</td>
    </tr>
    <tr style="background-color: #f8fafc;">
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">HEDEF TOPLAM KOMİSYON</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #059669;">%${v.commissionRate || '3'} + KDV</td>
    </tr>
    <tr>
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">PAYLAŞIM (SPLIT) ORANI</td>
      <td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #2563eb;">${displayRatio}</td>
    </tr>
  </table>

  <h4 style="font-size: 13px; font-weight: bold; margin: 15px 0 5px 0; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">ORTAK PAZARLAMA ŞARTLARI / CO-MARKETING CLAUSES</h4>
  <ol style="font-size: 11px; color: #475569; padding-left: 18px; text-align: justify; margin: 0 0 20px 0; space-y: 2px;">
    <li><strong>Sözleşmenin Amacı:</strong> İşbu protokol, mülkiyeti / tek satma yetkisi birinci şubede bulunan yukarıdaki taşınmazın, ikinci şubenin getireceği alıcı adaya ortaklaşa satılması veya kiralanması durumunda tarafların hak ediş oranlarını belirlemek amacıyla tanzim edilmiştir.</li>
    <li><strong>Komisyon Bölünmesi:</strong> Satışın veya kiralamanın başarıyla tamamlanması ve komisyonun tahsil edilmesi durumunda, elde edilen net hizmet bedeli ${detailedClauseText} oranında paylaştırılacaktır.</li>
    <li><strong>Müşteri Gizliliği ve Korunması:</strong> Portföy sahibi taraf, misafir şubenin getirdiği alıcının bilgilerini üçüncü taraflarla paylaşmamayı ve satış sürecinde alıcıyı bypass ederek mal sahibiyle doğrudan işlem yaptırmamayı kabul ve taahhüt eder.</li>
    <li><strong>Geçerlilik Süresi:</strong> Bu protokol imza tarihinden itibaren 6 (Altı) ay süresince belirtilen müşteri adayına yapılan gösterimler için geçerlidir.</li>
  </ol>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 35px; display: flex; justify-content: space-between; gap: 30px; font-size: 11px;">
    <div style="flex: 1; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; text-align: center; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 140px;">
      <strong>PORTFÖY YETKİLİ ŞUBESİ</strong>
      <span style="color: #475569; font-style: italic; font-weight: bold; display: block; margin: 10px 0;">${v.storeName}</span>
      <div style="font-size: 9px; color: #94a3b8;">Dijital Kaşe & Onay</div>
    </div>
    <div style="flex: 1; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; text-align: center; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 140px;">
      <strong>MÜŞTERI YETKİLİ ŞUBE / ACENTE</strong>
      ${renderSignatureOrStamp(v.clientName || '[İş Ortağı Şube]', v.isSigned, v.signatureImage)}
      <div style="font-size: 9px; color: #94a3b8;">Hızlı Dijital İmza Onaylandı</div>
    </div>
  </div>
</div>
`;
      const markdown = `
# ŞUBELER ARASI PORTFÖY PAYLAŞIM VE KOMİSYON ORTAKLIĞI PROTOKOLÜ
**Portföy Sahibi:** ${v.storeName}
**Müşteri Sahibi:** ${v.clientName}
**Mülk:** ${v.propertyTitle}
**Bölüşüm Oranı:** ${displayRatio}
${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
];
