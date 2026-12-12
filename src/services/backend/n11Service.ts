export * from "../n11Constants";
export type { N11Auth, N11ProductPayload } from "./n11/n11Client";

import {
  calculateMarketplacePrice,
  resolveCategoryIdForProduct,
} from "./n11/n11Client";
import {
  createOrUpdateShipmentTemplate,
  getCategoryAttributes,
  getCategoryAttributesId,
  getCategoryAttributeValue,
  getCities,
  getCity,
  getDistricts,
  getNeighborhoods,
  getParentCategory,
  getShipmentCompanies,
  getShipmentTemplate,
  getShipmentTemplateList,
  getShipmentTemplates,
  getSubCategories,
  getTopLevelCategories,
  testConnection,
} from "./n11/n11CatalogService";
import { saveProduct } from "./n11/n11ProductCreateService";
import {
  deleteProductById,
  deleteProductBySellerCode,
  getAllProductsRest,
  getProductApprovalStatusCounts,
  getProductByProductId,
  getProductBySellerCode,
  getProductList,
  searchProducts,
  startSellingProductByProductId,
  startSellingProductBySellerCode,
  stopSellingProductByProductId,
  stopSellingProductBySellerCode,
  updateDiscountValueByProductId,
  updateDiscountValueBySellerCode,
  updateProductBasic,
  updateProductPriceById,
  updateProductPriceBySellerCode,
} from "./n11/n11ProductSoapService";
import {
  acceptOrderItem,
  deleteAndUpdateStockByStockAttributes,
  getDetailedOrders,
  getOrderDetail,
  getOrderList,
  getProductStockByProductId,
  getProductStockBySellerCode,
  increaseStockByStockAttributes,
  increaseStockByStockId,
  increaseStockByStockSellerCode,
  makeOrderItemShipment,
  rejectOrderItem,
  updatePriceAndStock,
  updatePriceAndStockBatch,
  updateStockByStockId,
  updateStockByStockSellerCode,
} from "./n11/n11StockAndOrdersService";
import { matchListingsWithStoreProducts } from "./n11/n11ListingMatcherService";

export class N11Service {
  // Pricing & Category Resolution
  static calculateMarketplacePrice = calculateMarketplacePrice;
  static resolveCategoryIdForProduct = resolveCategoryIdForProduct;

  // Connection, Categories, Shipment Templates & Geography
  static testConnection = testConnection;
  static getShipmentTemplates = getShipmentTemplates;
  static getTopLevelCategories = getTopLevelCategories;
  static getSubCategories = getSubCategories;
  static getParentCategory = getParentCategory;
  static getCategoryAttributes = getCategoryAttributes;
  static getCategoryAttributesId = getCategoryAttributesId;
  static getCategoryAttributeValue = getCategoryAttributeValue;
  static getShipmentCompanies = getShipmentCompanies;
  static getShipmentTemplate = getShipmentTemplate;
  static getShipmentTemplateList = getShipmentTemplateList;
  static createOrUpdateShipmentTemplate = createOrUpdateShipmentTemplate;
  static getCities = getCities;
  static getCity = getCity;
  static getDistricts = getDistricts;
  static getNeighborhoods = getNeighborhoods;

  // Product Creation (REST)
  static saveProduct = saveProduct;

  // Product Query, Update, Delete & Selling Status (SOAP + REST)
  static getProductByProductId = getProductByProductId;
  static getProductBySellerCode = getProductBySellerCode;
  static getProductList = getProductList;
  static searchProducts = searchProducts;
  static deleteProductById = deleteProductById;
  static deleteProductBySellerCode = deleteProductBySellerCode;
  static updateDiscountValueByProductId = updateDiscountValueByProductId;
  static updateDiscountValueBySellerCode = updateDiscountValueBySellerCode;
  static updateProductPriceById = updateProductPriceById;
  static updateProductPriceBySellerCode = updateProductPriceBySellerCode;
  static updateProductBasic = updateProductBasic;
  static getProductApprovalStatusCounts = getProductApprovalStatusCounts;
  static startSellingProductByProductId = startSellingProductByProductId;
  static startSellingProductBySellerCode = startSellingProductBySellerCode;
  static stopSellingProductByProductId = stopSellingProductByProductId;
  static stopSellingProductBySellerCode = stopSellingProductBySellerCode;
  static getAllProductsRest = getAllProductsRest;

  // Stock, Price/Stock Sync & Orders
  static getProductStockByProductId = getProductStockByProductId;
  static getProductStockBySellerCode = getProductStockBySellerCode;
  static updateStockByStockId = updateStockByStockId;
  static updateStockByStockSellerCode = updateStockByStockSellerCode;
  static deleteAndUpdateStockByStockAttributes = deleteAndUpdateStockByStockAttributes;
  static increaseStockByStockId = increaseStockByStockId;
  static increaseStockByStockSellerCode = increaseStockByStockSellerCode;
  static increaseStockByStockAttributes = increaseStockByStockAttributes;
  static updatePriceAndStockBatch = updatePriceAndStockBatch;
  static updatePriceAndStock = updatePriceAndStock;
  static getDetailedOrders = getDetailedOrders;
  static getOrderList = getOrderList;
  static getOrderDetail = getOrderDetail;
  static acceptOrderItem = acceptOrderItem;
  static rejectOrderItem = rejectOrderItem;
  static makeOrderItemShipment = makeOrderItemShipment;

  // Catalog Listing Matcher & Reconciliation
  static matchListingsWithStoreProducts = matchListingsWithStoreProducts;
}
