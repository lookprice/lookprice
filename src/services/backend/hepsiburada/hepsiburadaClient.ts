import axios from "axios";
import { pool } from "../../../../models/db";

export interface HepsiburadaConfig {
  merchantId: string;
  apiKey: string;
  apiSecret: string;
  merchantName?: string;
  storeName?: string;
  isTestMode?: boolean;
  userAgent?: string;
  authUsername?: string;
  authUserAgent?: string;
  listingAuthUsername?: string;
  listingAuthUserAgent?: string;
  defaultDispatchTime?: number;
  defaultCargoCompany?: string;
  autoSyncOrders?: boolean;
  autoStockSync?: boolean;
  webhookSecret?: string;
  last_sync?: string | null;
}

export interface HepsiburadaAuthCandidate {
  username: string;
  userAgent: string;
}

export interface HepsiburadaInventoryItem {
  HepsiburadaSku?: string;
  MerchantSku: string;
  Price: number;
  AvailableStock: number;
  DispatchTime?: number;
  MaximumPurchasableQuantity?: number;
}

export interface HepsiburadaProductPayload {
  barcode: string;
  productName: string;
  categoryId: number | string;
  brand: string;
  description: string;
  price: number;
  stock: number;
  images: string[];
  attributes?: Record<string, any>;
  dispatchTime?: number;
}

export class HepsiburadaClient {
  public config: HepsiburadaConfig;
  public storeId: number;
  public workingAuth: HepsiburadaAuthCandidate | null = null;
  public workingListingAuth: HepsiburadaAuthCandidate | null = null;
  private persistedWorkingAuth = false;

  constructor(config: HepsiburadaConfig, storeId: number) {
    const rawUa = String(config?.userAgent || "").trim();
    const cleanUa = /lookprice marketplace manager/i.test(rawUa) ? "" : rawUa;
    const rawAuthUa = String(config?.authUserAgent || "").trim();
    const cleanAuthUa = /lookprice marketplace manager/i.test(rawAuthUa) ? "" : rawAuthUa;
    const rawListUa = String(config?.listingAuthUserAgent || "").trim();
    const cleanListUa = /lookprice marketplace manager/i.test(rawListUa) ? "" : rawListUa;

    this.config = {
      ...config,
      merchantId: String(config?.merchantId || "").trim(),
      apiKey: String(config?.apiKey || "lookprice_dev").trim() || "lookprice_dev",
      apiSecret: String(config?.apiSecret || "").trim(),
      userAgent: cleanUa || undefined,
      authUserAgent: cleanAuthUa || undefined,
      listingAuthUserAgent: cleanListUa || undefined,
      isTestMode: !!config?.isTestMode,
      defaultDispatchTime: Math.max(1, Math.floor(Number(config?.defaultDispatchTime) || 1)),
    };
    this.storeId = storeId;

    if (this.config.authUsername && this.config.authUserAgent) {
      this.workingAuth = {
        username: String(this.config.authUsername).trim(),
        userAgent: this.config.authUserAgent,
      };
    }
    if (this.config.listingAuthUsername && this.config.listingAuthUserAgent) {
      this.workingListingAuth = {
        username: String(this.config.listingAuthUsername).trim(),
        userAgent: this.config.listingAuthUserAgent,
      };
    }
  }

  public get omsBaseUrl(): string {
    return this.config.isTestMode
      ? "https://oms-external-sit.hepsiburada.com"
      : "https://oms-external.hepsiburada.com";
  }

  public get listingBaseUrl(): string {
    return this.config.isTestMode
      ? "https://listing-external-v2-gw-sit.hepsiburada.com"
      : "https://listing-external.hepsiburada.com";
  }

  public get listingDirectUrl(): string {
    return this.config.isTestMode
      ? "https://listing-external-sit.hepsiburada.com"
      : "https://listing-external.hepsiburada.com";
  }

  public get catalogBaseUrl(): string {
    return this.config.isTestMode
      ? "https://mpop-sit.hepsiburada.com/product/api"
      : "https://mpop.hepsiburada.com/product/api";
  }

