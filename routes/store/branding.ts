import express from "express";
import { pool } from "../../models/db";
import { getAuthorizedStoreId } from "./utils";
import { cleanDeepBase64, replaceAllBase64InString, normalizeStorageUrl, normalizeHotelRoomsMedia, normalizeHeroBannersMedia } from "../utils/imageStorage";
import { publicApiCache, invalidateStorePublicCache } from "../publicModules/shared";

const router = express.Router();

// POST /api/store/branding
router.post("/", async (req: any, res) => {
  try {
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    if (!targetStoreId) {
      return res.status(403).json({ error: "Unauthorized store access" });
    }

    // Fetch existing store
    const existingRes = await pool.query(`
      SELECT 
        name, parent_id, logo_url, favicon_url, primary_color, background_image_url, about_text, description,
        phone, address, email, emails, phones, hotel_module_enabled, page_layout, menu_links, footer_links, store_type, sub_sector,
        hero_title, hero_subtitle, hero_image_url, instagram_url, facebook_url, twitter_url, whatsapp_number,
        fiscal_brand, fiscal_terminal_id, fiscal_active, fiscal_ip, fiscal_port, fiscal_departments, pos_bridge_token, pos_bridge_settings,
        branding, payment_settings, meta_settings, einvoice_settings,
        hepsiburada_settings, trendyol_settings, amazon_settings, pazarama_settings, n11_settings,
        google_merchant_settings, instagram_settings
      FROM stores 
      WHERE id = $1
    `, [targetStoreId]);

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: "Store not found" });
    }

    const existingStore = existingRes.rows[0];
    let existingBranding = existingStore.branding || {};
    if (typeof existingBranding === 'string') {
      try { existingBranding = JSON.parse(existingBranding); } catch (e) { existingBranding = {}; }
    }
    // Remove accidental recursive branding.branding bloat while preserving any inner settings
    if (existingBranding.branding && typeof existingBranding.branding === 'object') {
      delete existingBranding.branding;
    }

    let existingPaymentSettings = existingStore.payment_settings || {};
    if (typeof existingPaymentSettings === 'string') {
      try { existingPaymentSettings = JSON.parse(existingPaymentSettings); } catch (e) { existingPaymentSettings = {}; }
    }

    let existingMetaSettings = existingStore.meta_settings || {};
    if (typeof existingMetaSettings === 'string') {
      try { existingMetaSettings = JSON.parse(existingMetaSettings); } catch (e) { existingMetaSettings = {}; }
    }

    let existingGoogleMerchantSettings = existingStore.google_merchant_settings || {};
    if (typeof existingGoogleMerchantSettings === 'string') {
      try { existingGoogleMerchantSettings = JSON.parse(existingGoogleMerchantSettings); } catch (e) { existingGoogleMerchantSettings = {}; }
    }

    let existingInstagramSettings = existingStore.instagram_settings || {};
    if (typeof existingInstagramSettings === 'string') {
      try { existingInstagramSettings = JSON.parse(existingInstagramSettings); } catch (e) { existingInstagramSettings = {}; }
    }

    let existingEinvoiceSettings = existingStore.einvoice_settings || {};
    if (typeof existingEinvoiceSettings === 'string') {
      try { existingEinvoiceSettings = JSON.parse(existingEinvoiceSettings); } catch (e) { existingEinvoiceSettings = {}; }
    }

    // Existing marketplace settings from columns or branding
    const existingHb = (typeof existingStore.hepsiburada_settings === 'object' && existingStore.hepsiburada_settings) || existingBranding.hepsiburada_settings || {};
    const existingTy = (typeof existingStore.trendyol_settings === 'object' && existingStore.trendyol_settings) || existingBranding.trendyol_settings || {};
    const existingAmz = (typeof existingStore.amazon_settings === 'object' && existingStore.amazon_settings) || existingBranding.amazon_settings || {};
    const existingPz = (typeof existingStore.pazarama_settings === 'object' && existingStore.pazarama_settings) || existingBranding.pazarama_settings || {};
    const existingN11 = (typeof existingStore.n11_settings === 'object' && existingStore.n11_settings) || existingBranding.n11_settings || {};

    // Clean base64 data in incoming body
    const cleanedBody = await cleanDeepBase64(req.body, `store_${targetStoreId}_branding`);
    if (cleanedBody.branding && typeof cleanedBody.branding === 'object') {
      delete cleanedBody.branding;
    }
    const protectedStoreCols = ['plan', 'max_products', 'max_properties', 'max_vehicles', 'max_users', 'max_customers', 'status', 'is_approved'];
    for (const colKey of protectedStoreCols) {
      delete cleanedBody[colKey];
      delete existingBranding[colKey];
    }

    // Merge incoming cleaned body with existing branding
    const updatedBranding = await cleanDeepBase64({ ...existingBranding, ...cleanedBody }, `store_${targetStoreId}_branding`);
    for (const colKey of protectedStoreCols) {
      delete updatedBranding[colKey];
    }

    // Helper to safely merge marketplace & integration settings without wiping out existing credentials
    const mergeProtectedSettings = (existingCol: any, existingBr: any, incoming: any, credKeys: string[]) => {
      const exBr = (existingBr && typeof existingBr === 'object' && !Array.isArray(existingBr)) ? existingBr : {};
      const exCol = (existingCol && typeof existingCol === 'object' && !Array.isArray(existingCol)) ? existingCol : {};
      const ex: any = { ...exBr, ...exCol };
      for (const [k, v] of Object.entries(exBr)) {
        if ((ex[k] === '' || ex[k] === null || ex[k] === undefined) && v !== '' && v !== null && v !== undefined) {
          ex[k] = v;
        }
      }

      const inc = (incoming && typeof incoming === 'object' && !Array.isArray(incoming)) ? incoming : {};
      if (Object.keys(inc).length === 0) {
        return ex;
      }

      const merged: any = { ...ex, ...inc };

      // Defensive guard: Never replace non-empty existing credentials with empty/blank strings during general branding save
      for (const k of credKeys) {
        if ((inc[k] === '' || inc[k] === null || inc[k] === undefined) && ex[k]) {
          merged[k] = ex[k];
        }
      }

      if (ex.connected && (merged.merchantId || merged.apiSecret || merged.appKey || merged.refresh_token)) {
        merged.connected = true;
      }
      if (ex.enabled && (merged.merchant_id || merged.pixel_id || merged.catalog_id || merged.access_token)) {
        if (inc.enabled === undefined) {
          merged.enabled = true;
        }
      }

      return merged;
    };

    const mpCredKeys = ['merchantId', 'apiSecret', 'apiKey', 'appKey', 'appSecret', 'sellerId', 'refresh_token', 'clientId', 'clientSecret'];

    // Ensure marketplace settings are preserved and synchronized
    const mergedHb = mergeProtectedSettings(existingHb, existingBranding.hepsiburada_settings, cleanedBody.hepsiburada_settings || updatedBranding.hepsiburada_settings, mpCredKeys);
    if (mergedHb.userAgent && /lookprice marketplace manager/i.test(String(mergedHb.userAgent))) {
      mergedHb.userAgent = mergedHb.apiKey || "lookprice_dev";
    }
    if (mergedHb.authUserAgent && /lookprice marketplace manager/i.test(String(mergedHb.authUserAgent))) {
      delete mergedHb.authUsername;
      delete mergedHb.authUserAgent;
    }
    if (mergedHb.listingAuthUserAgent && /lookprice marketplace manager/i.test(String(mergedHb.listingAuthUserAgent))) {
      delete mergedHb.listingAuthUsername;
      delete mergedHb.listingAuthUserAgent;
    }
    if (mergedHb.defaultDispatchTime !== undefined) {
      mergedHb.defaultDispatchTime = Math.max(1, Math.floor(Number(mergedHb.defaultDispatchTime) || 1));
    }
    const mergedTy = mergeProtectedSettings(existingTy, existingBranding.trendyol_settings, cleanedBody.trendyol_settings || updatedBranding.trendyol_settings, mpCredKeys);
    const mergedAmz = mergeProtectedSettings(existingAmz, existingBranding.amazon_settings, cleanedBody.amazon_settings || updatedBranding.amazon_settings, mpCredKeys);
    const mergedPz = mergeProtectedSettings(existingPz, existingBranding.pazarama_settings, cleanedBody.pazarama_settings || updatedBranding.pazarama_settings, mpCredKeys);
    const mergedN11 = mergeProtectedSettings(existingN11, existingBranding.n11_settings, cleanedBody.n11_settings || updatedBranding.n11_settings, mpCredKeys);
    if (mergedN11.preparingDay !== undefined) {
      mergedN11.preparingDay = Math.max(1, Math.floor(Number(mergedN11.preparingDay) || 1));
    }

    updatedBranding.hepsiburada_settings = mergedHb;
    updatedBranding.trendyol_settings = mergedTy;
    updatedBranding.amazon_settings = mergedAmz;
    updatedBranding.pazarama_settings = mergedPz;
    updatedBranding.n11_settings = mergedN11;

    // Ensure hotel_rooms are NEVER unintentionally wiped out by general branding updates
    if (cleanedBody.hotel_rooms && Array.isArray(cleanedBody.hotel_rooms) && cleanedBody.hotel_rooms.length > 0) {
      updatedBranding.hotel_rooms = normalizeHotelRoomsMedia(cleanedBody.hotel_rooms, targetStoreId);
    } else if (existingBranding.hotel_rooms && Array.isArray(existingBranding.hotel_rooms) && existingBranding.hotel_rooms.length > 0) {
      updatedBranding.hotel_rooms = normalizeHotelRoomsMedia(existingBranding.hotel_rooms, targetStoreId);
    }

    // Ensure payment_settings are merged and kept consistent across branding and payment_settings column
    const mergedPaymentSettings = mergeProtectedSettings(
      existingPaymentSettings,
      existingBranding.payment_settings,
      cleanedBody.payment_settings || updatedBranding.payment_settings,
      ['iyzico_api_key', 'iyzico_secret_key', 'bank_details', 'paytr_merchant_id', 'paytr_merchant_key', 'paytr_merchant_salt']
    );
    updatedBranding.payment_settings = mergedPaymentSettings;

    // Ensure meta_settings (both Meta Pixel/Catalog AND Google Analytics/GTM/GSC) are merged and never overwrite each other
    const mergedMetaSettings = mergeProtectedSettings(
      existingMetaSettings,
      existingBranding.meta_settings,
      cleanedBody.meta_settings || updatedBranding.meta_settings,
      ['pixel_id', 'catalog_id', 'catalog_currency', 'gsc_id', 'gtm_id', 'ga_measurement_id', 'meta_title', 'meta_description', 'meta_keywords']
    );
    updatedBranding.meta_settings = mergedMetaSettings;

    // Ensure google_merchant_settings are merged and kept consistent across branding and google_merchant_settings column
    const mergedGoogleMerchantSettings = mergeProtectedSettings(
      existingGoogleMerchantSettings,
      existingBranding.google_merchant_settings,
      cleanedBody.google_merchant_settings || updatedBranding.google_merchant_settings,
      ['merchant_id', 'catalog_currency']
    );
    updatedBranding.google_merchant_settings = mergedGoogleMerchantSettings;

    // Ensure instagram_settings are merged and kept consistent across branding and instagram_settings column
    const mergedInstagramSettings = mergeProtectedSettings(
      existingInstagramSettings,
      existingBranding.instagram_settings,
      cleanedBody.instagram_settings || updatedBranding.instagram_settings,
      ['account_id', 'access_token']
    );
    updatedBranding.instagram_settings = mergedInstagramSettings;

    // Ensure einvoice_settings are merged and kept consistent across branding and einvoice_settings column
    const mergedEinvoiceSettings = mergeProtectedSettings(
      existingEinvoiceSettings,
      existingBranding.einvoice_settings,
      cleanedBody.einvoice_settings || updatedBranding.einvoice_settings,
      ['vkn', 'client_id', 'client_secret', 'ewaybill_test_client_id', 'ewaybill_test_client_secret', 'username', 'password', 'api_token', 'tenant_id', 'sender_alias', 'receiver_alias', 'earchive_uuid']
    );
    updatedBranding.einvoice_settings = mergedEinvoiceSettings;

    // Resolve column values (prefer cleanedBody, then existingStore)
    const store_name = cleanedBody.store_name || cleanedBody.name || existingStore.name;
    const name = store_name;
    const contact_person = cleanedBody.contact_person !== undefined ? cleanedBody.contact_person : existingStore.contact_person;
    const logo_url = normalizeStorageUrl(await replaceAllBase64InString(cleanedBody.logo_url !== undefined ? cleanedBody.logo_url : existingStore.logo_url, `store_${targetStoreId}_logo`), targetStoreId, name);
    const favicon_url = normalizeStorageUrl(await replaceAllBase64InString(cleanedBody.favicon_url !== undefined ? cleanedBody.favicon_url : existingStore.favicon_url, `store_${targetStoreId}_favicon`), targetStoreId, name);
    const primary_color = cleanedBody.primary_color !== undefined ? cleanedBody.primary_color : existingStore.primary_color;
    const background_image_url = normalizeStorageUrl(await replaceAllBase64InString(cleanedBody.background_image_url !== undefined ? cleanedBody.background_image_url : existingStore.background_image_url, `store_${targetStoreId}_bg`), targetStoreId);
    const about_text = cleanedBody.about_text !== undefined ? cleanedBody.about_text : existingStore.about_text;
    const description = cleanedBody.description !== undefined ? cleanedBody.description : existingStore.description;
    const phone = cleanedBody.phone !== undefined ? cleanedBody.phone : existingStore.phone;
    const address = cleanedBody.address !== undefined ? cleanedBody.address : existingStore.address;
    const email = cleanedBody.email !== undefined ? cleanedBody.email : existingStore.email;
    const country = cleanedBody.country !== undefined ? cleanedBody.country : (existingStore.country || 'TR');
    const default_currency = cleanedBody.default_currency !== undefined ? cleanedBody.default_currency : (existingStore.default_currency || 'TRY');
    const language = cleanedBody.language !== undefined ? cleanedBody.language : (existingStore.language || 'tr');
    
    // Hotel Concept & License Protection (Kara Kaplı Kitap & Anti-Regression Rule)
    // The store-level hotel license (stores.hotel_module_enabled) is controlled solely by SuperAdmin.
    // Store-level branding updates MUST NEVER strip or downgrade an existing hotel license.
    const hasHotelLicense = Boolean(
      existingStore.hotel_module_enabled || 
      existingBranding.hotel_license_enabled || 
      existingBranding.hotel_module_enabled
    );
    
    let storeHotelLicense = hasHotelLicense;
    if (req.user.role === 'superadmin' && cleanedBody.hotel_module_enabled !== undefined) {
      storeHotelLicense = Boolean(cleanedBody.hotel_module_enabled);
    }

    // Module toggle inside store: if store has license, operator can toggle feature or keep current
    let requestedHotel = storeHotelLicense;
    if (storeHotelLicense) {
      if (cleanedBody.hotel_module_enabled !== undefined) {
        requestedHotel = Boolean(cleanedBody.hotel_module_enabled);
      } else if (cleanedBody.branding && cleanedBody.branding.hotel_module_enabled !== undefined) {
        requestedHotel = Boolean(cleanedBody.branding.hotel_module_enabled);
      } else if (existingBranding.hotel_module_enabled !== undefined) {
        requestedHotel = Boolean(existingBranding.hotel_module_enabled);
      }
    } else {
      requestedHotel = false;
    }
    const hotel_module_enabled = requestedHotel;

    // Pharmacy Directory License Protection (SuperAdmin-controlled)
    let storePharmacyPoolEnabled = Boolean(
      existingStore.pharmacy_pool_enabled ||
      existingBranding.pharmacy_pool_enabled ||
      existingBranding.pharmacy_license_enabled
    );
    if (req.user.role === 'superadmin' && cleanedBody.pharmacy_pool_enabled !== undefined) {
      storePharmacyPoolEnabled = Boolean(cleanedBody.pharmacy_pool_enabled);
    }
    
    const isBranchStore = Boolean(existingStore.parent_id);

    let page_layout = (!isBranchStore && cleanedBody.page_layout !== undefined) ? cleanedBody.page_layout : existingStore.page_layout;
    page_layout = await cleanDeepBase64(page_layout, `store_${targetStoreId}_layout`);
    
    const menu_links = (!isBranchStore && cleanedBody.menu_links !== undefined) ? cleanedBody.menu_links : existingStore.menu_links;
    const footer_links = (!isBranchStore && cleanedBody.footer_links !== undefined) ? cleanedBody.footer_links : existingStore.footer_links;
    const store_type = (!isBranchStore && cleanedBody.store_type !== undefined) ? cleanedBody.store_type : existingStore.store_type;
    const sub_sector = (!isBranchStore && cleanedBody.sub_sector !== undefined) ? cleanedBody.sub_sector : existingStore.sub_sector;

    const hero_title = (!isBranchStore && cleanedBody.hero_title !== undefined) ? cleanedBody.hero_title : existingStore.hero_title;
    const hero_subtitle = (!isBranchStore && cleanedBody.hero_subtitle !== undefined) ? cleanedBody.hero_subtitle : existingStore.hero_subtitle;
    const hero_image_url = normalizeStorageUrl(await replaceAllBase64InString((!isBranchStore && cleanedBody.hero_image_url !== undefined) ? cleanedBody.hero_image_url : existingStore.hero_image_url, `store_${targetStoreId}_hero`), targetStoreId);
    const instagram_url = cleanedBody.instagram_url !== undefined ? cleanedBody.instagram_url : existingStore.instagram_url;
    const facebook_url = cleanedBody.facebook_url !== undefined ? cleanedBody.facebook_url : existingStore.facebook_url;
    const twitter_url = cleanedBody.twitter_url !== undefined ? cleanedBody.twitter_url : existingStore.twitter_url;
    const whatsapp_number = cleanedBody.whatsapp_number !== undefined ? cleanedBody.whatsapp_number : existingStore.whatsapp_number;

    const youtube_url = cleanedBody.youtube_url !== undefined ? cleanedBody.youtube_url : (existingBranding.youtube_url || existingBranding.social_media?.youtube || '');
    const tiktok_url = cleanedBody.tiktok_url !== undefined ? cleanedBody.tiktok_url : (existingBranding.tiktok_url || existingBranding.social_media?.tiktok || '');
    const linkedin_url = cleanedBody.linkedin_url !== undefined ? cleanedBody.linkedin_url : (existingBranding.linkedin_url || existingBranding.social_media?.linkedin || '');

    let existingEmails = existingStore.emails || existingBranding.emails || [];
    if (typeof existingEmails === 'string') {
      try { existingEmails = JSON.parse(existingEmails); } catch { existingEmails = []; }
    }
    const resolvedEmails = Array.isArray(cleanedBody.emails)
      ? cleanedBody.emails.filter((e: any) => typeof e === 'string' && e.trim())
      : (Array.isArray(existingEmails) ? existingEmails : []);
    if (email && !resolvedEmails.includes(email)) {
      resolvedEmails.unshift(email);
    }

    let existingPhones = existingStore.phones || existingBranding.phones || [];
    if (typeof existingPhones === 'string') {
      try { existingPhones = JSON.parse(existingPhones); } catch { existingPhones = []; }
    }
    const resolvedPhones = Array.isArray(cleanedBody.phones)
      ? cleanedBody.phones.filter((p: any) => typeof p === 'string' && p.trim())
      : (Array.isArray(existingPhones) ? existingPhones : []);
    if (phone && !resolvedPhones.includes(phone)) {
      resolvedPhones.unshift(phone);
    }

    // Merge social_login_settings (Google & Facebook Customer Auth) safely
    const mergedSocialLoginSettings = mergeProtectedSettings(
      existingBranding.social_login_settings || {},
      existingBranding.social_login_settings || {},
      cleanedBody.social_login_settings || updatedBranding.social_login_settings,
      ['google_client_id', 'google_client_secret', 'facebook_app_id', 'facebook_app_secret']
    );
    if (mergedSocialLoginSettings.google_enabled === undefined) mergedSocialLoginSettings.google_enabled = true;
    if (mergedSocialLoginSettings.facebook_enabled === undefined) mergedSocialLoginSettings.facebook_enabled = true;
    updatedBranding.social_login_settings = mergedSocialLoginSettings;

    // Sync all resolved values onto updatedBranding
    updatedBranding.parent_id = existingStore.parent_id ? Number(existingStore.parent_id) : null;
    updatedBranding.store_name = name;
    updatedBranding.name = name;
    updatedBranding.contact_person = contact_person || '';
    updatedBranding.phone = phone || (resolvedPhones[0] || '');
    updatedBranding.phones = resolvedPhones;
    updatedBranding.address = address || '';
    updatedBranding.email = email || (resolvedEmails[0] || '');
    updatedBranding.emails = resolvedEmails;
    updatedBranding.country = country;
    updatedBranding.default_currency = default_currency;
    updatedBranding.language = language;
    updatedBranding.store_type = store_type;
    updatedBranding.sub_sector = sub_sector;
    updatedBranding.hotel_license_enabled = storeHotelLicense;
    updatedBranding.hotel_module_enabled = hotel_module_enabled;
    updatedBranding.pharmacy_pool_enabled = storePharmacyPoolEnabled;
    updatedBranding.pharmacy_license_enabled = storePharmacyPoolEnabled;
    updatedBranding.hero_title = hero_title;
    updatedBranding.hero_subtitle = hero_subtitle;
    updatedBranding.hero_image_url = hero_image_url;
    updatedBranding.logo_url = logo_url;
    updatedBranding.favicon_url = favicon_url;
    updatedBranding.background_image_url = background_image_url;
    updatedBranding.about_text = about_text;
    updatedBranding.description = description;
    updatedBranding.instagram_url = instagram_url;
    updatedBranding.facebook_url = facebook_url;
    updatedBranding.twitter_url = twitter_url;
    updatedBranding.whatsapp_number = whatsapp_number;
    updatedBranding.youtube_url = youtube_url;
    updatedBranding.tiktok_url = tiktok_url;
    updatedBranding.linkedin_url = linkedin_url;
    updatedBranding.social_media = {
      ...(existingBranding.social_media || {}),
      ...(cleanedBody.social_media || {}),
      instagram:
        cleanedBody.instagram_url !== undefined || cleanedBody.social_media?.instagram !== undefined
          ? String(cleanedBody.instagram_url ?? cleanedBody.social_media?.instagram ?? "")
          : instagram_url || existingBranding.social_media?.instagram || '',
      facebook:
        cleanedBody.facebook_url !== undefined || cleanedBody.social_media?.facebook !== undefined
          ? String(cleanedBody.facebook_url ?? cleanedBody.social_media?.facebook ?? "")
          : facebook_url || existingBranding.social_media?.facebook || '',
      twitter:
        cleanedBody.twitter_url !== undefined || cleanedBody.social_media?.twitter !== undefined
          ? String(cleanedBody.twitter_url ?? cleanedBody.social_media?.twitter ?? "")
          : twitter_url || existingBranding.social_media?.twitter || '',
      youtube:
        cleanedBody.youtube_url !== undefined || cleanedBody.social_media?.youtube !== undefined
          ? String(cleanedBody.youtube_url ?? cleanedBody.social_media?.youtube ?? "")
          : youtube_url || existingBranding.social_media?.youtube || '',
      tiktok:
        cleanedBody.tiktok_url !== undefined || cleanedBody.social_media?.tiktok !== undefined
          ? String(cleanedBody.tiktok_url ?? cleanedBody.social_media?.tiktok ?? "")
          : tiktok_url || existingBranding.social_media?.tiktok || '',
      linkedin:
        cleanedBody.linkedin_url !== undefined || cleanedBody.social_media?.linkedin !== undefined
          ? String(cleanedBody.linkedin_url ?? cleanedBody.social_media?.linkedin ?? "")
          : linkedin_url || existingBranding.social_media?.linkedin || '',
    };
    if (cleanedBody.whatsapp_widget_enabled !== undefined) {
      updatedBranding.whatsapp_widget_enabled = Boolean(cleanedBody.whatsapp_widget_enabled);
    } else if (updatedBranding.whatsapp_widget_enabled === undefined) {
      updatedBranding.whatsapp_widget_enabled = true;
    }
    if (cleanedBody.whatsapp_welcome_message !== undefined) {
      updatedBranding.whatsapp_welcome_message = cleanedBody.whatsapp_welcome_message;
    }
    if (cleanedBody.cookie_banner_enabled !== undefined) {
      updatedBranding.cookie_banner_enabled = Boolean(cleanedBody.cookie_banner_enabled);
    }

    // Bridge theme_config and netflix_config announcement bar so both studio tabs stay in sync
    if (cleanedBody.theme_config?.announcement_bar) {
      const ab = cleanedBody.theme_config.announcement_bar;
      updatedBranding.announcement_text = ab.text || updatedBranding.announcement_text || '';
      if (updatedBranding.netflix_config && typeof updatedBranding.netflix_config === 'object') {
        updatedBranding.netflix_config.show_announcement_bar = ab.enabled !== false;
        if (ab.text) updatedBranding.netflix_config.announcement_text = ab.text;
      }
    } else if (cleanedBody.netflix_config?.announcement_text !== undefined) {
      updatedBranding.announcement_text = cleanedBody.netflix_config.announcement_text;
      if (updatedBranding.theme_config && typeof updatedBranding.theme_config === 'object') {
        updatedBranding.theme_config.announcement_bar = {
          ...(updatedBranding.theme_config.announcement_bar || {}),
          enabled: cleanedBody.netflix_config.show_announcement_bar !== false,
          text: cleanedBody.netflix_config.announcement_text,
        };
      }
    }

    const resolvedPageLayoutSettings =
      cleanedBody.page_layout_settings !== undefined
        ? cleanedBody.page_layout_settings
        : updatedBranding.page_layout_settings || {};
    if (Array.isArray(updatedBranding.hero_banners)) {
      updatedBranding.hero_banners = normalizeHeroBannersMedia(updatedBranding.hero_banners, targetStoreId);
    }
    if (updatedBranding.netflix_config && typeof updatedBranding.netflix_config === 'object' && Array.isArray(updatedBranding.netflix_config.hero_banners)) {
      updatedBranding.netflix_config.hero_banners = normalizeHeroBannersMedia(updatedBranding.netflix_config.hero_banners, targetStoreId);
    }
    if (resolvedPageLayoutSettings && typeof resolvedPageLayoutSettings === 'object') {
      if (Array.isArray(resolvedPageLayoutSettings.hero_banners)) {
        resolvedPageLayoutSettings.hero_banners = normalizeHeroBannersMedia(resolvedPageLayoutSettings.hero_banners, targetStoreId);
      }
      if (resolvedPageLayoutSettings.netflix_config && typeof resolvedPageLayoutSettings.netflix_config === 'object' && Array.isArray(resolvedPageLayoutSettings.netflix_config.hero_banners)) {
        resolvedPageLayoutSettings.netflix_config.hero_banners = normalizeHeroBannersMedia(resolvedPageLayoutSettings.netflix_config.hero_banners, targetStoreId);
      }
    }
    updatedBranding.page_layout_settings = resolvedPageLayoutSettings;

    // Fiscal & Universal POS Bridge settings resolution
    const fiscal_brand = cleanedBody.fiscal_brand !== undefined
      ? cleanedBody.fiscal_brand
      : (existingStore.fiscal_brand || updatedBranding.fiscal_brand || 'hugin_t300_spectra');
    const fiscal_terminal_id = cleanedBody.fiscal_terminal_id !== undefined
      ? cleanedBody.fiscal_terminal_id
      : (existingStore.fiscal_terminal_id || updatedBranding.fiscal_terminal_id || '');
    const fiscal_active = cleanedBody.fiscal_active !== undefined
      ? Boolean(cleanedBody.fiscal_active)
      : Boolean(existingStore.fiscal_active ?? updatedBranding.fiscal_active ?? false);
    const fiscal_ip = cleanedBody.fiscal_ip !== undefined
      ? cleanedBody.fiscal_ip
      : (existingStore.fiscal_ip || updatedBranding.fiscal_ip || '');
    const parsedFiscalPort = parseInt(String(cleanedBody.fiscal_port !== undefined ? cleanedBody.fiscal_port : (existingStore.fiscal_port || updatedBranding.fiscal_port || 4444)), 10);
    const fiscal_port = !isNaN(parsedFiscalPort) && parsedFiscalPort > 0 ? parsedFiscalPort : 4444;

    let existingFiscalDepts = existingStore.fiscal_departments || existingBranding.fiscal_departments || [];
    if (typeof existingFiscalDepts === 'string') {
      try { existingFiscalDepts = JSON.parse(existingFiscalDepts); } catch { existingFiscalDepts = []; }
    }
    const fiscal_departments = Array.isArray(cleanedBody.fiscal_departments)
      ? cleanedBody.fiscal_departments
      : (Array.isArray(existingFiscalDepts) ? existingFiscalDepts : []);

    let existingColBridgeSettings = existingStore.pos_bridge_settings || {};
    if (typeof existingColBridgeSettings === 'string') {
      try { existingColBridgeSettings = JSON.parse(existingColBridgeSettings); } catch { existingColBridgeSettings = {}; }
    }
    let existingBrBridgeSettings = existingBranding.pos_bridge_settings || {};
    if (typeof existingBrBridgeSettings === 'string') {
      try { existingBrBridgeSettings = JSON.parse(existingBrBridgeSettings); } catch { existingBrBridgeSettings = {}; }
    }
    const existingBridgeSettings = {
      ...existingBrBridgeSettings,
      ...existingColBridgeSettings,
    };
    const incomingBridgeSettings = (cleanedBody.pos_bridge_settings && typeof cleanedBody.pos_bridge_settings === 'object')
      ? cleanedBody.pos_bridge_settings
      : {};

    // Resolve horeca_printers safely: preserve user_configured and prefer newer updated_at if DB column was saved more recently
    const exHoreca = existingColBridgeSettings.horeca_printers || existingBrBridgeSettings.horeca_printers || null;
    const incHoreca =
      incomingBridgeSettings.horeca_printers && typeof incomingBridgeSettings.horeca_printers === 'object'
        ? incomingBridgeSettings.horeca_printers
        : null;
    let resolvedHorecaPrinters = incHoreca || exHoreca;
    if (exHoreca && incHoreca) {
      if (exHoreca.updated_at && incHoreca.updated_at && String(exHoreca.updated_at) > String(incHoreca.updated_at)) {
        resolvedHorecaPrinters = exHoreca;
      } else if (exHoreca.updated_at && !incHoreca.updated_at) {
        resolvedHorecaPrinters = exHoreca;
      } else {
        resolvedHorecaPrinters = {
          ...exHoreca,
          ...incHoreca,
          user_configured: true,
          updated_at: incHoreca.updated_at || new Date().toISOString(),
          printers: {
            kitchen: {
              ...(exHoreca.printers?.kitchen || {}),
              ...(incHoreca.printers?.kitchen || {}),
            },
            bar: {
              ...(exHoreca.printers?.bar || {}),
              ...(incHoreca.printers?.bar || {}),
            },
          },
          category_stations: incHoreca.category_stations || exHoreca.category_stations || {},
          product_stations: incHoreca.product_stations || exHoreca.product_stations || {},
        };
      }
    } else if (incHoreca) {
      resolvedHorecaPrinters = {
        ...incHoreca,
        user_configured: true,
        updated_at: incHoreca.updated_at || new Date().toISOString(),
      };
    }

    const mergedBridge: any = {
      ...existingBridgeSettings,
      ...incomingBridgeSettings,
      ...(resolvedHorecaPrinters ? { horeca_printers: resolvedHorecaPrinters } : {}),
      enabled: cleanedBody.pos_bridge_enabled !== undefined ? Boolean(cleanedBody.pos_bridge_enabled) : (incomingBridgeSettings.enabled ?? existingBridgeSettings.enabled ?? Boolean(updatedBranding.pos_bridge_enabled)),
      bridge_ip: cleanedBody.pos_bridge_ip !== undefined ? cleanedBody.pos_bridge_ip : (incomingBridgeSettings.bridge_ip ?? existingBridgeSettings.bridge_ip ?? updatedBranding.pos_bridge_ip ?? '127.0.0.1'),
      bridge_port: cleanedBody.pos_bridge_port !== undefined ? cleanedBody.pos_bridge_port : (incomingBridgeSettings.bridge_port ?? existingBridgeSettings.bridge_port ?? updatedBranding.pos_bridge_port ?? '1616')
    };
    if (!mergedBridge.card_okc_mode) {
      mergedBridge.card_okc_mode = mergedBridge.fiscal_on_card === false ? 'no_fiscal_on_card' : 'integrated_eft_pos';
    } else if (mergedBridge.card_okc_mode === 'no_fiscal_on_card') {
      mergedBridge.fiscal_on_card = false;
    } else {
      mergedBridge.fiscal_on_card = true;
    }
    const pos_bridge_settings = mergedBridge;

    updatedBranding.fiscal_brand = fiscal_brand;
    updatedBranding.fiscal_terminal_id = fiscal_terminal_id;
    updatedBranding.fiscal_active = fiscal_active;
    updatedBranding.fiscal_ip = fiscal_ip;
    updatedBranding.fiscal_port = fiscal_port;
    updatedBranding.fiscal_departments = fiscal_departments;
    updatedBranding.pos_bridge_settings = pos_bridge_settings;
    updatedBranding.pos_bridge_enabled = pos_bridge_settings.enabled;
    updatedBranding.pos_bridge_ip = pos_bridge_settings.bridge_ip;
    updatedBranding.pos_bridge_port = pos_bridge_settings.bridge_port;
    if (existingStore.pos_bridge_token) {
      updatedBranding.pos_bridge_token = existingStore.pos_bridge_token;
    }

    const prevStoreDefaultTaxRate =
      existingStore.default_tax_rate !== undefined &&
      existingStore.default_tax_rate !== null &&
      !isNaN(Number(existingStore.default_tax_rate))
        ? Number(existingStore.default_tax_rate)
        : 20;

    const resolvedDefaultTaxRate =
      updatedBranding.default_tax_rate !== undefined &&
      updatedBranding.default_tax_rate !== null &&
      String(updatedBranding.default_tax_rate).trim() !== "" &&
      !isNaN(Number(updatedBranding.default_tax_rate))
        ? Number(updatedBranding.default_tax_rate)
        : prevStoreDefaultTaxRate;

    updatedBranding.default_tax_rate = resolvedDefaultTaxRate;

    await pool.query(`
      UPDATE stores 
      SET 
        name = $1,
        logo_url = $2,
        favicon_url = $3,
        primary_color = $4,
        background_image_url = $5,
        about_text = $6,
        description = $7,
        phone = $8,
        address = $9,
        email = $10,
        page_layout = $11,
        menu_links = $12,
        footer_links = $13,
        store_type = $14,
        sub_sector = $15,
        hero_title = $16,
        hero_subtitle = $17,
        hero_image_url = $18,
        instagram_url = $19,
        facebook_url = $20,
        twitter_url = $21,
        whatsapp_number = $22,
        branding = $23,
        payment_settings = $25,
        meta_settings = $26,
        einvoice_settings = $27,
        hepsiburada_settings = $28,
        trendyol_settings = $29,
        amazon_settings = $30,
        pazarama_settings = $31,
        n11_settings = $32,
        contact_person = $33,
        default_currency = $34,
        language = $35,
        hotel_module_enabled = $36,
        country = $37,
        google_merchant_settings = $38,
        instagram_settings = $39,
        page_layout_settings = $40,
        fiscal_brand = $41,
        fiscal_terminal_id = $42,
        fiscal_active = $43,
        fiscal_ip = $44,
        fiscal_port = $45,
        fiscal_departments = $46,
        pos_bridge_settings = $47,
        emails = $48,
        phones = $49,
        default_tax_rate = $50
      WHERE id = $24
    `, [
      name,
      logo_url,
      favicon_url,
      primary_color,
      background_image_url,
      about_text,
      description,
      phone,
      address,
      email,
      page_layout ? (typeof page_layout === 'string' ? page_layout : JSON.stringify(page_layout)) : null,
      menu_links ? (typeof menu_links === 'string' ? menu_links : JSON.stringify(menu_links)) : null,
      footer_links ? (typeof footer_links === 'string' ? footer_links : JSON.stringify(footer_links)) : null,
      store_type,
      sub_sector,
      hero_title,
      hero_subtitle,
      hero_image_url,
      instagram_url,
      facebook_url,
      twitter_url,
      whatsapp_number,
      JSON.stringify(updatedBranding),
      targetStoreId,
      JSON.stringify(mergedPaymentSettings),
      JSON.stringify(mergedMetaSettings),
      JSON.stringify(mergedEinvoiceSettings),
      JSON.stringify(mergedHb),
      JSON.stringify(mergedTy),
      JSON.stringify(mergedAmz),
      JSON.stringify(mergedPz),
      JSON.stringify(mergedN11),
      contact_person || '',
      default_currency,
      language,
      storeHotelLicense,
      country,
      JSON.stringify(mergedGoogleMerchantSettings),
      JSON.stringify(mergedInstagramSettings),
      JSON.stringify(resolvedPageLayoutSettings),
      fiscal_brand,
      fiscal_terminal_id,
      fiscal_active,
      fiscal_ip,
      fiscal_port,
      JSON.stringify(fiscal_departments),
      JSON.stringify(pos_bridge_settings),
      JSON.stringify(resolvedEmails),
      JSON.stringify(resolvedPhones),
      resolvedDefaultTaxRate
    ]);

    // If Iyzico payment is enabled in settings, immediately provision "İyzico Kasası" and reconcile any completed Iyzico web sales
    if (
      mergedPaymentSettings?.iyzico_enabled === true ||
      String(mergedPaymentSettings?.iyzico_enabled).toLowerCase() === 'true'
    ) {
      try {
        const { ensureMarketplaceVaultAccount, backfillMarketplaceVaults } = await import('./treasurySync');
        await ensureMarketplaceVaultAccount(pool, Number(targetStoreId), 'iyzico');
        backfillMarketplaceVaults(pool, Number(targetStoreId)).catch((err) =>
          console.warn('[Branding Save] Iyzico vault backfill warning:', err)
        );
      } catch (iyzVaultErr) {
        console.warn('[Branding Save] Iyzico vault ensure warning:', iyzVaultErr);
      }
    }

    // Synchronize product VAT rates with configured default_tax_rate and category_tax_rules
    try {
      const catRules = Array.isArray(updatedBranding.category_tax_rules)
        ? updatedBranding.category_tax_rules.filter((r: any) => r && String(r.category || '').trim() !== '' && r.taxRate !== undefined && !isNaN(Number(r.taxRate)))
        : [];
      const ruledCategoriesLower: string[] = [];

      for (const rule of catRules) {
        const catName = String(rule.category).trim();
        const rateNum = Number(rule.taxRate);
        ruledCategoriesLower.push(catName.toLowerCase());
        await pool.query(
          `UPDATE products SET tax_rate = $1, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $2 AND LOWER(TRIM(COALESCE(category, ''))) = LOWER(TRIM($3)) AND COALESCE(tax_rate, -1) <> $1`,
          [rateNum, targetStoreId, catName]
        );
      }

      if (ruledCategoriesLower.length > 0) {
        await pool.query(
          `UPDATE products SET tax_rate = $1, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $2
             AND LOWER(TRIM(COALESCE(category, ''))) <> ALL($3::text[])
             AND (tax_rate IS NULL OR tax_rate = $4 OR ($1 <> 20 AND tax_rate = 20))
             AND COALESCE(tax_rate, -1) <> $1`,
          [resolvedDefaultTaxRate, targetStoreId, ruledCategoriesLower, prevStoreDefaultTaxRate]
        );
      } else {
        await pool.query(
          `UPDATE products SET tax_rate = $1, updated_at = CURRENT_TIMESTAMP
           WHERE store_id = $2
             AND (tax_rate IS NULL OR tax_rate = $3 OR ($1 <> 20 AND tax_rate = 20))
             AND COALESCE(tax_rate, -1) <> $1`,
          [resolvedDefaultTaxRate, targetStoreId, prevStoreDefaultTaxRate]
        );
      }
    } catch (taxSyncErr) {
      console.warn("Product tax_rate sync warning:", taxSyncErr);
    }

    // Audit Log: Record that a user updated store settings/API keys
    try {
      const { logAudit } = await import("../../src/services/backend/auditService");
      
      // Determine if payment settings (API keys) changed
      const paymentKeysChanged = JSON.stringify(existingPaymentSettings) !== JSON.stringify(mergedPaymentSettings);
      const actionDesc = paymentKeysChanged 
        ? "Müşteri API Anahtarları veya Finansal Ayarları güncelledi"
        : "Mağaza temel bilgileri/branding güncellendi";

      await logAudit(
        targetStoreId,
        req.user?.id || null,
        "UPDATE_STORE_SETTINGS",
        "stores",
        targetStoreId,
        actionDesc
      );
    } catch (auditErr) {
      console.error("Failed to log audit for store settings update", auditErr);
    }

    // Sync team/consultants to consultants table if provided
    const teamMembers = cleanedBody.team || (cleanedBody.page_layout_settings && cleanedBody.page_layout_settings.team) || cleanedBody.consultants;
    if (teamMembers && Array.isArray(teamMembers) && teamMembers.length > 0) {
      try {
        for (const m of teamMembers) {
          if (!m.name) continue;
          const cId = m.id && !isNaN(parseInt(m.id)) ? parseInt(m.id) : null;
          const mRole = m.role || "Danışman";
          const mImg = m.image || m.image_url || "";
          if (cId) {
            await pool.query(
              `UPDATE consultants SET name = $1, role = $2, image_url = $3 WHERE id = $4 AND store_id = $5`,
              [m.name, mRole, mImg, cId, targetStoreId]
            );
          } else {
            const existingC = await pool.query(
              `SELECT id FROM consultants WHERE store_id = $1 AND LOWER(name) = LOWER($2)`,
              [targetStoreId, m.name]
            );
            if (existingC.rows.length > 0) {
              await pool.query(
                `UPDATE consultants SET role = $1, image_url = $2 WHERE id = $3`,
                [mRole, mImg, existingC.rows[0].id]
              );
            } else {
              await pool.query(
                `INSERT INTO consultants (store_id, name, role, image_url) VALUES ($1, $2, $3, $4)`,
                [targetStoreId, m.name, mRole, mImg]
              );
            }
          }
        }
      } catch (syncErr) {
        console.warn("Failed to sync team members to consultants table:", syncErr);
      }
    }

    try {
      await invalidateStorePublicCache(Number(targetStoreId));
      const storeInfoRes = await pool.query("SELECT slug, store_code, name, custom_domain FROM stores WHERE id = $1", [targetStoreId]);
      const clearStoreCacheKeys = (slugVal?: string | null) => {
        if (!slugVal) return;
        const lower = String(slugVal).trim().toLowerCase();
        if (!lower) return;
        publicApiCache.del(`store_${lower}`);
        publicApiCache.del(`store_web_${lower}`);
        publicApiCache.del(`store_scan_${lower}`);
        publicApiCache.del(`products_${lower}`);
        publicApiCache.del(`digital_menu_${lower}`);
        publicApiCache.del(`dm_info_${lower}`);
        publicApiCache.del(`dm_products_${lower}`);
      };

      if (storeInfoRes.rows.length > 0) {
        const sSlug = storeInfoRes.rows[0].slug;
        const sCode = storeInfoRes.rows[0].store_code;
        const sCustomDomain = storeInfoRes.rows[0].custom_domain;
        publicApiCache.del(`store_${targetStoreId}`);
        publicApiCache.del(`digital_menu_${targetStoreId}`);
        publicApiCache.del(`dm_info_${targetStoreId}`);
        publicApiCache.del(`dm_products_${targetStoreId}`);
        clearStoreCacheKeys(sSlug);
        clearStoreCacheKeys(sCode);
        if (sCustomDomain) {
          publicApiCache.del(`domain_${sCustomDomain.toLowerCase()}`);
        }
      }
      if (existingStore.parent_id) {
        await invalidateStorePublicCache(Number(existingStore.parent_id));
      } else {
        const childRes = await pool.query("SELECT id FROM stores WHERE parent_id = $1", [targetStoreId]);
        for (const ch of childRes.rows) {
          await invalidateStorePublicCache(Number(ch.id));
        }
      }
      publicApiCache.del("enrakipsiz_portal");
      publicApiCache.del("marketplace_listings");
    } catch (cacheErr) {
      console.warn("Failed to invalidate public API cache on branding update:", cacheErr);
    }

    res.json({ success: true, message: "Branding updated successfully" });
  } catch (error: any) {
    console.error("Error in POST /api/store/branding:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/store/sync-tcmb - Manual TCMB ForexBuying sync
router.post("/sync-tcmb", async (req: any, res) => {
  try {
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const { fetchTCMBRatesWithRetry } = await import("../../src/utils/tcmbFetcher.js");

    const { rates } = await fetchTCMBRatesWithRetry();

    if (!rates || Object.keys(rates).length === 0) {
      return res.status(400).json({ error: "Could not extract rates from TCMB XML" });
    }

    // Get current store branding / currency_rates
    const storeRes = await pool.query("SELECT branding, currency_rates FROM stores WHERE id = $1", [targetStoreId]);
    if (storeRes.rows.length === 0) {
      return res.status(404).json({ error: "Store not found" });
    }

    let currentRates = {};
    const curStore = storeRes.rows[0];
    try {
      if (typeof curStore.currency_rates === 'string') {
        currentRates = JSON.parse(curStore.currency_rates);
      } else if (typeof curStore.currency_rates === 'object' && curStore.currency_rates !== null) {
        currentRates = curStore.currency_rates;
      }
    } catch (e) {}

    const newRates = { ...currentRates, ...rates };

    await pool.query(
      "UPDATE stores SET currency_rates = $1 WHERE id = $2",
      [JSON.stringify(newRates), targetStoreId]
    );

    // Auto-sync revised prices for active marketplace products
    const { syncMarketplacePricesOnRateChange } = await import("../../src/services/cronJobs.js");
    syncMarketplacePricesOnRateChange(targetStoreId, newRates).catch((syncErr: any) => {
      console.warn(`[TCMB-SYNC-ROUTE] Store #${targetStoreId} pazaryeri fiyat revizyonu hatası:`, syncErr.message || syncErr);
    });

    res.json({ success: true, rates: newRates, message: "TCMB kurları başarıyla güncellendi ve pazaryeri fiyatları revize edildi." });
  } catch (error: any) {
    console.error("Error in POST /api/store/sync-tcmb:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/store/reviews - Operator Product Reviews Management
router.get("/reviews", async (req: any, res) => {
  try {
    const { ensureStorefrontGlobalTables } = await import("../public.js");
    await ensureStorefrontGlobalTables();
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const result = await pool.query(
      "SELECT * FROM store_product_reviews WHERE store_id = $1 ORDER BY created_at DESC LIMIT 200",
      [targetStoreId]
    );
    return res.json({ reviews: result.rows });
  } catch (error: any) {
    console.error("Error in GET /api/store/reviews:", error);
    return res.status(500).json({ error: error.message });
  }
});

// PUT /api/store/reviews/:id - Operator Reply & Approval Toggle
router.put("/reviews/:id", async (req: any, res) => {
  try {
    const { ensureStorefrontGlobalTables } = await import("../public.js");
    await ensureStorefrontGlobalTables();
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const reviewId = parseInt(req.params.id, 10);
    const { operator_reply, is_approved } = req.body || {};

    const result = await pool.query(
      `UPDATE store_product_reviews
       SET operator_reply = COALESCE($1, operator_reply),
           is_approved = COALESCE($2, is_approved)
       WHERE id = $3 AND store_id = $4
       RETURNING *`,
      [
        operator_reply !== undefined ? String(operator_reply).trim() : null,
        typeof is_approved === "boolean" ? is_approved : null,
        reviewId,
        targetStoreId
      ]
    );
    return res.json({ success: true, review: result.rows[0] });
  } catch (error: any) {
    console.error("Error in PUT /api/store/reviews/:id:", error);
    return res.status(500).json({ error: error.message });
  }
});

// DELETE /api/store/reviews/:id
router.delete("/reviews/:id", async (req: any, res) => {
  try {
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const reviewId = parseInt(req.params.id, 10);
    await pool.query("DELETE FROM store_product_reviews WHERE id = $1 AND store_id = $2", [reviewId, targetStoreId]);
    return res.json({ success: true });
  } catch (error: any) {
    console.error("Error in DELETE /api/store/reviews/:id:", error);
    return res.status(500).json({ error: error.message });
  }
});

// GET /api/store/product-alerts - Operator Stock & Price Drop Alerts List + Per-Listing Waiting Counts
router.get("/product-alerts", async (req: any, res) => {
  try {
    const { ensureStorefrontGlobalTables } = await import("../public.js");
    await ensureStorefrontGlobalTables();
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const productIdFilter = req.query.productId ? String(req.query.productId).trim() : null;

    const result = productIdFilter
      ? await pool.query(
          `SELECT * FROM store_product_alerts
           WHERE store_id = $1
             AND (product_id = $2 OR regexp_replace(product_id, '^(re_|v_)', '') = regexp_replace($2, '^(re_|v_)', ''))
           ORDER BY created_at DESC LIMIT 200`,
          [targetStoreId, productIdFilter]
        )
      : await pool.query(
          "SELECT * FROM store_product_alerts WHERE store_id = $1 ORDER BY created_at DESC LIMIT 500",
          [targetStoreId]
        );

    const countsByProduct: Record<string, { pending: number; notified: number; total: number }> = {};
    let pendingTotal = 0;

    for (const row of result.rows) {
      const rawId = String(row.product_id || "").trim();
      if (!rawId) continue;
      const strippedId = rawId.replace(/^(re_|v_)/, "");
      const keys = rawId === strippedId ? [rawId] : [rawId, strippedId];
      const isPending = row.status !== "notified" && row.status !== "cancelled";
      if (isPending) pendingTotal += 1;

      for (const key of keys) {
        if (!countsByProduct[key]) {
          countsByProduct[key] = { pending: 0, notified: 0, total: 0 };
        }
        countsByProduct[key].total += 1;
        if (isPending) {
          countsByProduct[key].pending += 1;
        } else if (row.status === "notified") {
          countsByProduct[key].notified += 1;
        }
      }
    }

    return res.json({
      alerts: result.rows,
      countsByProduct,
      pendingTotal
    });
  } catch (error: any) {
    console.error("Error in GET /api/store/product-alerts:", error);
    return res.status(500).json({ error: error.message });
  }
});

// PUT /api/store/product-alerts/:id - Update Alert Status
router.put("/product-alerts/:id", async (req: any, res) => {
  try {
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const alertId = parseInt(req.params.id, 10);
    if (!Number.isInteger(alertId) || alertId <= 0) {
      return res.status(400).json({ error: "Geçersiz alarm kaydı." });
    }
    const { status } = req.body || {};
    const nextStatus = String(status || "notified").trim().toLowerCase();
    if (!["pending", "notified", "cancelled"].includes(nextStatus)) {
      return res.status(400).json({ error: "Geçersiz alarm durumu." });
    }
    const result = await pool.query(
      `UPDATE store_product_alerts
       SET status = $1,
           notified_at = CASE WHEN $1 = 'notified' THEN CURRENT_TIMESTAMP ELSE notified_at END
       WHERE id = $2 AND store_id = $3
       RETURNING *`,
      [nextStatus, alertId, targetStoreId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: "Bildirim talebi bulunamadı." });
    }
    return res.json({ success: true, alert: result.rows[0] });
  } catch (error: any) {
    console.error("Error in PUT /api/store/product-alerts/:id:", error);
    return res.status(500).json({ error: error.message });
  }
});

// DELETE /api/store/product-alerts/:id
router.delete("/product-alerts/:id", async (req: any, res) => {
  try {
    const reqStoreId = req.query.storeId ? parseInt(req.query.storeId as string) : undefined;
    const targetStoreId = await getAuthorizedStoreId(req, reqStoreId);
    const alertId = parseInt(req.params.id, 10);
    await pool.query("DELETE FROM store_product_alerts WHERE id = $1 AND store_id = $2", [alertId, targetStoreId]);
    return res.json({ success: true });
  } catch (error: any) {
    console.error("Error in DELETE /api/store/product-alerts/:id:", error);
    return res.status(500).json({ error: error.message });
  }
});

export default router;
