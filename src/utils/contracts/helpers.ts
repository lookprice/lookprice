export function parseCustomClauseLines(customClauses?: string): string[] {
  if (!customClauses || !customClauses.trim()) return [];
  return customClauses
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(\d+[\.\-\)]\s*|[\-\•\*]\s*)/, "").trim())
    .filter(Boolean);
}

export function renderCustomClausesHtml(customClauses?: string): string {
  const lines = parseCustomClauseLines(customClauses);
  if (lines.length === 0) return "";
  const listItems = lines
    .map((line) => `<li style="margin-bottom: 4px;">${line}</li>`)
    .join("");
  return `
  <div style="margin: 20px 0; padding: 14px 16px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #334155; border-radius: 6px; page-break-inside: avoid;">
    <h4 style="font-size: 12px; font-weight: 900; color: #0f172a; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 0.04em;">ÖZEL ŞARTLAR / EK MADDELER</h4>
    <ol style="font-size: 12px; color: #1e293b; margin: 0; padding-left: 18px; text-align: justify; line-height: 1.6;">
      ${listItems}
    </ol>
  </div>
  `;
}

export function renderCustomClausesMarkdown(customClauses?: string): string {
  const lines = parseCustomClauseLines(customClauses);
  if (lines.length === 0) return "";
  return `\n## ÖZEL ŞARTLAR / EK MADDELER\n${lines.map((l, i) => `${i + 1}. ${l}`).join("\n")}\n`;
}

export function renderSignatureOrStamp(
  clientName: string,
  isSigned?: boolean,
  signatureImage?: string,
  waitingLabel?: string
): string {
  const cleanName = (clientName || "Müşteri / Alıcı").trim();
  if (isSigned) {
    if (signatureImage) {
      return `
        <div style="text-align: center; margin: 10px auto; max-width: 220px; font-family: sans-serif;">
          <div style="border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff; padding: 5px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); display: inline-block;">
            <img src="${signatureImage}" alt="Signature" style="max-width: 100%; max-height: 55px; display: block; margin: 0 auto; min-height: 40px;" />
          </div>
          <div style="font-size: 8px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.1em; color: #166534; margin-top: 5px;">
            ✔ DİJİTAL ONAYLI İMZA
          </div>
          <div style="font-size: 10px; font-weight: bold; color: #1e293b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 2px;">
            ${cleanName.toUpperCase()}
          </div>
        </div>
      `;
    }
    return `
      <div style="border: 2px dashed #10b981; padding: 10px; border-radius: 8px; background-color: #f0fdf4; color: #15803d; text-align: center; margin: 10px auto; max-width: 220px; font-family: sans-serif;">
        <div style="font-size: 8px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.1em; color: #166534; border-bottom: 1px solid #bbf7d0; padding-bottom: 3px; margin-bottom: 5px;">
          ✔ DİJİTAL ONAY MÜHRÜ
        </div>
        <div style="font-size: 12px; font-weight: bold; font-family: monospace; color: #14532d; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
          ${cleanName.toUpperCase()}
        </div>
        <div style="font-size: 7px; color: #166534; margin-top: 2px; font-weight: bold;">
          KİMLİK VE IP ONAYLI
        </div>
        <div style="font-size: 7px; color: #15803d; font-style: italic; margin-top: 2px;">
          OFİSTE SEKTÖREL ONAY
        </div>
      </div>
    `;
  }
  return `
    <div style="border: 1.5px dashed #cbd5e1; padding: 14px 10px; border-radius: 8px; background-color: #f8fafc; color: #94a3b8; text-align: center; margin: 10px auto; max-width: 220px; font-family: sans-serif;">
      <div style="font-size: 12px; font-weight: bold; font-family: monospace; color: #64748b; opacity: 0.6; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
        ${cleanName.toUpperCase()}
      </div>
      <div style="font-size: 8px; color: #94a3b8; margin-top: 6px; font-style: italic;">
        ${waitingLabel || "İmza veya Mobil Onay Bekleniyor"}
      </div>
    </div>
  `;
}

export function getCurrencyMeta(rawCurr?: string): { codeLabel: string; wordLabel: string } {
  const c = (rawCurr || "TL").toUpperCase().trim();
  if (c === "GBP" || c === "STG" || c === "£") {
    return { codeLabel: "GBP", wordLabel: "İngiliz Sterlini" };
  }
  if (c === "EUR" || c === "€") {
    return { codeLabel: "EUR", wordLabel: "Euro" };
  }
  if (c === "USD" || c === "$") {
    return { codeLabel: "USD", wordLabel: "Amerikan Doları" };
  }
  return { codeLabel: "TL", wordLabel: "Türk Lirası" };
}

