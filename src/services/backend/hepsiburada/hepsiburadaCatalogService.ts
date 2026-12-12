import axios from "axios";
import FormData from "form-data";
import { HepsiburadaClient } from "./hepsiburadaClient";

export async function getAllHepsiburadaCategories(client: HepsiburadaClient): Promise<any[]> {
  try {
    return await client.withAuthRetry(
      async (headers) => {
        const collected: any[] = [];
        const seenIds = new Set<string>();
        const pageSize = 2000;
        let totalPages = 1;

        for (let page = 0; page < Math.min(totalPages, 15); page++) {
          const url = `${client.catalogBaseUrl}/categories/get-all-categories?leaf=true&status=ACTIVE&available=true&page=${page}&size=${pageSize}`;
          try {
            const response = await axios.get(url, { headers, timeout: 30000 });
            const rawData = response.data?.data ?? response.data?.categories ?? response.data;
            const chunk = Array.isArray(rawData) ? rawData : [];
            if (typeof response.data?.totalPages === "number" && response.data.totalPages > 0) {
              totalPages = response.data.totalPages;
            }
            for (const item of chunk) {
              const cid = String(item?.categoryId ?? item?.id ?? "").trim();
              if (!cid || seenIds.has(cid)) continue;
              seenIds.add(cid);
              collected.push(item);
            }
            if (chunk.length < pageSize && page + 1 >= totalPages) {
              break;
            }
            if (chunk.length === 0) break;
          } catch (pageErr: any) {
            if (client.isAuthError(pageErr)) throw pageErr;
            if (page === 0) {
              const fallbackUrl = `${client.catalogBaseUrl}/categories/get-all-categories`;
              const res = await axios.get(fallbackUrl, { headers, timeout: 30000 });
              const rawFallback = res.data?.data ?? res.data?.categories ?? res.data;
              return Array.isArray(rawFallback) ? rawFallback : [];
            }
            break;
          }
        }

        return collected;
      },
      { channel: "listing" }
    );
  } catch (error: any) {
    throw new Error(`Kategori listesi alınamadı: ${error.message}`);
  }
}

export async function getHepsiburadaCategoryAttributes(
  client: HepsiburadaClient,
  categoryId: number | string
): Promise<any> {
  try {
    return await client.withAuthRetry(
      async (headers) => {
        const url = `${client.catalogBaseUrl}/categories/${categoryId}/attributes`;
        const response = await axios.get(url, { headers, timeout: 20000 });
        return response.data?.data || response.data || {};
      },
      { channel: "listing" }
    );
  } catch (error: any) {
    throw new Error(`Kategori özellikleri alınamadı: ${error.message}`);
  }
}

export async function getHepsiburadaCategoryAttributeValues(
  client: HepsiburadaClient,
  categoryId: number | string,
  attributeId: string
): Promise<any[]> {
  try {
    return await client.withAuthRetry(
      async (headers) => {
        const url = `${client.catalogBaseUrl}/categories/${categoryId}/attribute/${attributeId}/values?page=0&size=100`;
        const response = await axios.get(url, { headers, timeout: 15000 });
        if (Array.isArray(response.data)) {
          return response.data;
        }
        return response.data?.data || [];
      },
      { channel: "listing" }
    );
  } catch {
    return [];
  }
}

export async function importHepsiburadaCatalogProducts(
  client: HepsiburadaClient,
  products: any[]
): Promise<{ success: boolean; trackingId?: string; message?: string }> {
  if (!products || products.length === 0) {
    return { success: false, message: "Kataloğa aktarılacak ürün bulunamadı" };
  }

  const payload = products.map((p) => ({
    categoryId: Number(p.categoryId),
    merchant: client.config.merchantId,
    attributes: p.attributes || {},
  }));

  const url = `${client.catalogBaseUrl}/products/import`;
  try {
    return await client.withAuthRetry(
      async (baseHeaders) => {
        const form = new FormData();
        form.append("file", Buffer.from(JSON.stringify(payload)), {
          filename: "products.json",
          contentType: "application/json",
        });

        const headers = {
          ...baseHeaders,
          ...form.getHeaders(),
        };

        const response = await axios.post(url, form, { headers, timeout: 30000 });
        const trackingId = response.data?.data?.trackingId || response.data?.trackingId;
        return {
          success: true,
          trackingId,
          message: trackingId ? `Katalog içe aktarımı başlatıldı (Takip No: ${trackingId})` : "Katalog aktarıldı",
        };
      },
      { channel: "listing" }
    );
  } catch (error: any) {
    const detail = error.response?.data?.message || error.response?.data?.description || error.message;
    throw new Error(`Hepsiburada katalog aktarımı başarısız: ${detail}`);
  }
}

