import axios from "axios";
import { N11Auth, buildRestHeaders, buildSoapEnvelope, executeSoapRequest } from "./n11Client";

export async function getProductByProductId(auth: N11Auth, productId: string | number): Promise<any> {
  const xml = buildSoapEnvelope("GetProductByProductId", auth, `<productId>${productId}</productId>`);
  const res = await executeSoapRequest("ProductService", "GetProductByProductId", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 ürün bilgisi alınamadı.");
  }

  return res?.product || null;
}

export async function getProductBySellerCode(auth: N11Auth, sellerCode: string): Promise<any> {
  const xml = buildSoapEnvelope("GetProductBySellerCode", auth, `<sellerCode><![CDATA[${sellerCode}]]></sellerCode>`);
  const res = await executeSoapRequest("ProductService", "GetProductBySellerCode", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 mağaza ürün kodu ile ürün bilgisi alınamadı.");
  }

  return res?.product || null;
}

export async function getProductList(
  auth: N11Auth,
  currentPage = 0,
  pageSize = 100
): Promise<{ products: any[]; pagingData?: any }> {
  const xml = buildSoapEnvelope(
    "GetProductList",
    auth,
    `<pagingData>
       <currentPage>${currentPage}</currentPage>
       <pageSize>${pageSize}</pageSize>
    </pagingData>`
  );

  const res = await executeSoapRequest("ProductService", "GetProductList", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 ürün listesi alınamadı.");
  }

  const rawProducts = res?.products?.product;
  const products = rawProducts ? (Array.isArray(rawProducts) ? rawProducts : [rawProducts]) : [];
  return {
    products,
    pagingData: res?.pagingData || null,
  };
}

export async function searchProducts(
  auth: N11Auth,
  query: {
    name?: string;
    startDate?: string;
    endDate?: string;
    approvalStatus?: string | number;
    currentPage?: number;
    pageSize?: number;
  }
): Promise<{ products: any[]; pagingData?: any }> {
  const currentPage = query.currentPage || 0;
  const pageSize = query.pageSize || 20;

  let searchXml = "";
  if (query.name) {
    searchXml += `<name><![CDATA[${query.name}]]></name>`;
  }
  if (query.startDate || query.endDate) {
    searchXml += `<saleDate>
      ${query.startDate ? `<startDate>${query.startDate}</startDate>` : ""}
      ${query.endDate ? `<endDate>${query.endDate}</endDate>` : ""}
    </saleDate>`;
  }
  if (query.approvalStatus !== undefined && query.approvalStatus !== null && query.approvalStatus !== "") {
    searchXml += `<approvalStatus>${query.approvalStatus}</approvalStatus>`;
  }

  const xml = buildSoapEnvelope(
    "SearchProducts",
    auth,
    `<pagingData>
       <currentPage>${currentPage}</currentPage>
       <pageSize>${pageSize}</pageSize>
    </pagingData>
    <productSearch>
       ${searchXml}
    </productSearch>`
  );

  const res = await executeSoapRequest("ProductService", "SearchProducts", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 ürün araması başarısız.");
  }

  const rawProducts = res?.products?.product;
  const products = rawProducts ? (Array.isArray(rawProducts) ? rawProducts : [rawProducts]) : [];
  return {
    products,
    pagingData: res?.pagingData || null,
  };
}

export async function deleteProductById(
  auth: N11Auth,
  productId: string | number
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope("DeleteProductById", auth, `<productId>${productId}</productId>`);
  const res = await executeSoapRequest("ProductService", "DeleteProductById", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "N11 ürün silme başarısız." };
  }

  return {
    success: true,
    message: "Ürün N11'den silindi.",
    product: res?.product || null,
  };
}

export async function deleteProductBySellerCode(
  auth: N11Auth,
  sellerCode: string
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope(
    "DeleteProductBySellerCode",
    auth,
    `<productSellerCode><![CDATA[${sellerCode}]]></productSellerCode>`
  );

  const res = await executeSoapRequest("ProductService", "DeleteProductBySellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "N11 ürün silme başarısız." };
  }

  return {
    success: true,
    message: "Ürün N11'den silindi.",
    product: res?.product || null,
  };
}

export async function updateDiscountValueByProductId(
  auth: N11Auth,
  productId: string | number,
  discount: {
    discountType: number | string;
    discountValue: number | string;
    discountStartDate?: string;
    discountEndDate?: string;
  }
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope(
    "UpdateDiscountValueByProductId",
    auth,
    `<productId>${productId}</productId>
     <productDiscount>
        <discountType>${discount.discountType}</discountType>
        <discountValue>${discount.discountValue}</discountValue>
        ${discount.discountStartDate ? `<discountStartDate>${discount.discountStartDate}</discountStartDate>` : ""}
        ${discount.discountEndDate ? `<discountEndDate>${discount.discountEndDate}</discountEndDate>` : ""}
     </productDiscount>`
  );

  const res = await executeSoapRequest("ProductService", "UpdateDiscountValueByProductId", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "İndirim tutarı güncellenemedi." };
  }

  return {
    success: true,
    message: "N11 ürün indirimi güncellendi.",
    product: res?.product || null,
  };
}

