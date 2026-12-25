export interface ProductMovement {
  id: number;
  type: 'in' | 'out';
  quantity: number;
  source: string;
  description: string;
  unit_price?: number;
  customer_info?: string;
  currency?: string;
  created_at: string;
  invoice_id?: number | null;
  invoice_type?: 'purchase' | 'sales' | null;
  invoice_number?: string | null;
  sale_id?: number | null;
  reference_movement_id?: number | null;
}

export type MovementFilterType = 'all' | 'purchase' | 'sales' | 'pos' | 'other';

export interface ProductMovementStats {
  totalInQty: number;
  totalInAmount: number;
  totalOutQty: number;
  totalOutAmount: number;
  purchaseQty: number;
  otherInQty: number;
  salesQty: number;
  otherOutQty: number;
  inCount: number;
  outCount: number;
  runningBalances: Record<number, number>;
  inByCurrency: Record<string, number>;
  outByCurrency: Record<string, number>;
  inConvertedDefault: number | null;
  outConvertedDefault: number | null;
  storeDefCurr: string;
  inCurrency: string;
  outCurrency: string;
  netStock: number;
  purchaseCount: number;
  salesCount: number;
  posCount: number;
  otherCount: number;
  totalCount: number;
}