export function parseNumericAmount(val?: string | number | null): number {
  if (val === undefined || val === null || val === "") return 0;
  if (typeof val === "number") return isNaN(val) ? 0 : Math.max(0, Math.round(val));
  const str = String(val).trim();
  // Strip any parenthesized words e.g. "25.000 TL (YirmiBeşBinTürkLirası)" -> "25.000 TL"
  const beforeParen = str.split("(")[0].trim();
  const digits = beforeParen.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const parsed = parseInt(digits, 10);
  return isNaN(parsed) ? 0 : Math.max(0, parsed);
}

export function numberToTurkishWords(num: number): string {
  if (num === 0) return "Sıfır";
  const birler = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
  const onlar = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];
  const binler = ["", "Bin", "Milyon", "Milyar", "Trilyon"];

  let words = "";
  let temp = Math.floor(num);
  let step = 0;

  while (temp > 0) {
    const sub = temp % 1000;
    if (sub > 0) {
      let subWords = "";
      const yuzlerDigit = Math.floor(sub / 100);
      const onlarDigit = Math.floor((sub % 100) / 10);
      const birlerDigit = sub % 10;

      if (yuzlerDigit > 0) {
        if (yuzlerDigit === 1) {
          subWords += "Yüz ";
        } else {
          subWords += birler[yuzlerDigit] + " Yüz ";
        }
      }
      if (onlarDigit > 0) {
        subWords += onlar[onlarDigit] + " ";
      }
      if (birlerDigit > 0) {
        if (step === 1 && sub === 1) {
          // just "Bin", not "Bir Bin"
        } else {
          subWords += birler[birlerDigit] + " ";
        }
      }
      
      subWords += binler[step] + " ";
      words = subWords + words;
    }
    temp = Math.floor(temp / 1000);
    step++;
  }

  return words.trim().replace(/\s+/g, " ");
}

export function resolvePropertyRegionLabel(prop: any): string {
  if (!prop) return "KKTC";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const rawRegion = (prop.kktc_region || sec.kktc_region || "").toString().trim();
  const rawSubRegion = (prop.kktc_sub_region || sec.kktc_sub_region || "").toString().trim();
  const rawLocation = (prop.location || sec.location || "").toString().trim();
  const rawAddress = (prop.address || sec.address || "").toString().trim();
  const rawTitle = (prop.title || "").toString().trim();

  const norm = (s: string) =>
    s
      .toLocaleLowerCase("tr-TR")
      .replace(/ı/g, "i")
      .replace(/ş/g, "s")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c");

  const combinedText = norm(`${rawTitle} ${rawAddress} ${rawSubRegion} ${rawLocation}`);

  let inferredRegion = "";
  if (
    combinedText.includes("lefkosa") ||
    combinedText.includes("kaymakli") ||
    combinedText.includes("gonyeli") ||
    combinedText.includes("ortakoy") ||
    combinedText.includes("dereboyu") ||
    combinedText.includes("yenikent") ||
    combinedText.includes("hamitkoy") ||
    combinedText.includes("kizilbas") ||
    combinedText.includes("taskinkoy") ||
    combinedText.includes("metehan") ||
    combinedText.includes("alaykoy") ||
    combinedText.includes("haspolat")
  ) {
    inferredRegion = "Lefkoşa";
  } else if (
    combinedText.includes("gazimagusa") ||
    combinedText.includes("magusa") ||
    combinedText.includes("sakarya") ||
    combinedText.includes("yenibogazici") ||
    combinedText.includes("tatlisu")
  ) {
    inferredRegion = "Gazimağusa";
  } else if (
    combinedText.includes("iskele") ||
    combinedText.includes("long beach") ||
    combinedText.includes("bafra") ||
    combinedText.includes("bogaz")
  ) {
    inferredRegion = "İskele";
  } else if (combinedText.includes("guzelyurt")) {
    inferredRegion = "Güzelyurt";
  } else if (
    combinedText.includes("lefke") ||
    combinedText.includes("gemikonagi") ||
    combinedText.includes("yedidalga")
  ) {
    inferredRegion = "Lefke";
  } else if (
    combinedText.includes("girne") ||
    combinedText.includes("alsancak") ||
    combinedText.includes("lapta") ||
    combinedText.includes("catalkoy") ||
    combinedText.includes("ozankoy") ||
    combinedText.includes("bellapais") ||
    combinedText.includes("karaoglanoglu") ||
    combinedText.includes("edremit") ||
    combinedText.includes("zeytinlik") ||
    combinedText.includes("karsiyaka") ||
    combinedText.includes("esentepe") ||
    combinedText.includes("bahceli")
  ) {
    inferredRegion = "Girne";
  }

  let finalRegion = rawRegion;
  if (inferredRegion && (!finalRegion || (norm(finalRegion) === "girne" && inferredRegion !== "Girne"))) {
    finalRegion = inferredRegion;
  }

  if (finalRegion && rawSubRegion) {
    return `${finalRegion} / ${rawSubRegion}`;
  }
  if (finalRegion) {
    return finalRegion;
  }
  if (rawLocation) {
    return rawLocation;
  }
  return "KKTC";
}

