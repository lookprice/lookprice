import axios from "axios";
import { N11Auth, buildRestHeaders, buildSoapEnvelope, executeSoapRequest } from "./n11Client";
import { updateProductPriceById, updateProductPriceBySellerCode } from "./n11ProductSoapService";

export interface N11OrderSearchFilter {
  productId?: string | number;
  status?: string;
  buyerName?: string;
  orderNumber?: string;
  productSellerCode?: string;
  recipient?: string;
  startDate?: string;
  endDate?: string;
  sortForUpdateDate?: boolean;
  currentPage?: number;
  pageSize?: number;
}

function buildOrderSearchXml(searchFilter: N11OrderSearchFilter): string {
  let searchXml = "";
  if (searchFilter.productId) searchXml += `<productId>${searchFilter.productId}</productId>\n`;
  if (searchFilter.status) searchXml += `<status>${searchFilter.status}</status>\n`;
  if (searchFilter.buyerName) searchXml += `<buyerName><![CDATA[${searchFilter.buyerName}]]></buyerName>\n`;
  if (searchFilter.orderNumber) searchXml += `<orderNumber>${searchFilter.orderNumber}</orderNumber>\n`;
  if (searchFilter.productSellerCode) searchXml += `<productSellerCode><![CDATA[${searchFilter.productSellerCode}]]></productSellerCode>\n`;
  if (searchFilter.recipient) searchXml += `<recipient><![CDATA[${searchFilter.recipient}]]></recipient>\n`;
  if (searchFilter.startDate || searchFilter.endDate) {
    searchXml += `<period>
      ${searchFilter.startDate ? `<startDate>${searchFilter.startDate}</startDate>` : ""}
      ${searchFilter.endDate ? `<endDate>${searchFilter.endDate}</endDate>` : ""}
    </period>\n`;
  }
  if (searchFilter.sortForUpdateDate) {
    searchXml += `<sortForUpdateDate>${searchFilter.sortForUpdateDate}</sortForUpdateDate>\n`;
  }

  const currentPage = searchFilter.currentPage || 0;
  const pageSize = searchFilter.pageSize || 100;

  return `
     <searchData>
        ${searchXml}
     </searchData>
     <pagingData>
        <currentPage>${currentPage}</currentPage>
        <pageSize>${pageSize}</pageSize>
     </pagingData>
  `;
}

export async function getProductStockByProductId(auth: N11Auth, productId: string | number): Promise<any[]> {
  const xml = buildSoapEnvelope("GetProductStockByProductId", auth, `<productId>${productId}</productId>`);
  const res = await executeSoapRequest("ProductStockService", "GetProductStockByProductId", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 stok bilgisi alınamadı.");
  }

  const items = res?.stockItems?.stockItem;
  if (!items) return [];
  return Array.isArray(items) ? items : [items];
}

export async function getProductStockBySellerCode(auth: N11Auth, sellerCode: string): Promise<any[]> {
  const xml = buildSoapEnvelope(
    "GetProductStockByProductSellerCode",
    auth,
    `<productSellerCode><![CDATA[${sellerCode}]]></productSellerCode>`
  );
  const res = await executeSoapRequest("ProductStockService", "GetProductStockByProductSellerCode", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 stok bilgisi alınamadı.");
  }

  const items = res?.stockItems?.stockItem;
  if (!items) return [];
  return Array.isArray(items) ? items : [items];
}

