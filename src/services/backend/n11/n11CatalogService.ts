import { N11Auth, buildSoapEnvelope, executeSoapRequest } from "./n11Client";

export async function testConnection(auth: N11Auth): Promise<{ success: boolean; message: string }> {
  if (!auth.appKey || !auth.appSecret) {
    return { success: false, message: "N11 AppKey veya AppSecret bilgisi boş olamaz." };
  }

  try {
    const xml = buildSoapEnvelope("GetShipmentTemplateList", auth, "");
    const res = await executeSoapRequest("ShipmentService", "GetShipmentTemplateList", xml);

    if (res?.result?.status === "failure") {
      return { success: false, message: res.result.errorMessage || "N11 API Kimlik doğrulaması başarısız." };
    }

    return { success: true, message: "N11 API bağlantısı başarılı! Mağaza kargo şablonları çekildi." };
  } catch (err: any) {
    console.error("[N11-SERVICE] Test Connection error:", err.message);
    return { success: false, message: `N11 Bağlantı Hatası: ${err.message}` };
  }
}

export async function getShipmentTemplates(auth: N11Auth): Promise<any[]> {
  const xml = buildSoapEnvelope("GetShipmentTemplateList", auth, "");
  const res = await executeSoapRequest("ShipmentService", "GetShipmentTemplateList", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kargo şablonları çekilemedi.");
  }

  const templates = res?.shipmentTemplates?.shipmentTemplate;
  if (!templates) return [];
  return Array.isArray(templates) ? templates : [templates];
}

export async function getTopLevelCategories(auth: N11Auth): Promise<any[]> {
  const xml = buildSoapEnvelope("GetTopLevelCategories", auth, "");
  const res = await executeSoapRequest("CategoryService", "GetTopLevelCategories", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kategoriler çekilemedi.");
  }

  const cats = res?.categoryList?.category;
  if (!cats) return [];
  return Array.isArray(cats) ? cats : [cats];
}

export async function getSubCategories(auth: N11Auth, categoryId: number): Promise<any[]> {
  const xml = buildSoapEnvelope("GetSubCategories", auth, `<categoryId>${categoryId}</categoryId>`);
  const res = await executeSoapRequest("CategoryService", "GetSubCategories", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Alt kategoriler çekilemedi.");
  }

  const cats = res?.category?.subCategoryList?.category || res?.category;
  if (!cats) return [];
  return Array.isArray(cats) ? cats : [cats];
}

export async function getParentCategory(auth: N11Auth, categoryId: number): Promise<any> {
  const xml = buildSoapEnvelope("GetParentCategory", auth, `<categoryId>${categoryId}</categoryId>`);
  const res = await executeSoapRequest("CategoryService", "GetParentCategory", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Üst kategori çekilemedi.");
  }

  return res?.category || null;
}

export async function getCategoryAttributes(auth: N11Auth, categoryId: number, currentPage = 0, pageSize = 100): Promise<any[]> {
  const xml = buildSoapEnvelope(
    "GetCategoryAttributes",
    auth,
    `<categoryId>${categoryId}</categoryId>
     <pagingData>
        <currentPage>${currentPage}</currentPage>
        <pageSize>${pageSize}</pageSize>
     </pagingData>`
  );

  const res = await executeSoapRequest("CategoryService", "GetCategoryAttributes", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kategori özellikleri çekilemedi.");
  }

  const attrs = res?.category?.attributeList?.attribute;
  if (!attrs) return [];
  return Array.isArray(attrs) ? attrs : [attrs];
}

export async function getCategoryAttributesId(auth: N11Auth, categoryId: number): Promise<any[]> {
  const xml = buildSoapEnvelope("GetCategoryAttributesId", auth, `<categoryId>${categoryId}</categoryId>`);
  const res = await executeSoapRequest("CategoryService", "GetCategoryAttributesId", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kategori özellik id listesi çekilemedi.");
  }

  const attrs = res?.categoryProductAttributeList?.categoryProductAttribute;
  if (!attrs) return [];
  return Array.isArray(attrs) ? attrs : [attrs];
}