export function formatDepositWithWords(depositStr: string, defaultCurrency?: string): string {
  if (!depositStr) return "1 Aylık Kira Bedeli";
  const trimmed = depositStr.trim();
  if (trimmed.includes("(") && trimmed.includes(")")) {
    return trimmed;
  }
  const upperStr = trimmed.toLocaleUpperCase("tr-TR");
  if (
    upperStr.includes("AYLIK") ||
    upperStr.includes("KİRA") ||
    upperStr.includes("KIRA") ||
    upperStr.includes("MAAŞ") ||
    upperStr.includes("BEDEL")
  ) {
    return trimmed;
  }
  const cleanStr = trimmed.replace(/\./g, "").replace(/,/g, "");
  const match = cleanStr.match(/\d+/);
  if (match) {
    const num = parseInt(match[0], 10);
    if (!isNaN(num) && num > 0) {
      const words = numberToTurkishWords(num);
      let currency = "Sterlin";
      const fallbackCurr = (defaultCurrency || "").toUpperCase();
      if (upperStr.includes("GBP") || upperStr.includes("£") || upperStr.includes("STERLİN") || upperStr.includes("STERLIN")) {
        currency = "Sterlin";
      } else if (upperStr.includes("EUR") || upperStr.includes("€") || upperStr.includes("AVRO")) {
        currency = "Euro";
      } else if (upperStr.includes("USD") || upperStr.includes("$") || upperStr.includes("DOLAR")) {
        currency = "Dolar";
      } else if (
        upperStr.includes("TRY") ||
        upperStr.includes("TL") ||
        upperStr.includes("₺") ||
        upperStr.includes("TÜRK LİRASI") ||
        upperStr.includes("TURK LIRASI")
      ) {
        currency = "Türk Lirası";
      } else if (fallbackCurr === "TRY" || fallbackCurr === "TL") {
        currency = "Türk Lirası";
      } else if (fallbackCurr === "EUR") {
        currency = "Euro";
      } else if (fallbackCurr === "USD") {
        currency = "Dolar";
      }
      return `${trimmed} (${words} ${currency})`;
    }
  }
   return trimmed;
}

export function getPropertyNatureInflections(natureRaw?: string): {
  label: string;
  accusative: string;
  instrumental: string;
} {
  const s = (natureRaw || "").toLocaleLowerCase("tr-TR");
  if (s.includes("arsa") || s.includes("tarla") || s.includes("arazi") || s.includes("parsel")) {
    return { label: "Arsa", accusative: "arsanızı", instrumental: "arsanızla" };
  }
  if (s.includes("villa")) {
    return { label: "Villa", accusative: "villanızı", instrumental: "villanızla" };
  }
  if (s.includes("müstakil") || s.includes("mustakil") || s.includes("ev")) {
    return { label: "Müstakil Ev", accusative: "müstakil evinizi", instrumental: "müstakil evinizle" };
  }
  if (s.includes("daire") || s.includes("apartman") || s.includes("penthouse") || s.includes("stüdyo") || s.includes("studyo") || s.includes("rezidans")) {
    return { label: "Daire", accusative: "dairenizi", instrumental: "dairenizle" };
  }
  if (s.includes("dükkan") || s.includes("dukkan") || s.includes("ofis") || s.includes("mağaza") || s.includes("magaza") || s.includes("ticari") || s.includes("depo")) {
    return { label: "Ticari Gayrimenkul", accusative: "ticari gayrimenkulünüzü", instrumental: "ticari gayrimenkulünüzle" };
  }
  return { label: "Gayrimenkul", accusative: "gayrimenkulünüzü", instrumental: "gayrimenkulünüzle" };
}

