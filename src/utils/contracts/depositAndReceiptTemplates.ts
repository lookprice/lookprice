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

export const depositAndReceiptTemplates: ContractTemplate[] = [
  {
    id: "rental_deposit_agreement",
    titleTr: "Kapora Sözleşmesi",
    titleEn: "Rental Deposit / Reservation Agreement",
    getTemplate: (v: ContractPlaceholderValues) => {
      const currMeta = getCurrencyMeta(v.rentCurrency || "GBP");
      const rentNum = parseNumericAmount(v.rentPriceRaw);
      const rentFormatted = rentNum > 0 ? rentNum.toLocaleString("tr-TR") : "..........";
      const rentWords = rentNum > 0 ? numberToTurkishWords(rentNum).replace(/\s+/g, "") : "....................";
      const currWordCompact = currMeta.wordLabel.replace(/\s+/g, "");
      const monthlyRentDisplay =
        rentNum > 0
          ? `${rentFormatted} ${currMeta.codeLabel} (${rentWords}${currWordCompact})`
          : "........................................";

      const paymentMethodStr = (v.rentPaymentMethod || "1 Yıl Peşin Ödemeli").trim();

      // Total period rent (e.g., 12 months upfront = 12 * rentNum, or 6 months = 6 * rentNum, or custom)
      const pmLower = paymentMethodStr.toLocaleLowerCase("tr-TR");
      const defaultPeriodMultiplier =
        pmLower.includes("1 yıl") || pmLower.includes("12 ay") || pmLower.includes("yıllık")
          ? 12
          : pmLower.includes("6 ay")
          ? 6
          : pmLower.includes("3 ay")
          ? 3
          : 1;
      const explicitTotalRentNum = parseNumericAmount(v.kaporaTotalRentAmount);
      const computedTotalRentNum = explicitTotalRentNum > 0 ? explicitTotalRentNum : rentNum * defaultPeriodMultiplier;
      const totalRentFormatted = computedTotalRentNum > 0 ? computedTotalRentNum.toLocaleString("tr-TR") : "..........";
      const totalRentWords =
        computedTotalRentNum > 0 ? numberToTurkishWords(computedTotalRentNum).replace(/\s+/g, "") : "....................";
      const totalRentDisplay =
        computedTotalRentNum > 0
          ? `${totalRentFormatted} ${currMeta.codeLabel} (${totalRentWords}${currWordCompact})`
          : (v.kaporaTotalRentAmount || "........................................");

      // Deposit
      const rawDepStr = (v.depositAmount || "").trim();
      const depNum = parseNumericAmount(rawDepStr);
      const inferredDepNum =
        depNum > 0 && (depNum >= 50 || !rawDepStr.toLocaleLowerCase("tr-TR").includes("kira"))
          ? depNum
          : rawDepStr.startsWith("2") && rentNum > 0
          ? rentNum * 2
          : rentNum > 0
          ? rentNum
          : 0;
      const depWords = inferredDepNum > 0 ? numberToTurkishWords(inferredDepNum).replace(/\s+/g, "") : "";
      const depositDisplay =
        inferredDepNum > 0
          ? rawDepStr.toLocaleLowerCase("tr-TR").includes("kira")
            ? `${rawDepStr} olan ${inferredDepNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${depWords}${currWordCompact})`
            : `${inferredDepNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${depWords}${currWordCompact})`
          : rawDepStr || "1 Aylık Kira Bedeli";

      // Commission
      const rawCommStr = (v.kaporaCommissionAmount || v.commissionRate || "1 Kira Bedeli").trim();
      const commNum = parseNumericAmount(rawCommStr);
      const inferredCommNum =
        commNum > 0 && (commNum >= 50 || !rawCommStr.toLocaleLowerCase("tr-TR").includes("kira"))
          ? commNum
          : rentNum > 0
          ? rentNum
          : 0;
      const commWords = inferredCommNum > 0 ? numberToTurkishWords(inferredCommNum).replace(/\s+/g, "") : "";
      const commissionDisplay =
        inferredCommNum > 0
          ? rawCommStr.toLocaleLowerCase("tr-TR").includes("kira")
            ? `${rawCommStr} olan ${inferredCommNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${commWords}${currWordCompact})`
            : `${inferredCommNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${commWords}${currWordCompact})`
          : rawCommStr || "1 Kira Bedeli";

      // Aidat (Dues)
      const duesDisplay = (v.kaporaDuesAmount || "Belirtilmedi").trim();

      // Grand Total (Total Rent + Deposit + Commission)
      const grandTotalNum = computedTotalRentNum + inferredDepNum + inferredCommNum;
      const grandTotalWords = grandTotalNum > 0 ? numberToTurkishWords(grandTotalNum).replace(/\s+/g, "") : "";
      const grandTotalDisplay =
        grandTotalNum > 0
          ? `${grandTotalNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${grandTotalWords}${currWordCompact})${
              duesDisplay && duesDisplay !== "Belirtilmedi" && duesDisplay !== "Yok" ? ` + Aidat (${duesDisplay})` : ""
            }`
          : "..................................................";

      // Paid Kapora & Remaining Balance
      const paidKaporaNum = parseNumericAmount(v.kaporaPaidAmount);
      const paidKaporaWords = paidKaporaNum > 0 ? numberToTurkishWords(paidKaporaNum).replace(/\s+/g, "") : "....................";
      const kaporaPaidDisplay =
        paidKaporaNum > 0
          ? `${paidKaporaNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} - Yalnız (${paidKaporaWords}${currWordCompact})`
          : (v.kaporaPaidAmount || ".................... " + currMeta.codeLabel);

      const explicitRemNum = parseNumericAmount(v.kaporaRemainingBalance);
      const computedRemNum =
        explicitRemNum > 0
          ? explicitRemNum
          : grandTotalNum > 0 && paidKaporaNum > 0
          ? Math.max(0, grandTotalNum - paidKaporaNum)
          : grandTotalNum > 0
          ? grandTotalNum
          : 0;
      const remWords = computedRemNum > 0 ? numberToTurkishWords(computedRemNum).replace(/\s+/g, "") : "....................";
      const remainingBalanceDisplay =
        computedRemNum > 0
          ? `${computedRemNum.toLocaleString("tr-TR")} ${currMeta.codeLabel} (${remWords}${currWordCompact})`
          : (v.kaporaRemainingBalance || ".................... " + currMeta.codeLabel);

      // Broker & Tenant Details
      const brokerTitle = (v.agentAndCompany || v.ownerName || v.storeName || "Rodel Investment - EMRAH CEYHAN").trim();
      const brokerIdStr = (v.authorizedPersonIdentity || v.sellerIdentity || "1170237140").trim();
      const brokerPhoneStr = (v.ownerPhone || v.storePhone || "").trim();

      const tenant1Name = (v.clientName || "......................................................").trim();
      const tenant1Id = (v.clientIdentity || "..............................").trim();
      const tenant1IdType = (v.buyerIdType || "Pasaport / Kimlik").trim();
      const tenant1Summary = `${tenant1Name} (${tenant1IdType} No: ${tenant1Id})`;
      const tenant2Summary = (v.kaporaTenant2Info || "").trim();
      const tenant3Summary = (v.kaporaTenant3Info || "").trim();

      const allTenantsInline = [tenant1Summary, tenant2Summary, tenant3Summary].filter(Boolean).join(", ");

      const propDef = (
        v.rentalPropertyDef ||
        (v.isFurnishedRental ? "Eşyalı Daire / Konut" : "Daire / Konut")
      ).trim();
      const propAddr = (
        v.propertyAddress ||
        [v.rentalTownVillage, v.rentalDistrict, v.propertyLocation].filter(Boolean).join(" / ") ||
        "........................................................................................"
      ).trim();

      const viewingDateStr = (v.viewingDate || v.contractDate || "..../..../20....").trim();
      const balanceDueDateStr = (v.kaporaBalanceDueDate || "..../..../20....").trim();
      const leaseStartDateStr = (v.rentStartDate || v.kaporaBalanceDueDate || v.contractDate || "..../..../20....").trim();

      const html = `
        <div style="font-family: 'Times New Roman', Times, serif; line-height: 1.52; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 26px 32px; border: 1px solid #cbd5e1; background: #fff;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px;">
            <div>
              <h1 style="margin: 0; font-size: 18px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.4px;">
                KAPORA SÖZLEŞMESİ
              </h1>
              <div style="font-size: 11.5px; font-weight: bold; color: #334155; margin-top: 3px;">
                TARAFLAR ARASINDA AŞAĞIDAKİ ŞARTLAR DAHİLİNDE KAPORA ANLAŞMASINA VARILMIŞTIR
              </div>
            </div>
            <div style="font-size: 13px; font-weight: bold; white-space: nowrap; text-align: right;">
              Tarih: ${v.contractDate}
            </div>
          </div>

          <div style="font-size: 13px; text-align: justify;">
            <p style="margin: 0 0 10px 0;">
              Bir taraftan <strong>${allTenantsInline}</strong> (Bundan böyle <strong>"KİRACI"</strong> olarak anılacaktır), işbu kapora anlaşmasını yapmaya tam yetkili olduğunu ve aşağıda bilgileri yazılı taşınmazı kiralamak niyetinde olduğunu beyan eder;
            </p>
            <p style="margin: 0 0 12px 0;">
              Diğer taraftan <strong>${brokerIdStr}</strong> numaralı K.K.T.C Kimlik Kartı / MŞ hamili <strong>${brokerTitle}</strong>${brokerPhoneStr ? ` (Tel: ${brokerPhoneStr})` : ""} (Bundan böyle <strong>"EMLAK KOMİSYONCUSU / EMLAKÇI"</strong> olarak anılacaktır); bugün <strong>${v.contractDate}</strong> tarihinde işbu kapora sözleşmesini aşağıdaki şartlar dahilinde akdederler.
            </p>

            <!-- MALIN TANIMI VE ADRESİ -->
            <div style="border: 1.5px solid #0f172a; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #f8fafc;">
              <p style="margin: 2px 0;"><strong>Malın Tanımı (Cinsi ve Özellikleri):</strong> ${propDef}</p>
              <p style="margin: 4px 0;"><strong>Adres:</strong> ${propAddr}</p>
              <p style="margin: 4px 0 0 0; font-style: italic; color: #1e293b;">
                Söz konusu taşınmazı Emlak Komisyoncusu aracılığı ile kiralamak amacıyla <strong>${viewingDateStr}</strong> tarihinde gördüm/gördük ve beğendim.
              </p>
            </div>

            <!-- KİRA, DEPOZİT, AİDAT, KOMİSYON VE TOPLAM TABLOSU -->
            <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #ffffff;">
              <p style="margin: 3px 0;"><strong>Gayrimenkulün Aylık Kirası:</strong> ${monthlyRentDisplay}</p>
              <p style="margin: 3px 0;"><strong>Ödeme Şekli & Dönem Kira Toplamı:</strong> ${paymentMethodStr} (Toplam Kira Bedeli: <strong>${totalRentDisplay}</strong>)</p>
              <p style="margin: 3px 0;"><strong>Depozit:</strong> ${depositDisplay}</p>
              <p style="margin: 3px 0;"><strong>Aidat:</strong> ${duesDisplay}</p>
              <p style="margin: 3px 0;"><strong>Komisyon (Hizmet Bedeli):</strong> ${commissionDisplay} <em>(${brokerTitle}’a komisyon olarak ödemeyi kabul ve taahhüt etmişlerdir.)</em></p>
              <p style="margin: 6px 0 2px 0; padding-top: 5px; border-top: 1px dashed #94a3b8; font-size: 13.5px;">
                <strong>Genel Toplam:</strong> <strong>${grandTotalDisplay}</strong>
              </p>
            </div>

            <!-- KAPORA, KALAN BAKİYE, REZERVASYON VE KASA MUHAFAZA HÜKÜMLERİ -->
            <p style="margin: 0 0 9px 0;">
              Söz konusu gayrimenkulü yukarıda belirtilen şartlar dahilinde kiralamak için kendi isteğim ile bugün Emlak Komisyoncusu'na <strong>${kaporaPaidDisplay}</strong> kapora bırakıyorum / verilmiştir ve geriye kalan <strong>${remainingBalanceDisplay}</strong> tutarı en geç <strong>${balanceDueDateStr}</strong> tarihinde ödemeyi kabul ve taahhüt ediyorum.
            </p>
            <p style="margin: 0 0 9px 0;">
              Mal sahibi / Emlak Komisyoncusu, söz konusu (<strong>${propDef}</strong>) taşınmazı bugünden itibaren <strong>${balanceDueDateStr}</strong> tarihine değin başka kişilere kiralamayacağını kabul eder. Alınan kapora; tarafların hakları düşünülerek işbu kiralamaya aracılık eden Emlak Komisyoncusu'nun kasasında, kira sözleşmesi yapılana (<strong>${balanceDueDateStr}</strong> tarihine) kadar muhafaza edilecektir.
            </p>
            <p style="margin: 0 0 11px 0;">
              Şayet Kiracı(lar) vaktinde gelir, bakiye ödemeyi tamamlar ve kira sözleşmesi imzalanır ise kira sözleşme başlangıç tarihi <strong>${leaseStartDateStr}</strong> olacaktır (bu tarihten itibaren kiralama başlayacaktır).
            </p>

            <!-- CAYMA VE İADE ŞARTLARI (KİRACI & ARACI) -->
            <div style="border-left: 3.5px solid #0f172a; padding: 6px 12px; margin-bottom: 12px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0;">
                <strong>Kiracı Beyanı (Vazgeçme ve Cezai İşlem):</strong> Şayet kiracı <strong>${balanceDueDateStr}</strong> tarihine değin yukarıda anlaşılan hususları yerine getirmez, şartlara uymadığı takdirde veya taşınmazı kiralamaktan vazgeçmesi halinde verdiği kaporayı cezai işlem olarak geri talep edemeyeceğini ve geri alamayacağını biliyor, kabul ve beyan ediyorum. Mal sahibi zarar ziyan olarak söz konusu kapora bedeline el koyabilir ve geri iade etmez.
              </p>
              <p style="margin: 0;">
                <strong>Aracı (Emlak Komisyoncusu) Beyanı:</strong> Mülk sahibinin kiralama işleminden vazgeçmesi halinde ise Emlak Komisyoncusu alınan kaporayı hiçbir kesintiye uğramadan Kiracı'ya geri iade edecektir.
              </p>
            </div>

            <!-- KİRACI BİLGİLERİ LİSTESİ VE TERCÜME / OKUMA BEYANI -->
            <div style="margin-bottom: 10px;">
              <p style="margin: 0 0 4px 0; font-weight: bold;">Kiracı Bilgileri:</p>
              <p style="margin: 2px 0;">1) ${tenant1Summary}${v.clientPhone ? ` — Tel: ${v.clientPhone}` : ""}</p>
              ${tenant2Summary ? `<p style="margin: 2px 0;">2) ${tenant2Summary}</p>` : ""}
              ${tenant3Summary ? `<p style="margin: 2px 0;">3) ${tenant3Summary}</p>` : ""}
            </div>

            <p style="margin: 0 0 10px 0; font-weight: bold;">
              İşbu yazılanları (gerekmesi halinde tarafıma tercümesi yapıldıktan sonra) okuyup anladıktan sonra hür irademle imzaladığımı kabul ve beyan ederim.
            </p>

            ${renderCustomClausesHtml(v.customClauses)}
          </div>

          <!-- İMZA BLOKLARI -->
          <div style="margin-top: 18px; display: flex; justify-content: space-between; gap: 18px; border-top: 2px solid #0f172a; padding-top: 14px;">
            <div style="width: 48%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
                KİRACI (1. İMZA - ÖNCELİKLİ)
              </p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>1) Ad Soyad / Kimlik:</strong> ${tenant1Summary}</p>
              ${tenant2Summary ? `<p style="margin: 3px 0; font-size: 12px;"><strong>2) Kiracı 2:</strong> ${tenant2Summary}</p>` : ""}
              ${tenant3Summary ? `<p style="margin: 3px 0; font-size: 12px;"><strong>3) Kiracı 3:</strong> ${tenant3Summary}</p>` : ""}
              <p style="margin: 3px 0; font-size: 12px;"><strong>Telefon:</strong> ${v.clientPhone || "...................................."}</p>
              ${
                v.isSigned
                  ? `
                <div style="margin-top: 8px; padding: 8px; border: 2px solid #16a34a; background-color: #f0fdf4; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #15803d; text-transform: uppercase;">✔ 1. İMZA: KİRACI DİJİTAL İMZASI</div>
                  ${v.signatureImage ? `<img src="${v.signatureImage}" style="max-height: 52px; margin: 4px auto; display: block;" alt="Kiracı İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #166534; font-weight: bold;">${v.signingName || v.clientName}</div>
                </div>
              `
                  : `<p style="margin-top: 26px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>

            <div style="width: 48%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
                EMLAK KOMİSYONCUSU / EMLAKÇI (2. İMZA - ONAY)
              </p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Unvan / Yetkili:</strong> ${brokerTitle}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>KKTC Kimlik / MŞ No:</strong> ${brokerIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Telefon:</strong> ${brokerPhoneStr || "...................................."}</p>
              ${
                v.sellerSigned
                  ? `
                <div style="margin-top: 8px; padding: 8px; border: 2px solid #0284c7; background-color: #f0f9ff; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #0369a1; text-transform: uppercase;">✔ 2. İMZA: EMLAK KOMİSYONCUSU DİJİTAL ONAYI</div>
                  ${v.sellerSignatureImage ? `<img src="${v.sellerSignatureImage}" style="max-height: 52px; margin: 4px auto; display: block;" alt="Emlak Komisyoncusu İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #075985; font-weight: bold;">${v.sellerSigningName || brokerTitle}</div>
                </div>
              `
                  : `<p style="margin-top: 26px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>
          </div>
        </div>
      `;

      const markdown = `# KAPORA SÖZLEŞMESİ
**Tarih:** ${v.contractDate}

Bir taraftan **${allTenantsInline}** (Bundan böyle **KİRACI** olarak anılacaktır), diğer taraftan **${brokerIdStr}** numaralı K.K.T.C Kimlik Kartı hamili **${brokerTitle}** (Bundan böyle **EMLAK KOMİSYONCUSU** olarak anılacaktır) bugün **${v.contractDate}** tarihinde işbu kapora sözleşmesini akdederler.

- **Malın Tanımı:** ${propDef}
- **Adres:** ${propAddr}
- **Görülme Tarihi:** ${viewingDateStr}
- **Gayrimenkulün Aylık Kirası:** ${monthlyRentDisplay}
- **Ödeme Şekli & Dönem Toplamı:** ${paymentMethodStr} (${totalRentDisplay})
- **Depozit:** ${depositDisplay}
- **Aidat:** ${duesDisplay}
- **Komisyon:** ${commissionDisplay}
- **Genel Toplam:** ${grandTotalDisplay}

Söz konusu gayrimenkulü yukarıda belirtilen şartlar dahilinde kiralamak için kendi isteğim ile **${kaporaPaidDisplay}** kapora bırakıyorum ve geriye kalan **${remainingBalanceDisplay}** tutarı en geç **${balanceDueDateStr}** tarihinde ödemeyi taahhüt ediyorum.
Alınan kapora; tarafların hakları düşünülerek Emlak Komisyoncusu'nun kasasında kira sözleşmesi yapılana (**${balanceDueDateStr}** tarihine) kadar muhafaza edilecektir. Mal sahibi söz konusu taşınmazı **${balanceDueDateStr}** tarihine değin başka kişilere kiralamayacağını kabul eder.
Kira sözleşme başlangıç tarihi **${leaseStartDateStr}** olacaktır.

- **Kiracı:** İşbu kaporayı söz konusu gayrimenkulü şartlara uymadığım takdirde veya kiralamaktan vazgeçmem halinde cezai işlem olarak geri alamayacağımı biliyorum.
- **Aracı:** Mülk sahibinin kiralama işleminden vazgeçmesi halinde ise Emlak Komisyoncusu kaporayı hiçbir kesintiye uğramadan geri iade edecektir.
${renderCustomClausesMarkdown(v.customClauses)}

**KİRACI:** ${allTenantsInline}
**EMLAK KOMİSYONCUSU:** ${brokerTitle}
`;

      return { html, markdown };
    }
  },
  {
    id: "sales_deposit_agreement",
    titleTr: "Kapora Sözleşmesi (Emlakçı Kasa Muhafazalı)",
    titleEn: "Sales Deposit Agreement (Broker Escrow)",
    getTemplate: (v: ContractPlaceholderValues) => {
      const currMeta = getCurrencyMeta(v.saleCurrency || "GBP");
      const currWordCompact = currMeta.wordLabel.replace(/\s+/g, "");

      const saleNum = parseNumericAmount(v.salePriceRaw || v.propertyPrice);
      const priceFormatted = saleNum > 0 ? saleNum.toLocaleString("tr-TR") : "..........";
      const priceWords = saleNum > 0 ? numberToTurkishWords(saleNum).replace(/\s+/g, "") : "....................";

      const kaporaNum = parseNumericAmount(v.salesDepositPaidAmount || v.depositAmount);
      const kaporaFormatted = kaporaNum > 0 ? kaporaNum.toLocaleString("tr-TR") : "..........";
      const kaporaWords = kaporaNum > 0 ? numberToTurkishWords(kaporaNum).replace(/\s+/g, "") : "....................";

      const remainingNum = parseNumericAmount(v.salesDepositRemainingAmount || v.remainingAmountRaw) || (saleNum > 0 && kaporaNum > 0 ? Math.max(0, saleNum - kaporaNum) : 0);
      const remainingFormatted = remainingNum > 0 ? remainingNum.toLocaleString("tr-TR") : "..........";
      const remainingWords = remainingNum > 0 ? numberToTurkishWords(remainingNum).replace(/\s+/g, "") : "....................";

      const brokerName = (v.agentAndCompany || v.ownerName || v.storeName || "EMRAH CEYHAN").trim();
      const brokerBrand = (v.storeName || "Rodel investment").trim();
      const brokerIdStr = (v.authorizedPersonIdentity || "1170237140").trim();
      const brokerPhoneStr = (v.storePhone || v.ownerPhone || "").trim();

      const clientNameStr = (v.clientName || "................................................").trim();
      const clientIdStr = (v.clientIdentity || "....................").trim();
      const clientIdType = (v.buyerIdType || "K.K.T.C kimlik kartı / Pasaport").trim();

      const district = (v.rentalDistrict || v.propertyLocation || "Lefkoşa").trim();
      const townVillage = (v.rentalTownVillage || "Ornithi").trim();
      const ada = (v.adaNo || "165").trim();
      const parsel = (v.parselNo || "22").trim();
      const kocan = (v.kocanNo || "YENİ589").trim();
      const pafta = (v.paftaNo || "S31.D.07.D.4").trim();
      const malTanimi = (v.authPropertyCategoryOther || v.rentalPropertyDef || v.propertyTitle || "Tasvip olunmuş Arsa").replace(/^\[Ref:[^\]]+\]\s*/i, "").trim();

      const paymentTerms = (v.salesPaymentTerms || "Tapu devrinde hepsi ödenecektir.").trim();
      const viewingDateStr = (v.viewingDate || v.contractDate || "..../..../20....").trim();

      const witness1Str = `${v.witness1Name || "...................................."} (Kimlik: ${v.witness1Identity || "...................."})`;
      const witness2Str = `${v.witness2Name || "...................................."} (Kimlik: ${v.witness2Identity || "...................."})`;

      const html = `
        <div style="font-family: 'Times New Roman', Times, serif; line-height: 1.55; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 26px 32px; border: 1px solid #cbd5e1; background: #fff;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px;">
            <div>
              <h1 style="margin: 0; font-size: 19px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">
                KAPORA SÖZLEŞMESİ
              </h1>
              <div style="font-size: 11px; font-weight: bold; color: #475569; margin-top: 2px;">
                SATILIK TAŞINMAZ REZERVASYON VE EMLAKÇI KASA MUHAFAZA PROTOKOLÜ
              </div>
            </div>
            <div style="font-size: 13px; font-weight: bold; white-space: nowrap;">
              ${v.contractDate}
            </div>
          </div>

          <div style="font-size: 13.5px; text-align: justify;">
            <p style="margin: 0 0 10px 0;">
              Bir taraftan <strong>${clientIdStr}</strong> ${clientIdType} hamili <strong>${clientNameStr}</strong> (Bundan böyle <strong>ALICI</strong> olarak anılacaktır),
            </p>
            <p style="margin: 0 0 12px 0;">
              Diğer Taraftan <strong>${brokerIdStr}</strong> numaralı K.K.T.C kimlik kartı hamili (<strong>${brokerBrand}</strong>) <strong>${brokerName}</strong>${brokerPhoneStr ? ` (Tel: ${brokerPhoneStr})` : ""} (Bundan böyle <strong>EMLAK KOMİSYONCUSU</strong> olarak anılacaktır). Bugün <strong>${v.contractDate}</strong> tarihinde iş bu kapora sözleşmesini akdederler.
            </p>

            <div style="border: 1.5px solid #0f172a; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #f8fafc;">
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; font-size: 13px;">
                <div><strong>Ülke:</strong> KKTC</div>
                <div><strong>İlçe:</strong> ${district}</div>
                <div><strong>Mahalle:</strong> ${townVillage}</div>
                <div><strong>Ada/Blok:</strong> ${ada}</div>
                <div><strong>Parsel No:</strong> ${parsel}</div>
                <div><strong>Koçan No:</strong> ${kocan}</div>
                <div style="grid-column: span 2;"><strong>Pafta No:</strong> ${pafta}</div>
              </div>
              <div style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed #cbd5e1; font-size: 13px;">
                <strong>Malın Tanımı:</strong> ${malTanimi}
              </div>
              <div style="margin-top: 4px; font-style: italic; color: #334155; font-size: 12.5px;">
                Taşınmazı Emlak Komisyoncusu aracılığı ile satın almak amacıyla <strong>${viewingDateStr}</strong> tarihinde gördüm.
              </div>
            </div>

            <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #ffffff;">
              <p style="margin: 3px 0;"><strong>Gayrimenkulün fiyatı:</strong> <strong>${priceFormatted} ${currMeta.codeLabel}</strong> (${priceWords}${currWordCompact})</p>
              <p style="margin: 3px 0;"><strong>Ödeme şekli:</strong> ${paymentTerms}</p>
            </div>

            <p style="margin: 0 0 10px 0;">
              Söz konusu gayrimenkulü yukarıda belirtilen şartlar dahilinde satın almak için kendi isteğim ile <strong>${kaporaFormatted} ${currMeta.codeLabel}</strong> -yalnız(<strong>${kaporaWords}${currWordCompact}</strong>) kapora bırakıyorum ve geriye kalan <strong>${remainingFormatted} ${currMeta.codeLabel}</strong> (<strong>${remainingWords}${currWordCompact}</strong>) tutarı en geç tapu devrinde ödemeyi taahhüt ediyorum.
            </p>

            <p style="margin: 0 0 10px 0;">
              Alınan kapora; alıcı ve satıcının hakları düşünülerek iş bu satışa aracılık eden Emlak Komisyoncusu 'nun kasasında, tapu devrine kadar muhafaza edilecektir.
            </p>

            <div style="border-left: 3.5px solid #0f172a; padding: 6px 12px; margin-bottom: 12px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0;">
                <strong>Alıcı:</strong> İş bu kaporayı söz konusu gayrimenkulü şartlara uymadığım takdirde veya satın almaktan vazgeçmem halinde cezai işlem olarak geri alamayacağımı biliyorum.
              </p>
              <p style="margin: 0;">
                <strong>Aracı:</strong> Mülk sahibinin satma işleminden vazgeçmesi halinde ise Emlak Komisyoncusu kaporayı hiç bir kesintiye uğramadan geri iade edecektir.
              </p>
            </div>

            ${renderCustomClausesHtml(v.customClauses)}
          </div>

          <div style="margin-top: 18px; display: flex; justify-content: space-between; gap: 16px; border-top: 2px solid #0f172a; padding-top: 14px;">
            <div style="width: 48%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
                ALICI (1. İMZA)
              </p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Adı Soyadı:</strong> ${clientNameStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Kimlik / Pasaport No:</strong> ${clientIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Telefon:</strong> ${v.clientPhone || "...................."}</p>
              ${
                v.isSigned
                  ? `
                <div style="margin-top: 8px; padding: 6px; border: 2px solid #16a34a; background-color: #f0fdf4; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #15803d; text-transform: uppercase;">✔ 1. İMZA: ALICI DİJİTAL ONAYI</div>
                  ${v.signatureImage ? `<img src="${v.signatureImage}" style="max-height: 48px; margin: 4px auto; display: block;" alt="Alıcı İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #166534; font-weight: bold;">${v.signingName || clientNameStr}</div>
                </div>
              `
                  : `<p style="margin-top: 24px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>

            <div style="width: 48%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
                EMLAK KOMİSYONCUSU (2. İMZA)
              </p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Yetkili / Ünvan:</strong> ${brokerBrand} - ${brokerName}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>KKTC Kimlik / MŞ:</strong> ${brokerIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Telefon:</strong> ${brokerPhoneStr || "...................."}</p>
              ${
                v.sellerSigned
                  ? `
                <div style="margin-top: 8px; padding: 6px; border: 2px solid #0284c7; background-color: #f0f9ff; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #0369a1; text-transform: uppercase;">✔ 2. İMZA: EMLAK KOMİSYONCUSU ONAYI</div>
                  ${v.sellerSignatureImage ? `<img src="${v.sellerSignatureImage}" style="max-height: 48px; margin: 4px auto; display: block;" alt="Komisyoncu İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #075985; font-weight: bold;">${v.sellerSigningName || brokerName}</div>
                </div>
              `
                  : `<p style="margin-top: 24px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>
          </div>

          <div style="margin-top: 12px; padding: 8px 12px; border: 1px dashed #94a3b8; border-radius: 6px; font-size: 11.5px; background: #fafafa;">
            <strong>ŞAHİTLER:</strong> 1) ${witness1Str} &nbsp;&nbsp;|&nbsp;&nbsp; 2) ${witness2Str}
          </div>
        </div>
      `;

      const markdown = `# KAPORA SÖZLEŞMESİ
**Tarih:** ${v.contractDate}

Bir taraftan **${clientIdStr}** ${clientIdType} hamili **${clientNameStr}** (Bundan böyle **ALICI** olarak anılacaktır),
Diğer Taraftan **${brokerIdStr}** numaralı K.K.T.C kimlik kartı hamili (**${brokerBrand}**) **${brokerName}** (Bundan böyle **EMLAK KOMİSYONCUSU** olarak anılacaktır). Bugün **${v.contractDate}** tarihinde iş bu kapora sözleşmesini akdederler.

- **Ülke:** KKTC | **İlçe:** ${district} | **Mahalle:** ${townVillage} | **Ada/Blok:** ${ada}
- **Parsel No:** ${parsel} | **Koçan No:** ${kocan} | **Pafta No:** ${pafta}
- **Malın Tanımı:** ${malTanimi}
- **Görülme:** Taşınmazı Emlak Komisyoncusu aracılığı ile satın almak amacıyla ${viewingDateStr} tarihinde gördüm.
- **Gayrimenkulün fiyatı:** ${priceFormatted} ${currMeta.codeLabel} (${priceWords}${currWordCompact})
- **Ödeme şekli:** ${paymentTerms}

Söz konusu gayrimenkulü yukarıda belirtilen şartlar dahilinde satın almak için kendi isteğim ile **${kaporaFormatted} ${currMeta.codeLabel}** -yalnız(**${kaporaWords}${currWordCompact}**) kapora bırakıyorum ve geriye kalan **${remainingFormatted} ${currMeta.codeLabel}** (**${remainingWords}${currWordCompact}**) tutarı en geç tapu devrinde ödemeyi taahhüt ediyorum.

Alınan kapora; alıcı ve satıcının hakları düşünülerek iş bu satışa aracılık eden Emlak Komisyoncusu 'nun kasasında, tapu devrine kadar muhafaza edilecektir.

- **Alıcı:** İş bu kaporayı söz konusu gayrimenkulü şartlara uymadığım takdirde veya satın almaktan vazgeçmem halinde cezai işlem olarak geri alamayacağımı biliyorum.
- **Aracı:** Mülk sahibinin satma işleminden vazgeçmesi halinde ise Emlak Komisyoncusu kaporayı hiç bir kesintiye uğramadan geri iade edecektir.
${renderCustomClausesMarkdown(v.customClauses)}

**ALICI:** ${clientNameStr}
**EMLAK KOMİSYONCUSU:** ${brokerName}
**ŞAHİTLER:** 1) ${witness1Str}  2) ${witness2Str}
`;

      return { html, markdown };
    }
  },
  {
    id: "escrow_deposit_agreement",
    titleTr: "Emanet Sözleşmesi",
    titleEn: "Escrow Deposit Agreement",
    getTemplate: (v: ContractPlaceholderValues) => {
      const currMeta = getCurrencyMeta(v.saleCurrency || "GBP");
      const currWordCompact = currMeta.wordLabel.replace(/\s+/g, "");

      const saleNum = parseNumericAmount(v.salePriceRaw || v.propertyPrice);
      const priceFormatted = saleNum > 0 ? saleNum.toLocaleString("tr-TR") : "..........";
      const priceWords = saleNum > 0 ? numberToTurkishWords(saleNum).replace(/\s+/g, "") : "....................";

      const kaporaNum = parseNumericAmount(v.salesDepositPaidAmount || v.depositAmount);
      const kaporaFormatted = kaporaNum > 0 ? kaporaNum.toLocaleString("tr-TR") : "..........";
      const kaporaWords = kaporaNum > 0 ? numberToTurkishWords(kaporaNum).replace(/\s+/g, "") : "....................";

      const remainingNum = parseNumericAmount(v.salesDepositRemainingAmount || v.remainingAmountRaw) || (saleNum > 0 && kaporaNum > 0 ? Math.max(0, saleNum - kaporaNum) : 0);
      const remainingFormatted = remainingNum > 0 ? remainingNum.toLocaleString("tr-TR") : "..........";
      const remainingWords = remainingNum > 0 ? numberToTurkishWords(remainingNum).replace(/\s+/g, "") : "....................";

      const brokerName = (v.agentAndCompany || v.ownerName || v.storeName || "EMRAH CEYHAN").trim();
      const brokerBrand = (v.storeName || "RODEL INVESTMENT").trim();
      const brokerIdStr = (v.authorizedPersonIdentity || "1170237140").trim();

      const clientNameStr = (v.clientName || "................................................").trim();
      const clientIdStr = (v.clientIdentity || "....................").trim();
      const clientIdType = (v.buyerIdType || "KKTC kimlik").trim();

      const district = (v.rentalDistrict || v.propertyLocation || "Lefkoşa").trim();
      const townVillage = (v.rentalTownVillage || "ORNİTHİ").trim();
      const ada = (v.adaNo || "165").trim();
      const parsel = (v.parselNo || "18").trim();
      const kocan = (v.kocanNo || "YENİ585").trim();
      const pafta = (v.paftaNo || "S31.D.07.D.4").trim();
      const malTanimi = (v.authPropertyCategoryOther || v.rentalPropertyDef || v.propertyTitle || "arsa").replace(/^\[Ref:[^\]]+\]\s*/i, "").trim();

      const depositDateStr = (v.depositDate || v.contractDate || "..../..../20....").trim();
      const deadlineDays = (v.escrowDeadlineDays || "15").trim();

      const html = `
        <div style="font-family: 'Times New Roman', Times, serif; line-height: 1.55; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 26px 32px; border: 1px solid #cbd5e1; background: #fff;">
          <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 14px;">
            <h1 style="margin: 0; font-size: 20px; font-weight: bold; letter-spacing: 1px;">
              -EMANET SÖZLEŞMESİ-
            </h1>
            <div style="font-size: 12px; font-weight: bold; color: #475569; margin-top: 4px;">
              Tarih: ${v.contractDate}
            </div>
          </div>

          <div style="font-size: 13.5px; text-align: justify;">
            <p style="margin: 0 0 12px 0;">
              Bir taraftan <strong>${brokerIdStr}</strong> numaralı KKTC kimlik hamili <strong>${brokerName}</strong> (<strong>${brokerBrand}</strong>) (bundan böyle <strong>EMANETÇİ</strong> olarak anılacak), Diğer taraftan <strong>${clientIdStr}</strong> numaralı ${clientIdType} hamili <strong>${clientNameStr}</strong> (bundan böyle <strong>ALICI</strong> olarak anılacaktır). Bugün <strong>${v.contractDate}</strong> tarihinde işbu emanet sözleşmesini akdederler.
            </p>

            <div style="font-weight: bold; font-size: 13.5px; text-transform: uppercase; margin-bottom: 8px; border-bottom: 1px solid #0f172a; padding-bottom: 3px;">
              ŞARTLAR:
            </div>

            <ol style="margin: 0 0 14px 0; padding-left: 20px;">
              <li style="margin-bottom: 7px;">
                <strong>ALICI</strong>, ${district} , ${townVillage}’de Koçan No: <strong>${kocan}</strong> Pafta No: <strong>${pafta}</strong> Ada/Blok: <strong>${ada}</strong> Parsel No: <strong>${parsel}</strong> ${malTanimi}yı satın almayı kabul ve deruhte eder.
              </li>
              <li style="margin-bottom: 7px;">
                <strong>Emanetçi</strong>, Yukarıdaki adreste bulunan Taşınmazı Alıcıya göstermiş olup Mal sahibiyle görüşmeleri sonucu mal sahibi ve alıcıyı anlaştırmıştır.
              </li>
              <li style="margin-bottom: 7px;">
                Taşınmazın satış bedeli <strong>${priceFormatted} ${currMeta.codeLabel}</strong> (<strong>${priceWords}${currWordCompact}</strong>) peşin olarak ödenecektir.
              </li>
              <li style="margin-bottom: 7px;">
                Alıcı, Emanetçi’ye <strong>${depositDateStr}</strong> tarihinde <strong>KAPORA</strong> olarak <strong>${kaporaFormatted} ${currMeta.codeLabel}</strong> (<strong>${kaporaWords}${currWordCompact}</strong>) vermiştir.
              </li>
              <li style="margin-bottom: 7px;">
                Emanetçi, Söz konusu Kapora’yı Tapu devri yapılıncaya kadar Kendi himayesinde tutacaktır.
              </li>
              <li style="margin-bottom: 7px;">
                Alıcı Bir aksilik çıkmadığı taktirde en geç Tapu Devrinde (ortalama ${deadlineDays} gün içerisinde) geriye kalan <strong>${remainingFormatted} ${currMeta.codeLabel}</strong> (<strong>${remainingWords}${currWordCompact}</strong>) Alıcı tarafından Tapu Devri yapılırken ödeyecektir.
              </li>
              <li style="margin-bottom: 7px;">
                Eğer satışta satıcı tarafından bir problem çıkarsa alınan kapora Alıcı’ya iade edilecektir.
              </li>
              <li style="margin-bottom: 7px;">
                Eğer satışta alıcı tarafından bir problem çıkarsa alınan kapora yanacak ve alıcıya iade edilmeyecektir.
              </li>
            </ol>

            ${renderCustomClausesHtml(v.customClauses)}
          </div>

          <div style="margin-top: 24px; display: flex; justify-content: space-between; gap: 20px; border-top: 2px solid #0f172a; padding-top: 16px;">
            <div style="width: 48%; padding: 12px 14px; border: 1.5px solid #0f172a; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 4px 0; font-weight: bold; font-size: 13.5px; text-transform: uppercase;">
                ALICI
              </p>
              <p style="margin: 3px 0; font-size: 13px;"><strong>Ad Soyad:</strong> ${clientNameStr}</p>
              <p style="margin: 3px 0; font-size: 13px;"><strong>Kimlik No:</strong> ${clientIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${v.clientPhone || "...................."}</p>
              ${
                v.isSigned
                  ? `
                <div style="margin-top: 8px; padding: 6px; border: 2px solid #16a34a; background-color: #f0fdf4; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #15803d; text-transform: uppercase;">✔ 1. İMZA: ALICI DİJİTAL İMZASI</div>
                  ${v.signatureImage ? `<img src="${v.signatureImage}" style="max-height: 48px; margin: 4px auto; display: block;" alt="Alıcı İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #166534; font-weight: bold;">${v.signingName || clientNameStr}</div>
                </div>
              `
                  : `<p style="margin-top: 28px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>

            <div style="width: 48%; padding: 12px 14px; border: 1.5px solid #0f172a; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 4px 0; font-weight: bold; font-size: 13.5px; text-transform: uppercase;">
                EMANETÇİ
              </p>
              <p style="margin: 3px 0; font-size: 13px;"><strong>Ad Soyad:</strong> ${brokerName}</p>
              <p style="margin: 3px 0; font-size: 13px;"><strong>KKTC Kimlik:</strong> ${brokerIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Unvan:</strong> ${brokerBrand}</p>
              ${
                v.sellerSigned
                  ? `
                <div style="margin-top: 8px; padding: 6px; border: 2px solid #0284c7; background-color: #f0f9ff; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #0369a1; text-transform: uppercase;">✔ 2. İMZA: EMANETÇİ DİJİTAL ONAYI</div>
                  ${v.sellerSignatureImage ? `<img src="${v.sellerSignatureImage}" style="max-height: 48px; margin: 4px auto; display: block;" alt="Emanetçi İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #075985; font-weight: bold;">${v.sellerSigningName || brokerName}</div>
                </div>
              `
                  : `<p style="margin-top: 28px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>
          </div>
        </div>
      `;

      const markdown = `# -EMANET SÖZLEŞMESİ-
**Tarih:** ${v.contractDate}

Bir taraftan **${brokerIdStr}** numaralı KKTC kimlik hamili **${brokerName}** (**${brokerBrand}**) (bundan böyle **EMANETÇİ** olarak anılacak), Diğer taraftan **${clientIdStr}** numaralı ${clientIdType} hamili **${clientNameStr}** (bundan böyle **ALICI** olarak anılacaktır). Bugün **${v.contractDate}** tarihinde işbu emanet sözleşmesini akdederler.

### ŞARTLAR:
1. **ALICI**, ${district} , ${townVillage}’de Koçan No: **${kocan}** Pafta No: **${pafta}** Ada/Blok: **${ada}** Parsel No: **${parsel}** ${malTanimi}yı satın almayı kabul ve deruhte eder.
2. **Emanetçi**, Yukarıdaki adreste bulunan Taşınmazı Alıcıya göstermiş olup Mal sahibiyle görüşmeleri sonucu mal sahibi ve alıcıyı anlaştırmıştır.
3. Taşınmazın satış bedeli **${priceFormatted} ${currMeta.codeLabel}** (**${priceWords}${currWordCompact}**) peşin olarak ödenecektir.
4. Alıcı, Emanetçi’ye **${depositDateStr}** tarihinde **KAPORA** olarak **${kaporaFormatted} ${currMeta.codeLabel}** (**${kaporaWords}${currWordCompact}**) vermiştir.
5. Emanetçi, Söz konusu Kapora’yı Tapu devri yapılıncaya kadar Kendi himayesinde tutacaktır.
6. Alıcı Bir aksilik çıkmadığı taktirde en geç Tapu Devrinde (ortalama ${deadlineDays} gün içerisinde) geriye kalan **${remainingFormatted} ${currMeta.codeLabel}** (**${remainingWords}${currWordCompact}**) Alıcı tarafından Tapu Devri yapılırken ödeyecektir.
7. Eğer satışta satıcı tarafından bir problem çıkarsa alınan kapora Alıcı’ya iade edilecektir.
8. Eğer satışta alıcı tarafından bir problem çıkarsa alınan kapora yanacak ve alıcıya iade edilmeyecektir.
${renderCustomClausesMarkdown(v.customClauses)}

**ALICI:** ${clientNameStr} (${clientIdStr})
**EMANETÇİ:** ${brokerName} (${brokerIdStr})
`;

      return { html, markdown };
    }
  },
  {
    id: "property_reservation_deposit",
    titleTr: "Gayrimenkul Kapora Anlaşması (2 Katı Cayma Cezalı)",
    titleEn: "Property Reservation & Deposit Agreement (Double Penalty)",
    getTemplate: (v: ContractPlaceholderValues) => {
      const currMeta = getCurrencyMeta(v.saleCurrency || "GBP");
      const currWordCompact = currMeta.wordLabel.replace(/\s+/g, "");

      const saleNum = parseNumericAmount(v.salePriceRaw || v.propertyPrice);
      const priceFormatted = saleNum > 0 ? saleNum.toLocaleString("tr-TR") : "........................................";
      const priceWords = saleNum > 0 ? numberToTurkishWords(saleNum).replace(/\s+/g, "") : "....................";

      const kaporaNum = parseNumericAmount(v.salesDepositPaidAmount || v.depositAmount);
      const kaporaFormatted = kaporaNum > 0 ? kaporaNum.toLocaleString("tr-TR") : "....................";
      const kaporaWords = kaporaNum > 0 ? numberToTurkishWords(kaporaNum).replace(/\s+/g, "") : "....................";

      const clientNameStr = (v.clientName || "...............................................................................................").trim();
      const clientIdStr = (v.clientIdentity || "........................................").trim();
      const clientPhoneStr = (v.clientPhone || "........................................").trim();

      const ownerNameStr = (v.ownerName || "...............................................................................................").trim();
      const ownerIdStr = (v.sellerIdentity || "........................................").trim();
      const ownerPhoneStr = (v.ownerPhone || "........................................").trim();

      const propAddr = (v.propertyAddress || [v.rentalTownVillage, v.rentalDistrict, v.propertyLocation].filter(Boolean).join(" / ") || ".......................................................................................................").trim();
      const kocan = (v.kocanNo || ".....................................................").trim();
      const ada = (v.adaNo || ".............................................................").trim();
      const townVillage = (v.rentalTownVillage || "......................................................").trim();
      const pafta = (v.paftaNo || ".................................................").trim();
      const district = (v.rentalDistrict || "...........................................................").trim();
      const parsel = (v.parselNo || "...........................................................").trim();

      const reservationDaysStr = (v.reservationDays || "15 (on beş)").trim();

      const witness1Name = (v.witness1Name || "......................................................").trim();
      const witness1Id = (v.witness1Identity || "........................................").trim();
      const witness2Name = (v.witness2Name || "......................................................").trim();
      const witness2Id = (v.witness2Identity || "........................................").trim();

      const html = `
        <div style="font-family: 'Times New Roman', Times, serif; line-height: 1.52; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 26px 32px; border: 1px solid #cbd5e1; background: #fff;">
          <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px;">
            <h1 style="margin: 0; font-size: 19px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px;">
              GAYRİMENKUL KAPORA ANLAŞMASI
            </h1>
            <div style="font-size: 12.5px; font-weight: bold; margin-top: 4px;">
              Tarih: ${v.contractDate}
            </div>
          </div>

          <div style="font-size: 13.5px; text-align: justify;">
            <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #f8fafc;">
              <p style="margin: 2px 0;"><strong>Alıcı Adı / Soyadı:</strong> ${clientNameStr}</p>
              <p style="margin: 2px 0;"><strong>Satıcı Adı / Soyadı:</strong> ${ownerNameStr}</p>
              <p style="margin: 4px 0 2px 0; font-size: 14px;">
                <strong>Gayrimenkulün satış bedeli:</strong> <strong>${priceFormatted} ${currMeta.codeLabel}</strong> ${saleNum > 0 ? `(${priceWords}${currWordCompact})` : ""}
              </p>
            </div>

            <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px; background: #ffffff;">
              <div style="font-weight: bold; font-size: 13px; text-transform: uppercase; margin-bottom: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px;">
                Gayrimenkulün Bilgileri:
              </div>
              <p style="margin: 2px 0;"><strong>Gayrimenkulün adresi:</strong> ${propAddr}</p>
              <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 3px; margin-top: 4px;">
                <div><strong>Koçan no:</strong> ${kocan}</div>
                <div><strong>Ada:</strong> ${ada}</div>
                <div><strong>Mahalle:</strong> ${townVillage}</div>
                <div><strong>Pafta/Harita:</strong> ${pafta}</div>
                <div><strong>Kaza:</strong> ${district}</div>
                <div><strong>Parsel:</strong> ${parsel}</div>
              </div>
            </div>

            <p style="margin: 0 0 10px 0; font-size: 13.5px; background: #fffbeb; padding: 8px 12px; border: 1px solid #fde68a; border-radius: 6px;">
              <strong>Kapora miktarı:</strong> <strong>${kaporaFormatted} ${currMeta.codeLabel}</strong> ${kaporaNum > 0 ? `(${kaporaWords}${currWordCompact})` : ""}, iş bu meblağ geri ödemesiz olarak alıcı tarafından ödenir.
            </p>

            <p style="margin: 0 0 8px 0; font-weight: bold;">
              Taraflar aralarında iş bu kapora anlaşmasını tam mütabakat ile yaparlar, şöyle ki;
            </p>

            <ol style="margin: 0 0 14px 0; padding-left: 20px;">
              <li style="margin-bottom: 6px;">
                Satıcı iş bu anlaşma ile yukarıda detayları verilen gayrimenkulü, alıcıdan almış olduğu geri ödemesiz meblağ karşılığında bu anlaşmanın imza tarihinden itibaren <strong>${reservationDaysStr}</strong> günü rezerve ettiğini ve bu süre içerisinde başka bir alıcıya satmayacağını kabul ve taahhüt eder.
              </li>
              <li style="margin-bottom: 6px;">
                İş bu sözleşme altında, söz konusu kaporaya konu meblağ, alıcı tarafından satıcıya bir tamam verilir ve yukarıda detayları verilen gayrimenkulün satışı tamamlanıncaya kadar söz konusu kaporayı himayesinde tutar.
              </li>
              <li style="margin-bottom: 6px;">
                İlgili sürede, satış sözleşmesi elde olmayan sebeplerden dolayı tamamlanamazsa geçerli mazeret gösterilmesi şartı ile süre komisyoncunun izni ile 7 iş günü daha uzatılabilir.
              </li>
              <li style="margin-bottom: 6px;">
                Alıcı tarafından ödenmiş kapora'nın taraflar arası satış anlaşmasının imzalanmasından sonra, toplam satış bedeline mahsuben yapılmış bir ödeme sayılacağı kabul edilir.
              </li>
              <li style="margin-bottom: 6px; color: #991b1b; font-weight: bold;">
                Satıcı, gayrimenkulü rezarvasyon süresi bittiğinde veya bu süre içinde gayrimenkulü satmaktan vazgeçer, imtina eder, ve/veya ayrılan sürenin sonunda satışı gerçekleştirmez ise, alıcı'ya cezai müeyyide olarak kapora miktarının 2 katı (alınan kaporanın iadesi ve kapora miktarı kadar cayma bedeli) bedel ödemekle yükümlü olduğunu kabul ve beyan eder.
              </li>
              <li style="margin-bottom: 6px;">
                Taraflar, alıcı'nın söz konusu gayrimenkulü satın almaktan vazgeçtiği hallerde ve/veya belirlenen süre zarfında gayrimenkulün satışına ilişkin yükümlülüklerini yerine getirmede imtina ederse, söz konusu kapora meblağı satıcıya kalacağını ve bu meblağın alıcıya geri ödenmeyeceği hususunda iş bu sözleşme altında mutabakata varmışlardır.
              </li>
              <li style="margin-bottom: 6px;">
                Satıcı ve alıcı,satıcı himayesinde bulunan mevcut kapora'nın işbu sözleşme tahtında icrasına komisyoncuya yetki verir ve bu konu ile ilgili olarak doğabilecek tüm yükümlülüklerini kaldırır ve üçüncü kişilere karşı ibra eder.
              </li>
              <li style="margin-bottom: 6px;">
                Alıcı işbu sözleşme ile satıcıdan ilgili gayrimenkule ilişkin ayrıntılı bilgiyi ilgili yasal mevzuat bağlamında almış olduğunu kabul ve beyan eder.
              </li>
            </ol>

            ${renderCustomClausesHtml(v.customClauses)}
          </div>

          <div style="margin-top: 18px; display: flex; justify-content: space-between; gap: 16px; border-top: 2px solid #0f172a; padding-top: 14px;">
            <div style="width: 48%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
                ALICI
              </p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Adı Soyadı:</strong> ${clientNameStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>P./K. No:</strong> ${clientIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${clientPhoneStr}</p>
              ${
                v.isSigned
                  ? `
                <div style="margin-top: 8px; padding: 6px; border: 2px solid #16a34a; background-color: #f0fdf4; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #15803d; text-transform: uppercase;">✔ 1. İMZA: ALICI DİJİTAL ONAYI</div>
                  ${v.signatureImage ? `<img src="${v.signatureImage}" style="max-height: 48px; margin: 4px auto; display: block;" alt="Alıcı İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #166534; font-weight: bold;">${v.signingName || clientNameStr}</div>
                </div>
              `
                  : `<p style="margin-top: 24px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>

            <div style="width: 48%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
              <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; text-transform: uppercase; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px;">
                SATICI
              </p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Adı Soyadı:</strong> ${ownerNameStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>P./K. No:</strong> ${ownerIdStr}</p>
              <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${ownerPhoneStr}</p>
              ${
                v.sellerSigned
                  ? `
                <div style="margin-top: 8px; padding: 6px; border: 2px solid #0284c7; background-color: #f0f9ff; border-radius: 6px; text-align: center;">
                  <div style="font-size: 10px; font-weight: bold; color: #0369a1; text-transform: uppercase;">✔ 2. İMZA: SATICI DİJİTAL ONAYI</div>
                  ${v.sellerSignatureImage ? `<img src="${v.sellerSignatureImage}" style="max-height: 48px; margin: 4px auto; display: block;" alt="Satıcı İmzası" />` : ""}
                  <div style="font-family: monospace; font-size: 11px; color: #075985; font-weight: bold;">${v.sellerSigningName || ownerNameStr}</div>
                </div>
              `
                  : `<p style="margin-top: 24px; color: #475569; font-size: 12px; font-weight: bold;">İMZA: ................................................</p>`
              }
            </div>
          </div>

          <div style="margin-top: 14px; display: flex; justify-content: space-between; gap: 16px; border-top: 1px dashed #cbd5e1; padding-top: 10px; font-size: 12px;">
            <div style="width: 48%;">
              <p style="margin: 0 0 3px 0; font-weight: bold;">ŞAHİT 1</p>
              <p style="margin: 2px 0;"><strong>Adı Soyadı:</strong> ${witness1Name}</p>
              <p style="margin: 2px 0;"><strong>P./K. No:</strong> ${witness1Id}</p>
              <p style="margin: 6px 0 0 0; color: #64748b;">İmza: ................................................</p>
            </div>
            <div style="width: 48%;">
              <p style="margin: 0 0 3px 0; font-weight: bold;">ŞAHİT 2</p>
              <p style="margin: 2px 0;"><strong>Adı Soyadı:</strong> ${witness2Name}</p>
              <p style="margin: 2px 0;"><strong>P./K. No:</strong> ${witness2Id}</p>
              <p style="margin: 6px 0 0 0; color: #64748b;">İmza: ................................................</p>
            </div>
          </div>
        </div>
      `;

      const markdown = `# GAYRİMENKUL KAPORA ANLAŞMASI
**Tarih:** ${v.contractDate}

- **Alıcı Adı / Soyadı:** ${clientNameStr}
- **Satıcı Adı / Soyadı:** ${ownerNameStr}
- **Gayrimenkulün satış bedeli:** ${priceFormatted} ${currMeta.codeLabel} (${priceWords}${currWordCompact})
- **Gayrimenkulün adresi:** ${propAddr}
- **Koçan no:** ${kocan} | **Ada:** ${ada}
- **Mahalle:** ${townVillage} | **Pafta/Harita:** ${pafta}
- **Kaza:** ${district} | **Parsel:** ${parsel}
- **Kapora miktarı:** ${kaporaFormatted} ${currMeta.codeLabel} (${kaporaWords}${currWordCompact}), iş bu meblağ geri ödemesiz olarak alıcı tarafından ödenir.

Taraflar aralarında iş bu kapora anlaşmasını tam mütabakat ile yaparlar, şöyle ki;
1. Satıcı iş bu anlaşma ile yukarıda detayları verilen gayrimenkulü, alıcıdan almış olduğu geri ödemesiz meblağ karşılığında bu anlaşmanın imza tarihinden itibaren **${reservationDaysStr}** günü rezerve ettiğini ve bu süre içerisinde başka bir alıcıya satmayacağını kabul ve taahhüt eder.
2. İş bu sözleşme altında, söz konusu kaporaya konu meblağ, alıcı tarafından satıcıya bir tamam verilir ve yukarıda detayları verilen gayrimenkulün satışı tamamlanıncaya kadar söz konusu kaporayı himayesinde tutar.
3. İlgili sürede, satış sözleşmesi elde olmayan sebeplerden dolayı tamamlanamazsa geçerli mazeret gösterilmesi şartı ile süre komisyoncunun izni ile 7 iş günü daha uzatılabilir.
4. Alıcı tarafından ödenmiş kapora'nın taraflar arası satış anlaşmasının imzalanmasından sonra, toplam satış bedeline mahsuben yapılmış bir ödeme sayılacağı kabul edilir.
5. Satıcı, gayrimenkulü rezarvasyon süresi bittiğinde veya bu süre içinde gayrimenkulü satmaktan vazgeçer, imtina eder, ve/veya ayrılan sürenin sonunda satışı gerçekleştirmez ise, alıcı'ya cezai müeyyide olarak **kapora miktarının 2 katı** (alınan kaporanın iadesi ve kapora miktarı kadar cayma bedeli) bedel ödemekle yükümlü olduğunu kabul ve beyan eder.
6. Taraflar, alıcı'nın söz konusu gayrimenkulü satın almaktan vazgeçtiği hallerde ve/veya belirlenen süre zarfında gayrimenkulün satışına ilişkin yükümlülüklerini yerine getirmede imtina ederse, söz konusu kapora meblağı satıcıya kalacağını ve bu meblağın alıcıya geri ödenmeyeceği hususunda iş bu sözleşme altında mutabakata varmışlardır.
7. Satıcı ve alıcı,satıcı himayesinde bulunan mevcut kapora'nın işbu sözleşme tahtında icrasına komisyoncuya yetki verir ve bu konu ile ilgili olarak doğabilecek tüm yükümlülüklerini kaldırır ve üçüncü kişilere karşı ibra eder.
8. Alıcı işbu sözleşme ile satıcıdan ilgili gayrimenkule ilişkin ayrıntılı bilgiyi ilgili yasal mevzuat bağlamında almış olduğunu kabul ve beyan eder.
${renderCustomClausesMarkdown(v.customClauses)}

**ALICI:** ${clientNameStr} (P./K. No: ${clientIdStr})
**SATICI:** ${ownerNameStr} (P./K. No: ${ownerIdStr})
**ŞAHİT 1:** ${witness1Name} (${witness1Id})
**ŞAHİT 2:** ${witness2Name} (${witness2Id})
`;

      return { html, markdown };
    }
  },
  {
    id: "rental_commission_receipt",
    titleTr: "Kiralık Komisyon Alım Belgesi",
    titleEn: "Rental Commission Receipt",
    getTemplate: (v: ContractPlaceholderValues) => {
      const currMeta = getCurrencyMeta(v.rentCurrency || v.saleCurrency || "GBP");
      const currWordCompact = currMeta.wordLabel.replace(/\s+/g, "");

      // Resolve numeric amount for commission
      let commissionNum = parseNumericAmount(v.commissionAmountWords || v.depositAmount || v.kaporaCommissionAmount || v.commissionRate);
      if (commissionNum <= 0) {
        // If commissionRate is percentage like "%5" and rentPrice is known
        const rentNum = parseNumericAmount(v.rentPriceRaw || v.propertyPrice);
        if (rentNum > 0) {
          const rateMatch = String(v.commissionRate || "").match(/\d+/);
          const pct = rateMatch ? parseFloat(rateMatch[0]) : 0;
          if (pct > 0 && pct <= 100) {
            commissionNum = Math.round((rentNum * pct) / 100);
          } else {
            // Default to 1 month rent if rent property
            commissionNum = rentNum;
          }
        }
      }

      const commissionFormatted = commissionNum > 0 ? commissionNum.toLocaleString("tr-TR") : "....................";
      const commissionWords = commissionNum > 0 ? numberToTurkishWords(commissionNum).replace(/\s+/g, "") : "....................";

      const receiptNo = (v.commissionReceiptNo || `MAK-KIR-${(v.contractDate || "").replace(/\D/g, "").slice(0, 8) || "001"}`).trim();
      const propAddr = (v.propertyAddress || v.rentalAddress || [v.rentalTownVillage, v.rentalDistrict, v.propertyLocation].filter(Boolean).join(" / ") || ".......................................................................................................").trim();
      const propDetails = (v.propertyTitle || "Kiralık Gayrimenkul").trim();
      const paymentMethod = (v.commissionPaymentMethod || "Nakit").trim();

      const brokerTitle = (v.commissionBrokerTitle || v.agentAndCompany || v.storeName || "Rodel Investment").trim();
      const brokerIdentity = (v.authorizedPersonIdentity || "1170237140").trim();
      const brokerPhone = (v.storePhone || "").trim();
      const brokerAddr = (v.brokerAddress || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa").trim();

      const tenantName = (v.clientName || "...............................................................................................").trim();
      const tenantId = (v.clientIdentity || "........................................").trim();
      const tenantPhone = (v.clientPhone || "........................................").trim();

      const html = `
        <div style="font-family: 'Times New Roman', Times, serif; line-height: 1.55; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 30px 36px; border: 2px solid #0f172a; background: #ffffff; position: relative;">
          <!-- Top Header -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
            <div>
              <div style="font-size: 18px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                ${v.storeName || "YETKİLİ EMLAK DANIŞMANLIĞI"}
              </div>
              <div style="font-size: 11.5px; color: #475569; margin-top: 3px;">
                ${brokerAddr}
              </div>
              <div style="font-size: 11.5px; color: #475569;">
                İletişim: <strong>${brokerPhone || "Belirtilmedi"}</strong>
              </div>
            </div>
            <div style="text-align: right;">
              <div style="display: inline-block; padding: 4px 10px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 12px; font-weight: bold; color: #0f172a;">
                Makbuz No: ${receiptNo}
              </div>
              <div style="font-size: 12px; font-weight: bold; color: #334155; margin-top: 5px;">
                Tarih: ${v.contractDate || "..../..../20...."}
              </div>
            </div>
          </div>

          <!-- Document Title -->
          <div style="text-align: center; margin-bottom: 20px;">
            <h1 style="margin: 0; font-size: 21px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.8px; color: #0f172a; text-decoration: underline;">
              KİRALIK KOMİSYON ALIM BELGESİ
            </h1>
            <div style="font-size: 12px; font-style: italic; color: #64748b; margin-top: 4px;">
              (Kiralama Hizmet Bedeli Tahsilat Makbuzu)
            </div>
          </div>

          <!-- Section 1: Kiralanan Gayrimenkul -->
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px 16px; margin-bottom: 14px; background: #f8fafc;">
            <div style="font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">
              KİRALANAN GAYRİMENKULÜN BİLGİLERİ
            </div>
            <p style="margin: 4px 0; font-size: 13.5px;">
              <strong>KİRALANAN ADRES :</strong> ${propAddr}
            </p>
            <p style="margin: 4px 0; font-size: 13px; color: #1e293b;">
              <strong>Mülk & Ref Bilgisi :</strong> ${propDetails}
            </p>
            ${(v.adaNo || v.parselNo || v.kocanNo) ? `
              <p style="margin: 4px 0; font-size: 12px; color: #475569;">
                <strong>Kadastro :</strong> Ada: ${v.adaNo || "-"} | Parsel: ${v.parselNo || "-"} | Pafta: ${v.paftaNo || "-"} | Koçan No: ${v.kocanNo || "-"}
              </p>
            ` : ""}
          </div>

          <!-- Section 2: Alınan Komisyon Bedeli -->
          <div style="border: 2px solid #0284c7; border-radius: 6px; padding: 14px 16px; margin-bottom: 16px; background: #f0f9ff;">
            <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px;">
              <div style="font-size: 15px; font-weight: 900; color: #0369a1; text-transform: uppercase;">
                ALINAN KOMİSYON BEDELİ:
              </div>
              <div style="font-size: 18px; font-weight: 900; color: #0c4a6e;">
                ${commissionFormatted} ${currMeta.codeLabel}
              </div>
            </div>
            ${commissionNum > 0 ? `
              <div style="font-size: 13px; font-weight: bold; color: #075985; margin-top: 4px;">
                Yalnız : ${commissionWords} ${currWordCompact}
              </div>
            ` : ""}
            <div style="margin-top: 8px; font-size: 12px; color: #0369a1; display: flex; gap: 16px;">
              <div><strong>Ödeme Şekli:</strong> ${paymentMethod}</div>
              <div><strong>Hizmet Türü:</strong> Gayrimenkul Kiralama Aracılık Bedeli</div>
            </div>
          </div>

          <!-- Legal Confirmation Text -->
          <p style="font-size: 12.5px; text-align: justify; margin: 0 0 20px 0; color: #334155; line-height: 1.5;">
            Yukarıda açık adresi ve portföy bilgileri yer alan gayrimenkulün kiralanmasına istinaden; Gayrimenkulü Kiralayan Aracı tarafından sunulan tanıtım, pazarlama ve kiralama aracılık hizmetleri karşılığında kararlaştırılan hizmet komisyon bedeli kiracıdan eksiksiz olarak tahsil edilmiş olup, taraflar bu hususta tam mutabakata varmışlardır.
          </p>

          ${renderCustomClausesHtml(v.customClauses)}

          <!-- Signatures Section -->
          <div style="display: flex; justify-content: space-between; gap: 20px; border-top: 2px solid #0f172a; padding-top: 14px; margin-top: 10px;">
            <!-- Aracı Tarafı -->
            <div style="width: 48%; padding: 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px;">
                  GAYRİMENKULÜ KİRALAYAN ARACI
                </div>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Ünvan:</strong> ${brokerTitle}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Yetkili KKTC No:</strong> ${brokerIdentity}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${brokerPhone || "Belirtilmedi"}</p>
              </div>
              <div style="margin-top: 20px; text-align: center;">
                ${
                  v.sellerSigned
                    ? `
                  <div style="padding: 6px; border: 2px solid #0284c7; background-color: #f0f9ff; border-radius: 6px;">
                    <div style="font-size: 9px; font-weight: bold; color: #0369a1; text-transform: uppercase;">✔ ARACI DİJİTAL ONAYI</div>
                    ${v.sellerSignatureImage ? `<img src="${v.sellerSignatureImage}" style="max-height: 44px; margin: 4px auto; display: block;" alt="Aracı İmzası" />` : ""}
                    <div style="font-family: monospace; font-size: 11px; color: #075985; font-weight: bold;">${v.sellerSigningName || brokerTitle}</div>
                  </div>
                `
                    : `<p style="color: #64748b; font-size: 11px; font-weight: bold; border-top: 1px dashed #cbd5e1; padding-top: 8px;">KAŞE & İMZA: ............................................</p>`
                }
              </div>
            </div>

            <!-- Kiracı Tarafı -->
            <div style="width: 48%; padding: 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px;">
                  KİRACI (ÖDEMEYİ YAPAN)
                </div>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Adı Soyadı:</strong> ${tenantName}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>P./K./Kimlik No:</strong> ${tenantId}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${tenantPhone}</p>
              </div>
              <div style="margin-top: 20px; text-align: center;">
                ${
                  v.isSigned
                    ? `
                  <div style="padding: 6px; border: 2px solid #16a34a; background-color: #f0fdf4; border-radius: 6px;">
                    <div style="font-size: 9px; font-weight: bold; color: #15803d; text-transform: uppercase;">✔ KİRACI DİJİTAL ONAYI</div>
                    ${v.signatureImage ? `<img src="${v.signatureImage}" style="max-height: 44px; margin: 4px auto; display: block;" alt="Kiracı İmzası" />` : ""}
                    <div style="font-family: monospace; font-size: 11px; color: #166534; font-weight: bold;">${v.signingName || tenantName}</div>
                  </div>
                `
                    : `<p style="color: #64748b; font-size: 11px; font-weight: bold; border-top: 1px dashed #cbd5e1; padding-top: 8px;">İMZA: ............................................</p>`
                }
              </div>
            </div>
          </div>

          <!-- Bottom Footer -->
          <div style="margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 8px; display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #94a3b8;">
            <span>Resmi Belge No: ${receiptNo}</span>
            <span>LookPrice Real Estate E-Sözleşme & Makbuz Sistemi</span>
          </div>
        </div>
      `;

      const markdown = `# KİRALIK KOMİSYON ALIM BELGESİ
**Makbuz No:** ${receiptNo}
**Tarih:** ${v.contractDate || ""}

- **KİRALANAN ADRES :** ${propAddr}
- **Mülk Detayı :** ${propDetails}
- **ALINAN KOMİSYON BEDELİ :** ${commissionFormatted} ${currMeta.codeLabel} (${commissionWords} ${currWordCompact})
- **Ödeme Şekli :** ${paymentMethod}

${renderCustomClausesMarkdown(v.customClauses)}

**GAYRİMENKULÜ KİRALAYAN ARACI:** ${brokerTitle} (${brokerIdentity})
**KİRACI:** ${tenantName} (${tenantId})
`;

      return { html, markdown };
    }
  },
  {
    id: "sales_commission_receipt",
    titleTr: "Satılık Komisyon Alım Belgesi",
    titleEn: "Sales Commission Receipt",
    getTemplate: (v: ContractPlaceholderValues) => {
      const currMeta = getCurrencyMeta(v.saleCurrency || "GBP");
      const currWordCompact = currMeta.wordLabel.replace(/\s+/g, "");

      // Resolve numeric amount for commission
      let commissionNum = parseNumericAmount(v.commissionAmountWords || v.depositAmount || v.kaporaCommissionAmount || v.commissionRate);
      if (commissionNum <= 0) {
        // If commissionRate is percentage like "%5" and salePrice is known
        const saleNum = parseNumericAmount(v.salePriceRaw || v.propertyPrice);
        if (saleNum > 0) {
          const rateMatch = String(v.commissionRate || "").match(/\d+/);
          const pct = rateMatch ? parseFloat(rateMatch[0]) : 5;
          commissionNum = Math.round((saleNum * pct) / 100);
        }
      }

      const commissionFormatted = commissionNum > 0 ? commissionNum.toLocaleString("tr-TR") : "....................";
      const commissionWords = commissionNum > 0 ? numberToTurkishWords(commissionNum).replace(/\s+/g, "") : "....................";

      const receiptNo = (v.commissionReceiptNo || `MAK-SAT-${(v.contractDate || "").replace(/\D/g, "").slice(0, 8) || "001"}`).trim();
      const propAddr = (v.propertyAddress || [v.rentalTownVillage, v.rentalDistrict, v.propertyLocation].filter(Boolean).join(" / ") || ".......................................................................................................").trim();
      const propDetails = (v.propertyTitle || "Satılık Gayrimenkul").trim();
      const paymentMethod = (v.commissionPaymentMethod || "Banka Havalesi / EFT").trim();

      const brokerTitle = (v.commissionBrokerTitle || v.agentAndCompany || v.storeName || "Rodel Investment").trim();
      const brokerIdentity = (v.authorizedPersonIdentity || "1170237140").trim();
      const brokerPhone = (v.storePhone || "").trim();
      const brokerAddr = (v.brokerAddress || "Atatürk Caddesi No: 81/A Küçük Kaymaklı / Lefkoşa").trim();

      // Payer is owner by default, or client (buyer)
      const payerName = (v.commissionPayerName || v.ownerName || v.clientName || "...............................................................................................").trim();
      const payerId = (v.commissionPayerIdentity || v.sellerIdentity || v.clientIdentity || "........................................").trim();
      const payerPhone = (v.commissionPayerPhone || v.ownerPhone || v.clientPhone || "........................................").trim();
      const payerRole = (v.commissionPayerRole || "MAL SAHİBİ").trim();

      const html = `
        <div style="font-family: 'Times New Roman', Times, serif; line-height: 1.55; color: #0f172a; max-width: 820px; margin: 0 auto; padding: 30px 36px; border: 2px solid #0f172a; background: #ffffff; position: relative;">
          <!-- Top Header -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
            <div>
              <div style="font-size: 18px; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
                ${v.storeName || "YETKİLİ EMLAK DANIŞMANLIĞI"}
              </div>
              <div style="font-size: 11.5px; color: #475569; margin-top: 3px;">
                ${brokerAddr}
              </div>
              <div style="font-size: 11.5px; color: #475569;">
                İletişim: <strong>${brokerPhone || "Belirtilmedi"}</strong>
              </div>
            </div>
            <div style="text-align: right;">
              <div style="display: inline-block; padding: 4px 10px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 12px; font-weight: bold; color: #0f172a;">
                Makbuz No: ${receiptNo}
              </div>
              <div style="font-size: 12px; font-weight: bold; color: #334155; margin-top: 5px;">
                Tarih: ${v.contractDate || "..../..../20...."}
              </div>
            </div>
          </div>

          <!-- Document Title -->
          <div style="text-align: center; margin-bottom: 20px;">
            <h1 style="margin: 0; font-size: 21px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.8px; color: #0f172a; text-decoration: underline;">
              SATILIK KOMİSYON ALIM BELGESİ
            </h1>
            <div style="font-size: 12px; font-style: italic; color: #64748b; margin-top: 4px;">
              (Gayrimenkul Satış Hizmet Bedeli Tahsilat Makbuzu)
            </div>
          </div>

          <!-- Section 1: Satılan Gayrimenkul -->
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px 16px; margin-bottom: 14px; background: #f8fafc;">
            <div style="font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px;">
              SATILAN GAYRİMENKULÜN BİLGİLERİ
            </div>
            <p style="margin: 4px 0; font-size: 13.5px;">
              <strong>SATILAN GAYRİMENKUL ADRES :</strong> ${propAddr}
            </p>
            <p style="margin: 4px 0; font-size: 13px; color: #1e293b;">
              <strong>Mülk & Ref Bilgisi :</strong> ${propDetails}
            </p>
            ${(v.adaNo || v.parselNo || v.kocanNo) ? `
              <p style="margin: 4px 0; font-size: 12px; color: #475569;">
                <strong>Kadastro :</strong> Ada: ${v.adaNo || "-"} | Parsel: ${v.parselNo || "-"} | Pafta: ${v.paftaNo || "-"} | Koçan No: ${v.kocanNo || "-"}
              </p>
            ` : ""}
          </div>

          <!-- Section 2: Alınan Komisyon Bedeli -->
          <div style="border: 2px solid #16a34a; border-radius: 6px; padding: 14px 16px; margin-bottom: 16px; background: #f0fdf4;">
            <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px;">
              <div style="font-size: 15px; font-weight: 900; color: #15803d; text-transform: uppercase;">
                ALINAN KOMİSYON BEDELİ:
              </div>
              <div style="font-size: 18px; font-weight: 900; color: #14532d;">
                ${commissionFormatted} ${currMeta.codeLabel}
              </div>
            </div>
            ${commissionNum > 0 ? `
              <div style="font-size: 13px; font-weight: bold; color: #166534; margin-top: 4px;">
                Yalnız : ${commissionWords} ${currWordCompact}
              </div>
            ` : ""}
            <div style="margin-top: 8px; font-size: 12px; color: #15803d; display: flex; gap: 16px;">
              <div><strong>Ödeme Şekli:</strong> ${paymentMethod}</div>
              <div><strong>Hizmet Türü:</strong> Gayrimenkul Satış Aracılık Bedeli</div>
            </div>
          </div>

          <!-- Legal Confirmation Text -->
          <p style="font-size: 12.5px; text-align: justify; margin: 0 0 20px 0; color: #334155; line-height: 1.5;">
            Yukarıda açık adresi ve tapu kayıt bilgileri yer alan gayrimenkulün satış işlemine istinaden; Gayrimenkulü Satan Aracı tarafından yürütülen tanıtım, pazarlama ve satış aracılık hizmetleri neticesinde hak kazanılan hizmet komisyon bedeli tahsil edilmiş olup, taraflar bu tutarın eksiksiz ödendiği hususunda tam mutabakata varmışlardır.
          </p>

          ${renderCustomClausesHtml(v.customClauses)}

          <!-- Signatures Section -->
          <div style="display: flex; justify-content: space-between; gap: 20px; border-top: 2px solid #0f172a; padding-top: 14px; margin-top: 10px;">
            <!-- Aracı Tarafı -->
            <div style="width: 48%; padding: 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px;">
                  GAYRİ MENKULÜ SATAN ARACI
                </div>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Ünvan:</strong> ${brokerTitle}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Yetkili KKTC No:</strong> ${brokerIdentity}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${brokerPhone || "Belirtilmedi"}</p>
              </div>
              <div style="margin-top: 20px; text-align: center;">
                ${
                  v.sellerSigned
                    ? `
                  <div style="padding: 6px; border: 2px solid #0284c7; background-color: #f0f9ff; border-radius: 6px;">
                    <div style="font-size: 9px; font-weight: bold; color: #0369a1; text-transform: uppercase;">✔ ARACI DİJİTAL ONAYI</div>
                    ${v.sellerSignatureImage ? `<img src="${v.sellerSignatureImage}" style="max-height: 44px; margin: 4px auto; display: block;" alt="Aracı İmzası" />` : ""}
                    <div style="font-family: monospace; font-size: 11px; color: #075985; font-weight: bold;">${v.sellerSigningName || brokerTitle}</div>
                  </div>
                `
                    : `<p style="color: #64748b; font-size: 11px; font-weight: bold; border-top: 1px dashed #cbd5e1; padding-top: 8px;">KAŞE & İMZA: ............................................</p>`
                }
              </div>
            </div>

            <!-- Mal Sahibi / Ödeyen Tarafı -->
            <div style="width: 48%; padding: 12px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 8px;">
                  ${payerRole.toUpperCase()}
                </div>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Adı Soyadı:</strong> ${payerName}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>P./K./Kimlik No:</strong> ${payerId}</p>
                <p style="margin: 3px 0; font-size: 12px;"><strong>Tel:</strong> ${payerPhone}</p>
              </div>
              <div style="margin-top: 20px; text-align: center;">
                ${
                  v.isSigned
                    ? `
                  <div style="padding: 6px; border: 2px solid #16a34a; background-color: #f0fdf4; border-radius: 6px;">
                    <div style="font-size: 9px; font-weight: bold; color: #15803d; text-transform: uppercase;">✔ DİJİTAL ONAY</div>
                    ${v.signatureImage ? `<img src="${v.signatureImage}" style="max-height: 44px; margin: 4px auto; display: block;" alt="İmza" />` : ""}
                    <div style="font-family: monospace; font-size: 11px; color: #166534; font-weight: bold;">${v.signingName || payerName}</div>
                  </div>
                `
                    : `<p style="color: #64748b; font-size: 11px; font-weight: bold; border-top: 1px dashed #cbd5e1; padding-top: 8px;">İMZA: ............................................</p>`
                }
              </div>
            </div>
          </div>

          <!-- Bottom Footer -->
          <div style="margin-top: 16px; border-top: 1px solid #e2e8f0; padding-top: 8px; display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #94a3b8;">
            <span>Resmi Belge No: ${receiptNo}</span>
            <span>LookPrice Real Estate E-Sözleşme & Makbuz Sistemi</span>
          </div>
        </div>
      `;

      const markdown = `# SATILIK KOMİSYON ALIM BELGESİ
**Makbuz No:** ${receiptNo}
**Tarih:** ${v.contractDate || ""}

- **SATILAN GAYRİMENKUL ADRES :** ${propAddr}
- **Mülk Detayı :** ${propDetails}
- **ALINAN KOMİSYON BEDELİ :** ${commissionFormatted} ${currMeta.codeLabel} (${commissionWords} ${currWordCompact})
- **Ödeme Şekli :** ${paymentMethod}

${renderCustomClausesMarkdown(v.customClauses)}

**GAYRİ MENKULÜ SATAN ARACI:** ${brokerTitle} (${brokerIdentity})
**MAL SAHİBİ:** ${payerName} (${payerId})
`;

      return { html, markdown };
    }
  }
];