export async function checkHepsiburadaCatalogStatus(
  client: HepsiburadaClient,
  trackingId: string,
  checkTaskStatusFn: (taskId: string) => Promise<any>
): Promise<any> {
  try {
    return await client.withAuthRetry(
      async (headers) => {
        try {
          const url = `${client.catalogBaseUrl}/products/status/${encodeURIComponent(trackingId)}`;
          const response = await axios.get(url, { headers, timeout: 15000 });
          if (response.data && response.data.success === false) {
            // Preserve full error response (e.g. code 4000 "Tracking id not found") instead of returning empty data: []
            return response.data;
          }
          return response.data?.data ?? response.data;
        } catch (error: any) {
          if (client.isAuthError(error)) throw error;
          return await checkTaskStatusFn(trackingId);
        }
      },
      { channel: "listing" }
    );
  } catch (error: any) {
    throw new Error(`Katalog takip durumu sorgulanamadı: ${error.response?.data?.message || error.message}`);
  }
}

export async function checkHepsiburadaCatalogProductsByStatus(
  client: HepsiburadaClient,
  merchantSkuOrBarcode?: string
): Promise<{
  found: boolean;
  totalCatalogProducts: number;
  items: any[];
  matched?: any;
}> {
  const norm = (v: any) => String(v || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const targetNorm = norm(merchantSkuOrBarcode);

  return await client
    .withAuthRetry(
      async (headers) => {
        const items: any[] = [];
        const seen = new Set<string>();

        const addItem = (it: any, statusHint?: string) => {
          if (!it || typeof it !== "object") return;
          const mSku = String(it.merchantSku || it.MerchantSku || "").trim();
          const bc = String(it.barcode || it.Barcode || "").trim();
          const hbSku = String(it.hbSku || it.hepsiburadaSku || "").trim();
          const key = `${mSku}::${bc}::${hbSku}::${statusHint || ""}`;
          if (!seen.has(key)) {
            seen.add(key);
            items.push(statusHint && !it.productStatus ? { ...it, productStatus: statusHint } : it);
          }
        };

        try {
          const resAll = await axios.get(
            `${client.catalogBaseUrl}/products/all-products-of-merchant/${client.config.merchantId}?page=0&size=50`,
            { headers, timeout: 15000 }
          );
          if (Array.isArray(resAll.data?.data)) {
            for (const it of resAll.data.data) addItem(it);
          }
        } catch (err: any) {
          if (client.isAuthError(err)) throw err;
        }

        const statusesToCheck = ["WAITING", "MISSING_INFO", "PRE_MATCHED", "REJECTED", "MATCHED"];
        for (const st of statusesToCheck) {
          try {
            const resSt = await axios.get(
              `${client.catalogBaseUrl}/products/products-by-merchant-and-status?merchantId=${encodeURIComponent(client.config.merchantId)}&productStatus=${st}&page=0&size=50`,
              { headers, timeout: 12000 }
            );
            if (Array.isArray(resSt.data?.data)) {
              for (const it of resSt.data.data) addItem(it, st);
            }
          } catch (err: any) {
            if (client.isAuthError(err)) throw err;
          }
        }

        const matched = targetNorm
          ? items.find((it) => {
              const cands = [it.merchantSku, it.MerchantSku, it.barcode, it.Barcode, it.hbSku, it.hepsiburadaSku];
              return cands.some((c) => c && norm(c) === targetNorm);
            })
          : undefined;

        return {
          found: Boolean(matched),
          totalCatalogProducts: items.length,
          items,
          matched,
        };
      },
      { channel: "listing" }
    )
    .catch((err) => {
      if (client.isAuthError(err)) throw err;
      return { found: false, totalCatalogProducts: 0, items: [] };
    });
}