export function detectDefaultPropertyNature(prop: any): string {
  if (!prop) return "Gayrimenkul";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};
  const combined = `${prop.type || ""} ${sec.type || ""} ${prop.sub_category || ""} ${prop.title || ""}`;
  return getPropertyNatureInflections(combined).label;
}

export function buildDefaultOfferPropertyDetails(prop: any): string {
  if (!prop) return "KKTC";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const regionLabel = resolvePropertyRegionLabel(prop);
  const mahalle = (prop.mahalle || sec.mahalle || "").toString().trim();
  const address = (prop.address || sec.address || "").toString().trim();
  const kocanType = (prop.kocan_type || sec.kocan_type || prop.kktc_title_type || sec.kktc_title_type || "").toString().trim();
  const pafta = (prop.pafta || sec.pafta || "").toString().trim();
  const ada = (prop.ada || sec.ada || "").toString().trim();
  const parsel = (prop.parsel || sec.parsel || prop.block_plot || sec.block_plot || "").toString().trim();
  const area = (prop.area || sec.area || prop.net_area || "").toString().trim();
  const rooms = (prop.rooms || sec.rooms || "").toString().trim();

  const parts: string[] = [];
  if (regionLabel) {
    parts.push(`KKTC, ${regionLabel.replace(/\s*\/\s*/g, ", ")}`);
  } else {
    parts.push("KKTC");
  }
  if (mahalle) parts.push(`${mahalle} mevkii'nde`);
  else if (address) parts.push(`${address} mevkiinde`);

  if (kocanType) parts.push(`Koçan Türü/No: ${kocanType}`);
  if (pafta) parts.push(`Pafta no: ${pafta}`);
  if (ada) parts.push(`Ada/Harita No: ${ada}`);
  if (parsel) parts.push(`Parsel no: ${parsel}'de`);

  const specs: string[] = [];
  if (area) specs.push(`${area} m²`);
  if (rooms && rooms !== "Belirtilmedi") specs.push(`${rooms}`);
  if (specs.length > 0) {
    parts.push(`${specs.join(" ")} olan`);
  } else {
    const feat = resolvePropertyFeatureHighlight(prop);
    if (feat) parts.push(`${feat} özelliklerindeki`);
  }

  return parts.join(", ");
}

export function formatOfferPriceWithWords(rawOffer: string | number, defaultCurrency?: string): string {
  if (rawOffer === undefined || rawOffer === null || rawOffer === "") return "Belirtilmedi";
  const str = String(rawOffer).trim();
  if (str.includes("(") && str.includes(")")) {
    return str;
  }
  const upper = str.toLocaleUpperCase("tr-TR");
  const digitsOnly = str.replace(/[^\d]/g, "");
  const num = parseInt(digitsOnly, 10);

  let currCode = (defaultCurrency || "GBP").toUpperCase();
  let currWords = "sterlin";
  let currDisplay = "GBP/STG";

  if (upper.includes("EUR") || upper.includes("€")) {
    currCode = "EUR";
    currDisplay = "EUR";
    currWords = "euro";
  } else if (upper.includes("USD") || upper.includes("$")) {
    currCode = "USD";
    currDisplay = "USD";
    currWords = "amerikan doları";
  } else if (upper.includes("TRY") || upper.includes("TL") || upper.includes("₺")) {
    currCode = "TRY";
    currDisplay = "TL";
    currWords = "türk lirası";
  } else if (upper.includes("GBP") || upper.includes("STG") || upper.includes("£")) {
    currCode = "GBP";
    currDisplay = "GBP/STG";
    currWords = "sterlin";
  } else {
    if (currCode === "EUR") {
      currDisplay = "EUR";
      currWords = "euro";
    } else if (currCode === "USD") {
      currDisplay = "USD";
      currWords = "amerikan doları";
    } else if (currCode === "TRY" || currCode === "TL") {
      currDisplay = "TL";
      currWords = "türk lirası";
    } else {
      currDisplay = "GBP/STG";
      currWords = "sterlin";
    }
  }

  if (!isNaN(num) && num > 0) {
    const formattedNum = num.toLocaleString("tr-TR");
    const wordsLower = numberToTurkishWords(num).toLocaleLowerCase("tr-TR");
    return `${formattedNum} ${currDisplay} (${wordsLower} ${currWords})`;
  }
  return str;
}