export async function getCategoryAttributeValue(
  auth: N11Auth,
  categoryProductAttributeId: number,
  currentPage = 0,
  pageSize = 100
): Promise<any[]> {
  const xml = buildSoapEnvelope(
    "GetCategoryAttributeValue",
    auth,
    `<categoryProductAttributeId>${categoryProductAttributeId}</categoryProductAttributeId>
     <pagingData>
        <currentPage>${currentPage}</currentPage>
        <pageSize>${pageSize}</pageSize>
     </pagingData>`
  );

  const res = await executeSoapRequest("CategoryService", "GetCategoryAttributeValue", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kategori özellik değerleri çekilemedi.");
  }

  const values = res?.categoryProductAttributeValueList?.categoryProductAttributeValue;
  if (!values) return [];
  return Array.isArray(values) ? values : [values];
}

export async function getShipmentCompanies(auth?: N11Auth | null): Promise<any[]> {
  const xml = buildSoapEnvelope("GetShipmentCompanies", auth, "");
  const res = await executeSoapRequest("ShipmentCompanyService", "GetShipmentCompanies", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kargo firmaları çekilemedi.");
  }

  const companies = res?.shipmentCompanies?.shipmentCompany;
  if (!companies) return [];
  return Array.isArray(companies) ? companies : [companies];
}

export async function getShipmentTemplate(auth: N11Auth, name: string): Promise<any> {
  const xml = buildSoapEnvelope("GetShipmentTemplate", auth, `<name><![CDATA[${name}]]></name>`);
  const res = await executeSoapRequest("ShipmentService", "GetShipmentTemplate", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Teslimat şablonu çekilemedi.");
  }

  return res?.shipmentTemplate || null;
}

export async function getShipmentTemplateList(auth: N11Auth): Promise<any[]> {
  const xml = buildSoapEnvelope("GetShipmentTemplateList", auth, "");
  const res = await executeSoapRequest("ShipmentService", "GetShipmentTemplateList", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Kargo şablonları listesi çekilemedi.");
  }

  const templates = res?.shipmentTemplates?.shipmentTemplate;
  if (!templates) return [];
  return Array.isArray(templates) ? templates : [templates];
}

