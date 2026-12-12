import express from "express";
import {
  cleanMpString,
  parseMpBool,
  mergeProducts,
  getDuplicateCandidatesForStore,
  syncProductNamesFromInvoices,
  initProductSchema,
  ensureProductMovements,
  recalculateProductStockFromLedger,
} from "./productModules/shared";
import categoriesRouter from "./productModules/categories";
import enrichmentAndLedgerRouter from "./productModules/enrichmentAndLedger";
import crudRouter from "./productModules/crud";

export {
  cleanMpString,
  parseMpBool,
  mergeProducts,
  getDuplicateCandidatesForStore,
  syncProductNamesFromInvoices,
  initProductSchema,
  ensureProductMovements,
  recalculateProductStockFromLedger,
};

const router = express.Router();

router.use(categoriesRouter);
router.use(enrichmentAndLedgerRouter);
router.use(crudRouter);

export default router;
