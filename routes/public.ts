import express from "express";
import {
  publicApiCache,
  invalidateStorePublicCache,
  ensureStorefrontGlobalTables,
} from "./publicModules/shared";
import customersAndOAuthRouter, {
  upsertSocialCustomerAndSignJwt,
  createCustomerOAuthHandoffCode,
  consumeCustomerOAuthHandoffCode,
  SignedCustomerOAuthState,
  signCustomerOAuthState,
  verifyCustomerOAuthState,
  buildCustomerHandoffRedirectUrl,
  renderCustomerSocialAuthPopupHtml,
  resolveCanonicalPlatformOAuthBaseUrl,
  resolveCanonicalGoogleCustomerRedirectUri,
  getPlatformSocialOAuthConfig,
  getStoreSocialAuthCredentials,
} from "./publicModules/customersAndOAuth";
import storefrontRouter from "./publicModules/storefront";
import checkoutAndWebhooksRouter from "./publicModules/checkoutAndWebhooks";
import portfolioAndHorecaRouter from "./publicModules/portfolioAndHoreca";
import marketplaceInvoiceFilesRouter from "./publicModules/marketplaceInvoiceFiles";

export type { SignedCustomerOAuthState };
export {
  publicApiCache,
  invalidateStorePublicCache,
  ensureStorefrontGlobalTables,
  upsertSocialCustomerAndSignJwt,
  createCustomerOAuthHandoffCode,
  consumeCustomerOAuthHandoffCode,
  signCustomerOAuthState,
  verifyCustomerOAuthState,
  buildCustomerHandoffRedirectUrl,
  renderCustomerSocialAuthPopupHtml,
  resolveCanonicalPlatformOAuthBaseUrl,
  resolveCanonicalGoogleCustomerRedirectUri,
  getPlatformSocialOAuthConfig,
  getStoreSocialAuthCredentials,
};

const router = express.Router();

router.use(storefrontRouter);
router.use(customersAndOAuthRouter);
router.use(checkoutAndWebhooksRouter);
router.use(portfolioAndHorecaRouter);
router.use(marketplaceInvoiceFilesRouter);

export default router;