export function computeRemainingSaleAmount(rawTotal?: string | number, rawDeposit?: string | number): string {
  const tDigits = String(rawTotal || "").replace(/[^\d]/g, "");
  const dDigits = String(rawDeposit || "").replace(/[^\d]/g, "");
  const tNum = parseInt(tDigits, 10);
  const dNum = parseInt(dDigits, 10);
  if (isNaN(tNum) || tNum <= 0) return "";
  if (isNaN(dNum) || dNum <= 0) return tNum.toLocaleString("tr-TR");
  const rem = Math.max(0, tNum - dNum);
  return rem.toLocaleString("tr-TR");
}

export function formatSaleContractAmount(
  rawAmount?: string | number,
  defaultCurrency?: string,
  includeDashDot?: boolean
): string {
  if (rawAmount === undefined || rawAmount === null || rawAmount === "") return "Belirtilmedi";
  const str = String(rawAmount).trim();
  if (str.includes("(") && str.includes(")")) {
    return str;
  }
  const upper = str.toLocaleUpperCase("tr-TR");
  const digitsOnly = str.replace(/[^\d]/g, "");
  const num = parseInt(digitsOnly, 10);

  let currCode = (defaultCurrency || "GBP").toUpperCase();
  let currWordsCamel = "İngilizSterlini";

  if (upper.includes("EUR") || upper.includes("€")) {
    currCode = "EUR";
    currWordsCamel = "Euro";
  } else if (upper.includes("USD") || upper.includes("$")) {
    currCode = "USD";
    currWordsCamel = "AmerikanDoları";
  } else if (upper.includes("TRY") || upper.includes("TL") || upper.includes("₺")) {
    currCode = "TL";
    currWordsCamel = "TürkLirası";
  } else if (upper.includes("GBP") || upper.includes("STG") || upper.includes("£")) {
    currCode = "GBP";
    currWordsCamel = "İngilizSterlini";
  } else {
    if (currCode === "EUR") {
      currWordsCamel = "Euro";
    } else if (currCode === "USD") {
      currWordsCamel = "AmerikanDoları";
    } else if (currCode === "TRY" || currCode === "TL") {
      currCode = "TL";
      currWordsCamel = "TürkLirası";
    } else {
      currCode = "GBP";
      currWordsCamel = "İngilizSterlini";
    }
  }

  if (!isNaN(num) && num >= 0) {
    const formattedNum = num.toLocaleString("tr-TR");
    const wordsJoined = numberToTurkishWords(num).replace(/\s+/g, "");
    const sep = includeDashDot ? " .-" : " ";
    return `${formattedNum}${sep}${currCode} (${wordsJoined}${currWordsCamel})`;
  }
  return str;
}

export function buildDefaultSalePropertyDetails(prop: any): string {
  if (!prop) {
    return "Lefkoşa Küçük Kaymaklı’da C3006 koçan numaralı, XXI 30-E-1,E-2 Pafta / Haritalı C Ada/Blok 1623 Parsel numarada kain 3. Kat 2 nolu daire";
  }
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const regionLabel = resolvePropertyRegionLabel(prop).replace(/\s*\/\s*/g, " ");
  const mahalle = (prop.mahalle || sec.mahalle || "").toString().trim();
  const address = (prop.address || sec.address || "").toString().trim();
  const kocanNo = (prop.kocan_no || sec.kocan_no || prop.kocan_type || sec.kocan_type || prop.kktc_title_type || sec.kktc_title_type || "").toString().trim();
  const pafta = (prop.pafta || sec.pafta || "").toString().trim();
  const ada = (prop.ada || sec.ada || "").toString().trim();
  const parsel = (prop.parsel || sec.parsel || prop.block_plot || sec.block_plot || "").toString().trim();
  const floor = (prop.floor || sec.floor || prop.bulundugu_kat || sec.bulundugu_kat || "").toString().trim();
  const unitNo = (prop.apartment_no || sec.apartment_no || prop.daire_no || sec.daire_no || "").toString().trim();
  const title = (prop.title || "").toString().trim();

  const locPart = [regionLabel, mahalle || address].filter(Boolean).join(" ").trim() || "KKTC";
  const segments: string[] = [`${locPart}’da`];

  if (kocanNo) segments.push(`${kocanNo} koçan numaralı,`);
  if (pafta) segments.push(`${pafta} Pafta / Haritalı`);
  if (ada) segments.push(`${ada} Ada/Blok`);
  if (parsel) segments.push(`${parsel} Parsel numarada kain`);

  const unitParts: string[] = [];
  if (floor) unitParts.push(`${floor}. Kat`);
  if (unitNo) unitParts.push(`${unitNo} nolu`);
  const feat = resolvePropertyFeatureHighlight(prop).toLocaleLowerCase("tr-TR");
  if (unitParts.length > 0) {
    segments.push(`${unitParts.join(" ")} ${feat}`);
  } else {
    segments.push(feat);
  }

  return segments.join(" ").replace(/\s+/g, " ").trim();
}