export async function updateDiscountValueBySellerCode(
  auth: N11Auth,
  sellerCode: string,
  discount: {
    discountType: number | string;
    discountValue: number | string;
    discountStartDate?: string;
    discountEndDate?: string;
  }
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope(
    "UpdateDiscountValueBySellerCode",
    auth,
    `<productSellerCode><![CDATA[${sellerCode}]]></productSellerCode>
     <productDiscount>
        <discountType>${discount.discountType}</discountType>
        <discountValue>${discount.discountValue}</discountValue>
        ${discount.discountStartDate ? `<discountStartDate>${discount.discountStartDate}</discountStartDate>` : ""}
        ${discount.discountEndDate ? `<discountEndDate>${discount.discountEndDate}</discountEndDate>` : ""}
     </productDiscount>`
  );

  const res = await executeSoapRequest("ProductService", "UpdateDiscountValueBySellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "İndirim tutarı güncellenemedi." };
  }

  return {
    success: true,
    message: "N11 ürün indirimi güncellendi.",
    product: res?.product || null,
  };
}

export async function updateProductPriceById(
  auth: N11Auth,
  productId: string | number,
  price: number,
  stockItems?: Array<{ sellerStockCode: string; optionPrice: number }>,
  currencyType: string = "TL"
): Promise<{ success: boolean; message?: string; product?: any }> {
  const stockItemsXml =
    stockItems && stockItems.length > 0
      ? `<stockItems>${stockItems
          .map(st => `<stockItem><sellerStockCode>${st.sellerStockCode}</sellerStockCode><optionPrice>${st.optionPrice}</optionPrice></stockItem>`)
          .join("\n")}</stockItems>`
      : "";

  const xml = buildSoapEnvelope(
    "UpdateProductPriceById",
    auth,
    `<productId>${productId}</productId>
     <price>${price}</price>
     <currencyType>${currencyType}</currencyType>
     ${stockItemsXml}`
  );

  const res = await executeSoapRequest("ProductService", "UpdateProductPriceById", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Fiyat güncellenemedi." };
  }

  return {
    success: true,
    message: "N11 ürün fiyatı güncellendi.",
    product: res?.product || null,
  };
}

export async function updateProductPriceBySellerCode(
  auth: N11Auth,
  sellerCode: string,
  price: number,
  stockItems?: Array<{ sellerStockCode: string; optionPrice: number }>,
  currencyType: string = "TL"
): Promise<{ success: boolean; message?: string; product?: any }> {
  const stockItemsXml =
    stockItems && stockItems.length > 0
      ? `<stockItems>${stockItems
          .map(st => `<stockItem><sellerStockCode>${st.sellerStockCode}</sellerStockCode><optionPrice>${st.optionPrice}</optionPrice></stockItem>`)
          .join("\n")}</stockItems>`
      : "";

  const xml = buildSoapEnvelope(
    "UpdateProductPriceBySellerCode",
    auth,
    `<productSellerCode><![CDATA[${sellerCode}]]></productSellerCode>
     <price>${price}</price>
     <currencyType>${currencyType}</currencyType>
     ${stockItemsXml}`
  );

  const res = await executeSoapRequest("ProductService", "UpdateProductPriceBySellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Fiyat güncellenemedi." };
  }

  return {
    success: true,
    message: "N11 ürün fiyatı güncellendi.",
    product: res?.product || null,
  };
}

export async function updateProductBasic(
  auth: N11Auth,
  params: {
    productId?: string | number;
    productSellerCode?: string;
    price?: number;
    description?: string;
    discount?: {
      discountType: number | string;
      discountValue: number | string;
      discountStartDate?: string;
      discountEndDate?: string;
    };
    images?: string[];
    stockItems?: Array<{
      id?: string | number;
      sellerStockCode?: string;
      optionPrice?: number;
      quantity?: number;
    }>;
  }
): Promise<{ success: boolean; message?: string; product?: any }> {
  let innerXml = "";

  if (params.productId) {
    innerXml += `<productId>${params.productId}</productId>\n`;
  }
  if (params.productSellerCode) {
    innerXml += `<productSellerCode><![CDATA[${params.productSellerCode}]]></productSellerCode>\n`;
  }
  if (params.price !== undefined) {
    innerXml += `<price>${params.price}</price>\n`;
  }
  if (params.description) {
    innerXml += `<description><![CDATA[${params.description}]]></description>\n`;
  }
  if (params.discount) {
    innerXml += `<productDiscount>
      <discountType>${params.discount.discountType}</discountType>
      <discountValue>${params.discount.discountValue}</discountValue>
      <discountStartDate>${params.discount.discountStartDate || ""}</discountStartDate>
      <discountEndDate>${params.discount.discountEndDate || ""}</discountEndDate>
    </productDiscount>\n`;
  }
  if (params.images && params.images.length > 0) {
    const imgXml = params.images
      .filter(Boolean)
      .map((url, idx) => `<image><url>${url}</url><order>${idx + 1}</order></image>`)
      .join("\n");
    innerXml += `<images>${imgXml}</images>\n`;
  }
  if (params.stockItems && params.stockItems.length > 0) {
    const stockXml = params.stockItems
      .map(st => {
        let stXml = "<stockItem>";
        if (st.id) stXml += `<id>${st.id}</id>`;
        if (st.sellerStockCode) stXml += `<sellerStockCode>${st.sellerStockCode}</sellerStockCode>`;
        if (st.optionPrice !== undefined) stXml += `<optionPrice>${st.optionPrice}</optionPrice>`;
        if (st.quantity !== undefined) stXml += `<quantity>${st.quantity}</quantity>`;
        stXml += "</stockItem>";
        return stXml;
      })
      .join("\n");
    innerXml += `<stockItems>${stockXml}</stockItems>\n`;
  }

  const xml = buildSoapEnvelope("UpdateProductBasic", auth, innerXml);
  const res = await executeSoapRequest("ProductService", "UpdateProductBasic", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Temel ürün güncellenemedi." };
  }

  return {
    success: true,
    message: "N11 temel ürün özellikleri güncellendi.",
    product: res?.product || null,
  };
}

