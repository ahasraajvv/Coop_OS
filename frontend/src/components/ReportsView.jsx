import React from 'react';
import {
  BarChart3,
  Download,
  Printer,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Layers,
  Users,
  ShoppingCart,
  Receipt,
  HeartPulse
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate, exportToCSV, translations } from '../utils';

export default function ReportsView({
  batches,
  batchMetrics,
  sales,
  expenses,
  infraExpenses,
  customers,
  mortalityLogs,
  summaryMetrics,
  lang
}) {
  const t = translations[lang] || translations.en;

  const totalChickCost = batches.reduce((sum, b) => sum + (Number(b.buying_price) || 0), 0);
  const totalFeedCost = summaryMetrics.totalBatchExpenses;
  const totalInfraCost = summaryMetrics.totalInfraExpenses;
  const totalOverallCost = totalChickCost + totalFeedCost + totalInfraCost;
  const netFarmProfit = summaryMetrics.totalRevenue - totalOverallCost;
  const farmRoi = totalOverallCost > 0 ? (netFarmProfit / totalOverallCost) * 100 : 0;
  const isNetProfit = netFarmProfit >= 0;

  // Master CSV Exporters
  const exportAllSales = () => {
    const data = sales.map((s) => ({
      InvoiceNo: `INV-${s.id}`,
      Date: s.date,
      BatchNo: s.batch?.batch_no || s.batch,
      Customer: s.customer?.customer_name || 'Walk-in',
      Phone: s.customer?.contact_number || '',
      Hens: s.no_of_hens,
      Roosters: s.no_of_roosters,
      TotalBirds: Number(s.no_of_hens) + Number(s.no_of_roosters),
      WeightKg: s.kg || 0,
      AmountINR: s.amount
    }));
    exportToCSV('CoopOS_Master_Sales', data);
  };

  const exportAllExpenses = () => {
    const batchData = expenses.map((e) => ({
      Type: 'Batch Direct',
      BatchNo: e.batch,
      Date: e.date,
      ExpenseCategory: e.expense_type,
      AmountINR: e.amount
    }));
    const infraData = infraExpenses.map((ie) => ({
      Type: 'Infrastructure Overhead',
      BatchNo: 'All (Farm-wide)',
      Date: ie.date,
      ExpenseCategory: ie.expense_type,
      AmountINR: ie.amount
    }));
    exportToCSV('CoopOS_Master_Expenses', [...batchData, ...infraData]);
  };

  const exportAllBatches = () => {
    const data = batches.map((b) => {
      const m = batchMetrics[b.batch_no] || {};
      const rev = Number(m.pnl?.revenue) || 0;
      const feed = Number(m.pnl?.expense) || 0;
      const chickCost = Number(b.buying_price) || 0;
      const pnl = Number(m.pnl?.profit_or_loss) || 0;
      return {
        BatchNo: b.batch_no,
        Date: b.date,
        ChicksBought: b.no_of_chicks,
        ChickCostINR: chickCost,
        FeedCostINR: feed,
        TotalCostINR: chickCost + feed,
        SalesRevenueINR: rev,
        NetProfitLossINR: pnl,
        Status: m.pnl?.status || 'Active',
        RemainingChicks: m.mortality?.Remaining_chicks ?? b.no_of_chicks,
        TotalSold: m.mortality?.total_sold ?? 0,
        TotalDeaths: m.mortality?.no_of_deaths ?? 0,
        MortalityPercent: (m.mortality?.mortality_rate || 0).toFixed(2) + '%'
      };
    });
    exportToCSV('CoopOS_Master_Batches', data);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[#10141f] p-5 rounded-2xl border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-white tracking-tight">
            Commercial Profit &amp; Loss Audit Statement
          </h2>
          <p className="text-xs text-slate-400">
            Comprehensive financial reconciliation of flock sales, chick capital, feed, and farm overhead
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-1.5 bg-[#151926] hover:bg-white/[0.06] text-white text-xs font-medium px-4 py-2 rounded-xl border border-white/[0.08] transition cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Statement</span>
        </button>
      </div>

      {/* P&L Statement Card */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-6 space-y-6">
        <div className="border-b border-white/[0.06] pb-4 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Flock Financial Summary Breakdown
            </h3>
            <p className="text-xs text-slate-400">All-time farm financial performance ledger</p>
          </div>
          <span
            className={`text-xs font-mono font-medium px-3 py-1 rounded-full border ${
              isNetProfit
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
            }`}
          >
            {isNetProfit ? 'Net Profitable Operations' : 'Operating at Loss'}
          </span>
        </div>

        {/* Breakdown Items */}
        <div className="space-y-2.5 text-sm">
          {/* Revenue */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-500/[0.04] border border-emerald-500/20">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold flex items-center justify-center">
                1
              </span>
              <div>
                <span className="font-medium text-white">Gross Commercial Sales Revenue</span>
                <p className="text-[11px] text-slate-400">
                  Total revenue generated from {sales.length} bird sales
                </p>
              </div>
            </div>
            <span className="text-base font-mono font-semibold text-emerald-400">
              +{formatCurrency(summaryMetrics.totalRevenue)}
            </span>
          </div>

          {/* Chick Capital */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#151926]/60 border border-white/[0.06]">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-md bg-white/[0.06] text-slate-300 border border-white/[0.08] text-xs font-mono font-bold flex items-center justify-center">
                2
              </span>
              <div>
                <span className="font-medium text-white">Chick Capital Acquisition Cost</span>
                <p className="text-[11px] text-slate-400">
                  Purchasing price for {summaryMetrics.totalChicksBought} day-old chicks across {batches.length} batches
                </p>
              </div>
            </div>
            <span className="text-base font-mono font-medium text-slate-300">
              -{formatCurrency(totalChickCost)}
            </span>
          </div>

          {/* Feed & Vaccines */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#151926]/60 border border-white/[0.06]">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono font-bold flex items-center justify-center">
                3
              </span>
              <div>
                <span className="font-medium text-white">Operational Feed, Vaccines &amp; Care</span>
                <p className="text-[11px] text-slate-400">
                  Starter/grower/finisher feed, health tonics, and direct labor
                </p>
              </div>
            </div>
            <span className="text-base font-mono font-medium text-amber-400">
              -{formatCurrency(totalFeedCost)}
            </span>
          </div>

          {/* Infrastructure Overhead */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#151926]/60 border border-white/[0.06]">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-md bg-white/[0.06] text-slate-300 border border-white/[0.08] text-xs font-mono font-bold flex items-center justify-center">
                4
              </span>
              <div>
                <span className="font-medium text-white">Farm Infrastructure &amp; Fixed Overhead</span>
                <p className="text-[11px] text-slate-400">
                  Electricity, water piping, cage maintenance and shed sanitation
                </p>
              </div>
            </div>
            <span className="text-base font-mono font-medium text-slate-300">
              -{formatCurrency(totalInfraCost)}
            </span>
          </div>

          {/* Total Cost Outlay */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/[0.04] border border-amber-500/20">
            <div className="font-medium text-amber-300">
              Total Farm Expenditure (2 + 3 + 4)
            </div>
            <span className="text-base font-mono font-semibold text-amber-400">
              -{formatCurrency(totalOverallCost)}
            </span>
          </div>

          {/* Final Net Result */}
          <div
            className={`flex items-center justify-between p-4 rounded-xl border ${
              isNetProfit
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/25'
            }`}
          >
            <div>
              <span className="text-xs uppercase font-medium tracking-wider block opacity-80">
                Net Bottom-Line Farm Income
              </span>
              <span className="text-xs font-mono font-medium opacity-80">
                Effective Farm ROI: {farmRoi.toFixed(1)}%
              </span>
            </div>
            <span className="text-2xl font-mono font-bold tracking-tight">
              {isNetProfit ? '+' : ''}{formatCurrency(netFarmProfit)}
            </span>
          </div>
        </div>
      </div>

      {/* Master Data Export Center */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-6">
        <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-1">
          Business Data Export Center
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Download complete raw audit datasets in CSV format for spreadsheet accounting
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={exportAllSales}
            className="flex items-center justify-between p-3.5 rounded-xl border border-white/[0.08] bg-[#151926]/70 hover:bg-emerald-500/10 hover:border-emerald-500/30 transition text-left group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-xs font-medium text-white block group-hover:text-emerald-300">
                  Sales Ledger
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{sales.length} transactions</span>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-400" />
          </button>

          <button
            onClick={exportAllExpenses}
            className="flex items-center justify-between p-3.5 rounded-xl border border-white/[0.08] bg-[#151926]/70 hover:bg-amber-500/10 hover:border-amber-500/30 transition text-left group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Receipt className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-xs font-medium text-white block group-hover:text-amber-300">
                  Expenses Ledger
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {expenses.length + infraExpenses.length} entries
                </span>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 group-hover:text-amber-400" />
          </button>

          <button
            onClick={exportAllBatches}
            className="flex items-center justify-between p-3.5 rounded-xl border border-white/[0.08] bg-[#151926]/70 hover:bg-white/[0.06] transition text-left group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-slate-400 group-hover:text-white" />
              <div>
                <span className="text-xs font-medium text-white block">Batches Master</span>
                <span className="text-[10px] text-slate-400 font-mono">{batches.length} commercial batches</span>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 group-hover:text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
