import express from "express";
import amazonRouter from "./marketplace/amazon";
import n11Router from "./marketplace/n11";
import hepsiburadaRouter from "./marketplace/hepsiburada";
import trendyolRouter, {
  getTrendyolCategoryAttributesCached,
  TRENDYOL_LEGACY_CATEGORY_MAP,
  publishTrendyolProductV2Core,
} from "./marketplace/trendyol";
import pazaramaRouter from "./marketplace/pazarama";
import channelsRouter from "./marketplace/channels";

export {
  getTrendyolCategoryAttributesCached,
  TRENDYOL_LEGACY_CATEGORY_MAP,
  publishTrendyolProductV2Core,
};

const router = express.Router();

router.use(amazonRouter);
router.use(n11Router);
router.use(hepsiburadaRouter);
router.use(trendyolRouter);
router.use(pazaramaRouter);
router.use(channelsRouter);

export default router;