export function resolvePropertyFeatureHighlight(prop: any): string {
  if (!prop) return "Gayrimenkul";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const subType = (
    prop.sub_type ||
    sec.sub_type ||
    prop.subType ||
    sec.subType ||
    prop.property_sub_type ||
    sec.property_sub_type ||
    prop.sub_category ||
    sec.sub_category ||
    ""
  ).toString().trim();

  const type = (prop.type || sec.type || prop.category || sec.category || "").toString().trim().toLowerCase();
  const rooms = (prop.rooms || sec.rooms || prop.room_count || sec.room_count || "").toString().trim();
  const rawTitle = (prop.title || "").toString().toLowerCase();

  const isTwinVilla =
    subType.toLowerCase().includes("ikiz") ||
    rawTitle.includes("ikiz villa") ||
    rawTitle.includes("ikiz");

  const isDetachedVilla =
    subType.toLowerCase().includes("müstakil villa") ||
    subType.toLowerCase().includes("mustakil villa") ||
    rawTitle.includes("müstakil villa") ||
    rawTitle.includes("mustakil villa");

  const isTriplexVilla =
    subType.toLowerCase().includes("triplex") ||
    subType.toLowerCase().includes("tripleks") ||
    rawTitle.includes("triplex") ||
    rawTitle.includes("tripleks");

  const isVilla =
    isTwinVilla ||
    isDetachedVilla ||
    isTriplexVilla ||
    subType.toLowerCase().includes("villa") ||
    rawTitle.includes("villa") ||
    type.includes("villa");

  const isPenthouse =
    subType.toLowerCase().includes("penthouse") ||
    rawTitle.includes("penthouse") ||
    rawTitle.includes("çatı dubleksi") ||
    rawTitle.includes("cati dubleks");

  const isStudio =
    rooms.toLowerCase().includes("stüdyo") ||
    rooms.toLowerCase().includes("studyo") ||
    rooms === "1+0" ||
    subType.toLowerCase().includes("stüdyo") ||
    subType.toLowerCase().includes("studyo") ||
    rawTitle.includes("stüdyo") ||
    rawTitle.includes("studyo") ||
    rawTitle.includes("1+0");

  const isApartment =
    subType.toLowerCase().includes("daire") ||
    subType.toLowerCase().includes("rezidans") ||
    subType.toLowerCase().includes("apartman") ||
    rawTitle.includes("daire") ||
    type === "residence" ||
    type === "konut";

  const isLand =
    type === "land" ||
    type === "arsa" ||
    subType.toLowerCase().includes("arsa") ||
    subType.toLowerCase().includes("tarla") ||
    subType.toLowerCase().includes("arazi") ||
    rawTitle.includes("arsa") ||
    rawTitle.includes("tarla");

  const isCommercial =
    type === "commercial" ||
    type === "ticari" ||
    subType.toLowerCase().includes("dükkan") ||
    subType.toLowerCase().includes("dukkan") ||
    subType.toLowerCase().includes("ofis") ||
    subType.toLowerCase().includes("iş yeri") ||
    subType.toLowerCase().includes("is yeri") ||
    subType.toLowerCase().includes("bina") ||
    subType.toLowerCase().includes("depo") ||
    rawTitle.includes("dükkan") ||
    rawTitle.includes("dukkan") ||
    rawTitle.includes("ofis") ||
    rawTitle.includes("işyeri") ||
    rawTitle.includes("isyeri");

  const cleanRooms = rooms && rooms !== "Belirtilmedi" && rooms !== "0" ? rooms : "";

  if (isLand) {
    if (subType && (subType.toLowerCase().includes("arsa") || subType.toLowerCase().includes("tarla"))) {
      return subType;
    }
    return "Arsa";
  }

  if (isTwinVilla) {
    return cleanRooms ? `${cleanRooms} İkiz Villa` : "İkiz Villa";
  }

  if (isDetachedVilla) {
    return cleanRooms ? `${cleanRooms} Müstakil Villa` : "Müstakil Villa";
  }

  if (isTriplexVilla) {
    return cleanRooms ? `${cleanRooms} Triplex Villa` : "Triplex Villa";
  }

  if (isVilla) {
    return cleanRooms ? `${cleanRooms} Villa` : "Villa";
  }

  if (isPenthouse) {
    return cleanRooms ? `${cleanRooms} Penthouse Daire` : "Penthouse Daire";
  }

  if (isStudio) {
    return "Stüdyo Daire";
  }

  if (isCommercial) {
    if (subType && subType !== "Ticari") return subType;
    if (rawTitle.includes("dükkan") || rawTitle.includes("dukkan")) return "Dükkan";
    if (rawTitle.includes("ofis")) return "Ofis";
    if (rawTitle.includes("depo")) return "Depo";
    return "Ticari İşyeri";
  }

  if (isApartment || cleanRooms) {
    return cleanRooms ? `${cleanRooms} Daire` : "Daire";
  }

  if (subType) {
    return subType;
  }

  return detectDefaultPropertyNature(prop) || "Gayrimenkul";
}

