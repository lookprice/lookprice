import React from 'react';
import { formatDateTR, formatDateTimeTR } from '../../utils/formatUtils';
import { ProductMovement, ProductMovementStats } from './types';

interface ProductMovementPrintableStatementProps {
  statementPrintRef: React.RefObject<HTMLDivElement | null>;
  branding?: any;
  product: any;
  movements: ProductMovement[];
  stats: ProductMovementStats;
  isTr: boolean;
  formatCurrency: (val: number, cur?: string) => string;
}

export const ProductMovementPrintableStatement: React.FC<ProductMovementPrintableStatementProps> = ({
  statementPrintRef,
  branding,
  product,
  movements,
  stats,
  isTr,
  formatCurrency,
}) => {
  return (
    <div className="hidden">
      <div ref={statementPrintRef} className="p-8 bg-white text-slate-900 max-w-[210mm] mx-auto font-sans">
        <div className="border-b-2 border-slate-800 pb-4 mb-4 flex justify-between items-start">
          <div>
            <h1 className="text-xl font-medium uppercase tracking-wider">
              {branding?.store_name || branding?.name || (isTr ? 'Seçkin Mağaza' : 'Store')}
            </h1>
            <h2 className="text-base font-medium text-slate-700 mt-1">
              {isTr ? 'ÜRÜN HAREKET EKSTRESİ' : 'PRODUCT MOVEMENT STATEMENT'}
            </h2>
            <p className="text-xs text-slate-500">{formatDateTimeTR(new Date())}</p>
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-slate-900">{product.name}</div>
            <div className="text-xs font-mono text-slate-600">
              {product.barcode || ''} {product.product_code ? `| ${product.product_code}` : ''}
            </div>
            <div className="text-xs font-medium text-indigo-700 mt-1">
              {isTr ? 'Güncel Stok:' : 'Current Stock:'}{' '}
              {stats.totalCount > 0 ? stats.netStock : (product.stock_quantity ?? 0)}{' '}
              {product.unit || 'Adet'}
            </div>
          </div>
        </div>

        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-slate-300 bg-slate-100 text-slate-800">
              <th className="py-2 px-2 font-medium">{isTr ? 'Tarih' : 'Date'}</th>
              <th className="py-2 px-2 font-medium">{isTr ? 'İşlem / Kaynak' : 'Type'}</th>
              <th className="py-2 px-2 font-medium">{isTr ? 'Açıklama & Cari' : 'Description'}</th>
              <th className="py-2 px-2 text-right font-medium">{isTr ? 'Birim Fiyat' : 'Price'}</th>
              <th className="py-2 px-2 text-right font-medium">{isTr ? 'Giriş (+)' : 'In (+)'}</th>
              <th className="py-2 px-2 text-right font-medium">{isTr ? 'Çıkış (-)' : 'Out (-)'}</th>
              <th className="py-2 px-2 text-right font-medium">{isTr ? 'Bakiye' : 'Balance'}</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((m, idx) => (
              <tr key={idx} className="border-b border-slate-200">
                <td className="py-1.5 px-2 font-mono">{formatDateTR(m.created_at)}</td>
                <td className="py-1.5 px-2 font-medium">{m.source}</td>
                <td className="py-1.5 px-2">
                  {m.description} {m.customer_info ? `(${m.customer_info})` : ''}
                </td>
                <td className="py-1.5 px-2 text-right font-mono">
                  {m.unit_price ? formatCurrency(m.unit_price, m.currency) : '-'}
                </td>
                <td className="py-1.5 px-2 text-right font-medium text-emerald-700">
                  {m.type === 'in' ? `+${m.quantity}` : '-'}
                </td>
                <td className="py-1.5 px-2 text-right font-medium text-rose-700">
                  {m.type === 'out' ? `-${m.quantity}` : '-'}
                </td>
                <td className="py-1.5 px-2 text-right font-mono font-medium text-slate-800">
                  {stats.runningBalances[m.id] !== undefined ? stats.runningBalances[m.id] : '-'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-800 font-medium bg-slate-50">
              <td colSpan={4} className="py-2 px-2">
                {isTr ? 'TOPLAM & NET BAKİYE' : 'TOTAL & NET BALANCE'}
              </td>
              <td className="py-2 px-2 text-right text-emerald-700 font-medium">
                +{stats.totalInQty}
              </td>
              <td className="py-2 px-2 text-right text-rose-700 font-medium">
                -{stats.totalOutQty}
              </td>
              <td className="py-2 px-2 text-right font-mono font-semibold text-slate-900">
                {stats.netStock}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
