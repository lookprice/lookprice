import axios from "axios";

// This is a generic MySoft e-Document Wrapper based on typical UBL-TR Integrator setups.
// Note: Some endpoints might need to naturally adapt according to final API contracts of MySoft.

export class MySoftService {
  private baseUrl: string;
  private token: string | null = null;
  private tokenExpiry: Date | null = null;
  private credentials: {
    client_id?: string;
    client_secret?: string;
    ewaybill_test_client_id?: string;
    ewaybill_test_client_secret?: string;
    username?: string;
    password?: string;
    api_token?: string;
    tenant_id?: string;
    vkn?: string;
    sender_alias?: string;
    receiver_alias?: string;
    earchive_username?: string;
    earchive_uuid?: string;
    connector_guid?: string;
  };
  private lastTokenExpiresIn: number = 300;

  constructor(credentials: any) {
    let url = credentials.api_url || "https://edocumentapi.mysoft.com.tr/api";
    if (credentials.is_ewaybill_test_mode) {
      url = credentials.ewaybill_test_api_url || "https://test-edocumentapi.mysoft.com.tr/api";
    }
    if (url.endsWith("/")) url = url.slice(0, -1);
    this.baseUrl = url;
    this.credentials = credentials;
  }

  private static authBackoffMap = new Map<string, number>();
  private static authBackoffReasonMap = new Map<string, string>();

  public getAuthMode(): 'client_credentials' | 'password' | 'none' {
    const clientId = (this.credentials.client_id || '').trim();
    const clientSecret = (this.credentials.client_secret || '').trim();
    if (clientId && clientSecret) return 'client_credentials';

    const userKey = (this.credentials.username || this.credentials.earchive_username || '').trim();
    const passKey = (this.credentials.password || (this.credentials as any).api_token || '').trim();
    if (userKey && passKey) return 'password';

    return 'none';
  }

  private getAuthCacheKey(): string {
    if (this.getAuthMode() === 'client_credentials') {
      const clientId = (this.credentials.client_id || '').trim();
      const clientSecret = (this.credentials.client_secret || '').trim();
      return `${this.baseUrl}:cc:${clientId}:${clientSecret.slice(0, 4)}`;
    }
    const userKey = (this.credentials.username || this.credentials.earchive_username || '').trim();
    const passKey = (this.credentials.password || (this.credentials as any).api_token || '').trim();
    return `${this.baseUrl}:pw:${userKey}:${passKey.slice(0, 3)}`;
  }

  public isAuthBackedOff(): boolean {
    if (this.getAuthMode() === 'none') return true;
    const backoffUntil = MySoftService.authBackoffMap.get(this.getAuthCacheKey());
    return Boolean(backoffUntil && Date.now() < backoffUntil);
  }

  private markAuthBackoff(reason: string): void {
    const cacheKey = this.getAuthCacheKey();
    this.token = null;
    this.tokenExpiry = null;
    MySoftService.authBackoffMap.set(cacheKey, Date.now() + 60 * 60 * 1000);
    MySoftService.authBackoffReasonMap.set(cacheKey, reason);
    const authMode = this.getAuthMode();
    const identLabel = authMode === 'client_credentials'
      ? `client_id:${(this.credentials.client_id || '').trim().slice(0, 8)}...`
      : (this.credentials.username || this.credentials.earchive_username || '').trim();
    console.warn(`[MySoft] API erişim/yetki reddedildi (${identLabel}) — 60 dk bekleme moduna alındı: ${reason}`);
  }

