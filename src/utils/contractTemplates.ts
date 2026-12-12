import { ContractTemplate } from "./contracts/types";
import { showingAndSalesTemplates } from "./contracts/showingAndSalesTemplates";
import { rentalAndPartnerTemplates } from "./contracts/rentalAndPartnerTemplates";
import { depositAndReceiptTemplates } from "./contracts/depositAndReceiptTemplates";

export * from "./contracts/types";
export * from "./contracts/helpers";

export const contractTemplates: ContractTemplate[] = [
  ...showingAndSalesTemplates,
  ...rentalAndPartnerTemplates,
  ...depositAndReceiptTemplates,
];