export async function updateStockByStockId(
  auth: N11Auth,
  stockItems: Array<{ id: string | number; quantity: number; version?: number }>
): Promise<{ success: boolean; message?: string; stockItems?: any[] }> {
  const stockItemsXml = stockItems
    .map(st => `<stockItem><id>${st.id}</id><quantity>${st.quantity}</quantity>${st.version !== undefined ? `<version>${st.version}</version>` : ""}</stockItem>`)
    .join("\n");

  const xml = buildSoapEnvelope("UpdateStockByStockId", auth, `<stockItems>${stockItemsXml}</stockItems>`);
  const res = await executeSoapRequest("ProductStockService", "UpdateStockByStockId", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "N11 stok güncelleme başarısız." };
  }

  const items = res?.stockItems?.stockItem;
  return {
    success: true,
    message: "N11 stok miktarı güncellendi.",
    stockItems: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function updateStockByStockSellerCode(
  auth: N11Auth,
  stockItems: Array<{ sellerStockCode: string; quantity: number; version?: number }>
): Promise<{ success: boolean; message?: string; stockItems?: any[] }> {
  const stockItemsXml = stockItems
    .map(
      st =>
        `<stockItem><sellerStockCode><![CDATA[${st.sellerStockCode}]]></sellerStockCode><quantity>${st.quantity}</quantity>${st.version !== undefined ? `<version>${st.version}</version>` : ""}</stockItem>`
    )
    .join("\n");

  const xml = buildSoapEnvelope("UpdateStockByStockSellerCode", auth, `<stockItems>${stockItemsXml}</stockItems>`);
  const res = await executeSoapRequest("ProductStockService", "UpdateStockByStockSellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "N11 stok güncelleme başarısız." };
  }

  const items = res?.stockItems?.stockItem;
  return {
    success: true,
    message: "N11 stok miktarı güncellendi.",
    stockItems: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function deleteAndUpdateStockByStockAttributes(
  auth: N11Auth,
  productId: string | number,
  stockItems: Array<{ attributes: Array<{ name: string; value: string }>; quantity: number; version?: number }>
): Promise<{ success: boolean; message?: string; stockItems?: any[] }> {
  const stockItemsXml = stockItems
    .map(st => {
      const attrXml = st.attributes
        .map(a => `<attribute><name><![CDATA[${a.name}]]></name><value><![CDATA[${a.value}]]></value></attribute>`)
        .join("");
      return `<stockItem><attributes>${attrXml}</attributes><quantity>${st.quantity}</quantity>${st.version !== undefined ? `<version>${st.version}</version>` : ""}</stockItem>`;
    })
    .join("\n");

  const xml = buildSoapEnvelope(
    "DeleteAndUpdateStockByStockAttributes",
    auth,
    `<product><id>${productId}</id><stockItems>${stockItemsXml}</stockItems></product>`
  );
  const res = await executeSoapRequest("ProductStockService", "DeleteAndUpdateStockByStockAttributes", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Varyant stok güncelleme başarısız." };
  }

  const items = res?.stockItems?.stockItem;
  return {
    success: true,
    message: "Varyant stokları güncellendi.",
    stockItems: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function increaseStockByStockId(
  auth: N11Auth,
  stockItems: Array<{ id: string | number; quantityToIncrease: number; version?: number }>
): Promise<{ success: boolean; message?: string; stockItems?: any[] }> {
  const stockItemsXml = stockItems
    .map(
      st =>
        `<stockItem><id>${st.id}</id><quantityToIncrease>${st.quantityToIncrease}</quantityToIncrease>${st.version !== undefined ? `<version>${st.version}</version>` : ""}</stockItem>`
    )
    .join("\n");

  const xml = buildSoapEnvelope("IncreaseStockByStockId", auth, `<stockItems>${stockItemsXml}</stockItems>`);
  const res = await executeSoapRequest("ProductStockService", "IncreaseStockByStockId", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Stok arttırma başarısız." };
  }

  const items = res?.stockItems?.stockItem;
  return {
    success: true,
    message: "N11 stok miktarı arttırıldı.",
    stockItems: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function increaseStockByStockSellerCode(
  auth: N11Auth,
  stockItems: Array<{ sellerStockCode: string; quantityToIncrease: number; version?: number }>
): Promise<{ success: boolean; message?: string; stockItems?: any[] }> {
  const stockItemsXml = stockItems
    .map(
      st =>
        `<stockItem><sellerStockCode><![CDATA[${st.sellerStockCode}]]></sellerStockCode><quantityToIncrease>${st.quantityToIncrease}</quantityToIncrease>${st.version !== undefined ? `<version>${st.version}</version>` : ""}</stockItem>`
    )
    .join("\n");

  const xml = buildSoapEnvelope("IncreaseStockByStockSellerCode", auth, `<stockItems>${stockItemsXml}</stockItems>`);
  const res = await executeSoapRequest("ProductStockService", "IncreaseStockByStockSellerCode", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Stok arttırma başarısız." };
  }

  const items = res?.stockItems?.stockItem;
  return {
    success: true,
    message: "N11 stok miktarı arttırıldı.",
    stockItems: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function increaseStockByStockAttributes(
  auth: N11Auth,
  productId: string | number,
  stockItems: Array<{ attributes: Array<{ name: string; value: string }>; quantityToIncrease: number; version?: number }>
): Promise<{ success: boolean; message?: string; stockItems?: any[] }> {
  const stockItemsXml = stockItems
    .map(st => {
      const attrXml = st.attributes
        .map(a => `<attribute><name><![CDATA[${a.name}]]></name><value><![CDATA[${a.value}]]></value></attribute>`)
        .join("");
      return `<stockItem><attributes>${attrXml}</attributes><quantityToIncrease>${st.quantityToIncrease}</quantityToIncrease>${st.version !== undefined ? `<version>${st.version}</version>` : ""}</stockItem>`;
    })
    .join("\n");

  const xml = buildSoapEnvelope(
    "IncreaseStockByStockAttributes",
    auth,
    `<product><id>${productId}</id><stockItems>${stockItemsXml}</stockItems></product>`
  );
  const res = await executeSoapRequest("ProductStockService", "IncreaseStockByStockAttributes", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Varyant stok arttırma başarısız." };
  }

  const items = res?.stockItems?.stockItem;
  return {
    success: true,
    message: "Varyant stok miktarları arttırıldı.",
    stockItems: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

/**
 * Batch Update Product Prices & Stocks in N11 using the official REST API (with task verification)
 */
export async function updatePriceAndStockBatch(
  auth: N11Auth,
  items: Array<{ stockCode: string; price?: number; salePrice?: number; listPrice?: number; quantity: number }>
): Promise<{
  success: boolean;
  taskId?: number | string;
  results?: Record<string, { status: string; reasons: string[] }>;
  message?: string;
}> {
  const cleanAppKey = (auth.appKey || "").trim();
  const cleanAppSecret = (auth.appSecret || "").trim();
  if (!cleanAppKey || !cleanAppSecret) {
    return { success: false, message: "N11 AppKey veya AppSecret eksik." };
  }

  const validItems = (items || []).filter((it) => it && String(it.stockCode || "").trim().length > 0);
  if (validItems.length === 0) {
    return { success: true, results: {}, message: "Güncellenecek N11 ürünü bulunamadı." };
  }

  const headers = buildRestHeaders(cleanAppKey, cleanAppSecret);
  const results: Record<string, { status: string; reasons: string[] }> = {};
  let lastTaskId: number | string | undefined;

  for (let i = 0; i < validItems.length; i += 100) {
    const chunk = validItems.slice(i, i + 100);
    const skusPayload = chunk.map((it) => {
      const rawPrice = it.salePrice !== undefined ? it.salePrice : it.price !== undefined ? it.price : it.listPrice || 0;
      const formattedPrice = Number(Math.max(1, Number(rawPrice || 0)).toFixed(2));
      const listPrice =
        it.listPrice !== undefined ? Math.max(formattedPrice, Number(Number(it.listPrice).toFixed(2))) : formattedPrice;
      const formattedQuantity = Math.max(0, Math.floor(Number(it.quantity || 0)));
      return {
        stockCode: String(it.stockCode).trim(),
        listPrice,
        salePrice: formattedPrice,
        quantity: formattedQuantity,
        currencyType: "TL",
      };
    });

    try {
      const res = await axios.post(
        "https://api.n11.com/ms/product/tasks/price-stock-update",
        {
          payload: {
            integrator: "LookPrice",
            skus: skusPayload,
          },
        },
        { headers, timeout: 15000 }
      );

      const taskId = res.data?.id || res.data?.taskId;
      lastTaskId = taskId;

      if (taskId) {
        for (let attempt = 0; attempt < 3; attempt++) {
          await new Promise((r) => setTimeout(r, 1200));
          try {
            const tdRes = await axios.post(
              "https://api.n11.com/ms/product/task-details/page-query",
              {
                taskId,
                pageable: { page: 0, size: Math.max(20, chunk.length) },
              },
              { headers, timeout: 10000 }
            );
            const tStatus = tdRes.data?.status;
            const content: any[] = tdRes.data?.skus?.content || [];
            if (tStatus === "PROCESSED" && content.length > 0) {
              for (const c of content) {
                const sc = String(c.sku?.stockCode || c.stockCode || "").trim();
                if (sc) {
                  results[sc] = {
                    status: c.status || "SUCCESS",
                    reasons: c.reasons || c.sku?.reasons || [],
                  };
                }
              }
              break;
            }
          } catch {
            // Ignore poll error
          }
        }
      }
    } catch (err: any) {
      return {
        success: false,
        message: err.response?.data?.errorMessage || err.message || "N11 toplu fiyat/stok güncelleme hatası.",
      };
    }
  }

  return {
    success: true,
    taskId: lastTaskId,
    results,
    message: `${validItems.length} ürün için N11 fiyat ve stok güncellemesi tamamlandı.`,
  };
}

/**
 * Update Product Price & Stock in N11 using the modern REST API (with task verification) or SOAP fallback
 */
export async function updatePriceAndStock(
  auth: N11Auth,
  productSellerCode: string,
  price: number,
  quantity: number
): Promise<{ success: boolean; message?: string }> {
  const cleanCode = String(productSellerCode || "").trim();
  if (!cleanCode) {
    return { success: false, message: "N11 satıcı stok kodu (stockCode) eksik." };
  }
  const formattedPrice = Number(Math.max(1, Number(price || 0)).toFixed(2));
  const formattedQuantity = Math.max(0, Math.floor(Number(quantity || 0)));

  const cleanAppKey = (auth.appKey || "").trim();
  const cleanAppSecret = (auth.appSecret || "").trim();
  const headers = buildRestHeaders(cleanAppKey, cleanAppSecret);

  const requestBody = {
    payload: {
      integrator: "LookPrice",
      skus: [
        {
          stockCode: cleanCode,
          listPrice: formattedPrice,
          salePrice: formattedPrice,
          quantity: formattedQuantity,
          currencyType: "TL",
        },
      ],
    },
  };

  // 1. Try modern N11 REST API (price-stock-update) and verify via task-details/page-query
  let restFailReason = "";
  try {
    const res = await axios.post("https://api.n11.com/ms/product/tasks/price-stock-update", requestBody, {
      headers,
      timeout: 10000,
    });

    const taskId = res.data?.id || res.data?.taskId;
    if (taskId) {
      for (let attempt = 0; attempt < 3; attempt++) {
        await new Promise((r) => setTimeout(r, 1100));
        try {
          const tdRes = await axios.post(
            "https://api.n11.com/ms/product/task-details/page-query",
            {
              taskId,
              pageable: { page: 0, size: 10 },
            },
            { headers, timeout: 8000 }
          );
          const taskStatus = tdRes.data?.status;
          const skuContent = tdRes.data?.skus?.content?.[0];
          if (taskStatus === "PROCESSED" && skuContent) {
            const reasons: string[] = skuContent.reasons || skuContent.sku?.reasons || [];
            if (skuContent.status === "SUCCESS") {
              return {
                success: true,
                message: reasons[0] || `N11 fiyat (${formattedPrice} TL) ve stok (${formattedQuantity}) başarıyla güncellendi.`,
              };
            } else if (skuContent.status === "FAIL") {
              restFailReason = reasons.join(" | ");
              break;
            }
          }
        } catch {
          // Ignore transient poll error
        }
      }
      if (!restFailReason) {
        return {
          success: true,
          message: `N11 REST API fiyat ve stok güncelleme görevi oluşturuldu. Task ID: ${taskId}`,
        };
      }
    }
  } catch {
    // Quiet fallback to SOAP if REST fails
  }

  // 2. SOAP Fallback (using SOAP UpdateProductPriceBySellerCode + UpdateStockByStockSellerCode)
  try {
    const priceRes = await updateProductPriceBySellerCode(auth, cleanCode, formattedPrice, [
      { sellerStockCode: cleanCode, optionPrice: formattedPrice },
    ]);

    const stockRes = await updateStockByStockSellerCode(auth, [{ sellerStockCode: cleanCode, quantity: formattedQuantity }]);

    if (priceRes?.success || stockRes?.success) {
      return {
        success: true,
        message: `N11 ürün fiyatı ve stok miktarı SOAP ile güncellendi.${stockRes.success ? "" : ` (Stok uyarısı: ${stockRes.message})`}`,
      };
    }

    if (/^\d+$/.test(cleanCode)) {
      const idRes = await updateProductPriceById(auth, cleanCode, formattedPrice, [
        { sellerStockCode: cleanCode, optionPrice: formattedPrice },
      ]);
      if (idRes.success) {
        return { success: true, message: `N11 ürün fiyatı ID ile güncellendi.` };
      }
    }

    return {
      success: false,
      message: restFailReason || priceRes?.message || "N11 güncelleme tamamlanamadı (Satıcı stok kodu veya N11 katalog kaydı doğrulanamadı).",
    };
  } catch {
    return {
      success: false,
      message: restFailReason || `N11 güncelleme tamamlanamadı. (RestAPI ve SOAP servisleri yanıt vermedi)`,
    };
  }
}

export async function getDetailedOrders(
  auth: N11Auth,
  searchFilter: N11OrderSearchFilter | string = "Approved"
): Promise<any> {
  const filterObj: N11OrderSearchFilter = typeof searchFilter === "string" ? { status: searchFilter } : searchFilter;
  const xml = buildSoapEnvelope("DetailedOrderList", auth, buildOrderSearchXml(filterObj));
  const res = await executeSoapRequest("OrderService", "DetailedOrderList", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 detaylı sipariş listesi alınamadı.");
  }

  const orderList = res?.orderList?.order;
  return orderList ? (Array.isArray(orderList) ? orderList : [orderList]) : [];
}

export async function getOrderList(
  auth: N11Auth,
  searchFilter: N11OrderSearchFilter = {}
): Promise<{ orders: any[]; pagingData?: any }> {
  const xml = buildSoapEnvelope("OrderList", auth, buildOrderSearchXml(searchFilter));
  const res = await executeSoapRequest("OrderService", "OrderList", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 sipariş özeti alınamadı.");
  }

  const orderList = res?.orderList?.order;
  const orders = orderList ? (Array.isArray(orderList) ? orderList : [orderList]) : [];
  return {
    orders,
    pagingData: res?.pagingData || null,
  };
}

export async function getOrderDetail(auth: N11Auth, orderId: string | number): Promise<any> {
  const xml = buildSoapEnvelope("OrderDetail", auth, `<orderRequest><id>${orderId}</id></orderRequest>`);
  const res = await executeSoapRequest("OrderService", "OrderDetail", xml);

  if (res?.result?.status === "failure") {
    throw new Error(res.result.errorMessage || "N11 sipariş detayı alınamadı.");
  }

  return res?.orderDetail || null;
}

export async function acceptOrderItem(
  auth: N11Auth,
  orderItemId: string | number,
  numberOfPackages: number = 1
): Promise<{ success: boolean; message?: string; orderItemList?: any[] }> {
  const innerBody = `
    <orderItemList>
       <orderItem>
          <id>${orderItemId}</id>
       </orderItem>
    </orderItemList>
    <numberOfPackages>${numberOfPackages}</numberOfPackages>
  `;

  const xml = buildSoapEnvelope("OrderItemAccept", auth, innerBody);
  const res = await executeSoapRequest("OrderService", "OrderItemAccept", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Sipariş kalemi onaylanamadı." };
  }

  const items = res?.orderItemList?.orderItem;
  return {
    success: true,
    message: "Sipariş kalemi onaylandı.",
    orderItemList: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function rejectOrderItem(
  auth: N11Auth,
  orderItemId: string | number,
  rejectReason: string = "Ürün stoklarımızda bulunmamaktadır.",
  rejectReasonType: string = "OUT_OF_STOCK"
): Promise<{ success: boolean; message?: string; orderItemList?: any[] }> {
  const innerBody = `
    <orderItemList>
       <orderItem>
          <id>${orderItemId}</id>
       </orderItem>
    </orderItemList>
    <rejectReason><![CDATA[${rejectReason}]]></rejectReason>
    <rejectReasonType>${rejectReasonType}</rejectReasonType>
  `;

  const xml = buildSoapEnvelope("OrderItemReject", auth, innerBody);
  const res = await executeSoapRequest("OrderService", "OrderItemReject", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Sipariş kalemi reddedilemedi." };
  }

  const items = res?.orderItemList?.orderItem;
  return {
    success: true,
    message: "Sipariş kalemi reddedildi.",
    orderItemList: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}

export async function makeOrderItemShipment(
  auth: N11Auth,
  params: {
    orderItemId: string | number;
    shipmentCompanyId: string | number;
    campaignNumber?: string;
    trackingNumber?: string;
    shipmentMethod?: number | string;
  }
): Promise<{ success: boolean; message?: string; orderItemList?: any[] }> {
  const innerBody = `
    <orderItemList>
       <orderItem>
          <id>${params.orderItemId}</id>
          <shipmentInfo>
             <shipmentCompany>
                <id>${params.shipmentCompanyId}</id>
             </shipmentCompany>
             ${params.campaignNumber ? `<campaignNumber>${params.campaignNumber}</campaignNumber>` : ""}
             ${params.trackingNumber ? `<trackingNumber>${params.trackingNumber}</trackingNumber>` : ""}
             <shipmentMethod>${params.shipmentMethod || 1}</shipmentMethod>
          </shipmentInfo>
       </orderItem>
    </orderItemList>
  `;

  const xml = buildSoapEnvelope("MakeOrderItemShipment", auth, innerBody);
  const res = await executeSoapRequest("OrderService", "MakeOrderItemShipment", xml);

  if (res?.result?.status === "failure") {
    return { success: false, message: res.result.errorMessage || "Kargoya verme işlemi başarısız." };
  }

  const items = res?.orderItemList?.orderItem;
  return {
    success: true,
    message: "Sipariş kalemi kargoya verildi.",
    orderItemList: items ? (Array.isArray(items) ? items : [items]) : [],
  };
}