  public get productBaseUrl(): string {
    return this.config.isTestMode
      ? "https://product-external-sit.hepsiburada.com"
      : "https://product-external.hepsiburada.com";
  }

  public getAuthCandidates(preferred?: Partial<HepsiburadaAuthCandidate> | null): HepsiburadaAuthCandidate[] {
    const apiKey = (this.config.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const merchantId = (this.config.merchantId || "").trim();
    const customUa = (this.config.userAgent || "").trim();

    const list: HepsiburadaAuthCandidate[] = [];
    const seen = new Set<string>();
    const add = (username?: string, userAgent?: string) => {
      const u = String(username || "").trim();
      const ua = String(userAgent || "").trim();
      if (!u || !ua) return;
      const key = `${u}::${ua}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ username: u, userAgent: ua });
      }
    };

    if (preferred?.username && preferred?.userAgent) {
      add(preferred.username, preferred.userAgent);
    }
    if (this.workingListingAuth) {
      add(this.workingListingAuth.username, this.workingListingAuth.userAgent);
    }
    if (this.workingAuth) {
      add(this.workingAuth.username, this.workingAuth.userAgent);
    }
    if (customUa) {
      add(merchantId, customUa);
      add(apiKey, customUa);
    }

    // Standard Hepsiburada Integrator & Merchant auth formats
    add(merchantId, apiKey);
    add(apiKey, apiKey);
    if (merchantId) {
      add(merchantId, `${apiKey} - ${merchantId}`);
      add(apiKey, `${apiKey} - ${merchantId}`);
      add(merchantId, `${merchantId} - ${apiKey}`);
      add(apiKey, `${merchantId} - ${apiKey}`);
    }

    if (apiKey !== "lookprice_dev") {
      add(merchantId, "lookprice_dev");
      add("lookprice_dev", "lookprice_dev");
      if (merchantId) {
        add(merchantId, `lookprice_dev - ${merchantId}`);
        add("lookprice_dev", `lookprice_dev - ${merchantId}`);
        add(merchantId, `${merchantId} - lookprice_dev`);
      }
    }

    return list;
  }

  public isAuthError(err: any): boolean {
    const status = Number(err?.response?.status);
    return status === 401 || status === 403;
  }

  public async persistWorkingAuth(cand: HepsiburadaAuthCandidate, channel: "oms" | "listing" = "oms"): Promise<void> {
    if (channel === "listing") {
      this.workingListingAuth = cand;
      this.config.listingAuthUsername = cand.username;
      this.config.listingAuthUserAgent = cand.userAgent;
    } else {
      this.workingAuth = cand;
      this.config.authUsername = cand.username;
      this.config.authUserAgent = cand.userAgent;
      this.config.userAgent = cand.userAgent;
    }

    if (!this.storeId || this.storeId <= 0) return;

    try {
      const storeRes = await pool.query("SELECT hepsiburada_settings, branding FROM stores WHERE id = $1", [this.storeId]);
      if (storeRes.rows.length === 0) return;

      let prev = storeRes.rows[0]?.hepsiburada_settings || {};
      if (typeof prev === "string") {
        try { prev = JSON.parse(prev); } catch { prev = {}; }
      }
      let br = storeRes.rows[0]?.branding || {};
      if (typeof br === "string") {
        try { br = JSON.parse(br); } catch { br = {}; }
      }

      // Only persist if stored credentials match current config (prevent overwriting during unsaved test probes)
      const storedMerchantId = String(prev?.merchantId || br?.hepsiburada_settings?.merchantId || "").trim();
      const storedSecret = String(prev?.apiSecret || br?.hepsiburada_settings?.apiSecret || "").trim();
      if (storedMerchantId && storedSecret && (storedMerchantId !== this.config.merchantId || storedSecret !== this.config.apiSecret)) {
        return;
      }

      const patch: Record<string, any> =
        channel === "listing"
          ? {
              listingAuthUsername: cand.username,
              listingAuthUserAgent: cand.userAgent,
              ...(prev.authUsername ? {} : { authUsername: cand.username, authUserAgent: cand.userAgent, userAgent: cand.userAgent }),
            }
          : {
              authUsername: cand.username,
              authUserAgent: cand.userAgent,
              userAgent: cand.userAgent,
            };

      const updatedHb = { ...(br.hepsiburada_settings || {}), ...prev, ...patch };
      br.hepsiburada_settings = updatedHb;

      await pool.query("UPDATE stores SET hepsiburada_settings = $1, branding = $2 WHERE id = $3", [
        updatedHb,
        br,
        this.storeId,
      ]);
      this.persistedWorkingAuth = true;
    } catch {
      // Non-blocking persistence (e.g. during unit tests without DB)
    }
  }

  public async withAuthRetry<T>(
    operation: (headers: Record<string, string>, cand: HepsiburadaAuthCandidate) => Promise<T>,
    options?: { preferred?: Partial<HepsiburadaAuthCandidate> | null; channel?: "oms" | "listing" }
  ): Promise<T> {
    const channel = options?.channel || "oms";
    const candidates = this.getAuthCandidates(
      options?.preferred || (channel === "listing" ? this.workingListingAuth : this.workingAuth)
    );

    let lastAuthError: any = null;
    for (const cand of candidates) {
      const headers = this.getHeaders(cand.username, cand.userAgent);
      try {
        const result = await operation(headers, cand);
        const alreadyKnown =
          channel === "listing"
            ? this.workingListingAuth?.username === cand.username && this.workingListingAuth?.userAgent === cand.userAgent
            : this.workingAuth?.username === cand.username && this.workingAuth?.userAgent === cand.userAgent;
        if (!alreadyKnown || !this.persistedWorkingAuth) {
          this.persistWorkingAuth(cand, channel).catch(() => {});
        }
        return result;
      } catch (err: any) {
        if (this.isAuthError(err)) {
          lastAuthError = err;
          continue;
        }
        throw err;
      }
    }

    throw lastAuthError || new Error("Hepsiburada API kimlik doğrulaması reddedildi (401/403).");
  }

  public getHeaders(customUsername?: string, customUserAgent?: string): Record<string, string> {
    const apiKey = (this.config.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = (this.config.apiSecret || "").trim();
    const merchantId = (this.config.merchantId || "").trim();

    const username = (
      customUsername ||
      this.workingAuth?.username ||
      this.config.authUsername ||
      merchantId ||
      apiKey ||
      "lookprice_dev"
    ).trim();
    const rawCredentials = `${username}:${apiSecret}`;
    const base64Auth = Buffer.from(rawCredentials).toString("base64");
    const userAgent = (
      customUserAgent ||
      this.workingAuth?.userAgent ||
      this.config.authUserAgent ||
      this.config.userAgent ||
      apiKey ||
      "lookprice_dev"
    ).trim();

    return {
      Authorization: `Basic ${base64Auth}`,
      "User-Agent": userAgent,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
  }

  /**
   * Verifies credentials against both OMS and Listing endpoints with multiple candidate combinations
   */
  public async testConnection(): Promise<{ success: boolean; message: string; error?: string; details?: any }> {
    const apiKey = (this.config.apiKey || "lookprice_dev").trim() || "lookprice_dev";
    const apiSecret = (this.config.apiSecret || "").trim();
    const merchantId = (this.config.merchantId || "").trim();

    if (!merchantId || !apiSecret) {
      return {
        success: false,
        message: "Hepsiburada API bilgileri eksik (Merchant ID veya API Secret şifresi girilmemiş).",
        error: "Merchant ID veya API Secret şifresi eksik.",
      };
    }

    const candidates = this.getAuthCandidates();

    let workingCandidate: HepsiburadaAuthCandidate | null = null;
    let workingListingCandidate: HepsiburadaAuthCandidate | null = null;
    let omsOk = false;
    let listingOk = false;
    let omsError = "";
    let listingError = "";

    // Test candidates against OMS
    for (const cand of candidates) {
      const headers = this.getHeaders(cand.username, cand.userAgent);
      try {
        const res = await axios.get(
          `${this.omsBaseUrl}/orders/merchantid/${merchantId}?limit=1`,
          { headers, timeout: 8000 }
        );
        if (res.status === 200 && res.data && typeof res.data === "object" && !String(res.data).includes("<!DOCTYPE")) {
          omsOk = true;
          workingCandidate = cand;
          omsError = "";
          break;
        }
      } catch (e: any) {
        if (this.isAuthError(e)) {
          omsError = "Hepsiburada OMS Yetkilendirme Hatası (401/403): Merchant ID veya Servis Anahtarı Hepsiburada tarafından onaylanmamış veya geçersiz.";
        } else {
          omsError = e.response?.data?.message || e.response?.data?.error || e.message || "OMS API Bağlantı hatası";
        }
      }
    }

    if (!workingCandidate) {
      // Test candidates against legacy merchant API
      for (const cand of candidates) {
        try {
          const legacyRes = await axios.get(
            `https://merchant.hepsiburada.com/api/orders/merchantid/${merchantId}`,
            {
              auth: { username: cand.username, password: apiSecret },
              headers: { "User-Agent": cand.userAgent },
              timeout: 8000,
            }
          );
          if (legacyRes.status === 200 && typeof legacyRes.data === "object" && !String(legacyRes.data).includes("<!DOCTYPE") && legacyRes.data?.orders) {
            omsOk = true;
            workingCandidate = cand;
            omsError = "";
            break;
          }
        } catch {
          // ignore legacy fallback error
        }
      }
    }

    if (workingCandidate) {
      this.workingAuth = workingCandidate;
      this.config.authUsername = workingCandidate.username;
      this.config.authUserAgent = workingCandidate.userAgent;
      this.config.userAgent = workingCandidate.userAgent;
      await this.persistWorkingAuth(workingCandidate, "oms");
    }

    // Test Listing endpoint across candidates (prioritizing workingCandidate if OMS succeeded)
    const listingCandidates = this.getAuthCandidates(workingCandidate);
    for (const cand of listingCandidates) {
      const testHeaders = this.getHeaders(cand.username, cand.userAgent);
      try {
        const res = await axios.get(
          `${this.listingDirectUrl}/listings/merchantid/${merchantId}?limit=1`,
          { headers: testHeaders, timeout: 8000 }
        );
        if (res.status === 200) {
          listingOk = true;
          workingListingCandidate = cand;
          listingError = "";
          break;
        }
      } catch (e: any) {
        if (this.isAuthError(e)) {
          listingError = "Hepsiburada Listing API yetkilendirme hatası (401/403): Entegratör yetkisi veya Servis Anahtarı geçersiz.";
          continue;
        }
        if (e.response?.status === 404 || e.response?.status === 400) {
          listingOk = true;
          workingListingCandidate = cand;
          listingError = "";
          break;
        }
        listingError = e.response?.data?.message || e.message || "Listing API bağlantı hatası";
      }
    }

    if (workingListingCandidate) {
      await this.persistWorkingAuth(workingListingCandidate, "listing");
    }

    const omsAuthFailed = !omsOk && (omsError.includes("401") || omsError.includes("403"));
    const listingAuthFailed = !listingOk && (listingError.includes("401") || listingError.includes("403"));
    const success = (omsOk || listingOk) && !omsAuthFailed && !listingAuthFailed;

    let errMsg = "";
    if (!success) {
      if (omsOk && listingAuthFailed) {
        errMsg = `Sipariş API bağlandı ancak İlan/Listing API yetkisi reddedildi (401/403). Entegratör (${apiKey}) yetkilerinizi kontrol edin.`;
      } else if (listingOk && omsAuthFailed) {
        errMsg = `İlan API bağlandı ancak Sipariş (OMS) API yetkisi reddedildi (401/403).`;
      } else {
        errMsg = omsError || listingError || "Hepsiburada API sunucusu istek yetkisini reddetti.";
      }
    }

    return {
      success,
      message: success
        ? "Hepsiburada API bağlantısı başarılı."
        : `Bağlantı başarısız: ${errMsg}`,
      error: success ? undefined : errMsg,
      details: {
        omsOk,
        listingOk,
        workingCandidate,
        workingListingCandidate,
        isTestMode: this.config.isTestMode,
        environment: this.config.isTestMode ? "Sandbox (Test)" : "Production",
        error: errMsg || undefined,
      },
    };
  }
}
