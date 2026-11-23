import React, { useState } from 'react';
import {
  Layers,
  Plus,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  DollarSign,
  Package,
  HeartPulse,
  ShoppingCart,
  Receipt,
  X,
  Trash2,
  Pencil,
  ExternalLink,
  Table as TableIcon,
  LayoutGrid,
  Search
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { formatCurrency, formatNumber, formatDate, translations } from '../utils';

export default function BatchesView({
  batches = [],
  batchMetrics = {},
  sales = [],
  expenses = [],
  mortalityLogs = [],
  selectedBatchNo,
  setSelectedBatchNo,
  onDeleteBatch,
  openModal,
  lang = 'en',
  searchQuery
}) {
  const t = translations[lang] || translations.en;
  const [viewMode, setViewMode] = useState('grid');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const activeSearch = searchQuery || localSearch;

  // Filter batches based on global search & status filter
  const filteredBatches = batches.filter((b) => {
    const m = batchMetrics[b.batch_no] || {};
    const matchesSearch =
      !activeSearch ||
      b.batch_no.toString().includes(activeSearch) ||
      (b.date && b.date.includes(activeSearch));

    if (!matchesSearch) return false;

    if (statusFilter === 'PROFIT') return m.pnl?.status === 'Profit';
    if (statusFilter === 'LOSS') return m.pnl?.status === 'Loss';
    if (statusFilter === 'ACTIVE') {
      const remaining = m.mortality?.Remaining_chicks ?? b.no_of_chicks;
      return remaining > 0;
    }
    return true;
  });

  const selectedBatch = batches.find((b) => b.batch_no === selectedBatchNo);
  const selectedMetrics = selectedBatch ? batchMetrics[selectedBatch.batch_no] || {} : null;

  const selectedSales = selectedBatch
    ? sales.filter((s) => (s.batch?.batch_no || s.batch) === selectedBatch.batch_no)
    : [];
  const selectedExpenses = selectedBatch
    ? expenses.filter((e) => e.batch === selectedBatch.batch_no)
    : [];
  const selectedDeaths = selectedBatch
    ? mortalityLogs.filter((m) => m.batch === selectedBatch.batch_no)
    : [];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#10141f] p-4 rounded-2xl border border-white/[0.08] shadow-card">
        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'ALL', label: 'All Batches' },
            { id: 'ACTIVE', label: 'Active Flocks' },
            { id: 'PROFIT', label: 'Profitable' },
            { id: 'LOSS', label: 'In Loss' }
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setStatusFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                statusFilter === pill.id
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                  : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08] border border-white/[0.06]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* View Mode, Search & Add Batch */}
        <div className="flex items-center gap-2.5">
          <div className="relative min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search batches..."
              className="w-full bg-[#0c0f17] text-xs text-white placeholder-slate-500 pl-8 pr-3 py-1.5 rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500"
            />
          </div>
          <div className="flex items-center bg-[#0c0f17] p-1 rounded-xl border border-white/[0.08]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                viewMode === 'grid' ? 'bg-white/[0.1] text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
              title="Grid Cards"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                viewMode === 'table' ? 'bg-white/[0.1] text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => openModal('batch')}
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold px-3.5 py-1.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.newBatch || 'New Batch'}</span>
          </button>
        </div>
      </div>

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBatches.map((b) => {
            const m = batchMetrics[b.batch_no] || {};
            const pnl = Number(m.pnl?.profit_or_loss) || 0;
            const rev = Number(m.pnl?.revenue) || 0;
            const feedExp = Number(m.pnl?.expense) || 0;
            const totalExp = feedExp + Number(b.buying_price);
            const isProfit = pnl > 0;
            const isLoss = pnl < 0;

            const bDeaths = mortalityLogs.filter((l) => l.batch === b.batch_no).reduce((sum, l) => sum + (Number(l.no_of_deaths) || 0), 0);
            const bChicks = Number(b.no_of_chicks) || 0;
            const calcMortalityRate = bChicks > 0 ? (bDeaths / bChicks) * 100 : 0;
            const dead = m.mortality?.no_of_deaths !== undefined ? m.mortality.no_of_deaths : bDeaths;
            const sold = m.mortality?.total_sold ?? 0;
            const alive = m.mortality?.Remaining_chicks !== undefined ? m.mortality.Remaining_chicks : Math.max(0, bChicks - dead - sold);
            const mortalityRate = m.mortality?.mortality_rate !== undefined ? m.mortality.mortality_rate : calcMortalityRate;

            return (
              <div
                key={b.batch_no}
                onClick={() => setSelectedBatchNo(b.batch_no)}
                className={`bg-[#10141f] rounded-2xl p-5 border transition-all duration-150 cursor-pointer flex flex-col justify-between shadow-card ${
                  selectedBatchNo === b.batch_no
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                    : 'border-white/[0.08] hover:border-white/[0.16] hover:bg-[#151926]'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold font-mono text-base">
                        #{b.batch_no}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-white">
                          Batch #{b.batch_no}
                        </h4>
                        <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          {formatDate(b.date)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        isProfit
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                          : isLoss
                          ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                          : 'bg-white/[0.06] text-slate-400 border-white/[0.08]'
                      }`}
                    >
                      {m.pnl?.status || 'Active'}
                    </span>
                  </div>

                  {/* Flock Stats Grid (Bought, Alive, Sold, Dead) */}
                  <div className="grid grid-cols-4 gap-2 mb-4 bg-[#0c0f17] p-3 rounded-xl border border-white/[0.06] text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-medium block">Intake</span>
                      <span className="text-xs font-bold text-slate-200 font-mono mt-0.5 block">{b.no_of_chicks}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-emerald-400 uppercase font-medium block">Alive</span>
                      <span className="text-xs font-bold text-emerald-400 font-mono mt-0.5 block">{alive}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-sky-400 uppercase font-medium block">Sold</span>
                      <span className="text-xs font-bold text-sky-400 font-mono mt-0.5 block">{sold}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-rose-400 uppercase font-medium block">Dead</span>
                      <span className="text-xs font-bold text-rose-400 font-mono mt-0.5 block">
                        {dead}
                        <span className="text-[9px] block font-normal text-rose-400/80">
                          ({mortalityRate.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Financials Row */}
                  <div className="space-y-1.5 text-xs mb-4 text-slate-400">
                    <div className="flex justify-between">
                      <span>Purchase Cost:</span>
                      <span className="font-mono text-slate-200">{formatCurrency(b.buying_price)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Feed & Care:</span>
                      <span className="font-mono text-slate-200">{formatCurrency(feedExp)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Revenue:</span>
                      <span className="font-mono text-emerald-400 font-semibold">+{formatCurrency(rev)}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Net Result */}
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Net P&L</span>
                    <p
                      className={`text-base font-bold font-mono leading-none mt-0.5 ${
                        isProfit ? 'text-emerald-400' : isLoss ? 'text-rose-400' : 'text-slate-400'
                      }`}
                    >
                      {isLoss ? '-' : '+'}{formatCurrency(Math.abs(pnl))}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal('batch', b);
                      }}
                      title="Edit Batch Details"
                      className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBatchNo(b.batch_no);
                      }}
                      className="text-xs font-medium text-emerald-300 hover:text-emerald-200 flex items-center gap-1 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1.5 rounded-lg border border-emerald-500/20 transition cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#151926] border-b border-white/[0.08] text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-4 text-center">Intake</th>
                  <th className="py-3 px-4 text-center">Alive</th>
                  <th className="py-3 px-4 text-center">Sold</th>
                  <th className="py-3 px-4 text-center">Deaths (Rate)</th>
                  <th className="py-3 px-4 text-right">Chick Outlay</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Net Return</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono">
                {filteredBatches.map((b) => {
                  const m = batchMetrics[b.batch_no] || {};
                  const pnl = Number(m.pnl?.profit_or_loss) || 0;
                  const rev = Number(m.pnl?.revenue) || 0;
                  const bDeaths = mortalityLogs.filter((l) => l.batch === b.batch_no).reduce((sum, l) => sum + (Number(l.no_of_deaths) || 0), 0);
                  const bChicks = Number(b.no_of_chicks) || 0;
                  const calcMortalityRate = bChicks > 0 ? (bDeaths / bChicks) * 100 : 0;
                  const dead = m.mortality?.no_of_deaths !== undefined ? m.mortality.no_of_deaths : bDeaths;
                  const sold = m.mortality?.total_sold ?? 0;
                  const alive = m.mortality?.Remaining_chicks !== undefined ? m.mortality.Remaining_chicks : Math.max(0, bChicks - dead - sold);
                  const rate = m.mortality?.mortality_rate !== undefined ? m.mortality.mortality_rate : calcMortalityRate;
                  const isProf = pnl > 0;
                  const isLoss = pnl < 0;

                  return (
                    <tr
                      key={b.batch_no}
                      onClick={() => setSelectedBatchNo(b.batch_no)}
                      className="hover:bg-white/[0.03] transition cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-bold text-white">
                        #{b.batch_no}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {formatDate(b.date)}
                      </td>
                      <td className="py-3.5 px-4 text-center text-slate-200">
                        {b.no_of_chicks}
                      </td>
                      <td className="py-3.5 px-4 text-center text-emerald-400 font-semibold">
                        {alive}
                      </td>
                      <td className="py-3.5 px-4 text-center text-sky-400">
                        {sold}
                      </td>
                      <td className="py-3.5 px-4 text-center text-rose-400">
                        {dead} ({rate.toFixed(1)}%)
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-300">
                        {formatCurrency(b.buying_price)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-emerald-400">
                        +{formatCurrency(rev)}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-bold ${
                          isProf ? 'text-emerald-400' : isLoss ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {isLoss ? '-' : '+'}{formatCurrency(Math.abs(pnl))}
                      </td>
                      <td className="py-3.5 px-4 text-center font-sans">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            isProf
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                              : isLoss
                              ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                              : 'bg-white/[0.06] text-slate-400 border-white/[0.08]'
                          }`}
                        >
                          {m.pnl?.status || 'Active'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal('batch', b);
                            }}
                            title="Edit Batch Details"
                            className="text-slate-400 hover:text-white p-1 rounded hover:bg-white/[0.06] transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBatchNo(b.batch_no);
                            }}
                            title="Inspect Batch"
                            className="text-slate-400 hover:text-emerald-400 p-1 rounded hover:bg-emerald-500/10 transition cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Batch Detailed Inspection Drawer */}
      {selectedBatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-md no-print">
          <div className="w-full max-w-2xl bg-[#10141f] border-l border-white/[0.08] h-full shadow-float flex flex-col justify-between overflow-y-auto animate-fade-in">
            {/* Drawer Header */}
            <div>
              <div className="p-5 border-b border-white/[0.08] flex items-center justify-between sticky top-0 bg-[#151926] z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold font-mono text-base">
                    #{selectedBatch.batch_no}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Batch #{selectedBatch.batch_no} Detailed Financial & Flock Audit
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Initiated on {formatDate(selectedBatch.date)} • {selectedBatch.no_of_chicks} Chicks
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedBatchNo(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="p-6 space-y-6">
                {/* Financial Overview Cards */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-emerald-500/[0.06] p-3.5 rounded-xl border border-emerald-500/20">
                    <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider block">Total Sales</span>
                    <span className="text-base font-bold text-emerald-300 font-mono mt-1 block">
                      {formatCurrency(selectedMetrics?.pnl?.revenue || 0)}
                    </span>
                  </div>
                  <div className="bg-amber-500/[0.06] p-3.5 rounded-xl border border-amber-500/20">
                    <span className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider block">Total Cost</span>
                    <span className="text-base font-bold text-amber-300 font-mono mt-1 block">
                      {formatCurrency(
                        (selectedMetrics?.pnl?.expense || 0) + Number(selectedBatch.buying_price)
                      )}
                    </span>
                  </div>
                  <div
                    className={`p-3.5 rounded-xl border ${
                      (selectedMetrics?.pnl?.profit_or_loss || 0) >= 0
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider block">Net Margin</span>
                    <span className="text-base font-bold font-mono mt-1 block">
                      {formatCurrency(selectedMetrics?.pnl?.profit_or_loss || 0)}
                    </span>
                  </div>
                </div>

                {/* Weekly Sales Trend */}
                {selectedMetrics?.weekly?.weekly_sales?.length > 0 && (
                  <div className="bg-[#0c0f17] p-4 rounded-xl border border-white/[0.06]">
                    <h4 className="text-xs font-semibold text-white mb-2">Weekly Sales Distribution</h4>
                    <div className="h-40 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={selectedMetrics.weekly.weekly_sales.map((w, i) => ({
                            week: `Wk ${i + 1}`,
                            amount: Number(w.total_amount)
                          }))}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.06)" />
                          <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748b' }} />
                          <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => `₹${v / 1000}k`} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#10141f', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '0.75rem', color: '#f8fafc' }}
                            formatter={(v) => [formatCurrency(v), 'Sales']}
                          />
                          <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Itemized Sales for this Batch */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Recorded Sales ({selectedSales.length})</span>
                    <button
                      onClick={() => openModal('sale', { batch: selectedBatch.batch_no })}
                      className="text-emerald-400 font-medium text-xs hover:underline cursor-pointer"
                    >
                      + Add Sale
                    </button>
                  </h4>
                  {selectedSales.length > 0 ? (
                    <div className="space-y-2">
                      {selectedSales.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 bg-[#0c0f17] border border-white/[0.06] rounded-xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-medium text-white">
                              {s.customer?.customer_name || 'Walk-in Buyer'}
                            </span>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                              {formatDate(s.date)} • {s.no_of_hens + s.no_of_roosters} birds ({s.kg || '-'} kg)
                            </p>
                          </div>
                          <span className="font-bold font-mono text-emerald-400">
                            +{formatCurrency(s.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-4 bg-[#0c0f17] border border-white/[0.06] rounded-xl">
                      No sales recorded for this batch yet.
                    </p>
                  )}
                </div>

                {/* Itemized Expenses for this Batch */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Batch Expenses ({selectedExpenses.length})</span>
                    <button
                      onClick={() => openModal('expense', { batch: selectedBatch.batch_no })}
                      className="text-amber-400 font-medium text-xs hover:underline cursor-pointer"
                    >
                      + Add Expense
                    </button>
                  </h4>
                  {selectedExpenses.length > 0 ? (
                    <div className="space-y-2">
                      {selectedExpenses.map((e) => (
                        <div
                          key={e.id}
                          className="p-3 bg-[#0c0f17] border border-white/[0.06] rounded-xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-medium text-white">{e.expense_type}</span>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{formatDate(e.date)}</p>
                          </div>
                          <span className="font-bold font-mono text-amber-400">
                            -{formatCurrency(e.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-4 bg-[#0c0f17] border border-white/[0.06] rounded-xl">
                      No expenses logged for this batch yet.
                    </p>
                  )}
                </div>

                {/* Mortality Incidents */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Mortality Incidents ({selectedDeaths.length})</span>
                    <button
                      onClick={() => openModal('mortality', { batch: selectedBatch.batch_no })}
                      className="text-rose-400 font-medium text-xs hover:underline cursor-pointer"
                    >
                      + Log Mortality
                    </button>
                  </h4>
                  {selectedDeaths.length > 0 ? (
                    <div className="space-y-2">
                      {selectedDeaths.map((m) => (
                        <div
                          key={m.id}
                          className="p-3 bg-[#0c0f17] border border-white/[0.06] rounded-xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-medium text-white">{m.reason_of_death}</span>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{formatDate(m.date)}</p>
                          </div>
                          <span className="font-bold font-mono text-rose-400">
                            {m.no_of_deaths} deaths
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-4 bg-[#0c0f17] border border-white/[0.06] rounded-xl">
                      Zero mortality records logged for this batch.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-5 border-t border-white/[0.08] bg-[#0c0f17] flex items-center justify-between sticky bottom-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openModal('batch', selectedBatch)}
                  className="text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] hover:bg-white/[0.06] transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Batch</span>
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Are you sure you want to permanently delete Batch #${selectedBatch.batch_no}? All associated sales and records will be deleted.`)) {
                      onDeleteBatch(selectedBatch.batch_no);
                      setSelectedBatchNo(null);
                    }
                  }}
                  className="text-xs font-medium text-rose-400 hover:text-rose-300 flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-rose-500/10 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Batch</span>
                </button>
              </div>
              <button
                onClick={() => setSelectedBatchNo(null)}
                className="text-xs font-medium bg-white/[0.08] hover:bg-white/[0.12] text-white px-4 py-1.5 rounded-xl transition cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
