import React from 'react';
import { FileText, X, Printer, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatDate, CUSTOMER_CATEGORIES } from '../utils';

export default function InvoiceModal({ sale, customers = [], onClose }) {
  if (!sale) return null;

  const totalBirds = (Number(sale.no_of_hens) || 0) + (Number(sale.no_of_roosters) || 0);
  const kg = Number(sale.kg) || 0;
  const ratePerKg = kg > 0 ? (Number(sale.amount) || 0) / kg : 0;
  const batchNo = sale.batch?.batch_no || sale.batch || '-';
  
  const customer =
    typeof sale.customer === 'object' && sale.customer !== null
      ? sale.customer
      : customers.find(
          (c) =>
            c.customer_id === sale.customer ||
            c.id === sale.customer ||
            c.customer_id?.toString() === sale.customer?.toString()
        ) || {};

  const handlePrint = () => {
    window.print();
  };

  const invoiceNum = sale.id ? sale.id.toString().padStart(4, '0') : 'NEW';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto no-print">
      <div className="bg-[#10141f] rounded-2xl max-w-2xl w-full shadow-float border border-white/[0.1] overflow-hidden my-auto animate-fade-in">
        
        {/* Top Modal Controls */}
        <div className="bg-[#151926] text-white px-6 py-3.5 flex items-center justify-between border-b border-white/[0.08] no-print">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-xs tracking-wide text-slate-100">
              Tax Invoice & Dispatch Memo
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div id="printable-invoice" className="p-8 space-y-6 text-slate-800 bg-white">
          {/* Farm Header */}
          <div className="flex justify-between items-start border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-700" />
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  COOP-OS COMMERCIAL POULTRY FARM
                </h1>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Integrated Commercial Broiler & Country Chicken Operations
              </p>
              <p className="text-xs text-slate-500">
                Farm Gate: SF-142, Poultry Corridor, Tamil Nadu • Phone: +91 98421 00000
              </p>
            </div>
            <div className="text-right">
              <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md inline-block mb-1 border ${
                sale.sale_type === 'breeding'
                  ? 'text-amber-800 bg-amber-50 border-amber-200'
                  : 'text-emerald-800 bg-emerald-50 border-emerald-200'
              }`}>
                {sale.sale_type === 'breeding' ? 'Breeding Stock Memo' : 'Commercial Meat Memo'}
              </span>
              <p className="font-mono font-bold text-sm text-slate-900">
                #INV-{invoiceNum}
              </p>
              <p className="text-xs text-slate-500 font-mono">Date: {formatDate(sale.date)}</p>
            </div>
          </div>

          {/* Bill To & Batch Info */}
          <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Billed To:
              </span>
              <h3 className="text-sm font-semibold text-slate-900">
                {customer.customer_name || 'Walk-in Farm Buyer'}
              </h3>
              {customer.category && (
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {CUSTOMER_CATEGORIES[customer.category]?.label || customer.category}
                  {customer.sub_category ? ` • ${customer.sub_category}` : ''}
                </p>
              )}
              {customer.contact_number && (
                <p className="text-slate-600 font-mono mt-0.5">Phone: {customer.contact_number}</p>
              )}
              {customer.email && customer.email !== 'no-email@farm.com' && (
                <p className="text-slate-600 mt-0.5">Email: {customer.email}</p>
              )}
              {customer.address && customer.address !== 'none' && (
                <p className="text-slate-600 mt-0.5">{customer.address}</p>
              )}
            </div>
            <div className="text-right">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Dispatch Details:
              </span>
              <p className="font-semibold text-slate-800">Flock Batch #{batchNo}</p>
              <p className="text-slate-600 mt-0.5">Payment: {sale.payment_method === 'gpay' ? 'UPI / Online Transfer' : 'Cash on Delivery'}</p>
              <p className="text-emerald-700 font-medium mt-1 flex items-center justify-end gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Settled in Full
              </p>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 font-semibold text-slate-700 uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4 text-center">Type</th>
                  <th className="py-2.5 px-4 text-center">Hens</th>
                  <th className="py-2.5 px-4 text-center">Roosters</th>
                  <th className="py-2.5 px-4 text-center">Birds</th>
                  <th className="py-2.5 px-4 text-right">Weight</th>
                  <th className="py-2.5 px-4 text-right">{sale.sale_type === 'breeding' ? 'Rate / Bird' : 'Rate / Kg'}</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {sale.sale_type === 'breeding' ? 'Selected Flock Breeding Stock' : 'Commercial Live Meat Stock'}
                    <div className="text-[10px] text-slate-400">Batch #{batchNo}</div>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                      sale.sale_type === 'breeding'
                        ? 'bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    }`}>
                      {sale.sale_type === 'breeding' ? 'Breeding' : 'Meat'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-mono">{sale.no_of_hens ?? 0}</td>
                  <td className="py-3 px-4 text-center font-mono">{sale.no_of_roosters ?? 0}</td>
                  <td className="py-3 px-4 text-center font-mono font-semibold text-slate-900">
                    {totalBirds}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold">
                    {kg > 0 ? `${kg.toFixed(2)} kg` : '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600">
                    {sale.sale_type === 'breeding'
                      ? sale.price_per_bird
                        ? formatCurrency(sale.price_per_bird)
                        : totalBirds > 0 ? formatCurrency((Number(sale.amount) || 0) / totalBirds) : '-'
                      : ratePerKg > 0 ? formatCurrency(ratePerKg) : '-'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                    {formatCurrency(sale.amount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals & Signatures */}
          <div className="flex justify-between items-end pt-4">
            <div className="text-xs text-slate-500 max-w-xs space-y-1">
              <p className="font-semibold text-slate-700">Terms & Conditions:</p>
              <p>1. Live birds inspected and accepted at dispatch.</p>
              <p>2. Weighed on calibrated digital farm scale.</p>
            </div>

            <div className="text-right space-y-2">
              <div className="bg-emerald-50 px-5 py-3 rounded-xl border border-emerald-200 inline-block text-right">
                <span className="text-[10px] font-semibold text-emerald-800 uppercase tracking-wider block">
                  Total Paid
                </span>
                <span className="text-xl font-bold font-mono text-emerald-700">
                  {formatCurrency(sale.amount)}
                </span>
              </div>
              <div className="pt-4">
                <p className="text-xs font-semibold text-slate-800">For CoopOS Poultry Farm</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-[#151926] px-6 py-3 border-t border-white/[0.08] flex justify-end gap-3 no-print">
          <button
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-white px-3 py-1.5 rounded-lg transition cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Invoice</span>
          </button>
        </div>

      </div>
    </div>
  );
}
