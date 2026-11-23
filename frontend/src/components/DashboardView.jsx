import React, { useState, useMemo, useEffect } from 'react';
import {
  Layers,
  Plus,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Package,
  Clock,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Syringe,
  BarChart3,
  Percent,
  HeartPulse,
  DollarSign,
  ShoppingCart,
  Receipt,
  Skull,
  LayoutGrid,
  Eye
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate, translations } from '../utils';

export default function DashboardView({
  batches = [],
  batchMetrics = {},
  sales = [],
  expenses = [],
  mortalityLogs = [],
  selectedBatchFilter = 'ALL',
  setSelectedBatchFilter,
  openModal,
  lang = 'en',
  onNavigateToView
}) {
  const t = translations[lang] || translations.en;

  // Selected Batch for the Dashboard.
  const [selectedBatchNo, setSelectedBatchNo] = useState(() => {
    if (selectedBatchFilter && selectedBatchFilter !== 'ALL') {
      return Number(selectedBatchFilter);
    }
    if (batches && batches.length > 0) {
      return Number(batches[batches.length - 1].batch_no);
    }
    return null;
  });

  // Synchronize with external selectedBatchFilter when changed externally
  useEffect(() => {
    if (selectedBatchFilter && selectedBatchFilter !== 'ALL') {
      setSelectedBatchNo(Number(selectedBatchFilter));
    }
  }, [selectedBatchFilter]);

  // Synchronize selectedBatchNo when batches load asynchronously
  useEffect(() => {
    if (batches && batches.length > 0) {
      if (selectedBatchNo === null || !batches.some((b) => Number(b.batch_no) === Number(selectedBatchNo))) {
        setSelectedBatchNo(Number(batches[batches.length - 1].batch_no));
      }
    }
  }, [batches, selectedBatchNo]);

  const handleSelectBatch = (bNo) => {
    setSelectedBatchNo(bNo);
    if (setSelectedBatchFilter) {
      setSelectedBatchFilter(bNo);
    }
  };

  // Toggle tab: 'all' | 'vaccine' | 'population' | 'spending' | 'sales'
  const [activeToggleTab, setActiveToggleTab] = useState('all');

  // Collapsible state for each module
  const [collapsedSections, setCollapsedSections] = useState({
    vaccine: false,
    population: false,
    spending: false,
    sales: false
  });

  const toggleSection = (key) => {
    setCollapsedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Sales period filter
  const [salesPeriod, setSalesPeriod] = useState('7days');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Historical all-batches comparison table
  const [showBatchMatrix, setShowBatchMatrix] = useState(false);

  // Active batch
  const currentBatch = useMemo(() => {
    if (!batches || batches.length === 0) return null;
    const found = batches.find((b) => Number(b.batch_no) === Number(selectedBatchNo));
    return found || batches[batches.length - 1];
  }, [batches, selectedBatchNo]);

  // Compute metrics for the selected batch
  const currentBatchData = useMemo(() => {
    if (!currentBatch) return null;

    const bNo = Number(currentBatch.batch_no);
    const totalCount = Number(currentBatch.no_of_chicks) || 0;
    const chickBuyingPrice = Number(currentBatch.buying_price) || 0;

    const batchSales = sales.filter((s) => {
      const sBatch = Number(s.batch?.batch_no || s.batch);
      return sBatch === bNo;
    });

    const totalHens = batchSales.reduce((acc, s) => acc + (Number(s.no_of_hens) || 0), 0);
    const totalRoosters = batchSales.reduce((acc, s) => acc + (Number(s.no_of_roosters) || 0), 0);
    const totalSold = totalHens + totalRoosters;
    const totalKg = batchSales.reduce((acc, s) => acc + (Number(s.kg) || 0), 0);
    const income = batchSales.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);

    const batchExpenses = expenses.filter((e) => Number(e.batch) === bNo);
    const feedExpenses = batchExpenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
    const totalExpenses = chickBuyingPrice + feedExpenses;

    const batchDeaths = mortalityLogs.filter((m) => Number(m.batch) === bNo);
    const totalDeaths = batchDeaths.reduce((acc, m) => acc + (Number(m.no_of_deaths) || 0), 0);

    const totalAlive = Math.max(0, totalCount - totalDeaths - totalSold);
    const mortalityPercent = totalCount > 0 ? (totalDeaths / totalCount) * 100 : 0;
    const survivalPercent = totalCount > 0 ? (totalAlive / totalCount) * 100 : 0;
    const profit = income - totalExpenses;
    const isProfit = profit > 0;
    const isLoss = profit < 0;

    let daysPassed = 0;
    if (currentBatch.date) {
      const sDate = new Date(currentBatch.date);
      const today = new Date();
      const diffTime = today.setHours(0, 0, 0, 0) - sDate.setHours(0, 0, 0, 0);
      daysPassed = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
    }
    const SELLING_POINT_DAYS = 150;
    const daysRemaining = Math.max(0, SELLING_POINT_DAYS - daysPassed);
    const isPastSellingPoint = daysPassed > SELLING_POINT_DAYS;
    const progressPercent = Math.min(100, Math.round((daysPassed / SELLING_POINT_DAYS) * 100));

    const costPerBird = totalAlive > 0 ? totalExpenses / totalAlive : totalCount > 0 ? totalExpenses / totalCount : 0;
    const effectiveBirds = totalAlive + totalSold;
    const costPerWinning = effectiveBirds > 0 ? totalExpenses / effectiveBirds : costPerBird;

    const sellPrice60Markup = costPerBird * 1.60;
    const sellPrice70Markup = costPerBird * 1.70;
    const profitPerBird60 = sellPrice60Markup - costPerBird;
    const profitPerBird70 = sellPrice70Markup - costPerBird;

    return {
      batchNo: bNo,
      startDate: currentBatch.date,
      totalCount,
      totalAlive,
      survivalPercent,
      totalDeaths,
      mortalityPercent,
      totalSold,
      totalHens,
      totalRoosters,
      totalKg,
      income,
      chickBuyingPrice,
      feedExpenses,
      totalExpenses,
      costPerBird,
      costPerWinning,
      sellPrice60Markup,
      sellPrice70Markup,
      profitPerBird60,
      profitPerBird70,
      profit,
      isProfit,
      isLoss,
      daysPassed,
      daysRemaining,
      isPastSellingPoint,
      progressPercent,
      salesList: batchSales,
      expensesList: batchExpenses,
      deathsList: batchDeaths
    };
  }, [currentBatch, sales, expenses, mortalityLogs]);

  // Filtered Sales for Details & Bar Graph
  const filteredSalesData = useMemo(() => {
    if (!currentBatchData) return { list: [], chartBars: [], totalPeriodRevenue: 0 };

    const batchSales = currentBatchData.salesList;
    const now = new Date();
    now.setHours(23, 59, 59, 999);

    let filtered = [...batchSales];

    if (salesPeriod === '7days') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 7);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      filtered = filtered.filter((s) => {
        const d = new Date(s.date);
        return d >= sevenDaysAgo && d <= now;
      });
    } else if (salesPeriod === '1month') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(now.getDate() - 30);
      thirtyDaysAgo.setHours(0, 0, 0, 0);
      filtered = filtered.filter((s) => {
        const d = new Date(s.date);
        return d >= thirtyDaysAgo && d <= now;
      });
    } else if (salesPeriod === 'custom') {
      if (customStartDate) {
        const start = new Date(customStartDate);
        start.setHours(0, 0, 0, 0);
        filtered = filtered.filter((s) => new Date(s.date) >= start);
      }
      if (customEndDate) {
        const end = new Date(customEndDate);
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter((s) => new Date(s.date) <= end);
      }
    }

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    const totalPeriodRevenue = filtered.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

    const chartBars = [];

    if (salesPeriod === '7days') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const dayLabel = d.toLocaleDateString('en-IN', { weekday: 'short' });

        const daySales = filtered.filter((s) => s.date === dateStr);
        const dayTotal = daySales.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
        const dayChicks = daySales.reduce(
          (acc, s) => acc + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
          0
        );

        chartBars.push({
          date: dateStr,
          label: dayLabel,
          amount: dayTotal,
          chicks: dayChicks
        });
      }
    } else if (salesPeriod === '1month') {
      for (let w = 4; w >= 0; w--) {
        const wEnd = new Date();
        wEnd.setDate(wEnd.getDate() - w * 7);
        wEnd.setHours(23, 59, 59, 999);
        const wStart = new Date(wEnd);
        wStart.setDate(wStart.getDate() - 6);
        wStart.setHours(0, 0, 0, 0);

        const weekSales = filtered.filter((s) => {
          const sd = new Date(s.date);
          return sd >= wStart && sd <= wEnd;
        });

        const weekTotal = weekSales.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
        const weekChicks = weekSales.reduce(
          (acc, s) => acc + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
          0
        );

        chartBars.push({
          date: `${wStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
          label: `W${5 - w}`,
          amount: weekTotal,
          chicks: weekChicks
        });
      }
    } else {
      const dateMap = {};
      filtered.forEach((s) => {
        const d = s.date;
        if (!dateMap[d]) dateMap[d] = 0;
        dateMap[d] += Number(s.amount) || 0;
      });

      const dates = Object.keys(dateMap).sort();
      if (dates.length > 0) {
        dates.slice(-7).forEach((d) => {
          const dt = new Date(d);
          chartBars.push({
            date: d,
            label: dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
            amount: dateMap[d],
            chicks: 0
          });
        });
      } else {
        ['P1', 'P2', 'P3', 'P4', 'P5'].forEach((p) => {
          chartBars.push({ label: p, amount: 0, chicks: 0 });
        });
      }
    }

    const maxBarAmount = Math.max(...chartBars.map((b) => b.amount), 1);

    return {
      list: filtered,
      chartBars: chartBars.map((b) => ({
        ...b,
        heightPercent: Math.max(8, Math.round((b.amount / maxBarAmount) * 100))
      })),
      totalPeriodRevenue
    };
  }, [currentBatchData, salesPeriod, customStartDate, customEndDate]);

  const handleStepPrev = () => {
    if (!batches || batches.length === 0) return;
    const sorted = [...batches].sort((a, b) => Number(a.batch_no) - Number(b.batch_no));
    const curNo = currentBatch ? Number(currentBatch.batch_no) : Number(sorted[sorted.length - 1].batch_no);
    const idx = sorted.findIndex((b) => Number(b.batch_no) === curNo);
    if (idx > 0) {
      handleSelectBatch(Number(sorted[idx - 1].batch_no));
    }
  };

  const handleStepNext = () => {
    if (!batches || batches.length === 0) return;
    const sorted = [...batches].sort((a, b) => Number(a.batch_no) - Number(b.batch_no));
    const curNo = currentBatch ? Number(currentBatch.batch_no) : Number(sorted[sorted.length - 1].batch_no);
    const idx = sorted.findIndex((b) => Number(b.batch_no) === curNo);
    if (idx !== -1 && idx < sorted.length - 1) {
      handleSelectBatch(Number(sorted[idx + 1].batch_no));
    }
  };

  const vaccineMilestones = [
    { day: 1, name: "Marex (HVT)", full: "Marex Vaccine (HVT Strain)", route: "0.2ml SC" },
    { day: 7, name: "Ranikhet F1", full: "Ranikhet F1 Eye Drop", route: "1 Drop" },
    { day: 10, name: "Beak Trim", full: "Nose Chipping / Beak Trim", route: "Mechanical" },
    { day: 14, name: "IBD (Gumboro)", full: "IBD Gumboro Vaccine", route: "Drinking Water" },
    { day: 21, name: "RD Lasota", full: "Ranikhet Lasota", route: "Water Mix" },
    { day: 28, name: "IBD Booster", full: "IBD Secondary Booster", route: "Water Mix" },
    { day: 35, name: "Fowl Pox", full: "Fowl Pox Wing Web", route: "0.02ml Wing" },
    { day: 45, name: "Lasota Booster", full: "Ranikhet Booster Reinforcement", route: "Water Mix" },
    { day: 55, name: "Albomar", full: "Albomar Deworming", route: "Drinking Water" },
    { day: 57, name: "RDVK Inj", full: "RDVK Ranikhet K Strain", route: "0.05ml IM" }
  ];

  if (!batches || batches.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-10 text-center shadow-card">
          <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
            <Layers className="w-7 h-7 text-emerald-400" />
          </div>
          <h2 className="text-lg font-semibold text-white mb-2">No Active Batches Found</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto mb-6">
            Your system is initialized. Add your first commercial poultry batch to track chick intake, feed expenses, bird weight, sales, and realized flock margins.
          </p>
          <button
            onClick={() => openModal('batch')}
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Batch</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">

      {/* =========================================================================
          1. TOP COMMAND BAR: FLOCK RIBBON & ACTIONS
          ========================================================================= */}
      {currentBatchData && (
        <>
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-4 sm:p-5 shadow-card">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              
              {/* Batch Selector & Flock Metadata */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Stepper Pill */}
                <div className="bg-[#0c0f17] border border-white/[0.08] rounded-xl p-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleStepPrev}
                    disabled={batches.length <= 1}
                    title="Previous batch"
                    className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] flex items-center justify-center text-slate-300 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition shrink-0"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  <div className="relative">
                    <select
                      value={currentBatchData.batchNo}
                      onChange={(e) => handleSelectBatch(Number(e.target.value))}
                      className="appearance-none bg-white/[0.04] text-white border border-white/[0.08] font-mono font-semibold text-xs py-1.5 pl-3 pr-7 rounded-lg cursor-pointer hover:bg-white/[0.08] focus:outline-none focus:border-emerald-500 transition"
                      title="Select batch"
                    >
                      {batches.map((b) => (
                        <option key={b.batch_no} value={b.batch_no} className="bg-[#10141f] text-slate-100">
                          Batch #{b.batch_no}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  <button
                    type="button"
                    onClick={handleStepNext}
                    disabled={batches.length <= 1}
                    title="Next batch"
                    className="w-7 h-7 rounded-lg bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.08] flex items-center justify-center text-slate-300 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition shrink-0"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Placement Date */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-[#151926] border border-white/[0.06] rounded-xl text-xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block leading-tight font-medium">Placed</span>
                    <span className="font-mono font-semibold text-slate-200 leading-tight">{formatDate(currentBatchData.startDate)}</span>
                  </div>
                </div>

                {/* Initial Intake Count */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-[#151926] border border-white/[0.06] rounded-xl text-xs">
                  <Package className="w-3.5 h-3.5 text-emerald-400" />
                  <div>
                    <span className="text-[10px] text-slate-400 block leading-tight font-medium">Initial Intake</span>
                    <span className="font-mono font-semibold text-slate-200 leading-tight">
                      {formatNumber(currentBatchData.totalCount)} <span className="text-[10px] text-slate-400 font-normal">chicks</span>
                    </span>
                  </div>
                </div>

                {/* Age in Days */}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-xl text-xs font-medium">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Day <strong className="font-mono font-bold">{currentBatchData.daysPassed}</strong> of 150</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openModal('sale', { batch: currentBatchData.batchNo })}
                  className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs py-1.5 px-3 rounded-xl transition cursor-pointer shadow-sm"
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-slate-950" />
                  <span>+ Sale</span>
                </button>

                <button
                  type="button"
                  onClick={() => openModal('expense', { batch: currentBatchData.batchNo })}
                  className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-slate-200 font-medium text-xs py-1.5 px-3 rounded-xl transition cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5 text-amber-400" />
                  <span>+ Expense</span>
                </button>

                <button
                  type="button"
                  onClick={() => openModal('mortality', { batch: currentBatchData.batchNo })}
                  className="flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-slate-200 font-medium text-xs py-1.5 px-3 rounded-xl transition cursor-pointer"
                >
                  <Skull className="w-3.5 h-3.5 text-rose-400" />
                  <span>+ Log Death</span>
                </button>

                <button
                  type="button"
                  onClick={() => openModal('batch')}
                  className="flex items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 font-medium text-xs py-1.5 px-3 rounded-xl transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>New Batch</span>
                </button>
              </div>

            </div>
          </div>

          {/* =========================================================================
              2. EXECUTIVE 4-METRIC KPI RAIL
              ========================================================================= */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* KPI 1: Live Shed Stock */}
            <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium text-slate-400">Live Shed Stock</span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    {currentBatchData.survivalPercent.toFixed(1)}% Survival
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold font-mono tracking-tight text-white tabular-nums">
                    {formatNumber(currentBatchData.totalAlive)}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">birds</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Intake: <strong className="text-slate-200">{currentBatchData.totalCount}</strong></span>
                <span>Sold: <strong className="text-slate-200">{currentBatchData.totalSold}</strong></span>
                <span>Deaths: <strong className="text-rose-400">{currentBatchData.totalDeaths}</strong></span>
              </div>
            </div>

            {/* KPI 2: Net Flock Profit */}
            <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium text-slate-400">Net Flock Margin</span>
                  <span className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    currentBatchData.isProfit
                      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20'
                      : 'text-rose-300 bg-rose-500/10 border-rose-500/20'
                  }`}>
                    {currentBatchData.totalExpenses > 0
                      ? `${((currentBatchData.profit / currentBatchData.totalExpenses) * 100).toFixed(1)}% Margin`
                      : '0% Margin'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className={`text-3xl font-bold font-mono tracking-tight tabular-nums ${
                    currentBatchData.isProfit ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {currentBatchData.profit >= 0 ? '+' : ''}{formatCurrency(currentBatchData.profit)}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
                <span>Gross: <strong className="text-slate-200 font-mono">{formatCurrency(currentBatchData.income)}</strong></span>
                <span className={`font-medium font-mono ${currentBatchData.isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {currentBatchData.isProfit ? 'Profitable' : currentBatchData.isLoss ? 'In Loss' : 'Breakeven'}
                </span>
              </div>
            </div>

            {/* KPI 3: Total Spending */}
            <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium text-slate-400">Total Flock Expenses</span>
                  <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                    DOC + Feed
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold font-mono tracking-tight text-white tabular-nums">
                    {formatCurrency(currentBatchData.totalExpenses)}
                  </span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Chicks: <strong className="text-slate-300">{formatCurrency(currentBatchData.chickBuyingPrice)}</strong></span>
                <span>Feed: <strong className="text-slate-300">{formatCurrency(currentBatchData.feedExpenses)}</strong></span>
              </div>
            </div>

            {/* KPI 4: Unit Economics */}
            <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-card flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-medium text-slate-400">Cost to Raise 1 Bird</span>
                  <span className="text-[10px] font-medium text-slate-300 bg-white/[0.06] border border-white/[0.08] px-2 py-0.5 rounded">
                    Realized
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold font-mono tracking-tight text-white tabular-nums">
                    {formatCurrency(currentBatchData.costPerBird)}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">/ bird</span>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>Target 60%: <strong className="text-emerald-400">{formatCurrency(currentBatchData.sellPrice60Markup)}</strong></span>
                <span>70%: <strong className="text-emerald-400">{formatCurrency(currentBatchData.sellPrice70Markup)}</strong></span>
              </div>
            </div>

          </div>

          {/* =========================================================================
              3. SEGMENTED MODULE VIEW CONTROLLER
              ========================================================================= */}
          <div className="bg-[#0c0f17] p-1.5 rounded-2xl border border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setActiveToggleTab('all')}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-medium transition cursor-pointer ${
                  activeToggleTab === 'all'
                    ? 'bg-white/[0.1] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-slate-400" />
                <span>All Modules</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveToggleTab('vaccine')}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-medium transition cursor-pointer ${
                  activeToggleTab === 'vaccine'
                    ? 'bg-white/[0.1] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Timeline & Vaccines</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveToggleTab('population')}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-medium transition cursor-pointer ${
                  activeToggleTab === 'population'
                    ? 'bg-white/[0.1] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5 text-emerald-400" />
                <span>Flock Population</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveToggleTab('spending')}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-medium transition cursor-pointer ${
                  activeToggleTab === 'spending'
                    ? 'bg-white/[0.1] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <DollarSign className="w-3.5 h-3.5 text-slate-300" />
                <span>Economics & Margins</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveToggleTab('sales')}
                className={`flex items-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-medium transition cursor-pointer ${
                  activeToggleTab === 'sales'
                    ? 'bg-white/[0.1] text-white shadow-sm border border-white/[0.08]'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Sales & Revenue Graph</span>
              </button>
            </div>

            <span className="text-[11px] font-mono text-slate-500 hidden sm:inline px-2">
              Viewing: <strong className="text-slate-300 font-medium">{activeToggleTab.toUpperCase()}</strong>
            </span>
          </div>

          {/* =========================================================================
              4. DYNAMIC MODULES SECTION
              ========================================================================= */}
          <div className="space-y-4">

            {/* MODULE A: TIMELINE & VACCINE SCHEDULE */}
            {(activeToggleTab === 'vaccine' || activeToggleTab === 'all') && (
              <div className="border border-white/[0.08] rounded-2xl overflow-hidden bg-[#10141f] shadow-card">
                <div
                  onClick={() => toggleSection('vaccine')}
                  className="p-4 bg-[#151926] hover:bg-[#1a2030] flex items-center justify-between cursor-pointer transition select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-semibold text-white">
                      Flock Age & Clinical Timeline
                    </span>
                    <span className="text-[11px] font-mono font-medium bg-[#0c0f17] border border-white/[0.08] text-slate-300 px-2 py-0.5 rounded-md">
                      Day {currentBatchData.daysPassed} of 150
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="p-1 rounded-md text-slate-400 hover:text-white"
                    >
                      {collapsedSections.vaccine ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {!collapsedSections.vaccine && (
                  <div className="p-4 bg-[#0c0f17] border-t border-white/[0.06] space-y-4">
                    {/* Visual Progress Timeline */}
                    <div className="relative pt-6 pb-2 px-1">
                      <div className="w-full h-2 bg-[#1e2436] rounded-full relative">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            currentBatchData.isPastSellingPoint
                              ? 'bg-rose-500'
                              : currentBatchData.daysPassed >= 120
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(2, (currentBatchData.daysPassed / 150) * 100))}%` }}
                        />

                        {/* Current Day Pin */}
                        <div
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-20"
                          style={{ left: `${Math.min(98, Math.max(2, (currentBatchData.daysPassed / 150) * 100))}%` }}
                        >
                          <div className="bg-emerald-500 text-slate-950 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap mb-1">
                            Day {currentBatchData.daysPassed}
                          </div>
                          <div className="w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#10141f]" />
                        </div>

                        {/* Milestone Dots */}
                        {vaccineMilestones.map((m) => {
                          const percent = Math.min(100, (m.day / 150) * 100);
                          const isPassed = currentBatchData.daysPassed >= m.day;
                          const isDueToday = currentBatchData.daysPassed === m.day;

                          return (
                            <div
                              key={m.day}
                              title={`${m.name} (${m.full}) - Day ${m.day}`}
                              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border transition-all z-10 ${
                                isDueToday
                                  ? 'bg-amber-400 border-slate-950 ring-2 ring-amber-400/40'
                                  : isPassed
                                  ? 'bg-emerald-400 border-slate-950'
                                  : 'bg-[#151926] border-slate-600'
                              }`}
                              style={{ left: `${percent}%` }}
                            />
                          );
                        })}
                      </div>

                      {/* Scale Markers */}
                      <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-2">
                        <span>Day 0</span>
                        <span>Day 30</span>
                        <span>Day 60</span>
                        <span>Day 90</span>
                        <span>Day 120</span>
                        <span className="font-semibold text-slate-400">Day 150 (Cutoff)</span>
                      </div>
                    </div>

                    {/* Vaccine Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.06]">
                      {vaccineMilestones.map((m) => {
                        const isPassed = currentBatchData.daysPassed >= m.day;
                        const isDueToday = currentBatchData.daysPassed === m.day;
                        return (
                          <span
                            key={m.day}
                            className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-medium ${
                              isDueToday
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30 font-semibold'
                                : isPassed
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                : 'bg-white/[0.04] text-slate-400 border-white/[0.06]'
                            }`}
                            title={`${m.full} (${m.route})`}
                          >
                            D{m.day} {m.name} {isPassed ? '✓' : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODULE B: FLOCK POPULATION */}
            {(activeToggleTab === 'population' || activeToggleTab === 'all') && (
              <div className="border border-white/[0.08] rounded-2xl overflow-hidden bg-[#10141f] shadow-card">
                <div
                  onClick={() => toggleSection('population')}
                  className="p-4 bg-[#151926] hover:bg-[#1a2030] flex items-center justify-between cursor-pointer transition select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <HeartPulse className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-semibold text-white">
                      Flock Population Reconciliation
                    </span>
                    <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                      {formatNumber(currentBatchData.totalAlive)} Alive • {formatNumber(currentBatchData.totalDeaths)} Losses
                    </span>
                  </div>

                  <button
                    type="button"
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                  >
                    {collapsedSections.population ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {!collapsedSections.population && (
                  <div className="p-4 bg-[#10141f] border-t border-white/[0.06] space-y-4">
                    
                    {/* 4-Step Mathematical Balance */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-3 bg-white/[0.03] border border-white/[0.06] rounded-xl">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Intake</span>
                        <span className="text-lg font-bold font-mono text-white mt-1 block">{formatNumber(currentBatchData.totalCount)}</span>
                        <span className="text-[10px] text-slate-500">Day-old chicks</span>
                      </div>
                      <div className="p-3 bg-rose-500/[0.06] border border-rose-500/20 rounded-xl">
                        <span className="text-[10px] font-semibold text-rose-300 uppercase tracking-wider block">Mortality</span>
                        <span className="text-lg font-bold font-mono text-rose-400 mt-1 block">- {formatNumber(currentBatchData.totalDeaths)}</span>
                        <span className="text-[10px] text-rose-400/90 font-medium">{currentBatchData.mortalityPercent.toFixed(1)}% rate</span>
                      </div>
                      <div className="p-3 bg-sky-500/[0.06] border border-sky-500/20 rounded-xl">
                        <span className="text-[10px] font-semibold text-sky-300 uppercase tracking-wider block">Sold Off-Take</span>
                        <span className="text-lg font-bold font-mono text-sky-400 mt-1 block">- {formatNumber(currentBatchData.totalSold)}</span>
                        <span className="text-[10px] text-sky-400/90 font-medium">{currentBatchData.totalHens}H / {currentBatchData.totalRoosters}R</span>
                      </div>
                      <div className="p-3 bg-emerald-500/[0.06] border border-emerald-500/20 rounded-xl">
                        <span className="text-[10px] font-semibold text-emerald-300 uppercase tracking-wider block">In Shed Alive</span>
                        <span className="text-lg font-bold font-mono text-emerald-400 mt-1 block">= {formatNumber(currentBatchData.totalAlive)}</span>
                        <span className="text-[10px] text-emerald-400/90 font-semibold">{currentBatchData.survivalPercent.toFixed(1)}% Survival</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="bg-emerald-500/[0.04] border border-emerald-500/20 p-4 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-emerald-300">
                            Active Shed Stock
                          </span>
                          <span className="text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            {currentBatchData.survivalPercent.toFixed(1)}% Survival
                          </span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
                          {formatNumber(currentBatchData.totalAlive)}
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Healthy commercial flock population currently active in farm shed
                        </p>
                      </div>

                      <div className="bg-rose-500/[0.04] border border-rose-500/20 p-4 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-rose-300">
                            Total Mortality Losses
                          </span>
                          <span className="text-[10px] font-mono font-medium bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/20">
                            {currentBatchData.mortalityPercent.toFixed(1)}% Mortality
                          </span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-bold font-mono text-rose-400">
                          {formatNumber(currentBatchData.totalDeaths)} <span className="text-sm font-normal text-rose-300/80">birds</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          Documented loss incidents ({currentBatchData.totalDeaths} of {currentBatchData.totalCount} intake birds)
                        </p>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}

            {/* MODULE C: AMOUNT SPENT & MARGINS */}
            {(activeToggleTab === 'spending' || activeToggleTab === 'all') && (
              <div className="border border-white/[0.08] rounded-2xl overflow-hidden bg-[#10141f] shadow-card">
                <div
                  onClick={() => toggleSection('spending')}
                  className="p-4 bg-[#151926] hover:bg-[#1a2030] flex items-center justify-between cursor-pointer transition select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-semibold text-white">
                      Flock Unit Economics & Margin Targets
                    </span>
                    <span className="text-xs font-mono font-bold text-white tabular-nums">
                      Total: {formatCurrency(currentBatchData.totalExpenses)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                  >
                    {collapsedSections.spending ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {!collapsedSections.spending && (
                  <div className="p-4 bg-[#10141f] border-t border-white/[0.06] space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      
                      {/* Cost per bird */}
                      <div className="bg-white/[0.02] border border-white/[0.06] p-4 rounded-xl">
                        <span className="text-xs font-medium text-slate-400 block mb-1">
                          Cost to Raise 1 Bird
                        </span>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                          {formatCurrency(currentBatchData.costPerBird)}
                          <span className="text-xs font-normal text-slate-400"> / bird</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 font-mono">
                          Spend ({formatCurrency(currentBatchData.totalExpenses)}) ÷ {currentBatchData.totalAlive} alive
                        </p>
                      </div>

                      {/* 60% Margin Target */}
                      <div className="bg-emerald-500/[0.04] border border-emerald-500/20 p-4 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-emerald-300">
                            Sell Price @ 60% Target
                          </span>
                          <span className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded font-mono border border-emerald-500/20">
                            Commercial
                          </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400">
                          {formatCurrency(currentBatchData.sellPrice60Markup)}
                          <span className="text-xs font-normal text-emerald-400/80"> / bird</span>
                        </div>
                        <p className="text-[11px] text-emerald-400/80 mt-1 font-mono">
                          + {formatCurrency(currentBatchData.profitPerBird60)} net gain / bird
                        </p>
                      </div>

                      {/* 70% Margin Target */}
                      <div className="bg-white/[0.02] border border-white/[0.06] p-4 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-slate-300">
                            Sell Price @ 70% Target
                          </span>
                          <span className="text-[10px] font-medium bg-white/[0.06] text-slate-300 px-2 py-0.5 rounded font-mono border border-white/[0.08]">
                            Breeder
                          </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold font-mono text-white">
                          {formatCurrency(currentBatchData.sellPrice70Markup)}
                          <span className="text-xs font-normal text-slate-400"> / bird</span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 font-mono">
                          + {formatCurrency(currentBatchData.profitPerBird70)} net gain / bird
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 text-xs font-mono text-slate-400 border-t border-white/[0.06]">
                      <span className="font-sans font-medium text-slate-400">Capital Breakdown:</span>
                      <span className="bg-white/[0.04] px-2.5 py-1 rounded-lg border border-white/[0.06] text-slate-300">
                        Chicks Outlay: <strong className="text-white">{formatCurrency(currentBatchData.chickBuyingPrice)}</strong>
                      </span>
                      <span className="bg-white/[0.04] px-2.5 py-1 rounded-lg border border-white/[0.06] text-slate-300">
                        Feed & Health: <strong className="text-white">{formatCurrency(currentBatchData.feedExpenses)}</strong>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODULE D: SALES PERFORMANCE & GRAPH */}
            {(activeToggleTab === 'sales' || activeToggleTab === 'all') && (
              <div className="border border-white/[0.08] rounded-2xl overflow-hidden bg-[#10141f] shadow-card">
                <div
                  onClick={() => toggleSection('sales')}
                  className="p-4 bg-[#151926] hover:bg-[#1a2030] flex items-center justify-between cursor-pointer transition select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-semibold text-white">
                      Sales Performance & Revenue Graph
                    </span>
                    <span className="text-xs font-mono font-medium text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      Revenue: {formatCurrency(filteredSalesData.totalPeriodRevenue)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                  >
                    {collapsedSections.sales ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {!collapsedSections.sales && (
                  <div className="p-4 bg-[#10141f] border-t border-white/[0.06] space-y-4">
                    {/* Period Filter Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5 pb-1">
                      <button
                        onClick={() => setSalesPeriod('7days')}
                        className={`text-xs font-medium px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                          salesPeriod === '7days'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold shadow-sm'
                            : 'bg-white/[0.04] text-slate-400 border-white/[0.06] hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        Last 7 Days
                      </button>
                      <button
                        onClick={() => setSalesPeriod('1month')}
                        className={`text-xs font-medium px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                          salesPeriod === '1month'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold shadow-sm'
                            : 'bg-white/[0.04] text-slate-400 border-white/[0.06] hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        Last 30 Days
                      </button>
                      <button
                        onClick={() => setSalesPeriod('custom')}
                        className={`text-xs font-medium px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                          salesPeriod === 'custom'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold shadow-sm'
                            : 'bg-white/[0.04] text-slate-400 border-white/[0.06] hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        Custom Range
                      </button>
                    </div>

                    {salesPeriod === 'custom' && (
                      <div className="p-3 bg-[#0c0f17] border border-white/[0.08] rounded-xl flex flex-wrap items-center gap-3 text-xs">
                        <div className="flex items-center gap-2">
                          <label className="text-slate-400 font-medium">From:</label>
                          <input
                            type="date"
                            value={customStartDate}
                            onChange={(e) => setCustomStartDate(e.target.value)}
                            className="px-2.5 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-slate-400 font-medium">To:</label>
                          <input
                            type="date"
                            value={customEndDate}
                            onChange={(e) => setCustomEndDate(e.target.value)}
                            className="px-2.5 py-1.5 bg-white/[0.04] border border-white/[0.08] rounded-lg text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        {(customStartDate || customEndDate) && (
                          <button
                            onClick={() => {
                              setCustomStartDate('');
                              setCustomEndDate('');
                            }}
                            className="text-slate-400 hover:text-white underline text-xs cursor-pointer ml-auto"
                          >
                            Clear dates
                          </button>
                        )}
                      </div>
                    )}

                    {/* Left: Orders List | Right: Bar Graph */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                      
                      {/* Left: Sales Details */}
                      <div className="lg:col-span-8 bg-[#0c0f17] border border-white/[0.06] rounded-xl p-4 flex flex-col justify-between space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">
                            Recent Off-take Invoices
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {filteredSalesData.list.length} Orders
                          </span>
                        </div>

                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {filteredSalesData.list.length > 0 ? (
                            filteredSalesData.list.map((s) => {
                              const totalBirds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
                              return (
                                <div
                                  key={s.id}
                                  className="bg-[#10141f] border border-white/[0.06] rounded-xl p-3 flex items-center justify-between hover:border-white/[0.12] transition"
                                >
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-medium text-white">
                                        {s.customer?.customer_name || 'Walk-in Buyer'}
                                      </span>
                                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                                        s.sale_type === 'breeding'
                                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                                      }`}>
                                        {s.sale_type === 'breeding' ? 'Breeding' : 'Meat'}
                                      </span>
                                    </div>
                                    <span className="text-[11px] text-slate-400 font-mono block">
                                      {formatDate(s.date)} • {totalBirds} birds ({s.no_of_hens || 0}H / {s.no_of_roosters || 0}R)
                                      {s.kg ? ` • ${s.kg} kg` : ''}
                                    </span>
                                  </div>

                                  <div className="text-right">
                                    <span className="text-xs sm:text-sm font-bold font-mono text-emerald-400 block">
                                      +{formatCurrency(s.amount)}
                                    </span>
                                    {s.sale_type === 'breeding' ? (
                                      <span className="text-[10px] text-amber-300 font-mono block">
                                        ₹{s.price_per_bird || (totalBirds > 0 ? (s.amount / totalBirds).toFixed(0) : 0)}/bird
                                      </span>
                                    ) : s.kg > 0 && s.amount > 0 ? (
                                      <span className="text-[10px] text-slate-400 font-mono block">
                                        ₹{(s.amount / s.kg).toFixed(1)}/kg
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-center py-8 text-slate-500">
                              <p className="text-xs">No sales recorded for this timeframe</p>
                              <button
                                onClick={() => openModal('sale', { batch: currentBatchData.batchNo })}
                                className="mt-1.5 text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
                              >
                                + Record First Sale
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-white/[0.06]">
                          <span>Total Sold: {currentBatchData.totalSold} birds</span>
                          <span>Biomass: {currentBatchData.totalKg.toFixed(1)} kg</span>
                        </div>
                      </div>

                      {/* Right: Bar Graph */}
                      <div className="lg:col-span-4 bg-[#0c0f17] border border-white/[0.06] rounded-xl p-4 flex flex-col justify-between space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">
                            Revenue Trend
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {salesPeriod === '7days' ? 'Daily' : salesPeriod === '1month' ? 'Weekly' : 'Period'}
                          </span>
                        </div>

                        <div className="flex items-end gap-2 h-40 pt-6 pb-1 px-1 border-b border-white/[0.06]">
                          {filteredSalesData.chartBars.map((bar, idx) => (
                            <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                              <span className="text-[9px] font-mono text-slate-400 mb-1 truncate">
                                {bar.amount > 0 ? `₹${Math.round(bar.amount / 1000)}k` : '-'}
                              </span>

                              <div
                                className={`w-full max-w-[20px] rounded-t transition-all ${
                                  bar.amount > 0
                                    ? 'bg-emerald-500 hover:bg-emerald-400'
                                    : 'bg-white/[0.06]'
                                }`}
                                style={{ height: `${bar.heightPercent}%` }}
                                title={`${bar.date || bar.label}: ${formatCurrency(bar.amount)} (${bar.chicks} birds)`}
                              />

                              <span className="text-[10px] font-medium text-slate-400 mt-1 truncate">
                                {bar.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="text-right text-xs text-slate-400 font-medium">
                          Period Sum: <strong className="text-emerald-400 font-mono font-bold">{formatCurrency(filteredSalesData.totalPeriodRevenue)}</strong>
                        </div>
                      </div>

                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </>
      )}

      {/* =========================================================================
          5. HISTORICAL ALL BATCHES MATRIX (COLLAPSIBLE)
          ========================================================================= */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] shadow-card overflow-hidden">
        <button
          onClick={() => setShowBatchMatrix(!showBatchMatrix)}
          className="w-full p-4 flex items-center justify-between bg-[#151926] hover:bg-[#1a2030] transition cursor-pointer text-left"
        >
          <div>
            <h4 className="text-xs font-semibold text-white">
              All Batches Historical Performance Matrix
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Side-by-side comparison of intake, survival rate, off-take weight, spending, and net returns
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-medium text-slate-300 bg-white/[0.06] px-2.5 py-1 rounded-lg border border-white/[0.08]">
              {batches.length} Batches
            </span>
            {showBatchMatrix ? (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            )}
          </div>
        </button>

        {showBatchMatrix && (
          <div className="overflow-x-auto border-t border-white/[0.06]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#151926] border-b border-white/[0.08] text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-3">Batch</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3 text-center">Intake</th>
                  <th className="py-3 px-3 text-center">Alive</th>
                  <th className="py-3 px-3 text-center">Deaths</th>
                  <th className="py-3 px-3 text-center">Mortality %</th>
                  <th className="py-3 px-3 text-center">Sold</th>
                  <th className="py-3 px-3 text-right">Revenue</th>
                  <th className="py-3 px-3 text-right">Expenses</th>
                  <th className="py-3 px-3 text-right">Profit / Loss</th>
                  <th className="py-3 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono">
                {batches.map((b) => {
                  const bNo = Number(b.batch_no);
                  const isSelected = currentBatch && Number(currentBatch.batch_no) === bNo;
                  const bSales = sales.filter((s) => Number(s.batch?.batch_no || s.batch) === bNo);
                  const sold = bSales.reduce(
                    (sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
                    0
                  );
                  const inc = bSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

                  const bExp = expenses.filter((e) => Number(e.batch) === bNo);
                  const totalExp = (Number(b.buying_price) || 0) + bExp.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

                  const bDeaths = mortalityLogs.filter((m) => Number(m.batch) === bNo);
                  const deaths = bDeaths.reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);
                  const mortalityRate = b.no_of_chicks > 0 ? (deaths / b.no_of_chicks) * 100 : 0;
                  const alive = Math.max(0, b.no_of_chicks - deaths - sold);
                  const profit = inc - totalExp;

                  return (
                    <tr
                      key={bNo}
                      onClick={() => setSelectedBatchNo(bNo)}
                      className={`hover:bg-white/[0.03] transition cursor-pointer ${
                        isSelected ? 'bg-white/[0.05] font-semibold' : ''
                      }`}
                    >
                      <td className="py-3 px-3 font-semibold text-white">#{bNo}</td>
                      <td className="py-3 px-3 text-slate-400">{formatDate(b.date)}</td>
                      <td className="py-3 px-3 text-center text-slate-200">{b.no_of_chicks}</td>
                      <td className="py-3 px-3 text-center text-emerald-400 font-semibold">{alive}</td>
                      <td className="py-3 px-3 text-center text-rose-400">{deaths}</td>
                      <td className="py-3 px-3 text-center font-sans">
                        <span
                          className={`text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border ${
                            mortalityRate <= 5
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                          }`}
                        >
                          {mortalityRate.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center text-slate-300">{sold}</td>
                      <td className="py-3 px-3 text-right text-emerald-400 font-semibold">{formatCurrency(inc)}</td>
                      <td className="py-3 px-3 text-right text-amber-400">{formatCurrency(totalExp)}</td>
                      <td
                        className={`py-3 px-3 text-right font-bold ${
                          profit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {profit >= 0 ? '+' : ''}
                        {formatCurrency(profit)}
                      </td>
                      <td className="py-3 px-3 text-center font-sans">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBatchNo(bNo);
                          }}
                          className={`text-xs px-2.5 py-1 rounded-lg transition font-medium cursor-pointer ${
                            isSelected ? 'bg-emerald-500 text-slate-950 font-semibold' : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08]'
                          }`}
                        >
                          {isSelected ? 'Active' : 'Select'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