export async function getProductApprovalStatusCounts(auth: N11Auth): Promise<any> {
  const xml = buildSoapEnvelope("ProductApprovalStatus", auth, "");
  const res = await executeSoapRequest("ProductService", "ProductApprovalStatus", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "Ürün statü sayıları alınamadı.");
  }

  return res?.ProductApprovalStatusResponseResult || res || null;
}

export async function startSellingProductByProductId(
  auth: N11Auth,
  productId: string | number
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope("StartSellingProductByProductId", auth, `<productId>${productId}</productId>`);
  const res = await executeSoapRequest("ProductSellingService", "StartSellingProductByProductId", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Ürün satışı başlatılamadı." };
  }

  return {
    success: true,
    message: "Ürün N11'de satışa açıldı.",
    product: res?.product || null,
  };
}

export async function startSellingProductBySellerCode(
  auth: N11Auth,
  sellerCode: string
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope(
    "StartSellingProductBySellerCode",
    auth,
    `<productSellerCode><![CDATA[${sellerCode}]]></productSellerCode>`
  );

  const res = await executeSoapRequest("ProductSellingService", "StartSellingProductBySellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Ürün satışı başlatılamadı." };
  }

  return {
    success: true,
    message: "Ürün N11'de satışa açıldı.",
    product: res?.product || null,
  };
}

export async function stopSellingProductByProductId(
  auth: N11Auth,
  productId: string | number
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope("StopSellingProductByProductId", auth, `<productId>${productId}</productId>`);
  const res = await executeSoapRequest("ProductSellingService", "StopSellingProductByProductId", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Ürün satışı durdurulamadı." };
  }

  return {
    success: true,
    message: "Ürün N11'de satışa kapatıldı.",
    product: res?.product || null,
  };
}

export async function stopSellingProductBySellerCode(
  auth: N11Auth,
  sellerCode: string
): Promise<{ success: boolean; message?: string; product?: any }> {
  const xml = buildSoapEnvelope(
    "StopSellingProductBySellerCode",
    auth,
    `<productSellerCode><![CDATA[${sellerCode}]]></productSellerCode>`
  );

  const res = await executeSoapRequest("ProductSellingService", "StopSellingProductBySellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Ürün satışı durdurulamadı." };
  }

  return {
    success: true,
    message: "Ürün N11'de satışa kapatıldı.",
    product: res?.product || null,
  };
}

/**
 * Fetch all products from N11 using the official REST Product Query API (`GET https://api.n11.com/ms/product-query`)
 * with SOAP `GetProductList` fallback.
 */
export async function getAllProductsRest(auth: N11Auth): Promise<any[]> {
  const cleanAppKey = (auth.appKey || "").trim();
  const cleanAppSecret = (auth.appSecret || "").trim();
  if (!cleanAppKey || !cleanAppSecret) return [];

  const headers = buildRestHeaders(cleanAppKey, cleanAppSecret);

  const allItems: any[] = [];
  try {
    let page = 0;
    let totalPages = 1;
    while (page < totalPages && page < 50) {
      const res = await axios.get(`https://api.n11.com/ms/product-query?page=${page}&size=100`, {
        headers,
        timeout: 15000,
      });
      const content = res.data?.content || [];
      if (Array.isArray(content)) {
        allItems.push(...content);
      }
      totalPages = Number(res.data?.totalPages || 1);
      page++;
    }
    if (allItems.length > 0) {
      return allItems;
    }
  } catch {
    // Fallback to SOAP GetProductList
  }

  try {
    const soapRes = await getProductList(auth, 0, 500);
    return soapRes.products || [];
  } catch {
    return [];
  }
}