export function resolveOfficialPropertyTitle(prop: any): string {
  if (!prop) return "";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const refTag = prop.reference_no
    ? `[Ref: ${prop.reference_no}]`
    : prop.id
    ? `[Ref: LP-${prop.id}]`
    : "";

  const feature = resolvePropertyFeatureHighlight(prop);
  const region = resolvePropertyRegionLabel(prop);
  const mahalle = (prop.mahalle || sec.mahalle || "").toString().trim();
  const address = (prop.address || sec.address || "").toString().trim();
  const ada = (prop.ada || sec.ada || "").toString().trim();
  const parsel = (prop.parsel || sec.parsel || prop.block_plot || sec.block_plot || "").toString().trim();
  const pafta = (prop.pafta || sec.pafta || "").toString().trim();
  const kocanNo = (prop.kocan_no || sec.kocan_no || prop.kocan_type || sec.kocan_type || "").toString().trim();

  const parts: string[] = [];
  if (refTag) parts.push(refTag);

  const locParts: string[] = [];
  if (region) locParts.push(region);
  if (mahalle && !region.toLowerCase().includes(mahalle.toLowerCase())) locParts.push(mahalle);
  else if (address && !region.toLowerCase().includes(address.toLowerCase())) locParts.push(address);
  if (locParts.length > 0) parts.push(locParts.join(", "));

  const cadastreParts: string[] = [];
  if (ada) cadastreParts.push(`Ada: ${ada}`);
  if (parsel) cadastreParts.push(`Parsel: ${parsel}`);
  if (pafta) cadastreParts.push(`Pafta: ${pafta}`);
  if (kocanNo && !ada && !parsel) cadastreParts.push(`Koçan: ${kocanNo}`);
  if (cadastreParts.length > 0) parts.push(cadastreParts.join(", "));

  if (feature) parts.push(feature);

  return parts.join(" - ").replace(/\s+/g, " ").trim();
}

