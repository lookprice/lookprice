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

export const rentalAndPartnerTemplates: ContractTemplate[] = [
  {
    id: "rental_agreement",
    titleTr: "Kira Sözleşmesi",
    titleEn: "Rental & Lease Agreement",
    descriptionTr: "Kiraya Veren (Mülk Sahibi) ve Kiracı arasında akdedilen 9+9 maddelik resmi KKTC kira sözleşmesi.",
    descriptionEn: "Official 9+9 clause KKTC lease agreement between landlord and tenant.",
    getTemplate: (v) => {
      const rawDate = (v.contractDate || new Date().toLocaleDateString("tr-TR")).trim();
      const slashDate = rawDate.replace(/\./g, "/");

      const landlordName = (v.ownerName || v.sellerSigningName || "KİRAYA VEREN").trim();
      const landlordId = (v.sellerIdentity || "Belirtilmedi").trim();
      const landlordIdType = (v.sellerIdType || "KKTC kimlik").trim();
      const landlordPhone = (v.ownerPhone || v.storePhone || "").trim();

      const tenantName = (v.clientName || v.signingName || "KİRACI").trim();
      const tenantId = (v.clientIdentity || "Belirtilmedi").trim();
      const tenantIdType = (v.buyerIdType || "TC kimlik").trim();
      const tenantPhone = (v.clientPhone || "").trim();

      const propDef = (v.rentalPropertyDef || v.propertyTitle || "Daire / Konut").trim();
      const usagePurpose = (v.rentalUsagePurpose || "Aile Yaşam Alanı").trim();
      const propAddress = (v.propertyAddress || v.propertyLocation || "KKTC").trim();
      const districtVal = (v.rentalDistrict || (v.propertyLocation ? v.propertyLocation.split("/")[0].trim() : "")).trim();
      const townVillageVal = (
        v.rentalTownVillage ||
        (v.propertyLocation && v.propertyLocation.includes("/") ? v.propertyLocation.split("/")[1].trim() : "")
      ).trim();
      const kocanVal = (v.kocanNo || "").trim();
      const paftaVal = (v.paftaNo || "").trim();
      const adaVal = (v.adaNo || "").trim();
      const parselVal = (v.parselNo || v.propertyBlockPlot || "").trim();

      const rentCurr = (v.rentCurrency || v.saleCurrency || "TL").toUpperCase();
      const rawRentAmount = v.rentPriceRaw !== undefined && v.rentPriceRaw !== "" ? v.rentPriceRaw : v.propertyPrice;
      const formattedMonthlyRent = formatSaleContractAmount(rawRentAmount, rentCurr, false);

      const paymentMethodStr = (v.rentPaymentMethod || "Aylık Ödemeli").trim();
      const paymentTermsStr = (v.paymentDay || "Her Ayın En Geç 5 (Beş)’inde Ödenecektir.").trim();
      const depositSummaryStr = formatDepositWithWords(v.depositAmount || "1 Aylık Kira Bedeli", rentCurr);

      const rentStartSlash = (v.rentStartDate || slashDate).replace(/\./g, "/");
      const rentEndSlash = (
        v.rentEndDate ||
        (() => {
          const parts = slashDate.split("/");
          if (parts.length === 3) {
            const yr = parseInt(parts[2], 10);
            if (!isNaN(yr)) return `${parts[0]}/${parts[1]}/${yr + 1}`;
          }
          return "";
        })()
      ).replace(/\./g, "/");
      const durationStr = (v.rentDuration || "1 (Bir) Yıl").trim();

      const w1Name = (v.witness1Name || v.authorizedPersonName || "").trim();
      const w1Id = (v.witness1Identity || v.authorizedPersonIdentity || "").trim();
      const w2Name = (v.witness2Name || "").trim();
      const w2Id = (v.witness2Identity || "").trim();

      const customLines = parseCustomClauseLines(v.customClauses);
      const clauseFormula = customLines.length > 0 ? `9 + 9 + ${customLines.length}` : "9 + 9";

      const rawFixtures = Array.isArray(v.fixturePhotos) ? v.fixturePhotos : [];
      const groupedFixturesMap = new Map<
        string,
        { name: string; condition: string; timestamp: string; urls: string[] }
      >();
      rawFixtures.forEach((fp) => {
        const baseName = (fp.name || "Eşya").replace(/\s*\(#\d+\)\s*$/, "").trim();
        const existing = groupedFixturesMap.get(baseName);
        if (existing) {
          if (fp.url) existing.urls.push(fp.url);
        } else {
          groupedFixturesMap.set(baseName, {
            name: baseName,
            condition: fp.condition || "Sağlam / Çalışır",
            timestamp: fp.timestamp_str || v.contractDate,
            urls: fp.url ? [fp.url] : []
          });
        }
      });
      const groupedFixtures = Array.from(groupedFixturesMap.values());

      const fixtureTableRowsHtml = groupedFixtures
        .map(
          (g, idx) => `
          <tr style="border-bottom: 1px solid #cbd5e1; page-break-inside: avoid;">
            <td style="padding: 5px 8px; font-weight: 800; color: #0f172a; font-size: 11px; text-align: center; width: 32px;">${idx + 1}</td>
            <td style="padding: 5px 8px; font-weight: 800; color: #0f172a; font-size: 11px;">${g.name}</td>
            <td style="padding: 5px 8px; font-weight: 700; color: #0369a1; font-size: 10px; width: 110px;">${g.condition}</td>
            <td style="padding: 5px 8px; font-family: monospace; font-weight: 700; color: #334155; font-size: 10px; width: 115px;">${g.timestamp}</td>
            <td style="padding: 4px 8px;">
              <div style="display: flex; flex-wrap: wrap; gap: 4px; align-items: center;">
                ${g.urls
                  .map(
                    (u) =>
                      `<img src="${u}" alt="${g.name}" style="width: 54px; height: 38px; object-fit: cover; border-radius: 4px; border: 1px solid #94a3b8; background: #0f172a;" />`
                  )
                  .join("")}
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      const html = `
<div style="font-family: 'Times New Roman', Georgia, serif; max-width: 800px; margin: 0 auto; padding: 30px 34px; color: #0f172a; line-height: 1.58; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
  <div style="text-align: left; font-size: 13.5px; font-weight: bold; color: #0f172a; margin-bottom: 4px;">
    Tarih:${slashDate}
  </div>

  <div style="text-align: center; margin-bottom: 16px;">
    <h1 style="font-size: 20px; font-weight: bold; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.04em; text-decoration: underline;">KİRA SÖZLEŞMESİ</h1>
  </div>

  <div style="margin-bottom: 16px;">
    <div style="font-size: 13.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 4px;">TARAFLAR</div>
    <p style="font-size: 13.5px; text-align: justify; margin: 0; color: #0f172a;">
      Bir taraftan <strong>${landlordId}</strong> numaralı ${landlordIdType} hamili <strong>${landlordName}</strong>, (Bundan böyle <strong>KİRAYA VEREN</strong> olarak anılacaktır.), diğer taraftan <strong>${tenantId}</strong> numaralı ${tenantIdType} hamili <strong>${tenantName}</strong>, Bundan böyle <strong>KİRACI</strong> olarak anılacaktır. Bugün <strong>${slashDate}</strong> tarihinde işbu kira sözleşmesini akdederler.
    </p>
  </div>

  <div style="margin-bottom: 16px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; background-color: #f8fafc;">
    <div style="font-size: 13.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">TAŞINMAZIN BİLGİLERİ</div>
    <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #0f172a;">
      <tr>
        <td style="padding: 3px 6px 3px 0; width: 52%;"><strong>Taşınmazın Tanımı:</strong> ${propDef}</td>
        <td style="padding: 3px 0;"><strong>Kullanım Amacı:</strong> ${usagePurpose}</td>
      </tr>
      <tr>
        <td colspan="2" style="padding: 3px 0;"><strong>Adresi:</strong> ${propAddress}</td>
      </tr>
      <tr>
        <td colspan="2" style="padding: 3px 0;">
          <div style="display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
            <span style="min-width: 160px;"><strong>Kaza:</strong> ${districtVal || "...................."}</span>
            <span style="min-width: 180px;"><strong>Kasaba veya Köy:</strong> ${townVillageVal || "...................."}</span>
            <span style="min-width: 140px;"><strong>Koçan No:</strong> ${kocanVal || "...................."}</span>
          </div>
        </td>
      </tr>
      <tr>
        <td colspan="2" style="padding: 3px 0;">
          <div style="display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
            <span style="min-width: 160px;"><strong>Pafta/Harita:</strong> ${paftaVal || "...................."}</span>
            <span style="min-width: 180px;"><strong>Ada/Blok:</strong> ${adaVal || "...................."}</span>
            <span style="min-width: 140px;"><strong>Parsel:</strong> ${parselVal || "...................."}</span>
          </div>
        </td>
      </tr>
    </table>
    <div style="font-size: 12.5px; font-style: italic; color: #334155; margin-top: 4px;">
      (Bundan böyle <strong>GAYRİMENKUL</strong> olarak anılacaktır.)
    </div>
  </div>

  <div style="margin-bottom: 18px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; background-color: #ffffff;">
    <div style="font-size: 13.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">KİRA ŞARTLARI</div>
    <div style="font-size: 13px; color: #0f172a; line-height: 1.65;">
      <div><strong>Bir aylık kira bedeli:</strong> ${formattedMonthlyRent}</div>
      <div><strong>Ödeme şekli:</strong> ${paymentMethodStr}</div>
      <div><strong>Ödeme şartları:</strong> ${paymentTermsStr}</div>
      <div><strong>Alınan depozito miktarı:</strong> ${depositSummaryStr}</div>
      <div style="display: flex; flex-wrap: wrap; gap: 24px;">
        <span><strong>Kira sözleşme başlangıç tarihi:</strong> ${rentStartSlash}</span>
        <span><strong>Kira sözleşme bitiş tarihi:</strong> ${rentEndSlash || "...................."}</span>
      </div>
      <div><strong>Kira sözleşme süresi:</strong> ${durationStr}</div>
      <div style="margin-top: 4px; font-weight: bold;">
        Kiraya veren gayrimenkulü kiraya vermeyi ve kiracı gayrimenkulü kiralamayı kabul ve deruhte ederler.
      </div>
    </div>
  </div>

  <div style="margin-bottom: 14px;">
    <div style="font-size: 14px; font-weight: bold; color: #0f172a; margin-bottom: 4px;">Sözleşme Koşulları</div>
    <div style="font-size: 13.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">A - Genel Koşullar</div>
    <ol style="font-size: 12.5px; color: #0f172a; padding-left: 20px; text-align: justify; margin: 0;">
      <li style="margin-bottom: 5px;">Kiracı, gayrimenkulü kısmen veya tamamen başkasına kiraya veremez. Devir ve ciro edemez ve 3. şahısların istifadesine tahsis edemez.</li>
      <li style="margin-bottom: 5px;">Kiracı, gayrimenkulü anlaşmada yazılı olduğu şekilde kullanmak zorundadır. Kullanma tarzını, şeklini değiştiremez.</li>
      <li style="margin-bottom: 5px;">Kiracı, gayrimenkulü yasal tebliğ yeri kabul etmiş olup, iş bu kontrat yürürlükte olduğu sürece bu adrese yapılacak her türlü tebligatın kendi şahsına yapılmış sayılacağını şimdiden kabul ve beyan eder.</li>
      <li style="margin-bottom: 5px;">Kiracı, gayrimenkul dahilinde, gayrimenkulün menfaatine de olsa kiraya verenin yazılı rıza ve muvafakati olmadan değişiklik, tamirat ve ilave yapamaz. Taşıyıcı kolon ve kirişleri yıkamaz. Her hal ve şartta ana yapıya ve statiğine zarar verecek işler yapılamaz. Bu madde çerçevesi içinde onay alınarak dahi yapılan işlerden ortaya çıkacak hukuki, cezai, mali ve idari tüm ceza ve sorumluluklar kiracıya aittir. Aksi halin tahliye sebebi teşkil edeceğini taraflar kabul ve beyan ederler. Kiracı gayrimenkulü ne halde buldu ise kiraya verene o halde ve adete göre teslim etmeye mecburdur. Kiracı, kira dönemi sonunda gayrimenkulde yapmış olduğu tadilatlarla ilgili herhangi bir talepte bulunamaz.</li>
      <li style="margin-bottom: 5px;">Kiracı, Yasa ve Belediye mevzuatına ve nizamlara harfiyen uymak zorundadır. Gayrimenkulde kullanılacak olan elektrik, su, aidat yönetim ve yönetici giderleri kiracıya aittir. Bu borçların ödenmemesi tahliye nedenidir. Binaya ait vergi ve demirbaş giderleri mal sahibine aittir. Kiracı kira sözleşmesinin yapıldığı tarihten itibaren bir ay içinde gayrimenkule ait elektrik, su, telefon, ve internet aboneliklerini ilgili kurumlarla sözleşmelerini yaparak kendi üzerine alacak ve sözleşmelerin fotokopilerinin kiraya verene ulaştıracaktır. Kiracı sözleşmeyi KKTC vergi dairesinden pullatmakla yükümlüdür.</li>
      <li style="margin-bottom: 5px;">Kiracı, ödemekle yükümlü olduğu kira bedelini zamanında ödemez ise kiraya veren, bir ihbarname göndererek borcu derhal ödenmesini talep edebilecektir. Kira borcunun ödenmemesi yasal bir tahliye sebebidir ve bu durumda kiraya veren, kiracı aleyhinde KKTC Mahkemeleri'nde tahliye davası açacaktır.</li>
      <li style="margin-bottom: 5px;">İş bu sözleşmedeki yazılı olan bütün koşullar ve maddeler sözleşme fesh edilinceye ve hükümsüz kalıncaya kadar geçerlidir.</li>
      <li style="margin-bottom: 5px;">İş bu koşullar gayrimenkule ait kira sözleşmesinin ayrılmaz bir parçasıdır. Taraflar hükümlerin aynen tatbik edileceğini kabul, beyan ve taahhüt ederler. Bu sözleşmede yazılı bulunmayan hükümlere ihtiyaç duyulduğunda, sözleşmenin yapıldığı tarihteki yürürlükte bulunan ilgili tüm KKTC mevzuatı uygulanır.</li>
      <li style="margin-bottom: 5px;">İhtilaf vukuunda KKTC Mahkemeleri yetkilidir. Tebligat adresleri yukarıda belirtilen adreslerdir.</li>
    </ol>
  </div>

  <div style="margin-bottom: 14px;">
    <div style="font-size: 13.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">B - Özel Koşullar</div>
    <ol style="font-size: 12.5px; color: #0f172a; padding-left: 20px; text-align: justify; margin: 0;">
      <li style="margin-bottom: 5px;">Tahliye sonunda, gayrimenkulün demirbaşlarına zarar verilmediği ve kiracının ödemek zorunda olduğu faturaların ödendiği ibraz olduktan sonra alınan depozito miktarı kiracıya kiraya veren tarafından iade edilecektir. Eğer kiracı gayrimenkulü sözleşme süresi dolmadan önce tahliye ederse alınan depozito iade edilmeyecektir.</li>
      <li style="margin-bottom: 5px;">Kiracı gayrimenkulü süre sonunda tahliye etmek isterse, bunu iki ay önceden kiraya verene veya vekiline bildirecektir. Taraflar süre sonunda gayrimenkulün tahliyesi konusunda birbirlerine herhangi bir bildirimde bulunmadıkları taktirde kontrat kendiliğinden bir yıl daha uzar.</li>
      <li style="margin-bottom: 5px;">Kira akdinin bir yıl daha uzaması durumunda, yıllık kira artışı kiraya veren ve kiracı tarafından karşılıklı olarak anlaşma yoluna gidilecektir ve yeni sözleşme yapılacaktır. Şayet karşılıklı anlaşma sağlanamazsa kiracı gayrimenkulü tahliye edecektir.</li>
      <li style="margin-bottom: 5px;">Kiracı gayrimenkulü tahliye edeceği son ay içerisinde gayrimenkulü yeni kiracı adaylarına göstermek zorundadır.</li>
      <li style="margin-bottom: 5px;">Verilen Depozit kiraya sayılmaz. Gayrimenkul’ün tahliye edileceği gün kiraya veren ve kiracı birlikte gayrimenkulü, tüm eşya ve malzemeleri kontrol edip herhangi bir zarar ziyan ve arızalı yıpranmış kırılmış veya yırtılmış herhangi bir şey varsa elektrik, su, internet veya aidat borcu varsa tüm bu masraflar depozitodan karşılanacaktır. Eğer verilen depozit yetersiz kaldığı takdirde geriye kalan tüm masraflar kiracı tarafından karşılanacağını kiracı kabul ve taahhüt eder. Şayet herhangi bir zarar ziyan ve borç yoksa kiraya veren alınan depozit’i eksiksiz bir tamam iade edeceğini kabul ve taahhüt eder.</li>
      <li style="margin-bottom: 5px;">Kiracı, kiralananı kendi malı gibi kullanmaya, evsaf ve meziyetlerini şöhret ve itibarını kaybetmesine meydan vermemeye ve bina içinde meskun diğer kiracı/maliklere karşı özenli davranmaya mecburdur.</li>
      <li style="margin-bottom: 5px;">Kira sözleşmesinin sona erdirilmesi halinde kiralanan üzerinde yapılmış olan her türlü tadilat ve değişiklik kiralayan tarafından talep edilmesi halinde kiracı tarafından eski haline getirilecek ve kiralanan ilk teslim edildiği şekli ile kiraya verene teslim edilecektir. Kiracı bu yükümlülüğüne aykırı hareket etmesi halinde kiraya verenin kiralananı eski haline getirmek için yaptığı masrafların beş katı tutarında cezai şart bedeli ödemeyi kabul ve taahhüt eder.</li>
      <li style="margin-bottom: 5px;">Mal sahibi, yetkili veya sorumlu olan kişi normal zamanlarda kiracıya sözlü olarak bilgi vererek veya acil durumlarda bilgi vermeden kontrol veya hasar önlemek amacıyla gayrimenkule dilediği zaman girmeye yetkilidir.</li>
      <li style="margin-bottom: 5px;">İşbu sözleşmede yazan tüm maddeler kiracının kendi diline çevrilmiş ve şahitler huzurunda detaylı olarak anlatılıp imzalanmıştır.</li>
    </ol>
  </div>

  ${renderCustomClausesHtml(v.customClauses)}

  ${(v.isFurnishedRental || groupedFixtures.length > 0) ? `
  <div style="margin: 16px 0; border: 1.5px solid #0f172a; border-radius: 8px; overflow: hidden; background-color: #ffffff; page-break-inside: avoid;">
    <div style="background-color: #0f172a; color: #ffffff; padding: 8px 12px; font-weight: 900; font-size: 11px; text-transform: uppercase; display: flex; align-items: center; justify-content: space-between;">
      <span>EK-1: TESLİM EDİLEN EŞYA LİSTESİ VE MÜHÜRLÜ DELİL FOTOĞRAFLARI</span>
      <span style="background-color: #fbbf24; color: #0f172a; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 900;">${groupedFixtures.length} Kalem Eşya (${rawFixtures.length || v.fixturePhotosCount || 0} Fotoğraf)</span>
    </div>
    ${groupedFixtures.length > 0 ? `
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr style="background-color: #f1f5f9; border-bottom: 1px solid #cbd5e1; font-size: 10px; font-weight: 900; color: #0f172a; text-transform: uppercase;">
          <th style="padding: 5px 8px; text-align: center; width: 32px;">No</th>
          <th style="padding: 5px 8px; text-align: left;">Eşya / Demirbaş Adı</th>
          <th style="padding: 5px 8px; text-align: left; width: 110px;">Nitelik / Durum</th>
          <th style="padding: 5px 8px; text-align: left; width: 115px;">Mühür Zamanı</th>
          <th style="padding: 5px 8px; text-align: left;">Hukuki Delil Fotoğrafları</th>
        </tr>
      </thead>
      <tbody>
        ${fixtureTableRowsHtml}
      </tbody>
    </table>
    ` : `
    <div style="padding: 10px 12px; font-size: 11px; color: #334155;">
      Bu mülk eşyalı olarak kiralanmış olup toplam <strong>${v.fixturePhotosCount || 0} adet</strong> zaman damgalı eşya fotoğrafı sistem arşivinde kayıtlıdır.
    </div>
    `}
  </div>
  ` : ''}

  <p style="font-size: 13px; font-weight: bold; text-align: justify; margin: 14px 0 22px 0; color: #0f172a;">
    Bu sözleşme 4 sayfa olarak düzenlenmiştir. ${clauseFormula} maddelik bu sözleşmenin bir nüshası kiracıya bir nüshası kiraya verene verilmiş ve yürürlüğe girmiştir.
  </p>

  <div style="margin-top: 22px; display: flex; justify-content: space-between; gap: 26px; page-break-inside: avoid;">
    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 175px; font-size: 13px;">
      <div style="text-align: left;">
        <div style="font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 4px;">Kiraya veren:</div>
        <div><strong>Adı soyadı:</strong> ${landlordName}</div>
        <div><strong>${landlordIdType} No:</strong> ${landlordId}</div>
        <div><strong>Tel:</strong> ${landlordPhone || "Belirtilmedi"}</div>
      </div>
      <div style="margin-top: 6px;">
        <div style="font-size: 12px; font-weight: bold; color: #0f172a;">İmza:</div>
        ${renderSignatureOrStamp(
          v.sellerSigningName || landlordName,
          v.sellerSigned,
          v.sellerSignatureImage,
          v.isSigned ? "Kiraya Veren Onayı Bekleniyor" : "Önce Kiracı İmzası Bekleniyor"
        )}
      </div>
      <div style="font-size: 10px; color: #475569; text-align: center;">2. İmza (Final Onay) • Kiraya Veren</div>
    </div>

    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 175px; font-size: 13px;">
      <div style="text-align: left;">
        <div style="font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 4px;">Kiracı:</div>
        <div><strong>Adı Soyadı:</strong> ${tenantName}</div>
        <div><strong>${tenantIdType} No:</strong> ${tenantId}</div>
        <div><strong>Tel.:</strong> ${tenantPhone || "Belirtilmedi"}</div>
      </div>
      <div style="margin-top: 6px;">
        <div style="font-size: 12px; font-weight: bold; color: #0f172a;">İmza:</div>
        ${renderSignatureOrStamp(
          v.signingName || tenantName,
          v.isSigned,
          v.signatureImage,
          "1. Öncelik: Kiracı İmzası Bekleniyor"
        )}
      </div>
      <div style="font-size: 10px; color: #475569; text-align: center;">1. İmza (Öncelikli) • Kiracı</div>
    </div>
  </div>

  <div style="margin-top: 22px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 13px; color: #0f172a; page-break-inside: avoid;">
    <div style="font-weight: bold; margin-bottom: 6px;">Yukarıdaki İmzaların Tümüne Şahitler:</div>
    <div style="display: flex; justify-content: space-between; gap: 24px; flex-wrap: wrap;">
      <div style="flex: 1; min-width: 200px;">
        ${w1Name} ${w1Id}
      </div>
      <div style="flex: 1; min-width: 200px;">
        ${w2Name} ${w2Id}
      </div>
    </div>
  </div>
</div>
`;
      const markdown = `
# KİRA SÖZLEŞMESİ
**Tarih:** ${slashDate}
**KİRAYA VEREN:** ${landlordName} (${landlordIdType} - ${landlordId})
**KİRACI:** ${tenantName} (${tenantIdType} - ${tenantId})
**Taşınmazın Tanımı:** ${propDef} (${usagePurpose})
**Adresi:** ${propAddress}
**Bir Aylık Kira Bedeli:** ${formattedMonthlyRent}
**Ödeme Şekli & Şartları:** ${paymentMethodStr} / ${paymentTermsStr}
**Depozito:** ${depositSummaryStr}
**Süre:** ${rentStartSlash} - ${rentEndSlash} (${durationStr})
${v.isFurnishedRental ? `\n> **EŞYA VE DEMİRBAŞ ONAYI:** "Mülk'ü kiralarken içerisinde bulunan Eşya / demirbaşları inceledim, gördüm. Eşyalara ait resimleri de inceledim, gördüm. Onaylıyorum. kabulümdür."\n` : ''}${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
  {
    id: "rental_authorization",
    titleTr: "Kiralama Yetki Belgesi",
    titleEn: "Rental Authorization Mandate",
    descriptionTr: "Mülk sahibinin (Kiraya Veren) gayrimenkul kiralama yetkisini emlak komisyoncusuna devrettiği resmi KKTC yetki belgesi sözleşmesi.",
    descriptionEn: "Official KKTC rental authorization agreement between Landlord/Owner and Real Estate Broker.",
    getTemplate: (v) => {
      const rawDate = (v.contractDate || new Date().toLocaleDateString("tr-TR")).trim();
      const slashDate = rawDate.replace(/\./g, "/");

      // Emlak Komisyoncusu (Tellal) - 2. İmza (Final Onay)
      const rawBrokerTitle = (
        v.sellerSigningName ||
        (v.ownerName && v.ownerName !== v.clientName ? v.ownerName : "") ||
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

      // Kiraya Veren / Yetkilisi (Mülk Sahibi) - 1. İmza (Öncelikli)
      const landlordName =
        v.clientName && !v.clientName.startsWith("[")
          ? v.clientName.trim()
          : "................................................................................................................................................";
      const landlordId =
        v.clientIdentity && !v.clientIdentity.startsWith("[")
          ? v.clientIdentity.trim()
          : "";
      const landlordAddr =
        v.clientAddress && v.clientAddress.trim()
          ? v.clientAddress.trim()
          : "................................................................................................................................................";
      const landlordPhone =
        v.clientPhone && !v.clientPhone.startsWith("[")
          ? v.clientPhone.trim()
          : "................................................................................................................................................";

      // Sözleşmenin Konusu: Taşınmazın Adresi & Cinsi ve Özellikleri (İlan açıklaması ASLA kullanılmaz!)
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
        ".........................................................................................................................................";

      const propTypeFeaturesDisplay =
        (v.authPropertyTypeFeatures || v.rentalPropertyDef || "").trim() ||
        ".........................................................................................................................................";

      // a) Kira Bedeli: Tutar (Yazı ile)
      const rentCurr = (v.rentCurrency || "TL").toUpperCase();
      const currMeta = getCurrencyMeta(rentCurr);
      const rawRentNum = parseNumericAmount(v.rentPriceRaw ?? v.propertyPrice);
      const rentNumFormatted = rawRentNum > 0 ? `${rawRentNum.toLocaleString("tr-TR")} ${currMeta.codeLabel}` : "...................................................";
      const rentWordsFormatted = rawRentNum > 0 ? `${numberToTurkishWords(rawRentNum)} ${currMeta.wordLabel}` : "...................................................";

      // b) Güvence Bedeli (Depozito): Tutar (Yazı ile)
      const formatAmountAndWordsPair = (rawVal?: string, fallbackText?: string) => {
        const clean = (rawVal || "").trim();
        if (!clean) {
          return {
            amount: fallbackText || "...................................................",
            words: "..................................................."
          };
        }
        const onlyDigitsAndSeps = /^[\d.,\s]+(TL|TRY|GBP|EUR|USD|£|\$|€|₺)?$/i.test(clean);
        const num = parseNumericAmount(clean);
        if (onlyDigitsAndSeps && num > 0) {
          return {
            amount: `${num.toLocaleString("tr-TR")} ${currMeta.codeLabel}`,
            words: `${numberToTurkishWords(num)} ${currMeta.wordLabel}`
          };
        }
        const parenMatch = clean.match(/^([^(]+)\(([^)]+)\)$/);
        if (parenMatch) {
          return {
            amount: parenMatch[1].trim(),
            words: parenMatch[2].trim()
          };
        }
        if (/(\d+)\s*ayl[ıi]k/i.test(clean)) {
          const m = clean.match(/(\d+)/);
          const mNum = m ? parseInt(m[1], 10) : 1;
          const totalNum = rawRentNum > 0 ? rawRentNum * mNum : 0;
          return {
            amount: totalNum > 0 ? `${clean} - ${totalNum.toLocaleString("tr-TR")} ${currMeta.codeLabel}` : clean,
            words: totalNum > 0 ? `${numberToTurkishWords(totalNum)} ${currMeta.wordLabel}` : `${numberToTurkishWords(mNum)} Aylık Kira Bedeli`
          };
        }
        return {
          amount: clean,
          words: "Yukarıda Belirtilen Şartlarda"
        };
      };

      const depPair = formatAmountAndWordsPair(v.depositAmount, "2 Aylık Kira Bedeli");
      const advPair = formatAmountAndWordsPair(v.authAdvancePayment, "1 Aylık Kira Bedeli");
      const annualIncDisplay =
        (v.authAnnualIncreaseRate || "").trim() ||
        ".........................................................................................................................................";
      const tenantCriteriaDisplay =
        (v.authTenantCriteria || "").trim() ||
        "....................................................................................................................................................................................................................";

      // C- Sözleşmenin süresi .... aydır.
      const rawDuration = (v.contractDuration || "6 (Altı)").trim();
      const durationCleanMonths = rawDuration
        .replace(/\/\s*12\s*Months/gi, "")
        .replace(/\b(aydır|aydir|ay)\b/gi, "")
        .trim() || "6 (Altı)";

      // J- Nüsha sayısı
      const copiesCountDisplay = (v.authCopiesCount || "2 (İki)").trim();

      const signerLandlordLabel =
        v.signingName && !v.signingName.startsWith("[")
          ? v.signingName.trim()
          : v.clientName && !v.clientName.startsWith("[")
          ? v.clientName.trim()
          : "Kiraya Veren / Yetkili";

      const html = `
<div style="font-family: 'Times New Roman', Georgia, serif; max-width: 800px; margin: 0 auto; padding: 28px 34px; color: #0f172a; line-height: 1.56; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
  <div style="text-align: center; margin-bottom: 16px;">
    <h1 style="font-size: 19px; font-weight: bold; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.04em; text-decoration: underline;">
      KİRALIKLARDA YETKİ BELGESİ SÖZLEŞMESİ
    </h1>
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">1- TARAFLAR</div>
    
    <div style="margin-bottom: 8px; padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
      <div style="font-weight: bold; color: #0f172a;">Emlak Komisyoncusu (Tellal)</div>
      <div><strong>Adı, Soyadı-Ünvanı :</strong> ${brokerTitle}</div>
      <div><strong>K / P / MŞ NO :</strong> ${brokerIdentity}</div>
      <div><strong>Adresi :</strong> ${brokerAddr}</div>
      <div><strong>TeL:</strong> ${brokerPhone}</div>
      <div style="font-style: italic; font-size: 12px; color: #334155; margin-top: 2px;">
        (Bu sözleşme süresince "Tellal" ; "Emlak Komisyoncusu" olarak anılacaktır.)
      </div>
    </div>

    <div style="padding: 8px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
      <div style="font-weight: bold; color: #0f172a;">Kiraya Veren / Yetkilisi</div>
      <div>
        <strong>Adı Soyadı-Ünvanı :</strong> ${landlordName}
        ${landlordId ? `<span style="margin-left: 12px;"><strong>Kimlik / Pasaport No :</strong> ${landlordId}</span>` : ""}
      </div>
      <div><strong>Adresi :</strong> ${landlordAddr}</div>
      <div><strong>Telefonu :</strong> ${landlordPhone}</div>
    </div>
  </div>

  <div style="margin-bottom: 12px; font-size: 13px; color: #0f172a;">
    <div style="font-weight: bold; text-decoration: underline; margin-bottom: 4px;">SÖZLEŞMENİN KONUSU</div>
    <p style="margin: 0 0 6px 0; text-align: justify;">
      Aşağıda bilgileri bulunan taşınmazın, 3. maddede yazılı şartlar çerçevesinde kiraya verilmesi ve kira sözleşmesinin hazırlanması imkanın sağlanması hususunda Emlak Komisyoncusuna gerekli yetkinin verilmesi ve bu konuda tarafların hak ve yükümlülükleri
    </p>
    <div style="padding: 8px 12px; background: #ffffff; border: 1.5px solid #0f172a; border-radius: 6px;">
      <div style="margin-bottom: 4px;"><strong>Taşınmazın Adresi :</strong> ${propAddrDisplay}</div>
      <div><strong>Cinsi ve Özellikleri :</strong> ${propTypeFeaturesDisplay}</div>
    </div>
  </div>

  <div style="margin-bottom: 12px; font-size: 12.5px; color: #0f172a; text-align: justify;">
    <div style="font-size: 13px; font-weight: bold; text-decoration: underline; margin-bottom: 6px;">SÖZLEŞMENİN ŞARTLARI</div>

    <div style="margin-bottom: 6px;">
      <strong>A-</strong> Emlak Komisyoncusu, 2. Maddede açık adresi belirtilen taşınmaza, aşağıda kira şartları ile kiracı bulmak ve kiraya veren ile karşı karşıya gelmelerini sağlamayı yükümlenir. Emlak Komisyoncusu, bu hizmeti bizzat yürüteceği gibi bir başka Emlak Komisyoncusu ile de ortak hareket edebilir. Kiraya verenin talep ettiği şartlar ve özellikler:
      <div style="padding-left: 16px; margin-top: 4px; line-height: 1.65;">
        <div><strong>a) Kira Bedeli :</strong> ${rentNumFormatted} ( ${rentWordsFormatted} )</div>
        <div><strong>b) Güvence Bedeli :</strong> ${depPair.amount} ( ${depPair.words} )</div>
        <div><strong>c) Peşinat :</strong> ${advPair.amount} ( ${advPair.words} )</div>
        <div><strong>d) Yıllık artış oranı :</strong> ${annualIncDisplay}</div>
      </div>
    </div>

    <div style="margin-bottom: 6px;">
      <strong>B) Kiracı adayında aranılacak başlıca özellikler :</strong> ${tenantCriteriaDisplay}
    </div>

    <div style="margin-bottom: 6px;">
      <strong>C-</strong> Sözleşmenin süresi <strong>${durationCleanMonths}</strong> aydır. Sözleşme süresi içinde taraflar, -mücbir sebepler dışında sözleşmeyi tek yanlı olarak feshedemezler. Kiraya veren, henüz süre dolmadan sözleşmeyi tek yanlı olarak feshederse bu takdirde; Emlak Komisyoncusuna, işbu sözleşmede yazılı kira bedeli üzerinden bir aylık kira bedeli kadar bir meblağı derhal ödemeyi kabul ve taahhüt eder.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>D-</strong> Taraflar, sözleşme bitiminde 15 gün öncesine kadar, karşı tarafa sözleşmenin yenilenmeyeceğini yazılı olarak ihbar etmedikleri takdirde, sözleşme aynı koşullarla ve C Fıkrasında belirtilen süre kadar yenilenmiş olur.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>E-</strong> Kiraya veren, işbu sözleşme süresince taşınmazın kiraya verilmesi amacıyla pazarlanması için başka hiçbir kişi veya kuruluşa yetki veremeyeceği gibi bizzat kendisi de kiraya veremez. Aksi halde kiraya veren, sözleşmede belirtilen kira bedelinin üzerinden bir kira bedeli oranındaki bir meblağı, Emlak komisyoncusuna ödemeyi kabul ve taahhüt eder.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>F-</strong> Kiraya veren, Emlak komisyoncusunun; sözleşmedeki özel ve genel şartlar çerçevesinde bulup önerdiği kiracı adayı ile kira sözleşmesi yapmaktan imtina ederse; kira sözleşmesinin yapılması imkanını sağlamış olmakla görevini tamamlamış bulunan Emlak Komisyoncusuna; sözleşmede belirtilen kira bedeli üzerinden bir aylık kira bedeli oranındaki bir meblağı, "Tellaliye ücreti" olarak ödemeyi kabul ve taahhüt eder.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>G-</strong> Emlak Komisyoncusunun, bulup kiraya verene önerdiği kiracı adaylarına ilişkin değerlendirmenin sözleşmenin bitim tarihini aşması halinde, bu konuda kiraya verenin cevabını bildirinceye kadar geçecek süre, sözleşme süresi içinde sayılır ve bu halde de sözleşme koşulları aynen uygulanır.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>H-</strong> Emlak komisyoncusunun işbu sözleşmeden doğacak alacaklarının zamanında ödenmemesi halinde aylık %10 temerrüt faizi uygulanır.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>I-</strong> İşbu sözleşmede şayet mal sahibi bir vekille (Yetkiliyle) temsil edilmişse vekalete dayalı yetkinin varlığı ve geçerliliğini "vekil" olduğunu beyan eden kişi ispat etmek zorundadır. Yetkisiz temsil veya vekaletin hükümsüzlüğü gibi hallerde işbu sözleşme ile Mal sahibine yüklenilen bütün borçlar ve sorumluluklar vekaleten imza koyan kişiye aittir.
    </div>

    <div style="margin-bottom: 6px;">
      <strong>İ-</strong> İşbu sözleşmeden doğacak uyuşmazlıkların çözümünde, KKTC Mahkemeleri ve İcra Daireleri yetkilidir.
    </div>

    ${renderCustomClausesHtml(v.customClauses)}

    <div style="margin-top: 8px; font-weight: bold;">
      <strong>J-</strong> İşbu sözleşme <strong>${copiesCountDisplay}</strong> nüsha düzenlenmiş olup; taraflarca birer nüshası tevdi edilmiştir. <strong>${slashDate}</strong>
    </div>
  </div>

  <div style="margin-top: 22px; display: flex; justify-content: space-between; gap: 28px; page-break-inside: avoid;">
    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; text-align: center; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 165px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; text-decoration: underline;">KİRAYA VEREN / YETKİLİ</div>
        <div style="font-size: 12.5px; font-weight: bold; color: #1e293b; margin-top: 4px;">${signerLandlordLabel}</div>
      </div>
      ${renderSignatureOrStamp(
        signerLandlordLabel,
        v.isSigned,
        v.signatureImage,
        "1. Öncelik: Kiraya Veren (Mülk Sahibi) İmzası Bekleniyor"
      )}
      <div style="font-size: 10px; color: #64748b;">1. İmza (Öncelikli) • Kiraya Veren / Mülk Sahibi</div>
    </div>

    <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; text-align: center; background-color: #f8fafc; display: flex; flex-direction: column; justify-content: space-between; min-height: 165px;">
      <div>
        <div style="font-size: 13px; font-weight: bold; color: #0f172a; text-decoration: underline;">EMLAK KOMİSYONCUSU</div>
        <div style="font-size: 12.5px; font-weight: bold; color: #1e293b; margin-top: 4px;">${brokerTitle}</div>
      </div>
      ${renderSignatureOrStamp(
        brokerTitle,
        v.sellerSigned,
        v.sellerSignatureImage,
        v.isSigned ? "Emlak Komisyoncusu Final Onayı Bekleniyor" : "Önce Kiraya Veren İmzası Bekleniyor"
      )}
      <div style="font-size: 10px; color: #64748b;">2. İmza (Final Onay) • Emlak Komisyoncusu</div>
    </div>
  </div>
</div>
`;
      const markdown = `# KİRALIKLARDA YETKİ BELGESİ SÖZLEŞMESİ
**Tarih:** ${slashDate}
**Emlak Komisyoncusu (Tellal):** ${brokerTitle} (K/P/MŞ No: ${brokerIdentity}) - ${brokerAddr} - Tel: ${brokerPhone}
**Kiraya Veren / Yetkilisi:** ${landlordName} - Adres: ${landlordAddr} - Tel: ${landlordPhone}
**Taşınmazın Adresi:** ${propAddrDisplay}
**Cinsi ve Özellikleri:** ${propTypeFeaturesDisplay}
**a) Kira Bedeli:** ${rentNumFormatted} (${rentWordsFormatted})
**b) Güvence Bedeli:** ${depPair.amount} (${depPair.words})
**c) Peşinat:** ${advPair.amount} (${advPair.words})
**d) Yıllık Artış Oranı:** ${annualIncDisplay}
**B) Kiracı Adayında Aranılacak Özellikler:** ${tenantCriteriaDisplay}
**C) Yetki Süresi:** ${durationCleanMonths} ay
${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
  {
    id: "eviction_undertaking",
    titleTr: "Tahliye Taahhütnamesi",
    titleEn: "Eviction Undertaking",
    descriptionTr: "Kiracının mülkü belirli bir tarihte tahliye edeceğine dair resmi taahhüdü.",
    descriptionEn: "Tenant's official undertaking to vacate the property on a specific date.",
    getTemplate: (v) => {
      const html = `
<div style="font-family: sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #1e293b; line-height: 1.6;">
  <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px double #cbd5e1; padding-bottom: 20px;">
    <h1 style="font-size: 24px; font-weight: 900; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.05em;">TAHLİYE TAAHHÜTNAMESİ</h1>
    <h2 style="font-size: 14px; font-weight: bold; color: #64748b; margin: 5px 0 0 0; text-transform: uppercase; letter-spacing: 0.1em;">EVICTION UNDERTAKING</h2>
  </div>

  <div style="margin-bottom: 30px; text-align: justify; font-size: 14px;">
    <strong>KİRACI BİLGİLERİ / TENANT INFORMATION:</strong><br/>
    Adı Soyadı / Name: <strong>${v.clientName}</strong><br/>
    T.C. Kimlik / Pasaport No: ${v.clientIdentity}<br/>
    Telefon / Phone: ${v.clientPhone || 'Belirtilmemiş'}<br/>
    Adres / Address: <strong>${v.propertyAddress || `${v.propertyTitle} (${v.propertyLocation})`}</strong>
  </div>

  <div style="margin-bottom: 30px; text-align: justify; font-size: 14px; line-height: 1.8;">
    Halen kiracı olarak kullanmakta olduğum yukarıda adresi belirtilen taşınmazı, hiçbir ihtar ve ihbara gerek kalmadan, kayıtsız ve şartsız olarak <strong>${v.evictionDate || '[Tahliye Tarihi]'}</strong> tarihinde boşaltarak, mülk'ü kiraladığımdan itibaren teslim aldığım eşyaları tam ve eksiksiz, eşyaların teslim alındığı kozmetik durumunda, mal sahibine veya mal sahibinin yetkili kıldığı kişi veya kurumlara teslim edeceğimi, adı geçen tarihte tahliye etmediğim takdirde mülk sahibinin icra yoluna başvurarak yapacağı tüm masrafları ve doğacak zararları ödeyeceğimi şimdiden kabul, beyan ve taahhüt ederim.
  </div>

  <div style="margin-bottom: 30px; text-align: justify; font-size: 12px; font-style: italic; color: #475569;">
    I, the tenant, hereby declare and undertake to vacate the property specified above on <strong>${v.evictionDate || '[Eviction Date]'}</strong> without any further notice, unconditionally, and to return all furnishings and items received upon leasing the property completely, fully, and in the exact cosmetic condition they were received, to the landlord or their authorized representatives/institutions. If I fail to vacate on the specified date, I agree to be responsible for all legal costs and damages incurred by the landlord.
  </div>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 40px; display: flex; justify-content: flex-end;">
    <div style="text-align: center; border: 1px solid #cbd5e1; padding: 15px; border-radius: 12px; background-color: #f8fafc; min-width: 240px; display: flex; flex-direction: column; justify-content: space-between; min-height: 160px;">
      <span style="font-size: 11px; font-weight: bold; color: #64748b; text-transform: uppercase;">TAAHHÜT EDEN (KİRACI)</span>
      ${renderSignatureOrStamp(v.clientName, v.isSigned, v.signatureImage)}
      <div>
        <div style="font-size: 10px; color: #94a3b8;">İmza / Signature</div>
        <div style="font-size: 9px; color: #94a3b8; margin-top: 4px;">Tarih: ${v.contractDate}</div>
      </div>
    </div>
  </div>
</div>
`;
      const markdown = `
# TAHLİYE TAAHHÜTNAMESİ
**Kiracı:** ${v.clientName}
**Mülk:** ${v.propertyTitle}
**Taahhüt Tarihi:** ${v.contractDate}
${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
  {
    id: "external_partner_revenue_share",
    titleTr: "Paydaş Gelir Paylaşım Protokolü",
    titleEn: "Partner Revenue Share Agreement",
    descriptionTr: "Dış iş ortağı, portföy/müşteri yönlendiren paydaş için dijital hakediş ve komisyon güvence protokolü.",
    descriptionEn: "Digital commission protection and revenue share agreement for external freelance/partner stakeholders.",
    getTemplate: (v) => {
      const partner = v.partnerName || v.clientName || "Dış İş Ortağı / Paydaş";
      const partnerRole = v.partnerRole || "Portföy & Müşteri Paydaşı";
      const commRate = v.commissionPercentage || "%20";
      const payout = v.estimatedPayout || "Hesaplanan Komisyon Payı";
      const calcType = v.calculationType || "Ortak Masraflar Düşüldükten Sonra Net Hakediş";

      const html = `
<div style="font-family: sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #0f172a; line-height: 1.6; background-color: #ffffff;">
  <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px double #0f172a; padding-bottom: 20px;">
    <div style="font-size: 11px; font-weight: 900; letter-spacing: 0.15em; color: #4338ca; text-transform: uppercase; margin-bottom: 5px;">LOOKPRICE EMLAK EKOSİSTEMİ • AKILLI HAKEDİŞ SÖZLEŞMESİ</div>
    <h1 style="font-size: 22px; font-weight: 900; color: #0f172a; margin: 0; text-transform: uppercase; letter-spacing: 0.05em;">DIŞ PAYDAŞ GELİR PAYLAŞIM PROTOKOLÜ</h1>
    <h2 style="font-size: 13px; font-weight: bold; color: #64748b; margin: 5px 0 0 0; text-transform: uppercase;">EXTERNAL PARTNER REVENUE SHARE & COMMISSION AGREEMENT</h2>
  </div>

  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; font-size: 13px; background-color: #f8fafc; padding: 15px; border-radius: 10px; border: 1px solid #e2e8f0;">
    <div>
      <strong style="color: #4338ca;">1. YETKİLİ OFİS / FİRMA:</strong><br/>
      Firma Adı: <strong>${v.storeName}</strong><br/>
      İletişim Tel: ${v.storePhone || 'Ofis Kaydı'}<br/>
      E-posta: ${v.storeEmail || 'info@lookprice.net'}
    </div>
    <div>
      <strong style="color: #4338ca;">2. DIŞ PAYDAŞ / ÇÖZÜM ORTAĞI:</strong><br/>
      Adı Soyadı / Firma: <strong>${partner}</strong><br/>
      Rol / Görev: <strong>${partnerRole}</strong><br/>
      Telefon: ${v.clientPhone || 'Belirtilmiş Paydaş İletişimi'}
    </div>
  </div>

  <div style="background-color: #f1f5f9; padding: 15px; border-radius: 10px; border: 1px solid #cbd5e1; margin-bottom: 25px; font-size: 13px;">
    <strong style="color: #0f172a; text-transform: uppercase;">İşleme Konu Portföy ve Hizmet Bedeli Matrisi:</strong><br/>
    Taşınmaz Bilgisi: <strong>${v.propertyTitle}</strong> [${v.propertyLocation || 'KKTC'}]<br/>
    Portföy Referans No: <strong>${v.propertyBlockPlot || 'REF'}</strong><br/>
    Mülk Liste / Satış Bedeli: <strong>${v.propertyPrice}</strong><br/>
    Paydaş Hakediş Oranı: <span style="font-size: 15px; font-weight: 900; color: #047857; background: #ecfdf5; padding: 2px 8px; border-radius: 6px; border: 1px solid #a7f3d0;">${commRate}</span><br/>
    Hesaplama Modeli: <strong>${calcType}</strong><br/>
    Tahmini / Kesin Hakediş Tutarı: <strong>${payout}</strong>
  </div>

  <div style="margin-bottom: 25px; text-align: justify; font-size: 13px; line-height: 1.8;">
    <strong>MADDE 1 - SÖZLEŞMENİN KONUSU VE KAPSAMI:</strong><br/>
    İşbu protokol, yukarıda bilgileri yer alan taşınmazın satış veya kiralama aracılık faaliyetleri neticesinde elde edilecek toplam aracılık komisyonundan (hizmet bedelinden), Dış Paydaş <strong>${partner}</strong> adına tahakkuk edecek gelir paylaşımı hakediş oranını ve ödeme şartlarını taraflar arasında hukuki ve dijital olarak güvence altına alır.
  </div>

  <div style="margin-bottom: 25px; text-align: justify; font-size: 13px; line-height: 1.8;">
    <strong>MADDE 2 - HAKEDİŞİN KESİNLEŞMESİ VE ÖDEME ZAMANI:</strong><br/>
    Taşınmazın alıcı/kiracı ile resmi sözleşme imzalanması ve hizmet bedelinin ofis hesaplarına intikal etmesini müteakip en geç <strong>3 (üç) iş günü</strong> içerisinde, paydaşın payına düşen <strong>${commRate} (${payout})</strong> tutarındaki meblağ, paydaşın beyan edeceği banka/IBAN hesabına kesintisiz olarak ödenecektir.
  </div>

  <div style="margin-bottom: 25px; text-align: justify; font-size: 13px; line-height: 1.8; background-color: #fffbeb; padding: 12px; border-left: 4px solid #f59e0b; border-radius: 4px;">
    <strong>MADDE 3 - DEĞİŞMEZLİK VE OVERRIDE KORUMASI (IMMUTABILITY):</strong><br/>
    İşbu protokol taraflarca dijital olarak onaylandığı andan itibaren LookPrice Emlak Çekirdeği üzerinde Kilitli (Locked) statüye geçer. Ofis yöneticisi, çalışan veya herhangi bir üçüncü şahıs tarafından tek taraflı olarak paydaş silinemez, hakediş oranı düşürülemez veya yok sayılamaz. Zorunlu revizyonlar ancak tarafların karşılıklı yeni dijital onayı ve sistem denetim kaydı (audit trail) ile geçerlilik kazanır.
  </div>

  ${renderCustomClausesHtml(v.customClauses)}

  <div style="margin-top: 40px; display: grid; grid-template-columns: 1fr 1fr; gap: 30px;">
    <div style="text-align: center; border: 1px solid #cbd5e1; padding: 15px; border-radius: 12px; background-color: #f8fafc; min-height: 140px; display: flex; flex-direction: column; justify-content: space-between;">
      <span style="font-size: 11px; font-weight: bold; color: #475569; text-transform: uppercase;">YETKİLİ EMLAK OFİSİ</span>
      <div style="font-size: 12px; font-weight: 900; color: #0f172a;">${v.storeName}</div>
      <div style="font-size: 9px; color: #64748b;">Kurumsal Onay • Tarih: ${v.contractDate}</div>
    </div>

    <div style="text-align: center; border: 1px solid #cbd5e1; padding: 15px; border-radius: 12px; background-color: #f8fafc; min-height: 140px; display: flex; flex-direction: column; justify-content: space-between;">
      <span style="font-size: 11px; font-weight: bold; color: #475569; text-transform: uppercase;">DIŞ PAYDAŞ (HAK SAHİBİ)</span>
      ${renderSignatureOrStamp(partner, v.isSigned, v.signatureImage)}
      <div style="font-size: 9px; color: #64748b;">Mobil / Tokenized Dijital İmza • ${v.contractDate}</div>
    </div>
  </div>
</div>
`;
      const markdown = `
# DIŞ PAYDAŞ GELİR PAYLAŞIM PROTOKOLÜ
**Yetkili Ofis:** ${v.storeName}
**Dış Paydaş:** ${partner} (${partnerRole})
**Mülk:** ${v.propertyTitle}
**Komisyon Payı:** ${commRate} (${payout})
**Tarih:** ${v.contractDate}
${renderCustomClausesMarkdown(v.customClauses)}`;
      return { html, markdown };
    }
  },
  {
    id: "offer_letter",
    titleTr: "Fiyat Teklif Mektubu",
    titleEn: "Property Purchase Offer Letter",
    descriptionTr: "Potansiyel alıcının mülk sahibine sunduğu resmi satın alma fiyat teklif mektubu.",
    descriptionEn: "Official purchase price offer letter from prospective buyer to property owner.",
    getTemplate: (v: ContractPlaceholderValues) => {
      const ownerName = (v.ownerName || "Mülk Sahibi").trim();
      const buyerName = (v.signingName || v.clientName || "Potansiyel Alıcı").trim();
      const currentDate = (v.contractDate || new Date().toLocaleDateString("tr-TR")).trim();
      const viewingDate = (v.viewingDate || currentDate).trim();
      const propDetails = (v.offerPropertyDetails || v.propertyAddress || v.propertyLocation || v.propertyTitle || "KKTC").trim();
      const natureInf = getPropertyNatureInflections(v.offerPropertyNature || v.propertyTitle);
      const agentCompany = (
        v.agentAndCompany ||
        `${v.storeName || "Seçkin Emlak"}`
      ).trim();
      const formattedOffer = formatOfferPriceWithWords(v.offerPrice || v.propertyPrice || "");
      const validityPeriod = (v.offerValidityPeriod || "7 (yedi) gün").trim();
      const freeNotes = (v.offerFreeNotes || "").trim();

      const html = `
        <div style="font-family: 'Times New Roman', Georgia, serif; color: #0f172a; line-height: 1.75; max-width: 780px; margin: 0 auto; padding: 28px 32px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 16px;">
            <h1 style="font-size: 22px; font-weight: bold; letter-spacing: 0.08em; margin: 0; color: #0f172a; text-decoration: underline;">TEKLİF MEKTUBU</h1>
          </div>

          <div style="text-align: right; font-size: 14px; font-weight: bold; color: #1e293b; margin-bottom: 24px;">
            ${currentDate}
          </div>

          <div style="font-size: 15px; font-weight: bold; color: #0f172a; margin-bottom: 20px; padding-left: 28px;">
            Sn. ${ownerName}
          </div>

          <p style="font-size: 15px; text-align: justify; margin-bottom: 18px; color: #0f172a;">
            <strong>${propDetails}</strong> bulunan <strong>${natureInf.accusative}</strong> <strong>${viewingDate}</strong> tarihinde <strong>${agentCompany}</strong> aracılığıyla görüp incelemiş bulunmaktayız. Bu <strong>${natureInf.instrumental}</strong> ciddi olarak ilgileniyoruz.
          </p>

          <p style="font-size: 15px; text-align: justify; text-indent: 28px; margin-bottom: 18px; color: #0f172a;">
            Söz konusu gayrimenkulü beğendik ve satın almayı arzu ediyoruz. Yukarıda yazılı olan gayrimenkulünüzü satın almak için <strong style="color: #1e1b4b; background: #fef3c7; padding: 2px 6px; border-radius: 4px;">${formattedOffer}</strong> öneriyoruz.
          </p>

          <p style="font-size: 15px; text-align: justify; margin-bottom: 28px; color: #0f172a;">
            Bu teklif ${freeNotes ? `<strong>${freeNotes}</strong> koşuluyla ve ` : ""}<strong>${validityPeriod}</strong> süre ile geçerlidir.
          </p>

          ${renderCustomClausesHtml(v.customClauses)}

          <div style="margin-top: 36px; padding-top: 18px; border-top: 1px dashed #cbd5e1;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px;">
              <div style="font-size: 14px; font-weight: bold; color: #0f172a; min-width: 220px;">
                <div>Mülk Sahibi (Kabul / Onay)</div>
                <div style="font-size: 14px; font-weight: bold; color: #0f172a; margin-top: 4px;">${ownerName}</div>
                ${renderSignatureOrStamp(
                  v.sellerSigningName || ownerName,
                  v.sellerSigned,
                  v.sellerSignatureImage,
                  v.isSigned ? "Mülk Sahibi Onayı Bekleniyor" : "Önce Teklif Sahibi İmzalar"
                )}
              </div>
              <div style="text-align: right; min-width: 220px;">
                <div style="font-size: 14px; font-weight: bold; color: #0f172a;">Teklif Sahibi (Alıcı)</div>
                <div style="font-size: 15px; font-weight: bold; color: #0f172a; margin-bottom: 6px; margin-top: 4px;">${buyerName}</div>
                ${renderSignatureOrStamp(buyerName, v.isSigned, v.signatureImage, "1. Öncelik: Alıcı İmzası Bekleniyor")}
                <div style="font-size: 13px; font-weight: bold; color: #334155; margin-top: 10px;">${currentDate}</div>
              </div>
            </div>
          </div>

          <div style="margin-top: 28px; padding: 10px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-family: sans-serif; font-size: 11px; color: #475569; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <span><strong>Aracı Kurum / Danışman:</strong> ${agentCompany}</span>
            ${v.clientPhone ? `<span><strong>Teklif Sahibi İletişim:</strong> ${v.clientPhone}</span>` : ""}
          </div>
        </div>
      `;

      const markdown = `# TEKLİF MEKTUBU
**Tarih:** ${currentDate}

**Sn. ${ownerName}**

**${propDetails}** bulunan **${natureInf.accusative}** **${viewingDate}** tarihinde **${agentCompany}** aracılığıyla görüp incelemiş bulunmaktayız. Bu **${natureInf.instrumental}** ciddi olarak ilgileniyoruz.

Söz konusu gayrimenkulü beğendik ve satın almayı arzu ediyoruz. Yukarıda yazılı olan gayrimenkulünüzü satın almak için **${formattedOffer}** öneriyoruz.

Bu teklif ${freeNotes ? `**${freeNotes}** koşuluyla ve ` : ""}**${validityPeriod}** süre ile geçerlidir.
${renderCustomClausesMarkdown(v.customClauses)}
---
**Teklif Sahipleri:** ${buyerName}
**İmza Durumu:** ${v.isSigned ? "DİJİTAL ONAYLI İMZALANDI" : "- İmza -"}
**Tarih:** ${currentDate}
`;

      return { html, markdown };
    }
  },
  {
    id: "consultant_partnership",
    titleTr: "Danışman İş Ortaklığı Sözleşmesi",
    titleEn: "Real Estate Consultant Partnership Agreement",
    descriptionTr: "İşletmeye katılan gayrimenkul danışmanı ile ofis arasındaki çalışma ve komisyon paylaşım sözleşmesi.",
    descriptionEn: "Partnership, exclusivity, and commission split agreement between the agency and real estate consultant.",
    getTemplate: (v: ContractPlaceholderValues) => {
      const storeTitle = (v.storeName && !v.storeName.toLowerCase().includes("lookprice") ? v.storeName : "Rodel Investment").trim();
      const authName = (v.authorizedPersonName || v.ownerName || "EMRAH CEYHAN").trim();
      const authId = (v.authorizedPersonIdentity || "1170237140").trim();
      const authIdType = (v.authorizedPersonIdType || "KKTC Kimlik").trim();

      const consultantName = (v.signingName || v.clientName || "Gayrimenkul Danışmanı").trim();
      const consultantId = (v.clientIdentity || "Belirtilmedi").trim();
      const consultantIdType = (v.consultantIdType || "Kimlik / Pasaport").trim();
      const currentDate = (v.contractDate || new Date().toLocaleDateString("tr-TR")).trim();

      const noticeDays = (v.noticePeriodDays || "30").toString().replace(/[^\d]/g, "") || "30";
      const offSplit = (v.officeSplitRate || "50").toString().replace(/[^\d]/g, "") || "50";
      const consSplit = (v.consultantSplitRate || "50").toString().replace(/[^\d]/g, "") || "50";
      const isDirectEqual = offSplit === "50" && consSplit === "50";

      const rawExtSplit = (v.externalOfficeSplitRate || "50 - 50").trim();
      const extMatches = rawExtSplit.match(/\d+/g);
      const extOff1 = extMatches && extMatches[0] ? extMatches[0] : "50";
      const extOff2 = extMatches && extMatches[1] ? extMatches[1] : "50";

      const extIntOff = (v.externalInternalOfficeRate || offSplit || "50").toString().replace(/[^\d]/g, "") || "50";
      const extIntCons = (v.externalInternalConsultantRate || consSplit || "50").toString().replace(/[^\d]/g, "") || "50";
      const isExtIntEqual = extIntOff === "50" && extIntCons === "50";

      const customLines = parseCustomClauseLines(v.customClauses);
      const clauseFormula = customLines.length > 0 ? `4+4+5+${customLines.length}` : "4+4+5";

      const html = `
        <div style="font-family: 'Times New Roman', Georgia, serif; color: #0f172a; line-height: 1.65; max-width: 790px; margin: 0 auto; padding: 28px 34px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 10px;">
            <h1 style="font-size: 20px; font-weight: bold; letter-spacing: 0.04em; margin: 0; color: #0f172a; text-transform: uppercase;">EMLAK DANIŞMAN İŞ ORTAKLIĞI SÖZLEŞMESİ</h1>
          </div>

          <div style="text-align: right; font-size: 13.5px; font-weight: bold; color: #0f172a; margin-bottom: 18px;">
            TARİH: ${currentDate}
          </div>

          <p style="font-size: 14px; text-align: justify; text-indent: 28px; margin: 0 0 8px 0; color: #0f172a;">
            Bir tarafta <strong>${storeTitle}</strong> firması sahibi <strong>${authId}</strong> ${authIdType} hamili <strong>${authName}</strong> bundan böyle <strong>‘’Yetkili’’</strong> olarak anılacaktır.
          </p>

          <p style="font-size: 14px; text-align: justify; text-indent: 28px; margin: 0 0 18px 0; color: #0f172a;">
            Bir tarafta <strong>${consultantId}</strong> ${consultantIdType} hamili <strong>${consultantName}</strong> bundan böyle <strong>‘’Danışman’’</strong> olarak anılacaktır.
          </p>

          <div style="margin-bottom: 14px;">
            <div style="font-size: 14.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">Şartlar:</div>
            <ol style="font-size: 13.5px; color: #0f172a; margin: 0; padding-left: 22px; text-align: justify;">
              <li style="margin-bottom: 4px;">Danışman; başka bir emlak ofisi, emlakçı, danışman veya broker ile çalışmayacaktır.</li>
              <li style="margin-bottom: 4px;">Danışman; hiçbir Emlak (Gayrimenkul) alım – satım – kiralama işini yetkilinin haberi, izni ve bilgisi olmadan yapmayacaktır.</li>
              <li style="margin-bottom: 4px;">Danışman iş ortaklığından vazgeçmeden, en az <strong>${noticeDays}</strong> gün önceden yetkiliye bildirir.</li>
              <li style="margin-bottom: 4px;">Danışman iş ortaklığından vazgeçerken tüm portföy ofise kalıp yarım kalan işler tamamlanıp komisyon bedeli anlaşılan oranlarda paylaşıldıktan sonra iş ortaklığından ancak öyle vazgeçebilir.</li>
            </ol>
          </div>

          <div style="margin-bottom: 14px;">
            <div style="font-size: 14.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">Emlak komisyon paylaşım oranları:</div>
            <ol style="font-size: 13.5px; color: #0f172a; margin: 0; padding-left: 22px; text-align: justify;">
              <li style="margin-bottom: 4px;">Danışman sadece kendi yapmış olduğu işlerden komisyon alacaktır.</li>
              <li style="margin-bottom: 4px;">Satılan veya kiralanan gayrimenkul’den alınan komisyon üzerinden <strong>%${offSplit}</strong> Yetkili ve <strong>%${consSplit}</strong> danışman ${isDirectEqual ? "eşit olarak" : "oranında"} paylaşılacaktır.</li>
              <li style="margin-bottom: 4px;">Ofis içinde başka bir danışmanla beraber iş yapıldıysa alınan komisyon bedeli danışmanlar ve yetkili arasında eşit olarak paylaşılacaktır.</li>
              <li style="margin-bottom: 4px;">Başka bir emlak ofisiyle ortak iş yapıldıysa alınan komisyon bedeli ofisler arası <strong>%${extOff1} - %${extOff2}</strong> paylaşılıp ofise kalan komisyon bedelinin <strong>%${extIntOff} - %${extIntCons}</strong> ${isExtIntEqual ? "eşit olarak" : "oranında"} yetkili ve danışman arasında paylaşılacaktır.</li>
            </ol>
          </div>

          <div style="margin-bottom: 14px;">
            <div style="font-size: 14.5px; font-weight: bold; color: #0f172a; text-decoration: underline; margin-bottom: 6px;">İş kuralları:</div>
            <ol style="font-size: 13.5px; color: #0f172a; margin: 0; padding-left: 22px; text-align: justify;">
              <li style="margin-bottom: 4px;">Danışman kesinlikle ofise bağlı kalacaktır.</li>
              <li style="margin-bottom: 4px;">Danışman ofisi ve yetkiliyi zor durumda bırakacak işlere kalkışmayacaktır.</li>
              <li style="margin-bottom: 4px;">Danışman, Yetkiliye ve Müşteriye kesinlikle yalan, sahtekarlık, dolandırıcılık ve yanıltma içinde bulunmayıp iş ahlakına uygun ve dürüst şekilde çalışacaktır.</li>
              <li style="margin-bottom: 4px;">Danışman ofis içerisinde ve ofis dışında ofis kurallarına uygun hareket edecektir.</li>
              <li style="margin-bottom: 4px;">Tüm portföy <strong>${storeTitle}</strong> ofisine aittir. Danışman bu portföyü ve bilgilerini 3. Şahıs, Şirket, Kurum ve başka emlak ofisleriyle paylaşmayacağını kabul ve taahhüt eder.</li>
            </ol>
          </div>

          ${renderCustomClausesHtml(v.customClauses)}

          <p style="font-size: 13.5px; text-align: justify; margin: 16px 0 26px 0; color: #0f172a;">
            İşbu sözleşme sırasında anlaşmazlık vuku bulursa KKTC Mahkemeleri yetkilidir. Sözleşme 2 adet olarak düzenlenmiş olup <strong>${clauseFormula}</strong> maddelik bu sözleşmenin bir nüshası yetkiliye bir nüshası danışmana verilmiş ve yürürlüğe girmiştir.
          </p>

          <div style="margin-top: 28px; padding-top: 16px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; align-items: flex-start; gap: 24px;">
            <div style="flex: 1; text-align: left; font-size: 14px; color: #0f172a;">
              <div style="font-weight: bold; margin-bottom: 6px;">Yetkili</div>
              <div style="font-weight: bold;">${storeTitle}</div>
              <div style="font-weight: bold; margin-bottom: 18px;">${authName}</div>
              <div style="font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; display: inline-block; padding-top: 4px; min-width: 160px;">Kaşe & İmza</div>
            </div>

            <div style="flex: 1; text-align: right; font-size: 14px; color: #0f172a;">
              <div style="font-weight: bold; margin-bottom: 6px;">Danışman</div>
              <div style="font-weight: bold; margin-bottom: 8px;">${consultantName}</div>
              <div style="display: flex; justify-content: flex-end;">
                ${renderSignatureOrStamp(consultantName, v.isSigned, v.signatureImage)}
              </div>
            </div>
          </div>
        </div>
      `;

      const markdown = `# EMLAK DANIŞMAN İŞ ORTAKLIĞI SÖZLEŞMESİ
**TARİH:** ${currentDate}

Bir tarafta **${storeTitle}** firması sahibi **${authId}** ${authIdType} hamili **${authName}** bundan böyle **‘’Yetkili’’** olarak anılacaktır.
Bir tarafta **${consultantId}** ${consultantIdType} hamili **${consultantName}** bundan böyle **‘’Danışman’’** olarak anılacaktır.

## Şartlar:
1. Danışman; başka bir emlak ofisi, emlakçı, danışman veya broker ile çalışmayacaktır.
2. Danışman; hiçbir Emlak (Gayrimenkul) alım – satım – kiralama işini yetkilinin haberi, izni ve bilgisi olmadan yapmayacaktır.
3. Danışman iş ortaklığından vazgeçmeden, en az ${noticeDays} gün önceden yetkiliye bildirir.
4. Danışman iş ortaklığından vazgeçerken tüm portföy ofise kalıp yarım kalan işler tamamlanıp komisyon bedeli anlaşılan oranlarda paylaşıldıktan sonra iş ortaklığından ancak öyle vazgeçebilir.

## Emlak komisyon paylaşım oranları:
1. Danışman sadece kendi yapmış olduğu işlerden komisyon alacaktır.
2. Satılan veya kiralanan gayrimenkul’den alınan komisyon üzerinden %${offSplit} Yetkili ve %${consSplit} danışman ${isDirectEqual ? "eşit olarak" : "oranında"} paylaşılacaktır.
3. Ofis içinde başka bir danışmanla beraber iş yapıldıysa alınan komisyon bedeli danışmanlar ve yetkili arasında eşit olarak paylaşılacaktır.
4. Başka bir emlak ofisiyle ortak iş yapıldıysa alınan komisyon bedeli ofisler arası %${extOff1} - %${extOff2} paylaşılıp ofise kalan komisyon bedelinin %${extIntOff} - %${extIntCons} ${isExtIntEqual ? "eşit olarak" : "oranında"} yetkili ve danışman arasında paylaşılacaktır.

## İş kuralları:
1. Danışman kesinlikle ofise bağlı kalacaktır.
2. Danışman ofisi ve yetkiliyi zor durumda bırakacak işlere kalkışmayacaktır.
3. Danışman, Yetkiliye ve Müşteriye kesinlikle yalan, sahtekarlık, dolandırıcılık ve yanıltma içinde bulunmayıp iş ahlakına uygun ve dürüst şekilde çalışacaktır.
4. Danışman ofis içerisinde ve ofis dışında ofis kurallarına uygun hareket edecektir.
5. Tüm portföy ${storeTitle} ofisine aittir. Danışman bu portföyü ve bilgilerini 3. Şahıs, Şirket, Kurum ve başka emlak ofisleriyle paylaşmayacağını kabul ve taahhüt eder.
${renderCustomClausesMarkdown(v.customClauses)}
İşbu sözleşme sırasında anlaşmazlık vuku bulursa KKTC Mahkemeleri yetkilidir. Sözleşme 2 adet olarak düzenlenmiş olup ${clauseFormula} maddelik bu sözleşmenin bir nüshası yetkiliye bir nüshası danışmana verilmiş ve yürürlüğe girmiştir.

**Yetkili:** ${storeTitle} - ${authName}
**Danışman:** ${consultantName}
`;

      return { html, markdown };
    }
  },
];