  private isAuthConfigError(error: any): boolean {
    const raw = error?.response?.data
      ? (typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data))
      : String(error?.message || error || '');
    const lower = raw.toLowerCase();
    return (
      raw.includes('Kullanıcı tanımsızdır') ||
      raw.includes('Authentication Error') ||
      raw.includes('invalid_grant') ||
      raw.includes('invalid_client') ||
      raw.includes('unauthorized_client') ||
      raw.includes('kimlik doğrulaması başarısız') ||
      raw.includes('kimlik bilgileri geçersiz') ||
      raw.includes('tanımlanmamış') ||
      lower.includes('api kullanım yetkisi') ||
      lower.includes('yetkisi tanımlı değildir') ||
      lower.includes('yetkiniz bulunmamaktadır') ||
      lower.includes('api kullanım yetkiniz')
    );
  }

  // 1. Token Handling - Supports OAuth 2.0 client_credentials (Client ID / Client Secret) + legacy password fallback
  private async authenticate(forceFresh = false): Promise<string> {
    if (!forceFresh && this.token && this.tokenExpiry && this.tokenExpiry > new Date()) {
      return this.token;
    }

    const authMode = this.getAuthMode();
    if (authMode === 'none') {
      throw new Error("MySoft API erişim anahtarı (Client ID / Client Secret) veya kullanıcı bilgileri tanımlanmamış.");
    }

    const clientId = (this.credentials.client_id || '').trim();
    const clientSecret = (this.credentials.client_secret || '').trim();
    const userKey = (this.credentials.username || this.credentials.earchive_username || '').trim();
    const passKey = (this.credentials.password || (this.credentials as any).api_token || '').trim();

    const cacheKey = this.getAuthCacheKey();
    if (forceFresh) {
      this.token = null;
      this.tokenExpiry = null;
      MySoftService.authBackoffMap.delete(cacheKey);
      MySoftService.authBackoffReasonMap.delete(cacheKey);
    } else {
      const backoffUntil = MySoftService.authBackoffMap.get(cacheKey);
      if (backoffUntil && Date.now() < backoffUntil) {
        const reason = MySoftService.authBackoffReasonMap.get(cacheKey);
        throw new Error(reason || "MySoft API kimlik bilgileri geçersiz (Kullanıcı tanımsızdır).");
      }
    }

    try {
      // Use URLSearchParams for x-www-form-urlencoded format
      const params = new URLSearchParams();
      if (authMode === 'client_credentials') {
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        params.append('grant_type', 'client_credentials');
      } else {
        params.append('username', userKey);
        params.append('password', passKey);
        params.append('grant_type', 'password');
        if (this.credentials.connector_guid) {
          params.append('connector_guid', this.credentials.connector_guid);
        }
      }

      // Robust auth URL resolution
      let authUrl = "";
      if (this.baseUrl.includes('/api')) {
        authUrl = this.baseUrl.split('/api')[0] + '/oauth/token';
      } else {
        authUrl = this.baseUrl + '/oauth/token';
      }
      
      const config: any = {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 30000
      };

      const response = await axios.post(authUrl, params, config);

      if (response.data.access_token) {
        this.token = response.data.access_token;
        // MySoft OAuth 2.0 client_credentials tokens expire in 300 seconds (5 minutes).
        // Refresh proactively (20% buffer, capped at 60s) so 300s tokens never expire immediately.
        const expiresInSec = Number(response.data.expires_in) || 300;
        this.lastTokenExpiresIn = expiresInSec;
        const safetyBufferSec = Math.min(60, Math.max(10, Math.floor(expiresInSec * 0.2)));
        const effectiveTtlSec = Math.max(10, expiresInSec - safetyBufferSec);
        this.tokenExpiry = new Date(Date.now() + effectiveTtlSec * 1000);
        MySoftService.authBackoffMap.delete(cacheKey);
        MySoftService.authBackoffReasonMap.delete(cacheKey);
        return this.token;
      }
      throw new Error("Authentication response failed: No access_token returned");
    } catch (error: any) {
      const details = error.response?.data ? JSON.stringify(error.response.data) : error.message;
      const detailsStr = String(details);
      if (
        detailsStr.includes("Kullanıcı tanımsızdır") ||
        detailsStr.includes("Authentication Error") ||
        detailsStr.includes("invalid_grant") ||
        detailsStr.includes("invalid_client") ||
        detailsStr.includes("unauthorized_client")
      ) {
        // Back off for 60 minutes for invalid credentials to prevent background cron noise
        MySoftService.authBackoffMap.set(cacheKey, Date.now() + 60 * 60 * 1000);
        const identLabel = authMode === 'client_credentials' ? `client_id:${clientId.slice(0, 8)}...` : userKey;
        console.warn(`[MySoft] Kimlik doğrulama geçersiz (${identLabel}) — 60 dk bekleme moduna alındı.`);
      }
      throw new Error(`MySoft API kimlik doğrulaması başarısız: ${details}`);
    }
  }

  // 1b. Explicit Connection Test (bypasses backoff & throws real auth errors)
  public async testConnection(): Promise<{
    authMode: 'client_credentials' | 'password';
    expiresIn: number;
    taxpayerCheck: { isTaxpayer: boolean; title?: string; documentType: 'E-FATURA' | 'E-ARSIV' | 'UNKNOWN'; alias?: string; waybillAlias?: string };
  }> {
    await this.authenticate(true);
    const authMode = this.getAuthMode();
    if (authMode === 'none') {
      throw new Error("MySoft API erişim bilgileri eksik.");
    }
    const taxpayerCheck = await this.checkTaxpayer("4840843430");
    return {
      authMode,
      expiresIn: this.lastTokenExpiresIn,
      taxpayerCheck
    };
  }

  // 2. Taxpayer Query (Mükellef Sorgulama)
  async checkTaxpayer(vknTckn: string): Promise<{ isTaxpayer: boolean; title?: string; documentType: 'E-FATURA' | 'E-ARSIV' | 'UNKNOWN', alias?: string, waybillAlias?: string }> {
    try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };

      const url = `${this.baseUrl}/GeneralCard/getGibAccountModel?vknTckn=${vknTckn}`;
      console.log(`[MySoft DEBUG] Checking GIB account at: ${url}`);
      
      const response = await axios.get(url, config);
      const rawData = response.data;
      
      const data = rawData.Data || rawData.data;

      // If data is null, they are explicitly NOT an E-Invoice user
      if (!data) {
         console.log(`[MySoft checkTaxpayer] Taxpayer ${vknTckn} is NOT an E-Invoice user (returned null). Gracefully returning E-ARSIV.`);
         return { isTaxpayer: false, documentType: 'E-ARSIV' };
      }

      const title = data.gibAccountName || data.GibAccountName || "";
      let alias = "";
      let waybillAlias = "";

      // Extract alias
      const aliasList = data.gibAccountAliasList || data.GibAccountAliasList;
      if (Array.isArray(aliasList) && aliasList.length > 0) {
        // Look for a PK (Posta Kutusu) for E-Fatura
        // gibDocumentType = 1 (E-Fatura), aliasType = 1 (PK)
        const eFaturaPk = aliasList.find(a => a.gibDocumentType === 1 && a.aliasType === 1);
        if (eFaturaPk) {
           alias = eFaturaPk.alias || eFaturaPk.Alias;
        } else {
           // fallback to any pk
           const fallbackPk = aliasList.find(a => a.aliasType === 1) || aliasList[0];
           if (fallbackPk) alias = fallbackPk.alias || fallbackPk.Alias;
        }

        // Look for a PK (Posta Kutusu) for E-Waybill
        // gibDocumentType = 2 (E-Waybill), aliasType = 1 (PK)
        const eWaybillPk = aliasList.find(a => a.gibDocumentType === 2 && a.aliasType === 1);
        if (eWaybillPk) {
           waybillAlias = eWaybillPk.alias || eWaybillPk.Alias;
        }
      }

      console.log(`Taxpayer ${vknTckn} identified as E-FATURA with alias: ${alias}, Waybill PK: ${waybillAlias}`);
      return {
        isTaxpayer: true,
        title: title,
        documentType: 'E-FATURA',
        alias: alias,
        waybillAlias: waybillAlias
      };

    } catch (error: any) {
      if (!this.isAuthConfigError(error)) {
        console.error("MySoft Taxpayer Check Error:", error.response?.data || error.message);
      }
      return { isTaxpayer: false, documentType: 'UNKNOWN' };
    }
  }

  // 3. Create/Send Invoice (Standardized Outbox Implementation)
  async sendInvoice(invoiceData: any): Promise<{ isSuccess: boolean; ettn: string; message: string }> {
    try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        timeout: 30000
      };
      
      const targetUrl = `${this.baseUrl}/InvoiceOutbox/invoiceOutbox`;
      console.log(`[MySoft] Sending Invoice to: ${targetUrl}`);
      console.log(`[MySoft] Payload (summary): ETTN: ${invoiceData.ettn} | DocNo: ${invoiceData.docNo} | Type: ${invoiceData.eDocumentType} | Profile: ${invoiceData.profile} | InvType: ${invoiceData.invoiceType} | EArchiveType: ${invoiceData.earchiveType || '-'} | XsltName: ${invoiceData.xsltName || '-'} | XsltSet: ${invoiceData.xsltSetCode || '-'} | ConnectorGuid: ${invoiceData.connectorGuid || '-'} | GenXsltFallback: ${Boolean(invoiceData.isSendWithGeneralXsltIfDefaultNotExists)} | Tenant: ${invoiceData.tenantIdentifierNumber}`);
      
      const response = await axios.post(targetUrl, invoiceData, config);

      console.log(`[MySoft] Send Result:`, JSON.stringify(response.data).substring(0, 500));

      if (response.data.succeed === true || response.data.Succeed === true) {
         const data = response.data.data || response.data.Data;
         return {
            isSuccess: true,
            ettn: data?.invoiceETTN || invoiceData.ettn || "",
            message: response.data.message || response.data.Message || "Fatura başarıyla oluşturuldu ve kuyruğa alındı."
         };
      }
      
      const errorMsg = response.data.message || response.data.Message || "Entegratör bilinmeyen bir hata döndürdü.";
      throw new Error(errorMsg);

    } catch (error: any) {
      const apiErrorResponse = error.response?.data;
      let detailedMsg = error.message;
      if (apiErrorResponse) {
        // Handle structured error responses from MySoft
        if (typeof apiErrorResponse === 'object') {
          detailedMsg = apiErrorResponse.message || apiErrorResponse.Message || apiErrorResponse.description || apiErrorResponse.Description || JSON.stringify(apiErrorResponse);
          
          // Check for validation results or schematron errors
          if (apiErrorResponse.validationResults || apiErrorResponse.ValidationResults) {
             const results = apiErrorResponse.validationResults || apiErrorResponse.ValidationResults;
             if (Array.isArray(results)) {
                const innerErrors = results.map((r: any) => r.message || r.Message || r.description || r.Description).filter(Boolean).join(' | ');
                if (innerErrors) detailedMsg += " -> Detaylar: " + innerErrors;
             }
          }
        } else {
          detailedMsg = String(apiErrorResponse);
        }
      }
      console.error("[MySoft] Send Invoice Error:", detailedMsg);
      throw new Error(detailedMsg);
    }
  }

  // 4. Get Invoice Status (Fatura Durum Sorgulama)


  // 4. Get Invoice Status (Fatura Durum Sorgulama)
  async getInvoiceStatus(ettn: string): Promise<{ status: string; message: string; gibStatusCode?: string }> {
     try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };
      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
        config.headers['ApplicationId'] = this.credentials.tenant_id;
      }

      const response = await axios.get(`${this.baseUrl}/InvoiceOutbox/getInvoiceOutboxStatus?invoiceETTN=${ettn}`, config);

      const data = response.data.Data || response.data.data || response.data;
      return {
        status: data.StatusName || data.status || "UNKNOWN",
        message: data.StatusDescription || data.message || "",
        gibStatusCode: data.GibStatusCode
      };
    } catch (error: any) {
      if (!this.isAuthConfigError(error)) {
        console.error("MySoft Invoice Status Error:", error.response?.data || error.message);
      }
      throw new Error("Fatura durumu sorgulanamadı.");
    }
  }

  // 5. Delete Draft Invoice
  async deleteInvoiceDraft(ettn: string): Promise<boolean> {
    try {
      const token = await this.authenticate();
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };

      const response = await axios.post(`${this.baseUrl}/Invoice/deleteInvoiceDraft`, [String(ettn)], config);
      return response.data.succeed || response.data.Succeed;
    } catch (error: any) {
      console.error("MySoft Delete Draft Error:", error.response?.data || error.message);
      return false;
    }
  }

  // 6. Sign and Send Draft Invoice
  async signAndSendInvoiceDraft(ettn: string): Promise<boolean> {
    try {
      const token = await this.authenticate();
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };

      const response = await axios.post(`${this.baseUrl}/Invoice/invoiceDraftSignAndSend?invoiceETTN=${ettn}`, null, config);
      return response.data.succeed || response.data.Succeed;
    } catch (error: any) {
      console.error("MySoft Sign and Send Error:", error.response?.data || error.message);
      return false;
    }
  }

  // 7. Sync Inbox (Gelen Fatura Senkronizasyonu)
  async getIncomingInvoices(startDate: string, endDate: string, retryOnAuth = true): Promise<any[]> {
    try {
      const token = await this.authenticate();
      
      let lastApiError = null;
      let rawData: any[] = [];
      let success = false;

      // Date format variations: YYYY-MM-DD and DD.MM.YYYY
      const transformDate = (d: string) => {
        const parts = d.split('-');
        if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}`;
        return d;
      };

      const dateDDMMYYYY_start = transformDate(startDate);
      const dateDDMMYYYY_end = transformDate(endDate);

      // Variations of MySoft Inbox endpoints based on provided documentation and trial/error
      const tId = this.credentials.tenant_id;
      // Primary: Chunk date ranges into max 30-day windows to prevent hitting MySoft's 1000-item ceiling,
      // and query BOTH document date (isUseDocDate: true) and envelope arrival date (isUseDocDate: false).
      try {
        const fetchPeriod = async (wStart: string, wEnd: string, isDocDate: boolean) => {
          const resp = await axios.post(`${this.baseUrl}/InvoiceInbox/getInvoiceInboxListForPeriod`, {
            startDate: wStart + " 00:00:00",
            endDate: wEnd + " 23:59:59",
            afterValue: 0,
            limit: 1000,
            isUseDocDate: isDocDate,
            tenantIdentifierNumber: null
          }, {
            headers: {
              Authorization: token.toLowerCase().startsWith('bearer') ? token : `Bearer ${token}`,
              'Accept': 'application/json',
              'Content-Type': 'application/json'
            },
            timeout: 25000
          });
          const isSuccess = resp.data?.Succeed ?? resp.data?.succeed ?? resp.data?.Success ?? resp.data?.success ?? true;
          if (!isSuccess) {
            const msg = String(resp.data?.Message || resp.data?.message || '');
            if (this.isAuthConfigError(msg)) {
              return { authError: msg };
            }
            return null;
          }
          const d = resp.data?.Data || resp.data?.data || resp.data?.Items || resp.data?.items;
          return Array.isArray(d) ? d : null;
        };

        // Build 30-day windows if date span > 30 days
        const sDate = new Date(startDate);
        const eDate = new Date(endDate);
        const windows: { start: string; end: string }[] = [];

        if (isNaN(sDate.getTime()) || isNaN(eDate.getTime()) || sDate >= eDate) {
          windows.push({ start: startDate, end: endDate });
        } else {
          let curr = new Date(sDate);
          while (curr <= eDate) {
            let next = new Date(curr);
            next.setDate(next.getDate() + 29);
            if (next > eDate) next = new Date(eDate);

            windows.push({
              start: curr.toISOString().split('T')[0],
              end: next.toISOString().split('T')[0]
            });

            curr = new Date(next);
            curr.setDate(curr.getDate() + 1);
          }
        }

        const periodPromises: Promise<any>[] = [];
        for (const w of windows) {
          periodPromises.push(fetchPeriod(w.start, w.end, true).catch(() => null));
          periodPromises.push(fetchPeriod(w.start, w.end, false).catch(() => null));
        }

        const results = await Promise.all(periodPromises);
        const primaryAuthErr = results.find((r: any) => r && !Array.isArray(r) && typeof r.authError === 'string');
        if (primaryAuthErr) {
          this.markAuthBackoff(primaryAuthErr.authError);
          throw new Error(primaryAuthErr.authError);
        }
        const uMap = new Map();
        for (const resList of results) {
          if (Array.isArray(resList)) {
            for (const item of resList) {
              const u = typeof item === 'string' ? item.toLowerCase().trim() : (item.uuid || item.Uuid || item.ettn || item.Ettn || item.invoiceETTN || '').toString().toLowerCase().trim();
              if (u && !uMap.has(u)) uMap.set(u, item);
            }
          }
        }

        if (uMap.size > 0) {
          rawData = Array.from(uMap.values());
          success = true;
          console.log(`[MySoft] Inbox synced with limit 1000 (${windows.length} window(s), DocDate & EnvelopeDate combined). Found ${rawData.length} items.`);
        }
      } catch (err: any) {
        if (this.isAuthConfigError(err)) {
          throw err;
        }
        console.warn(`[MySoft] getInvoiceInboxListForPeriod primary call failed: ${err.message}`);
      }

      const syncOptions = success ? [] : [
        { 
          url: `${this.baseUrl}/InvoiceInbox/getInvoiceInboxListForPeriod`, 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          data: { 
            startDate: startDate + " 00:00:00", 
            endDate: endDate + " 23:59:59", 
            afterValue: 0, 
            limit: 1000,
            isUseDocDate: true,
            tenantIdentifierNumber: tId
          } 
        },
        { 
          url: `${this.baseUrl}/InvoiceInbox/getNewInvoiceInboxList`, 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          data: { afterValue: 0, limit: 1000, tenantIdentifierNumber: tId } 
        },
        { 
          url: `${this.baseUrl}/InvoiceInbox/getNewInvoiceInboxList`, 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' },
          data: { afterValue: 0, limit: 1000, tenantIdentifierNumber: null } 
        },
      ];

      const errors: string[] = [];
      let fatalAuthError: string | null = null;
      for (const opt of syncOptions) {
        try {
          console.log(`Trying MySoft Inbox Sync: ${opt.method} ${opt.url}`);
          const config: any = {
            headers: { 
              Authorization: token.toLowerCase().startsWith('bearer') ? token : `Bearer ${token}`,
              'Accept': 'application/json',
              ...(opt.headers || {})
            },
            timeout: 15000
          };

          const response = await axios.post(opt.url, opt.data, config);

          if (response.status === 200 && response.data) {
            // MySoft often returns Success: true/false inside a 200 OK
            const isSuccess = response.data.Succeed ?? response.data.succeed ?? response.data.Success ?? response.data.success ?? true;
            if (!isSuccess) {
               const msg = String(response.data.Message || response.data.message || "İşlem başarısız (Succeed: false)");
               if (this.isAuthConfigError(msg)) {
                 fatalAuthError = msg;
                 break;
               }
               console.log(`MySoft Inbox variation returned Succeed: false (${opt.url}): ${msg}`);
               errors.push(`${opt.method} ${opt.url.split('/').pop()}: [200] ${msg}`);
               continue;
            }

            let data = response.data.Data || response.data.data || response.data.Items || response.data.items;
            
            // If data is still null, but the root is an array
            if (data === undefined || data === null) {
              if (Array.isArray(response.data)) {
                data = response.data;
              } else if (response.data.value && Array.isArray(response.data.value)) {
                data = response.data.value;
              }
            } else if (!Array.isArray(data) && data.Items && Array.isArray(data.Items)) {
              // Handle { Data: { Items: [] } }
              data = data.Items;
            } else if (!Array.isArray(data) && data.items && Array.isArray(data.items)) {
              data = data.items;
            }
            
            if (data && Array.isArray(data)) {
              rawData = data;
              success = true;
              console.log(`Successfully synced inbox from ${opt.url} using ${opt.method}. Found ${data.length} items.`);
              break;
            } else {
              console.log(`MySoft Inbox variation returned 200 but no array found (${opt.url})`);
              errors.push(`${opt.method} ${opt.url.split('/').pop()}: [200] Beklenen liste formatı bulunamadı`);
            }
          }
        } catch (err: any) {
          lastApiError = err;
          const msg = err.response?.data?.Message || err.response?.data?.message || err.response?.data || err.message;
          const status = err.response?.status;
          console.log(`MySoft Inbox variation failed (${opt.url} ${opt.method}): [${status}] ${msg}`);
          
          if (status === 401 && retryOnAuth) {
            console.log("Authorization failed (401), refreshing token and retrying inbox sync...");
            this.token = null;
            return this.getIncomingInvoices(startDate, endDate, false);
          }

          if (this.isAuthConfigError(msg)) {
            fatalAuthError = String(msg);
            break;
          }

          errors.push(`${opt.method} ${opt.url.split('/').pop()}: [${status}] ${msg}`);
        }
      }

      if (fatalAuthError) {
        this.markAuthBackoff(fatalAuthError);
        throw new Error(fatalAuthError);
      }

      if (!success) {
        console.error("All sync variations failed. Errors tracked:", errors);
        throw new Error(`Entegratörün fatura listeleme servislerine ulaşılamadı. Hatalar: ${errors.join(' | ')}`);
      }
      
      // Map to normalized camelCase format for our route logic
      return rawData.map((item: any) => {
        // If item is just a string, it's likely the UUID itself
        if (typeof item === 'string') {
          return {
            ettn: item,
            documentNumber: "",
            issueDate: "",
            senderTitle: "",
            senderVkn: "",
            payableAmount: 0,
            currency: 'TRY',
            documentType: 'EFATURA',
            raw: item
          };
        }

        // Robust extraction from varied MySoft response structures
        const ettn = item.Uuid || item.uuid || item.ettn || item.Ettn || item.invoiceETTN || item.DocumentUUID || item.documentUUID || item.invoiceUuid || item.InvoiceUuid || "";
        const documentNumber = item.Id || item.id || item.documentNumber || item.DocumentNumber || item.invoiceID || item.documentId || item.DocumentId || item.InvoiceNumber || item.invoiceNumber || "";
        const issueDate = item.IssueDate || item.issueDate || item.Date || item.date || item.invoiceDate || item.DocumentDate || item.documentDate || item.ExecutionDate || item.executionDate || "";
        // Extract Ad and Soyad for sole proprietorships (Şahıs firmaları)
        const supplierObj = item.supplierInfo || item.accountingSupplierParty?.party || item.supplier || item;
        const personObj = supplierObj.person || supplierObj.Person || item.person || item.Person || {};
        const firstName = (supplierObj.firstName || supplierObj.FirstName || supplierObj.first_name || personObj.firstName || personObj.FirstName || item.firstName || item.FirstName || "").toString().trim();
        const familyName = (supplierObj.familyName || supplierObj.FamilyName || supplierObj.family_name || supplierObj.lastName || supplierObj.LastName || supplierObj.last_name || supplierObj.surname || supplierObj.Surname || personObj.familyName || personObj.FamilyName || personObj.lastName || personObj.LastName || item.familyName || item.FamilyName || item.lastName || item.LastName || item.surname || item.Surname || "").toString().trim();

        const partyName = (supplierObj.partyName || supplierObj.PartyName || item.partyName || item.PartyName || "").toString().trim();
        let rawSenderTitle = (partyName || item.SenderTitle || item.senderTitle || item.Title || item.title || item.senderName || item.SenderName || item.companyName || item.CompanyName || item.customerName || item.CustomerName || item.TaxpayerName || item.taxpayerName || "").toString().trim();

        let senderTitle = rawSenderTitle;
        if (firstName && familyName) {
          const fullPersonName = `${firstName} ${familyName}`;
          if (!rawSenderTitle || rawSenderTitle.toLowerCase() === firstName.toLowerCase()) {
            senderTitle = fullPersonName;
          } else if (!rawSenderTitle.toLowerCase().includes(familyName.toLowerCase())) {
            senderTitle = `${rawSenderTitle} ${familyName}`;
          }
        } else if (!senderTitle && firstName) {
          senderTitle = firstName;
        }

        const senderVkn = item.SenderVkn || item.senderVkn || item.Vkn || item.vkn || item.senderIdentifier || item.SenderVknTckn || item.senderVknTckn || item.CustomerVkn || item.customerVkn || item.vkntckn || item.VknTckn || item.TaxNumber || item.taxNumber || item.TaxId || item.taxId || "";
        const payableAmount = item.PayableAmount || item.payableAmount || item.Amount || item.amount || item.totalAmount || item.TotalAmount || item.GrandTotal || item.grandTotal || item.InvoiceAmount || item.invoiceAmount || 0;
        const taxAmount = item.TaxAmount || item.taxAmount || item.LineTotalTaxAmount || item.TotalTaxAmount || item.totalTaxAmount || 0;
        const baseAmount = item.LineExtensionAmount || item.lineExtensionAmount || item.TaxExclusiveAmount || item.taxExclusiveAmount || (Number(payableAmount) - Number(taxAmount)) || 0;
        const currency = item.CurrencyCode || item.currencyCode || item.Currency || item.currency || item.documentCurrencyCode || item.DocumentCurrencyCode || 'TRY';
        const documentType = item.InvoiceTypeCode || item.invoiceTypeCode || item.Type || item.type || item.eDocumentType || item.DocumentType || item.documentType || item.profileId || item.ProfileId || 'EFATURA';
        const exchangeRate = Number(item.PricingExchangeRate?.CalculationRate || item.pricingExchangeRate?.calculationRate || item.ExchangeRate || item.exchangeRate || item.CurrencyRate || item.currencyRate || 1);
        
        return {
          ettn,
          documentNumber,
          issueDate,
          senderTitle,
          senderVkn,
          payableAmount: Number(payableAmount) || 0,
          taxAmount: Number(taxAmount) || 0,
          baseAmount: Number(baseAmount) || 0,
          currency,
          documentType,
          exchangeRate,
          raw: item
        };
      });
    } catch (error: any) {
      throw new Error(`Gelen faturalar senkronize edilemedi: ${error.message}`);
    }
  }

  // 6. Send Application Response (Ticari Fatura Yanıtı - Kabul/Red)
  async sendApplicationResponse(ettn: string, status: 'APPROVED' | 'REJECTED', reason = ""): Promise<{ isSuccess: boolean; message: string }> {
    try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Accept": "application/json"
        },
        params: {
          invoiceETTN: ettn,
          reason: reason || (status === 'APPROVED' ? 'Fatura tarafımızca kabul edilmiştir.' : 'Fatura reddedilmiştir.'),
          notes: reason || (status === 'APPROVED' ? 'Fatura tarafımızca kabul edilmiştir.' : 'Fatura reddedilmiştir.')
        }
      };

      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
        config.headers['ApplicationId'] = this.credentials.tenant_id;
      }
      if (this.credentials.vkn) {
        config.params.tenantIdentifierNumber = this.credentials.vkn;
      }

      const endpoint = status === 'APPROVED' ? 'AcceptInvoice' : 'DenyInvoice';
      console.log(`Sending MySoft Application Response (${status}) for ${ettn} via GET to: ${this.baseUrl}/InvoiceInbox/${endpoint}`);
      
      const response = await axios.get(`${this.baseUrl}/InvoiceInbox/${endpoint}`, config);

      const isSucceed = response.data?.succeed === true || response.data?.Succeed === true;
      if (isSucceed) {
         return {
            isSuccess: true,
            message: response.data.message || response.data.Message || "Yanıt başarıyla iletildi."
         };
      }
      
      throw new Error(response.data?.message || response.data?.Message || "Uygulama yanıtı iletilemedi.");
    } catch (error: any) {
      const apiError = error.response?.data?.message || error.response?.data?.Message || error.message;
      console.error("MySoft Application Response Error:", apiError);
      throw new Error(apiError);
    }
  }

  // 7. Cancel Invoice (e-Archive Cancellation)
  async cancelInvoice(ettn: string, reason: string, eDocumentType?: string): Promise<{ isSuccess: boolean; message: string }> {
    try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: {
          Authorization: `Bearer ${token}`
        }
      };
      
      const normalizedCancelType = String(eDocumentType || '').trim().toLocaleUpperCase('tr-TR').replace(/Ş/g, 'S').replace(/İ/g, 'I');
      if (normalizedCancelType === 'E-ARSIV' || normalizedCancelType === 'E-ARCHIVE' || normalizedCancelType === 'EARSIV' || normalizedCancelType === 'EARSIVFATURA') {
          console.log(`Cancelling MySoft E-Archive Invoice for ${ettn}`);
          const dateStr = new Date().toISOString().split('T')[0];
          const storeVkn = this.credentials.vkn;
          // Use GET /InvoiceOutbox/cancelEarchiveInvoice with a valid cancelType like KEP
          const res = await axios.get(`${this.baseUrl}/InvoiceOutbox/cancelEarchiveInvoice?invoiceETTN=${ettn}&cancelDate=${dateStr}&cancelType=KEP&notes=${encodeURIComponent(reason)}&tenantIdentifierNumber=${storeVkn}`, config);
          
          if (res.data.succeed === true) {
             return {
                isSuccess: true,
                message: res.data.message || "E-Arşiv faturası başarıyla iptal edildi."
             };
          }
          throw new Error(res.data.message || "E-Arşiv fatura iptal edilemedi.");
      } else {
          // E-Fatura iptal / Cancel Invoice generic
          config.headers["Content-Type"] = "application/json";
          const payload = {
            invoiceETTN: ettn,
            reason: reason
          };
    
          console.log(`Cancelling MySoft Invoice for ${ettn} at: ${this.baseUrl}/InvoiceOutbox/cancelInvoice`);
          
          const response = await axios.post(`${this.baseUrl}/InvoiceOutbox/cancelInvoice`, payload, config);
    
          if (response.data.succeed === true) {
             return {
                isSuccess: true,
                message: response.data.message || "Fatura başarıyla iptal edildi."
             };
          }
          throw new Error(response.data.message || "Fatura iptal edilemedi.");
      }
    } catch (error: any) {
      const apiError = error.response?.data?.message || error.response?.data?.Message || error.message;
      console.error("MySoft Cancel Invoice Error:", apiError);
      throw new Error(apiError);
    }
  }

  // 8. Get Invoice Details by UUID
  async getInvoiceDetailsByUuid(ettn: string): Promise<any> {
    try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        timeout: 15000
      };
      
      const tId = this.credentials.tenant_id;
      const storeVkn = this.credentials.vkn;
      
      // Try a few variations for detail fetch based on documentation and successful list patterns
      const variations = [
        // 1. getInvoiceInboxModel (Common MySoft endpoint for structured data)
        { url: `${this.baseUrl}/InvoiceInbox/getInvoiceInboxModel`, method: 'GET', params: { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn } },
        { url: `${this.baseUrl}/InvoiceInbox/getInvoiceInboxModel`, method: 'GET', params: { invoiceETTN: ettn, tenantIdentifierNumber: null } },
        { url: `${this.baseUrl}/InvoiceInbox/getInvoiceInboxModel`, method: 'GET', params: { invoiceETTN: ettn, tenantIdentifierNumber: tId } },
        
        // 2. Older / alternate endpoints
        { url: `${this.baseUrl}/InvoiceInbox/GetInvoiceInboxDetail`, method: 'GET', params: { uuid: ettn, tenantIdentifierNumber: storeVkn } },
        { url: `${this.baseUrl}/Invoice/GetInvoiceByUuid`, method: 'GET', params: { uuid: ettn, tenantIdentifierNumber: storeVkn } },
        
        // 3. Document details fetch (often returns UBL or JSON model)
        { url: `${this.baseUrl}/InvoiceInbox/GetInvoiceDetailByUuid`, method: 'GET', params: { uuid: ettn, tenantIdentifierNumber: storeVkn } },
        { url: `${this.baseUrl}/InvoiceInbox/GetInvoice`, method: 'GET', params: { id: ettn } }
      ];
      
      for (const opt of variations as any[]) {
        try {
          console.log(`Trying MySoft Invoice Details: ${opt.method} ${opt.url}`);
          let response;
          if (opt.method === 'GET') {
            response = await axios.get(opt.url, { ...config, params: opt.params });
          } else {
            response = await axios.post(opt.url, opt.data || {}, config);
          }

          if (response.status === 200 && response.data) {
             const isSuccess = response.data.Succeed ?? response.data.succeed ?? response.data.Success ?? response.data.success ?? true;
             if (!isSuccess) {
                console.log(`MySoft Details variation returned Succeed: false (${opt.url})`);
                continue;
             }
             const data = response.data.Data || response.data.data || response.data;
             if (data) {
                console.log(`Successfully fetched details from ${opt.url}`);
                return data;
             }
          }
        } catch (e: any) {
          console.log(`MySoft Details variation failed (${opt.url}): ${e.message}`);
        }
      }
      throw new Error(`Detaylar alınamadı: ${ettn}`);
    } catch (error: any) {
      console.error("MySoft Invoice Details Error:", error.message);
      return null;
    }
  }

  // 7. Get Invoice HTML
  async getInvoiceHtml(ettn: string, invoiceNumber?: string, docType?: string, isPurchase?: boolean): Promise<string> {
    try {
      const token = await this.authenticate();
      const tId = this.credentials.tenant_id;
      const storeVkn = this.credentials.vkn;
      const normalizedDocType = String(docType || '').trim().toLocaleUpperCase('tr-TR').replace(/Ş/g, 'S').replace(/İ/g, 'I');
      const isEArchive = normalizedDocType === 'E-ARSIV' || normalizedDocType === 'E-ARCHIVE' || normalizedDocType === 'EARSIV' || normalizedDocType === 'EARSIVFATURA';
      const isEInvoice = normalizedDocType === 'E-FATURA' || normalizedDocType === 'EFATURA';
      const mysoftDocType = isEArchive ? 'EARSIVFATURA' : (isEInvoice ? 'EFATURA' : undefined);
      
      const config: any = {
        headers: { 
          Authorization: token.toLowerCase().startsWith('bearer') ? token : `Bearer ${token}` 
        },
        responseType: 'arraybuffer',
        timeout: 5000
      };

      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
        config.headers['ApplicationId'] = this.credentials.tenant_id;
      }

      const attempts: { url: string; method: 'get' | 'post'; params: any }[] = [];
      const seen = new Set<string>();

      function addAttempt(url: string, method: 'get' | 'post', params: any) {
        const hash = `${method}:${url.toLowerCase()}:${JSON.stringify(params).toLowerCase()}`;
        if (!seen.has(hash)) {
          seen.add(hash);
          attempts.push({ url, method, params });
        }
      }

      // 1. High-Priority Direct Paths
      if (isPurchase) {
        // Incoming Purchase Invoices (usually GET to Inbox)
        addAttempt(`${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTMLAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
        addAttempt(`${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTMLAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: tId });
        addAttempt(`${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTMLAsZip`, 'get', { invoiceETTN: ettn });
        addAttempt(`${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTMLAsZip`, 'get', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
        addAttempt(`${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTML`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
      } else {
        // Outgoing Sales Invoices
        if (isEArchive) {
          // Try Outbox Drafts first (for newly created drafts)
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxDraftHTMLAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxDraftHTMLAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: tId });
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxDraftHTMLAsZip`, 'post', { invoiceUuid: ettn, tenantIdentifierNumber: storeVkn });
          
          // Try Sent E-Arşiv (via GET to Outbox or custom E-Arşiv endpoint)
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTMLAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
          addAttempt(`${this.baseUrl}/EArchiveInvoice/GetEArchiveInvoiceHTMLAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
          addAttempt(`${this.baseUrl}/EArchive/GetEArchiveInvoiceHTMLAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
        } else {
          // Sent E-Fatura (via GET to Outbox)
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTMLAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTMLAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: tId });
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTMLAsZip`, 'get', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
          
          // Fallbacks for E-Fatura sales
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTMLAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
          addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxDraftHTMLAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
        }
      }

      // 2. Generic Fallbacks for maximum robustness
      const fallbackUrls = [
        `${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTMLAsZip`,
        `${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxDraftHTMLAsZip`,
        `${this.baseUrl}/EArchiveInvoice/GetEArchiveInvoiceHTMLAsZip`,
        `${this.baseUrl}/EArchive/GetEArchiveInvoiceHTMLAsZip`,
        `${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTMLAsZip`,
        `${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxHTML`,
        `${this.baseUrl}/InvoiceInbox/GetInvoiceInboxHTML`,
        `${this.baseUrl}/Invoice/GetInvoiceHTML`
      ];

      const fallbackParams: any[] = [
        { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn },
        { invoiceUuid: ettn, tenantIdentifierNumber: storeVkn },
        { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn },
        { invoiceETTN: ettn, InvoiceETTN: ettn },
        { invoiceUuidList: [ettn], tenantIdentifierNumber: storeVkn },
        { InvoiceUuid: ettn, EDocumentType: isEArchive ? 2 : 1 }
      ];

      if (invoiceNumber) {
        fallbackParams.push({ invoiceNumber: invoiceNumber });
        fallbackParams.push({ invoiceNumber: invoiceNumber, tenantIdentifierNumber: storeVkn });
        fallbackParams.push({ invoiceID: invoiceNumber });
        fallbackParams.push({ invoiceNo: invoiceNumber });
      }

      const fallbackMethods: ('get' | 'post')[] = ['get', 'post'];

      for (const url of fallbackUrls) {
        for (const params of fallbackParams) {
          for (const method of fallbackMethods) {
            addAttempt(url, method, params);
          }
        }
      }

      console.log(`[HTML-FETCH] Smart scheduler prepared ${attempts.length} unique combinations.`);

      // 3. Execution of attempts
      for (let i = 0; i < attempts.length; i++) {
        const { url, method, params } = attempts[i];
        try {
          let response;
          if (method === 'get') {
            response = await axios.get(url, { ...config, params });
          } else {
            response = await axios.post(url, params, config);
          }

          if (response.status === 200 && response.data) {
            const buffer = Buffer.from(response.data);
            
            // Handle JSON response
            if (buffer.length > 0 && buffer[0] === 123) { // 123 is '{'
              try {
                const jsonObj = JSON.parse(buffer.toString('utf8'));
                const isSuccess = jsonObj.succeed ?? jsonObj.Succeed ?? jsonObj.success ?? jsonObj.Success ?? true;
                
                if (isSuccess) {
                  const base64Data = jsonObj.data || jsonObj.Data || jsonObj.html || jsonObj.Html;
                  if (base64Data && typeof base64Data === 'string' && base64Data.length > 50) {
                    const decoded = Buffer.from(base64Data, 'base64');
                    // Check if zip
                    if (decoded.length > 2 && decoded[0] === 0x50 && decoded[1] === 0x4B) {
                      const AdmZip = (await import('adm-zip')).default;
                      const zip = new AdmZip(decoded);
                      for (const entry of zip.getEntries()) {
                        const content = entry.getData().toString('utf8');
                        if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                           console.log(`[HTML-FETCH] SUCCESS from JSON[base64->zip] via ${url}`);
                           return content;
                        }
                      }
                    } else {
                      const content = decoded.toString('utf8');
                      if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                         console.log(`[HTML-FETCH] SUCCESS from JSON[base64->string] via ${url}`);
                         return content;
                      }
                    }
                  }
                } else {
                  console.log(`[HTML-FETCH] JSON-Failure from ${url}: ${jsonObj.message || 'unknown error'}`);
                }
              } catch (jsonErr) {
                // Not valid JSON, continue
              }
            }
            
            // Handle direct ZIP
            if (buffer.length > 2 && buffer[0] === 0x50 && buffer[1] === 0x4B) {
              const AdmZip = (await import('adm-zip')).default;
              const zip = new AdmZip(buffer);
              for (const entry of zip.getEntries()) {
                const content = entry.getData().toString('utf8');
                if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                  console.log(`[HTML-FETCH] SUCCESS from Direct ZIP via ${url}`);
                  return content;
                }
              }
            }
            
            // Handle direct HTML/XML
            const contentStr = buffer.toString('utf8');
            if (contentStr.includes('<html') || contentStr.includes('<body') || contentStr.includes('<?xml')) {
              console.log(`[HTML-FETCH] SUCCESS from Direct String via ${url}`);
              return contentStr;
            }
          }
        } catch (e: any) {
          // Request failed, continue to next attempt silently
        }
      }

      throw new Error("Fatura görseli bulunamadı.");
    } catch (error: any) {
      console.error("MySoft HTML Error:", error.message);
      throw new Error(error.message);
    }
  }

  // 7b. Get Outbox Invoice PDF (Additive method for Marketplace Automatic Invoice Upload)
  async getInvoicePdf(ettn: string, docType?: string): Promise<Buffer | null> {
    if (!ettn || !String(ettn).trim()) return null;
    try {
      const token = await this.authenticate();
      const tId = this.credentials.tenant_id;
      const storeVkn = this.credentials.vkn;
      const normalizedDocType = String(docType || '').trim().toLocaleUpperCase('tr-TR').replace(/Ş/g, 'S').replace(/İ/g, 'I');
      const isEArchive = normalizedDocType === 'E-ARSIV' || normalizedDocType === 'E-ARCHIVE' || normalizedDocType === 'EARSIV' || normalizedDocType === 'EARSIVFATURA';

      const config: any = {
        headers: {
          Authorization: token.toLowerCase().startsWith('bearer') ? token : `Bearer ${token}`
        },
        responseType: 'arraybuffer',
        timeout: 12000
      };
      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
        config.headers['ApplicationId'] = this.credentials.tenant_id;
      }

      const attempts: { url: string; method: 'get' | 'post'; params: any }[] = [];
      const seen = new Set<string>();
      const addAttempt = (url: string, method: 'get' | 'post', params: any) => {
        const key = `${method}:${url.toLowerCase()}:${JSON.stringify(params).toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          attempts.push({ url, method, params });
        }
      };

      if (isEArchive) {
        addAttempt(`${this.baseUrl}/EArchiveInvoice/GetEArchiveInvoicePDFAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
        addAttempt(`${this.baseUrl}/EArchiveInvoice/GetEArchiveInvoicePDFAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
        addAttempt(`${this.baseUrl}/EArchive/GetEArchiveInvoicePDFAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
      }
      addAttempt(`${this.baseUrl}/InvoiceOutbox/getInvoiceOutboxPdfAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
      addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxPDFAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });
      addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxPDFAsZip`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: tId });
      addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxPDFAsZip`, 'get', { invoiceETTN: ettn });
      addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxPDFAsZip`, 'post', { InvoiceUuid: ettn, TenantIdentifierNumber: storeVkn });
      addAttempt(`${this.baseUrl}/InvoiceOutbox/GetInvoiceOutboxPDF`, 'get', { invoiceETTN: ettn, tenantIdentifierNumber: storeVkn });

      const extractPdfBuffer = (rawBuf: Buffer): Buffer | null => {
        if (!rawBuf || rawBuf.length < 16) return null;
        // Direct PDF header (%PDF)
        if (rawBuf[0] === 0x25 && rawBuf[1] === 0x50 && rawBuf[2] === 0x44 && rawBuf[3] === 0x46) {
          return rawBuf;
        }
        // Direct ZIP header (PK)
        if (rawBuf[0] === 0x50 && rawBuf[1] === 0x4b) {
          try {
            const zip = new AdmZip(rawBuf);
            for (const entry of zip.getEntries()) {
              const entryBuf = entry.getData();
              if (
                entry.entryName.toLowerCase().endsWith('.pdf') ||
                (entryBuf.length > 4 && entryBuf[0] === 0x25 && entryBuf[1] === 0x50 && entryBuf[2] === 0x44 && entryBuf[3] === 0x46)
              ) {
                return entryBuf;
              }
            }
          } catch {
            return null;
          }
        }
        // JSON envelope with base64 PDF or base64 ZIP
        const str = rawBuf.toString('utf8').trim();
        if (str.startsWith('{')) {
          try {
            const jsonObj = JSON.parse(str);
            const b64 = jsonObj?.data || jsonObj?.Data || jsonObj?.pdf || jsonObj?.Pdf;
            if (typeof b64 === 'string' && b64.length > 20) {
              const decoded = Buffer.from(b64, 'base64');
              return extractPdfBuffer(decoded);
            }
          } catch {
            return null;
          }
        }
        return null;
      };

      for (const { url, method, params } of attempts) {
        try {
          const response = method === 'get'
            ? await axios.get(url, { ...config, params })
            : await axios.post(url, params, config);
          if (response.data) {
            const pdf = extractPdfBuffer(Buffer.from(response.data));
            if (pdf) {
              console.log(`[PDF-FETCH] SUCCESS from ${url} (${pdf.length} bytes)`);
              return pdf;
            }
          }
        } catch {
          // silently try next MySoft PDF endpoint variant
        }
      }
      return null;
    } catch (err: any) {
      console.warn(`[PDF-FETCH] MySoft PDF unavailable for ${ettn}:`, err?.message || err);
      return null;
    }
  }

  // --- E-İRSALİYE (Waybill / DespatchAdvice) METHODS ---

  // 1. Send E-Waybill (Sevk İrsaliyesi Gönderimi)
  async sendWaybill(waybillData: any): Promise<{ isSuccess: boolean; ettn: string; message: string }> {
    try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        timeout: 30000
      };

      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
        config.headers['ApplicationId'] = this.credentials.tenant_id;
      }
      
      const targetUrl = `${this.baseUrl}/DespatchOutbox/despatchOutbox`;
      console.log(`[MySoft] Sending Waybill (e-Irsaliye) to: ${targetUrl}`);
      console.log(`[MySoft] Waybill Payload (summary): ETTN: ${waybillData.ettn} | DocNo: ${waybillData.docNo}`);
      
      const response = await axios.post(targetUrl, waybillData, config);

      console.log(`[MySoft] Waybill Send Result:`, JSON.stringify(response.data).substring(0, 500));

      if (response.data.succeed === true || response.data.Succeed === true) {
         const data = response.data.data || response.data.Data;
         return {
            isSuccess: true,
            ettn: data?.despatchETTN || waybillData.ettn || "",
            message: response.data.message || response.data.Message || "E-İrsaliye başarıyla oluşturuldu ve kuyruğa alındı."
         };
      }
      
      const errorMsg = response.data.message || response.data.Message || "Entegratör bilinmeyen bir hata döndürdü.";
      throw new Error(errorMsg);

    } catch (error: any) {
      const apiErrorResponse = error.response?.data;
      let detailedMsg = error.message;
      if (apiErrorResponse) {
        // Handle structured error responses from MySoft
        if (typeof apiErrorResponse === 'object') {
          detailedMsg = apiErrorResponse.message || apiErrorResponse.Message || apiErrorResponse.description || apiErrorResponse.Description || JSON.stringify(apiErrorResponse);
          
          // Check for validation results or schematron errors (common in e-Waybill)
          if (apiErrorResponse.validationResults || apiErrorResponse.ValidationResults) {
             const results = apiErrorResponse.validationResults || apiErrorResponse.ValidationResults;
             if (Array.isArray(results)) {
                const innerErrors = results.map((r: any) => r.message || r.Message || r.description || r.Description).filter(Boolean).join(' | ');
                if (innerErrors) detailedMsg += " -> Detaylar: " + innerErrors;
             }
          }
        } else {
          detailedMsg = String(apiErrorResponse);
        }
      }
      console.error("[MySoft] Send Waybill Error:", detailedMsg);
      throw new Error(detailedMsg);
    }
  }

  // 4. Get Waybill Status (E-İrsaliye Durum Sorgulama)
  async getWaybillStatus(ettn: string): Promise<{ status: string; message: string; gibStatusCode?: string }> {
     try {
      const token = await this.authenticate();
      
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };
      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
        config.headers['ApplicationId'] = this.credentials.tenant_id;
      }

      const response = await axios.get(`${this.baseUrl}/DespatchOutbox/getDespatchOutboxStatus?despatchETTN=${ettn}`, config);

      const data = response.data.Data || response.data.data || response.data;
      return {
        status: data.StatusName || data.status || "UNKNOWN",
        message: data.StatusDescription || data.message || "",
        gibStatusCode: data.GibStatusCode
      };
    } catch (error: any) {
      console.error("MySoft Waybill Status Error:", error.response?.data || error.message);
      throw new Error("E-İrsaliye durumu sorgulanamadı.");
    }
  }

  // 6. Get Waybill Response (E-İrsaliye Yanıt Sorgulama)
  async getWaybillResponse(ettn: string): Promise<any[]> {
    try {
      const token = await this.authenticate();
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };
      if (this.credentials.tenant_id) {
        config.headers['TenantId'] = this.credentials.tenant_id;
      }
      const response = await axios.get(`${this.baseUrl}/DespatchOutbox/getDespatchOutboxResponseList?despatchETTN=${ettn}`, config);
      return response.data.Data || response.data.data || [];
    } catch (error: any) {
      console.error("MySoft Waybill Response Error:", error.message);
      return [];
    }
  }

  // 7. Get Waybill List
  async getWaybillList(startDate: string, endDate: string): Promise<any[]> {
    try {
      const token = await this.authenticate();
      const config: any = {
        headers: { Authorization: `Bearer ${token}` }
      };
      // Try getDespatchOutboxList variation
      const response = await axios.post(`${this.baseUrl}/DespatchOutbox/getDespatchOutboxList`, {
        startDate: startDate + " 00:00:00",
        endDate: endDate + " 23:59:59",
        pageIndex: 0,
        pageSize: 100
      }, config);

      return response.data.Data || response.data.data || [];
    } catch (error: any) {
      console.error("MySoft Waybill List Error:", error.message);
      return [];
    }
  }

  // 6. Get Waybill HTML representation (Sent)
  async getWaybillHtml(ettn: string, notes?: string): Promise<string> {
    try {
      const token = await this.authenticate();
      const tId = this.credentials.tenant_id;
      const storeVkn = this.credentials.vkn;

      const config: any = {
        headers: { 
          Authorization: token.toLowerCase().startsWith('bearer') ? token : `Bearer ${token}` 
        },
        responseType: 'arraybuffer',
        timeout: 15000
      };

      if (tId) {
        config.headers['TenantId'] = tId;
        config.headers['ApplicationId'] = tId;
      }

      const endpoints = [
        `${this.baseUrl}/DespatchOutbox/getDespatchOutboxHTMLAsZip`,
        `${this.baseUrl}/DespatchInbox/getDespatchInboxHTMLAsZip`,
        `${this.baseUrl}/DespatchOutbox/getDespatchOutboxHTML`,
        `${this.baseUrl}/DespatchInbox/getDespatchInboxHTML`,
        `${this.baseUrl}/DespatchOutbox/GetDespatchOutboxPDFAsZip`,
      ];

      const paramVariations: any[] = [
        { despatchETTN: ettn },
        { despatchETTN: ettn, tenantIdentifierNumber: storeVkn },
        { despatchETTN: ettn, tenantIdentifierNumber: tId },
        { ettn: ettn },
        { uuid: ettn }
      ];

      for (const url of endpoints) {
        for (const params of paramVariations) {
          try {
            console.log(`[WAYBILL-HTML-FETCH] Trying URL: ${url} with params: ${JSON.stringify(params)}`);
            const response = await axios.get(url, { ...config, params });
            
            if (response.status === 200 && response.data) {
              const buffer = Buffer.from(response.data);
              
              // Handle JSON response
              if (buffer.length > 0 && buffer[0] === 123) { // '{'
                const jsonObj = JSON.parse(buffer.toString('utf8'));
                const isSuccess = jsonObj.succeed ?? jsonObj.Succeed ?? jsonObj.success ?? jsonObj.Success ?? true;
                if (isSuccess) {
                  const base64Data = jsonObj.data || jsonObj.Data || jsonObj.html || jsonObj.Html;
                  if (base64Data && typeof base64Data === 'string') {
                    const decoded = Buffer.from(base64Data, 'base64');
                    if (decoded.length > 2 && decoded[0] === 0x50 && decoded[1] === 0x4B) { // ZIP
                      const AdmZip = (await import('adm-zip')).default;
                      const zip = new AdmZip(decoded);
                      for (const entry of zip.getEntries()) {
                        const content = entry.getData().toString('utf8');
                        if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                          return content
                            .replace(/charset=utf-16/gi, 'charset=utf-8')
                            .replace(/<b>\s*(?:&nbsp;|\u00a0|\s)*Not:\s*<\/b>\s*İrsaliye\s+Yerine\s+Geçer\.?(?:<br\s*\/?>)*/gi, '')
                            .replace(/İrsaliye\s+Yerine\s+Geçer\.?/gi, '');
                        }
                      }
                    } else {
                      const content = decoded.toString('utf8');
                      if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                        return content
                          .replace(/charset=utf-16/gi, 'charset=utf-8')
                          .replace(/<b>\s*(?:&nbsp;|\u00a0|\s)*Not:\s*<\/b>\s*İrsaliye\s+Yerine\s+Geçer\.?(?:<br\s*\/?>)*/gi, '')
                          .replace(/İrsaliye\s+Yerine\s+Geçer\.?/gi, '');
                      }
                    }
                  }
                }
                continue;
              }

              // Handle direct ZIP
              if (buffer.length > 2 && buffer[0] === 0x50 && buffer[1] === 0x4B) {
                const AdmZip = (await import('adm-zip')).default;
                const zip = new AdmZip(buffer);
                for (const entry of zip.getEntries()) {
                  const content = entry.getData().toString('utf8');
                  if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                    return content
                      .replace(/charset=utf-16/gi, 'charset=utf-8')
                      .replace(/<b>\s*(?:&nbsp;|\u00a0|\s)*Not:\s*<\/b>\s*İrsaliye\s+Yerine\s+Geçer\.?(?:<br\s*\/?>)*/gi, '')
                      .replace(/İrsaliye\s+Yerine\s+Geçer\.?/gi, '');
                  }
                }
              }

              // Handle direct HTML
              const content = buffer.toString('utf8');
              if (content.includes('<html') || content.includes('<body') || content.includes('<?xml')) {
                return content
                  .replace(/charset=utf-16/gi, 'charset=utf-8')
                  .replace(/<b>\s*(?:&nbsp;|\u00a0|\s)*Not:\s*<\/b>\s*İrsaliye\s+Yerine\s+Geçer\.?(?:<br\s*\/?>)*/gi, '')
                  .replace(/İrsaliye\s+Yerine\s+Geçer\.?/gi, '');
              }
            }
          } catch (e) { /* continue */ }
        }
      }
      
      throw new Error("İrsaliye görseli bulunamadı.");
    } catch (error: any) {
      console.warn("MySoft Waybill HTML Fetch issue:", error.message);
      return `<html><body><h3>E-İRSALİYE BELGESİ</h3><p>ETTN: ${ettn}</p><div style="margin-top:20px; white-space:pre-wrap;"><strong>NOTLAR:</strong><br/>${notes || ''}</div></body></html>`;
    }
  }

  // 7. Get Waybill Preview HTML (MySoft Swagger v8: /DespatchOutbox/getDespatchOutboxDraftHTMLAsZip)
  async getWaybillPreviewHtml(ublData: any): Promise<string> {
    try {
      const token = await this.authenticate();
      const config: any = {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      };

      console.log(`[MySoft] Fetching Waybill Draft Preview HTML as Zip...`);
      const response = await axios.post(`${this.baseUrl}/DespatchOutbox/getDespatchOutboxDraftHTMLAsZip`, ublData, config);
      const data = response.data;
      const isSucceed = data?.succeed ?? data?.Succeed ?? false;
      const base64Zip = data?.data || data?.Data;

      if (isSucceed && base64Zip) {
        const zipBuffer = Buffer.from(base64Zip, 'base64');
        // Check if ZIP magic bytes (PK = 0x50, 0x4b)
        if (zipBuffer.length > 2 && zipBuffer[0] === 0x50 && zipBuffer[1] === 0x4b) {
          const AdmZip = (await import('adm-zip')).default;
          const zip = new AdmZip(zipBuffer);
          const entries = zip.getEntries();
          for (const entry of entries) {
            if (!entry.isDirectory) {
              const htmlContent = entry.getData().toString('utf8');
              return htmlContent
                .replace(/charset=utf-16/gi, 'charset=utf-8')
                .replace(/<b>\s*(?:&nbsp;|\u00a0|\s)*Not:\s*<\/b>\s*İrsaliye\s+Yerine\s+Geçer\.?(?:<br\s*\/?>)*/gi, '')
                .replace(/İrsaliye\s+Yerine\s+Geçer\.?/gi, '');
            }
          }
        }
        return zipBuffer.toString('utf8')
          .replace(/charset=utf-16/gi, 'charset=utf-8')
          .replace(/<b>\s*(?:&nbsp;|\u00a0|\s)*Not:\s*<\/b>\s*İrsaliye\s+Yerine\s+Geçer\.?(?:<br\s*\/?>)*/gi, '')
          .replace(/İrsaliye\s+Yerine\s+Geçer\.?/gi, '');
      }

      throw new Error(data?.message || data?.Message || "Önizleme oluşturulamadı.");
    } catch (error: any) {
      const errMsg = error.response?.data?.message || error.response?.data?.Message || error.message;
      console.error("MySoft Waybill Preview Error:", errMsg);
      throw new Error(errMsg);
    }
  }

  // 8. Control Waybill (Şema/Şematron Kontrolü - MySoft Swagger v8)
  async controlWaybill(ublData: any): Promise<{ isSuccess: boolean; message: string; details?: any }> {
    try {
      const token = await this.authenticate();
      const config: any = {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      };

      console.log(`[MySoft] Generating Draft XML for Waybill Schema/Schematron Check...`);
      const xmlRes = await axios.post(`${this.baseUrl}/DespatchOutbox/getDespatchOutboxDraftXMLAsZip`, ublData, config);
      const xmlData = xmlRes.data;
      const xmlSucceed = xmlData?.succeed ?? xmlData?.Succeed ?? false;
      const base64Zip = xmlData?.data || xmlData?.Data;

      if (!xmlSucceed || !base64Zip) {
        return {
          isSuccess: false,
          message: xmlData?.message || xmlData?.Message || "Taslak UBL XML oluşturulamadı."
        };
      }

      console.log(`[MySoft] Validating Waybill UBL via checkSchemaSchematronForDespatchUBL...`);
      const checkRes = await axios.post(`${this.baseUrl}/DespatchOutbox/checkSchemaSchematronForDespatchUBL`, {
        despatchAdviceTypeUblString: base64Zip
      }, config);

      const checkData = checkRes.data;
      const isSucceed = (checkData?.succeed ?? checkData?.Succeed ?? false) && (checkData?.data !== false && checkData?.Data !== false);

      return {
        isSuccess: isSucceed,
        message: checkData?.message || checkData?.Message || (isSucceed ? "GİB Şema ve Şematron kontrolü başarıyla geçti. İrsaliye gönderime hazır." : "Şema/Şematron kontrolü başarısız."),
        details: checkData?.data ?? checkData?.Data
      };
    } catch (error: any) {
      console.error("MySoft Waybill Control Error:", error.response?.data || error.message);
      const errMsg = error.response?.data?.Message || error.response?.data?.message || error.message;
      return { isSuccess: false, message: `Kontrol sırasında hata oluştu: ${errMsg}` };
    }
  }
}