export function buildDefaultRentalPropertyMeta(prop: any): {
  rentalPropertyDef: string;
  rentalUsagePurpose: string;
  rentalAddress: string;
  rentalDistrict: string;
  rentalTownVillage: string;
  kocanNo: string;
  paftaNo: string;
  adaNo: string;
  parselNo: string;
} {
  if (!prop) {
    return {
      rentalPropertyDef: "3+1 Daire",
      rentalUsagePurpose: "Aile Yaşam Alanı",
      rentalAddress: "",
      rentalDistrict: "Girne",
      rentalTownVillage: "",
      kocanNo: "",
      paftaNo: "",
      adaNo: "",
      parselNo: ""
    };
  }
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const nature = detectDefaultPropertyNature(prop);
  const rentalPropertyDef = resolvePropertyFeatureHighlight(prop) || "3+1 Daire";

  const isCommercial =
    prop.type === "commercial" ||
    sec.type === "commercial" ||
    nature.toLocaleLowerCase("tr-TR").includes("ticari");
  const rentalUsagePurpose = isCommercial ? "Ticari İşyeri" : "Aile Yaşam Alanı";

  const regionFull = resolvePropertyRegionLabel(prop);
  const regionParts = regionFull.split("/").map((s) => s.trim());
  const rentalDistrict = (prop.kktc_region || sec.kktc_region || regionParts[0] || "Girne").toString().trim();
  const rentalTownVillage = (
    prop.kktc_sub_region ||
    sec.kktc_sub_region ||
    prop.mahalle ||
    sec.mahalle ||
    regionParts[1] ||
    ""
  )
    .toString()
    .trim();

  const rentalAddress = (
    prop.address ||
    sec.address ||
    [rentalTownVillage, rentalDistrict].filter(Boolean).join(" / ")
  )
    .toString()
    .trim();

  const kocanNo = (
    prop.kocan_no ||
    sec.kocan_no ||
    prop.kocan_type ||
    sec.kocan_type ||
    prop.kktc_title_type ||
    sec.kktc_title_type ||
    ""
  )
    .toString()
    .trim();
  const paftaNo = (prop.pafta || sec.pafta || "").toString().trim();
  const adaNo = (prop.ada || sec.ada || "").toString().trim();
  const parselNo = (prop.parsel || sec.parsel || prop.block_plot || sec.block_plot || "").toString().trim();

  return {
    rentalPropertyDef,
    rentalUsagePurpose,
    rentalAddress,
    rentalDistrict,
    rentalTownVillage,
    kocanNo,
    paftaNo,
    adaNo,
    parselNo
  };
}

export function buildDefaultShowingPropertyDetails(prop: any): string {
  if (!prop) return "";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};

  const refTag = prop.reference_no ? `[Ref: ${prop.reference_no}]` : prop.id ? `[Ref: LP-${prop.id}]` : "";
  const region = resolvePropertyRegionLabel(prop);
  const address = (prop.address || sec.address || prop.mahalle || sec.mahalle || "").toString().trim();
  const kocan = (prop.kocan_no || sec.kocan_no || "").toString().trim();
  const ada = (prop.ada || sec.ada || "").toString().trim();
  const parsel = (prop.parsel || sec.parsel || prop.block_plot || sec.block_plot || "").toString().trim();
  const pafta = (prop.pafta || sec.pafta || "").toString().trim();
  const featureHighlight = resolvePropertyFeatureHighlight(prop);

  const parts: string[] = [];
  if (refTag) parts.push(refTag);
  if (region) parts.push(region);
  if (address && !region.toLowerCase().includes(address.toLowerCase())) parts.push(address);
  if (ada || parsel) parts.push(`Ada/Parsel: ${[ada, parsel].filter(Boolean).join("/")}`);
  if (pafta) parts.push(`Pafta: ${pafta}`);
  if (kocan && !ada && !parsel) parts.push(`Koçan: ${kocan}`);
  if (featureHighlight) parts.push(featureHighlight);

  return parts.join(" - ").replace(/\s+/g, " ").trim();
}

export function detectDefaultAuthPropertyCategory(prop: any): string {
  if (!prop) return "APT.DAİRESİ";
  const sec =
    typeof prop.sector_data === "string"
      ? (() => {
          try {
            return JSON.parse(prop.sector_data);
          } catch {
            return {};
          }
        })()
      : prop.sector_data || {};
  const combined = `${prop.type || ""} ${sec.type || ""} ${prop.sub_category || ""} ${prop.title || ""}`.toLocaleLowerCase("tr-TR");
  if (combined.includes("villa") || combined.includes("müstakil") || combined.includes("mustakil") || combined.includes("ev")) {
    return "EV";
  }
  if (combined.includes("bina") || combined.includes("komple")) {
    return "BİNA";
  }
  if (combined.includes("depo") || combined.includes("antrepo")) {
    return "DEPO";
  }
  if (combined.includes("büro") || combined.includes("buro") || combined.includes("ofis")) {
    return "BÜRO";
  }
  if (combined.includes("dükkan") || combined.includes("dukkan") || combined.includes("mağaza") || combined.includes("magaza") || combined.includes("ticari")) {
    return "DÜKKAN";
  }
  if (combined.includes("arsa") || combined.includes("tarla") || combined.includes("arazi")) {
    return "DİĞER";
  }
  return "APT.DAİRESİ";
}




