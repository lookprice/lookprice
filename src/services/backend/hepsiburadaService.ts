import {
  HepsiburadaClient,
  type HepsiburadaConfig,
  type HepsiburadaAuthCandidate,
  type HepsiburadaInventoryItem,
  type HepsiburadaProductPayload,
} from "./hepsiburada/hepsiburadaClient";
import {
  getAllHepsiburadaCategories,
  getHepsiburadaCategoryAttributes,
  getHepsiburadaCategoryAttributeValues,
  importHepsiburadaCatalogProducts,
  checkHepsiburadaCatalogStatus,
  checkHepsiburadaCatalogProductsByStatus,
} from "./hepsiburada/hepsiburadaCatalogService";
import {
  fetchHepsiburadaOrders,
  syncHepsiburadaOrdersToDatabase,
  sendHepsiburadaInvoice,
} from "./hepsiburada/hepsiburadaOrdersService";
import {
  calculateHepsiburadaMarketplacePrice,
  checkHepsiburadaTaskStatus,
  updateHepsiburadaPriceAndStock,
  syncAllActiveHepsiburadaProducts,
  handleHepsiburadaWebhook,
} from "./hepsiburada/hepsiburadaInventoryService";
import {
  fetchHepsiburadaMerchantListings,
  matchHepsiburadaListingsWithStoreProducts,
} from "./hepsiburada/hepsiburadaListingMatcherService";

export type {
  HepsiburadaConfig,
  HepsiburadaAuthCandidate,
  HepsiburadaInventoryItem,
  HepsiburadaProductPayload,
};

/**
 * Hepsiburada Marketplace Service Facade
 * Delegates authentication, orders, inventory, catalog, and listing matching to modular domain services.
 */
export class HepsiburadaService {
  private readonly client: HepsiburadaClient;

  constructor(config: HepsiburadaConfig, storeId: number) {
    this.client = new HepsiburadaClient(config, storeId);
  }

  public getAuthCandidates(preferred?: Partial<HepsiburadaAuthCandidate> | null): HepsiburadaAuthCandidate[] {
    return this.client.getAuthCandidates(preferred);
  }

  async testConnection(): Promise<{ success: boolean; message: string; error?: string; details?: any }> {
    return this.client.testConnection();
  }

  async fetchOrders(options?: {
    status?: "open" | "unpacked" | "ready_to_ship" | "in_transit" | "delivered" | "cancelled" | "all";
    offset?: number;
    limit?: number;
    beginDate?: string;
    endDate?: string;
    timespan?: number;
  }): Promise<any[]> {
    return fetchHepsiburadaOrders(this.client, options);
  }

  async syncOrdersToDatabase(options?: {
    beginDate?: string;
    endDate?: string;
    timespan?: number;
  }): Promise<{ syncedCount: number; errors: string[] }> {
    return syncHepsiburadaOrdersToDatabase(this.client, options);
  }

  async updatePriceAndStock(
    items: HepsiburadaInventoryItem[]
  ): Promise<{ success: boolean; trackingId?: string; message: string; details?: any }> {
    return updateHepsiburadaPriceAndStock(this.client, items, (opts) => this.fetchMerchantListings(opts));
  }

  calculateMarketplacePrice(webPrice: number, category?: string, subCategory?: string): number {
    return calculateHepsiburadaMarketplacePrice(this.client.config, webPrice, category, subCategory);
  }

  async syncAllActiveProducts(): Promise<{
    total: number;
    successCount: number;
    failedCount: number;
    trackingId?: string;
  }> {
    return syncAllActiveHepsiburadaProducts(
      this.client,
      (opts) => this.matchListingsWithStoreProducts(opts),
      (items) => this.updatePriceAndStock(items)
    );
  }

  async checkTaskStatus(taskId: string): Promise<any> {
    return checkHepsiburadaTaskStatus(this.client, taskId);
  }

  async getAllCategories(): Promise<any[]> {
    return getAllHepsiburadaCategories(this.client);
  }

  async getCategoryAttributes(categoryId: number | string): Promise<any> {
    return getHepsiburadaCategoryAttributes(this.client, categoryId);
  }

  async getCategoryAttributeValues(categoryId: number | string, attributeId: string): Promise<any[]> {
    return getHepsiburadaCategoryAttributeValues(this.client, categoryId, attributeId);
  }

  async importCatalogProducts(products: any[]): Promise<{ trackingId: string; status: string; raw: any }> {
    return importHepsiburadaCatalogProducts(this.client, products);
  }

  async checkCatalogStatus(trackingId: string): Promise<any> {
    return checkHepsiburadaCatalogStatus(this.client, trackingId, (id) => this.checkTaskStatus(id));
  }

  async checkCatalogProductsByStatus(merchantSkuOrBarcode?: string): Promise<{
    found: boolean;
    totalCatalogProducts: number;
    items: any[];
    matched?: any;
  }> {
    return checkHepsiburadaCatalogProductsByStatus(this.client, merchantSkuOrBarcode);
  }

  async sendInvoice(
    orderNumberOrPackageNumber: string,
    invoiceData: {
      invoiceNumber: string;
      invoiceDate: string;
      invoiceUrl?: string;
      totalAmount: number;
      taxAmount: number;
    }
  ): Promise<any> {
    return sendHepsiburadaInvoice(this.client, orderNumberOrPackageNumber, invoiceData);
  }

  async handleWebhook(event: {
    event_type: string;
    event_time?: string;
    payload: any;
  }): Promise<{ handled: boolean; action?: string; details?: any }> {
    return handleHepsiburadaWebhook(
      this.client,
      event,
      () => this.syncOrdersToDatabase(),
      (items) => this.updatePriceAndStock(items)
    );
  }

  async fetchMerchantListings(options?: { limit?: number; offset?: number }): Promise<any[]> {
    return fetchHepsiburadaMerchantListings(this.client, options);
  }

  async matchListingsWithStoreProducts(options?: { importMissing?: boolean }): Promise<{
    success: boolean;
    totalListings: number;
    matchedCount: number;
    importedCount: number;
    updatedCount: number;
    message: string;
    items: any[];
  }> {
    return matchHepsiburadaListingsWithStoreProducts(this.client, options, (webPrice, category, subCategory) =>
      this.calculateMarketplacePrice(webPrice, category, subCategory)
    );
  }
}
