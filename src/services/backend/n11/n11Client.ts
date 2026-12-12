import axios from "axios";
import xml2js from "xml2js";

export interface N11Auth {
  appKey: string;
  appSecret: string;
}

export interface N11ProductPayload {
  productSellerCode: string;
  productMainId?: string;
  barcode?: string;
  brand?: string;
  categoryName?: string;
  subCategoryName?: string;
  title: string;
  subtitle?: string;
  description: string;
  category: { id: number };
  price: number;
  currencyType?: string;
  vatRate?: number;
  domestic?: boolean;
  preparingDay?: number;
  attributes?: Array<{ name?: string; value?: string; id?: number; valueId?: number; customValue?: string }>;
  stockItems: Array<{
    sellerStockCode: string;
    quantity: number;
    gtin?: string;
    mpn?: string;
    oem?: string;
    optionPrice?: number;
    attributes?: Array<{ name: string; value: string }>;
  }>;
  images: string[];
  shipmentTemplate: string;
  approvalStatus?: string;
}

export const N11_BASE_URL = "https://api.n11.com/ws";

export function buildRestHeaders(appKey: string, appSecret: string) {
  return {
    appKey,
    appSecret,
    appkey: appKey,
    appsecret: appSecret,
    "Content-Type": "application/json",
  };
}

/**
 * Helper to build a standard N11 SOAP Request XML Envelope
 */