export async function createOrUpdateShipmentTemplate(
  auth: N11Auth,
  shipment: any
): Promise<{ success: boolean; message?: string; shipmentTemplate?: any }> {
  let shipmentXml = "<shipment>\n";
  if (shipment.templateName) shipmentXml += `<templateName><![CDATA[${shipment.templateName}]]></templateName>\n`;
  if (shipment.installmentInfo) shipmentXml += `<installmentInfo><![CDATA[${shipment.installmentInfo}]]></installmentInfo>\n`;
  if (shipment.exchangeInfo) shipmentXml += `<exchangeInfo><![CDATA[${shipment.exchangeInfo}]]></exchangeInfo>\n`;
  if (shipment.shippingInfo) shipmentXml += `<shippingInfo><![CDATA[${shipment.shippingInfo}]]></shippingInfo>\n`;
  if (shipment.specialDelivery !== undefined) shipmentXml += `<specialDelivery>${shipment.specialDelivery}</specialDelivery>\n`;
  if (shipment.deliveryFeeType) shipmentXml += `<deliveryFeeType>${shipment.deliveryFeeType}</deliveryFeeType>\n`;
  if (shipment.combinedShipmentAllowed !== undefined) shipmentXml += `<combinedShipmentAllowed>${shipment.combinedShipmentAllowed}</combinedShipmentAllowed>\n`;
  if (shipment.shipmentMethod) shipmentXml += `<shipmentMethod>${shipment.shipmentMethod}</shipmentMethod>\n`;

  if (shipment.warehouseAddress) {
    shipmentXml += `<warehouseAddress>
      <title><![CDATA[${shipment.warehouseAddress.title || ""}]]></title>
      <address><![CDATA[${shipment.warehouseAddress.address || ""}]]></address>
      <city><code>${shipment.warehouseAddress.cityCode || ""}</code><name><![CDATA[${shipment.warehouseAddress.cityName || ""}]]></name></city>
      <district><id>${shipment.warehouseAddress.districtId || ""}</id><name><![CDATA[${shipment.warehouseAddress.districtName || ""}]]></name></district>
      <postalCode>${shipment.warehouseAddress.postalCode || ""}</postalCode>
    </warehouseAddress>\n`;
  }

  if (shipment.exchangeAddress) {
    shipmentXml += `<exchangeAddress>
      <title><![CDATA[${shipment.exchangeAddress.title || ""}]]></title>
      <address><![CDATA[${shipment.exchangeAddress.address || ""}]]></address>
      <city><code>${shipment.exchangeAddress.cityCode || ""}</code><name><![CDATA[${shipment.exchangeAddress.cityName || ""}]]></name></city>
      <district><id>${shipment.exchangeAddress.districtId || ""}</id><name><![CDATA[${shipment.exchangeAddress.districtName || ""}]]></name></district>
      <postalCode>${shipment.exchangeAddress.postalCode || ""}</postalCode>
    </exchangeAddress>\n`;
  }

  if (shipment.shipmentCompanies && shipment.shipmentCompanies.length > 0) {
    shipmentXml += `<shipmentCompanies>${shipment.shipmentCompanies
      .map((c: any) => `<shipmentCompany><name><![CDATA[${c.name}]]></name><shortName>${c.shortName}</shortName></shipmentCompany>`)
      .join("")}</shipmentCompanies>\n`;
  }

  if (shipment.claimShipmentCompany) {
    shipmentXml += `<claimShipmentCompany><name><![CDATA[${shipment.claimShipmentCompany.name}]]></name><shortName>${shipment.claimShipmentCompany.shortName}</shortName></claimShipmentCompany>\n`;
  }

  if (shipment.useDmallCargo !== undefined) shipmentXml += `<useDmallCargo>${shipment.useDmallCargo}</useDmallCargo>\n`;
  shipmentXml += "</shipment>";

  const xml = buildSoapEnvelope("CreateOrUpdateShipmentTemplate", auth, shipmentXml);
  const res = await executeSoapRequest("ShipmentService", "CreateOrUpdateShipmentTemplate", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Teslimat şablonu oluşturulamadı." };
  }

  return {
    success: true,
    message: "Teslimat şablonu başarıyla güncellendi.",
    shipmentTemplate: res?.shipmentTemplate || null,
  };
}

export async function getCities(auth?: N11Auth | null): Promise<any[]> {
  const xml = buildSoapEnvelope("GetCities", auth, "");
  const res = await executeSoapRequest("CityService", "GetCities", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 Şehir listesi alınamadı.");
  }

  const cityList = res?.cities?.city;
  if (!cityList) return [];
  return Array.isArray(cityList) ? cityList : [cityList];
}

export async function getCity(cityCode: string | number, auth?: N11Auth | null): Promise<any> {
  const codeStr = String(cityCode).padStart(2, '0');
  const xml = buildSoapEnvelope("GetCity", auth, `<cityCode>${codeStr}</cityCode>`);
  const res = await executeSoapRequest("CityService", "GetCity", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 Şehir bilgisi alınamadı.");
  }

  return res?.city || null;
}

export async function getDistricts(cityCode: string | number, auth?: N11Auth | null): Promise<any[]> {
  const codeStr = String(cityCode).padStart(2, '0');
  const xml = buildSoapEnvelope("GetDistrict", auth, `<cityCode>${codeStr}</cityCode>`);
  const res = await executeSoapRequest("CityService", "GetDistrict", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 İlçe listesi alınamadı.");
  }

  const districtList = res?.districts?.district;
  if (!districtList) return [];
  return Array.isArray(districtList) ? districtList : [districtList];
}

export async function getNeighborhoods(districtId: string | number, auth?: N11Auth | null): Promise<any[]> {
  const xml = buildSoapEnvelope("GetNeighborhoods", auth, `<districtId>${districtId}</districtId>`);
  const res = await executeSoapRequest("CityService", "GetNeighborhoods", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 Mahalle listesi alınamadı.");
  }

  const neighborhoodList = res?.neighborhoods?.neighborhood;
  if (!neighborhoodList) return [];
  return Array.isArray(neighborhoodList) ? neighborhoodList : [neighborhoodList];
}