export function buildSoapEnvelope(actionName: string, auth?: N11Auth | null, bodyContent?: string): string {
  const authXml = (auth && auth.appKey && auth.appSecret) ? `
         <auth>
            <appKey>${auth.appKey}</appKey>
            <appSecret>${auth.appSecret}</appSecret>
         </auth>` : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:sch="http://www.n11.com/ws/schemas">
   <soapenv:Header/>
   <soapenv:Body>
      <sch:${actionName}Request>${authXml}
         ${bodyContent || ""}
      </sch:${actionName}Request>
   </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Helper to post SOAP request and parse response XML
 */
export async function executeSoapRequest(serviceName: string, actionName: string, xmlData: string): Promise<any> {
  const wsdlUrl = `${N11_BASE_URL}/${serviceName}.wsdl`;
  const response = await axios.post(wsdlUrl, xmlData, {
    headers: {
      "Content-Type": "text/xml;charset=UTF-8",
      "SOAPAction": actionName,
      "User-Agent": "LookPrice-N11-Integration/2.0",
    },
    timeout: 30000,
  });

  const parser = new xml2js.Parser({
    explicitArray: false,
    ignoreAttrs: true,
    tagNameProcessors: [xml2js.processors.stripPrefix],
  });

  const parsed = await parser.parseStringPromise(response.data);
  const body = parsed?.Envelope?.Body;

  if (body?.Fault) {
    const fault = body.Fault;
    throw new Error(`N11 SOAP Fault: ${fault.faultstring || fault.message || JSON.stringify(fault)}`);
  }

  return body?.[`${actionName}Response`] || body;
}

/**
 * Calculate effective N11 price using the net margin protection formula:
 * P_N11 = (P_Web + FixedFee) / (1 - (CommissionRate / 100))
 */
export function calculateMarketplacePrice(webPrice: number, category?: string, subCategory?: string, config?: any): number {
  const rawPrice = Number(webPrice) || 0;
  if (rawPrice <= 0) return 0;

  const settings: any = config || {};
  const categoryMarkups = settings.categoryMarkups || {};

  let commissionRate =
    settings.defaultCommissionRate !== undefined && settings.defaultCommissionRate !== null
      ? Number(settings.defaultCommissionRate)
      : 15;
  let fixedFee =
    settings.defaultFixedFee !== undefined && settings.defaultFixedFee !== null
      ? Number(settings.defaultFixedFee)
      : 80;

  const cat1 = category ? String(category).trim() : '';
  const sub1 = subCategory ? String(subCategory).trim() : '';
  const subKey = cat1 && sub1 ? `${cat1} > ${sub1}` : '';

  if (subKey && categoryMarkups[subKey]) {
    const cm = categoryMarkups[subKey];
    if (cm.commissionRate !== undefined && cm.commissionRate !== null && cm.commissionRate !== '') {
      commissionRate = Number(cm.commissionRate);
    }
    if (cm.fixedFee !== undefined && cm.fixedFee !== null && cm.fixedFee !== '') {
      fixedFee = Number(cm.fixedFee);
    }
  } else if (cat1 && categoryMarkups[cat1]) {
    const cm = categoryMarkups[cat1];
    if (cm.commissionRate !== undefined && cm.commissionRate !== null && cm.commissionRate !== '') {
      commissionRate = Number(cm.commissionRate);
    }
    if (cm.fixedFee !== undefined && cm.fixedFee !== null && cm.fixedFee !== '') {
      fixedFee = Number(cm.fixedFee);
    }
  }

  const priceWithFee = rawPrice + fixedFee;
  let finalPrice = priceWithFee;

  if (commissionRate > 0 && commissionRate < 100) {
    finalPrice = priceWithFee / (1 - commissionRate / 100);
  }

  return Number(finalPrice.toFixed(2));
}

/**
 * Automatically resolve the best N11 Leaf Category ID from product title, category, and sub_category
 */
export function resolveCategoryIdForProduct(
  title?: string,
  category?: string,
  subCategory?: string,
  explicitCatId?: number | string
): number {
  const numExplicit = Number(explicitCatId);
  // If caller supplied a specific non-default N11 category (not the generic 1000280 placeholder), respect it
  if (!isNaN(numExplicit) && numExplicit > 1000000 && numExplicit !== 1000280) {
    return numExplicit;
  }

  const combined = `${title || ""} ${subCategory || ""} ${category || ""}`.toLocaleLowerCase("tr-TR");

  if (/barkod.*yazıcı|etiket.*yazıcı|termal.*yazıcı|zd220|zd421/i.test(combined)) return 1000340;
  if (/barkod.*okuyucu|karekod.*okuyucu|el.*terminali/i.test(combined)) return 1000294;
  if (/lazer.*yazıcı|laserjet/i.test(combined)) return 1000343;
  if (/tanklı.*yazıcı|deskjet|ecotank|inkjet|püskürtmeli/i.test(combined)) return 1000344;
  if (/çok fonksiyonlu.*yazıcı|all in one.*yazıcı/i.test(combined)) return 1000347;
  if (/tarayıcı|scanner/i.test(combined)) return 1000337;
  if (/toner/i.test(combined)) return 1000338;
  if (/kartuş|mürekkep/i.test(combined)) return 1000335;
  if (/şerit|ribbon|barkod.*sarf/i.test(combined)) return 1000334;
  if (/taşınabilir.*disk|harici.*disk|external.*ssd|elements|my passport/i.test(combined)) return 1000352;
  if (/usb.*bellek|flash.*bellek|cruzer|datatraveler/i.test(combined)) return 1000353;
  if (/ssd|nvme|m\.2|sabit.*disk|hard.*disk|hdd/i.test(combined)) return 1000264;
  if (/ram|bellek.*ddr|ddr4|ddr5|so-dimm|udimm/i.test(combined)) return 1000259;
  if (/anakart|motherboard/i.test(combined)) return 1000258;
  if (/ekran.*kartı|geforce|radeon|rtx|gtx/i.test(combined)) return 1000262;
  if (/işlemci|ryzen|core i[3579]/i.test(combined)) return 1000270;
  if (/klavye.*mouse|set.*klavye|combo/i.test(combined)) return 1000362;
  if (/mouse\s*pad|mousepad/i.test(combined)) return 1000369;
  if (/mouse|fare/i.test(combined)) return 1000363;
  if (/klavye|keyboard/i.test(combined)) return 1000361;
  if (/kulaklık|headset|earbuds|airpods/i.test(combined)) return 1000365;
  if (/mikrofon/i.test(combined)) return 1000366;
  if (/webcam|web.*kamera/i.test(combined)) return 1000372;
  if (/monitör.*kolu|monitör.*stand/i.test(combined)) return 1000238;
  if (/monitör|monitor|ekran/i.test(combined)) return 1000368;
  if (/hoparlör|speaker|ses.*sistemi|soundbar/i.test(combined)) return 1000370;
  if (/ups|kesintisiz.*güç/i.test(combined)) return 1000371;
  if (/güç.*kaynağı|power.*supply|psu/i.test(combined)) return 1000263;
  if (/çanta|kılıf|sırt.*çantası|evrak.*çantası|sleeve/i.test(combined)) return 1000222;
  if (/soğutucu|fan|termal.*macun|contact.*cleaner|degreaser|kimyasal/i.test(combined)) return 1000225;
  if (/dock|stand|yükseltici|sunum.*kumanda|presenter/i.test(combined)) return 1000227;
  if (/batarya|pil/i.test(combined)) return 1000230;
  if (/adaptör|adaptor|çevirici|dönüştürücü|multiport|hub|çoğaltıcı|şarj.*cihazı|type-c|usb-c|priz/i.test(combined)) return 1000212;
  if (/kablo|hdmi|displayport|vga|cat6|cat5|patch.*cord/i.test(combined)) return 1000236;
  if (/switch/i.test(combined)) return 1000277;
  if (/modem|router|access.*point|menzil.*genişletici|deco|mesh|powerline/i.test(combined)) return 1000286;
  if (/bluetooth.*adaptör|usb.*bluetooth/i.test(combined)) return 1000284;
  if (/güvenlik.*kamera|ip.*kamera/i.test(combined)) return 1000300;
  if (/tripod|monopod|foto.*filtre|aksiyon.*kamera|fotoğraf/i.test(combined)) return 1000415;
  if (/tansiyon|medikal|hasta.*bakım|boru.*tipi.*yatak|hasta.*önlüğü/i.test(combined)) return 1000620;
  if (/dizüstü|notebook|laptop|macbook|thinkpad|ideapad|vostro|latitude|inspiron/i.test(combined)) return 1000271;
  if (/masaüstü|all-in-one|mini\s*pc|optiplex|prodesk|thinkcentre/i.test(combined)) return 1000273;
  if (/tablet|ipad|tab\s*[as]/i.test(combined)) return 1000354;

  return 1000212;
}
