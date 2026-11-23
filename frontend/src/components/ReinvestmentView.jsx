import React, { useState, useMemo } from 'react';
import {
  Coins,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  ArrowRight,
  Wallet,
  Sparkles,
  RefreshCw,
  Percent,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Calendar,
  DollarSign,
  Download,
  Search,
  Filter,
  ArrowUpRight,
  Zap,
  ShoppingBag,
  ExternalLink,
  ChevronRight,
  Receipt,
  Wheat,
  Activity,
  Plus
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell
} from 'recharts';
import { formatCurrency, formatNumber, formatDate, exportToCSV } from '../utils';

export default function ReinvestmentView({
  batches = [],
  sales = [],
  expenses = [],
  infraExpenses = [],
  mortalityLogs = [],
  customers = [],
  selectedBatchFilter = 'ALL',
  setSelectedBatchFilter,
  openModal,
  lang = 'en'
}) {
  // Active flock filter: 'ALL' or specific batch_no
  const [activeBatchNo, setActiveBatchNo] = useState(() => {
    if (selectedBatchFilter && selectedBatchFilter !== 'ALL') {
      return Number(selectedBatchFilter);
    }
    return 'ALL';
  });

  // Table filters & search
  const [searchTerm, setSearchTerm] = useState('');
  const [purposeFilter, setPurposeFilter] = useState('ALL'); // 'ALL' | 'meat' | 'breeding'
  const [sortBy, setSortBy] = useState('DATE_DESC'); // 'DATE_DESC' | 'ROI_DESC' | 'AMOUNT_DESC'

  // Next flock reinvestment planner parameters
  const [nextChickCount, setNextChickCount] = useState(2500);
  const [projectedChickRate, setProjectedChickRate] = useState(38);
  const [projectedFeedCostPerBird, setProjectedFeedCostPerBird] = useState(85);

  // Sync with external selectedBatchFilter when changed externally
  React.useEffect(() => {
    if (selectedBatchFilter && selectedBatchFilter !== 'ALL') {
      setActiveBatchNo(Number(selectedBatchFilter));
    }
  }, [selectedBatchFilter]);

  // Precompute batch unit cost basis per bird
  // Cost Per Bird = (Buying Price of Chicks + Feed/Meds Expenses of Batch) / Initial Chicks Placed
  const batchCostBasisMap = useMemo(() => {
    const map = {};
    batches.forEach((b) => {
      const bNo = b.batch_no;
      const bExp = expenses.filter(
        (e) => (e.batch?.batch_no ?? e.batch)?.toString() === bNo?.toString()
      );
      const feedMedsCost = bExp.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const chickCost = Number(b.buying_price) || 0;
      const totalCost = chickCost + feedMedsCost;
      const placed = Number(b.no_of_chicks) || 0;
      const costPerBird = placed > 0 ? totalCost / placed : 0;
      const avgWeight = 1.6; // kg avg PERUVIDAI mature bird estimate
      const costPerKg = costPerBird / avgWeight;

      map[bNo] = {
        buyingPrice: chickCost,
        feedMedsCost,
        totalCost,
        placed,
        costPerBird,
        costPerKg
      };
    });
    return map;
  }, [batches, expenses]);

  // Filter sales based on active flock & purpose
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const bNo = s.batch?.batch_no ?? s.batch;
      if (activeBatchNo !== 'ALL' && bNo?.toString() !== activeBatchNo?.toString()) {
        return false;
      }
      if (purposeFilter !== 'ALL' && s.sale_type !== purposeFilter) {
        return false;
      }
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const custName = (s.customer?.customer_name || s.customer_name || '').toLowerCase();
        const inv = `#inv-${s.id}`.toLowerCase();
        const bText = `batch #${bNo}`.toLowerCase();
        return custName.includes(query) || inv.includes(query) || bText.includes(query);
      }
      return true;
    });
  }, [sales, activeBatchNo, purposeFilter, searchTerm]);

  // Enrich sales with Investment Amount, Net Gain, and ROI %
  const processedSales = useMemo(() => {
    const list = filteredSales.map((s) => {
      const bNo = s.batch?.batch_no ?? s.batch;
      const costBasis = batchCostBasisMap[bNo] || {
        costPerBird: 0,
        costPerKg: 0,
        totalCost: 0
      };

      const amt = Number(s.amount) || 0;
      const hens = Number(s.no_of_hens) || 0;
      const roosters = Number(s.no_of_roosters) || 0;
      const totalBirds = hens + roosters;
      const kg = Number(s.kg) || 0;

      // Investment Amount required to raise these birds (Cost of Goods Sold)
      let investmentAmount = 0;
      if (totalBirds > 0 && costBasis.costPerBird > 0) {
        investmentAmount = totalBirds * costBasis.costPerBird;
      } else if (kg > 0 && costBasis.costPerKg > 0) {
        investmentAmount = kg * costBasis.costPerKg;
      } else if (costBasis.totalCost > 0 && amt > 0) {
        // Fallback ratio estimate
        investmentAmount = amt * 0.55;
      }

      // Net Profit from this sale
      const netProfit = amt - investmentAmount;

      // ROI % = (Net Profit / Investment Amount) * 100
      let roiPercent = 0;
      if (investmentAmount > 0) {
        roiPercent = (netProfit / investmentAmount) * 100;
      } else if (amt > 0) {
        roiPercent = 100; // 100% gain if 0 cost entered
      }

      // Customer details resolver
      const custObj =
        typeof s.customer === 'object' && s.customer !== null
          ? s.customer
          : customers.find((c) => c.customer_id === s.customer) || null;

      // Recommended Reinvestment Deployment Category based on sale size and operation
      let deploymentTag = 'Feed Ration';
      if (s.sale_type === 'breeding' || amt >= 3000) {
        deploymentTag = 'Next Flock Chicks';
      } else if (amt >= 1500) {
        deploymentTag = 'Feed Bags';
      } else {
        deploymentTag = 'Vaccines & Meds';
      }

      return {
        ...s,
        batchNo: bNo,
        customerObj: custObj,
        totalBirds,
        kg,
        amt,
        investmentAmount,
        netProfit,
        roiPercent,
        deploymentTag
      };
    });

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'ROI_DESC') return b.roiPercent - a.roiPercent;
      if (sortBy === 'AMOUNT_DESC') return b.amt - a.amt;
      // Default: DATE_DESC
      return new Date(b.date || 0) - new Date(a.date || 0);
    });

    return list;
  }, [filteredSales, batchCostBasisMap, customers, sortBy]);

  // Aggregate Executive Inflow & Reinvestment Stream
  const aggregateMetrics = useMemo(() => {
    const totalSalesRevenue = processedSales.reduce((sum, s) => sum + s.amt, 0);
    const totalInvestmentToPutBack = processedSales.reduce((sum, s) => sum + s.investmentAmount, 0);
    const totalNetProfit = totalSalesRevenue - totalInvestmentToPutBack;
    const overallROI =
      totalInvestmentToPutBack > 0 ? (totalNetProfit / totalInvestmentToPutBack) * 100 : 0;

    const totalBirdsSold = processedSales.reduce((sum, s) => sum + s.totalBirds, 0);
    const totalKgSold = processedSales.reduce((sum, s) => sum + s.kg, 0);

    return {
      totalSalesRevenue,
      totalInvestmentToPutBack,
      totalNetProfit,
      overallROI,
      totalBirdsSold,
      totalKgSold,
      transactionsCount: processedSales.length
    };
  }, [processedSales]);

  // Operational Re-Spending Breakdown ("How & For What It Is Spent Again")
  const operationalSpendingBreakdown = useMemo(() => {
    // Filter expenses matching current active flock
    const relevantBatchExpenses = expenses.filter((e) => {
      const bNo = e.batch?.batch_no ?? e.batch;
      if (activeBatchNo !== 'ALL' && bNo?.toString() !== activeBatchNo?.toString()) {
        return false;
      }
      return true;
    });

    const relevantBatches = batches.filter((b) => {
      if (activeBatchNo !== 'ALL' && b.batch_no?.toString() !== activeBatchNo?.toString()) {
        return false;
      }
      return true;
    });

    // 1. Day-Old Chick Outlay (Hatchery purchase)
    const chickPurchaseOutlay = relevantBatches.reduce(
      (sum, b) => sum + (Number(b.buying_price) || 0),
      0
    );

    // 2. Feed & Nutrition Outlay
    const feedExpenses = relevantBatchExpenses.filter((e) => {
      const type = (e.expense_type || '').toLowerCase();
      return type.includes('feed') || type.includes('mash') || type.includes('grain') || type.includes('pellet');
    });
    const feedOutlay = feedExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    // 3. Medicines, Vaccines & Healthcare Outlay
    const medExpenses = relevantBatchExpenses.filter((e) => {
      const type = (e.expense_type || '').toLowerCase();
      return (
        type.includes('medicine') ||
        type.includes('med') ||
        type.includes('vaccin') ||
        type.includes('tonic') ||
        type.includes('deworm') ||
        type.includes('vitamin')
      );
    });
    const medOutlay = medExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    // 4. Infrastructure & General Farm Operations Outlay
    const otherBatchExpenses = relevantBatchExpenses.filter((e) => {
      return !feedExpenses.includes(e) && !medExpenses.includes(e);
    });
    const otherBatchOutlay = otherBatchExpenses.reduce(
      (sum, e) => sum + (Number(e.amount) || 0),
      0
    );
    const infraOutlay =
      activeBatchNo === 'ALL'
        ? infraExpenses.reduce((sum, ie) => sum + (Number(ie.amount) || 0), 0)
        : 0;
    const totalInfraOpsOutlay = otherBatchOutlay + infraOutlay;

    const totalOperationalSpent =
      chickPurchaseOutlay + feedOutlay + medOutlay + totalInfraOpsOutlay;

    // Percentages of re-spent money
    const feedPct = totalOperationalSpent > 0 ? (feedOutlay / totalOperationalSpent) * 100 : 0;
    const chickPct =
      totalOperationalSpent > 0 ? (chickPurchaseOutlay / totalOperationalSpent) * 100 : 0;
    const medPct = totalOperationalSpent > 0 ? (medOutlay / totalOperationalSpent) * 100 : 0;
    const infraPct =
      totalOperationalSpent > 0 ? (totalInfraOpsOutlay / totalOperationalSpent) * 100 : 0;

    // Reinvestment Coverage Status: How much of operational outlay is recovered by incoming sales?
    const recoveryProgress =
      totalOperationalSpent > 0
        ? (aggregateMetrics.totalSalesRevenue / totalOperationalSpent) * 100
        : 0;

    return {
      chickPurchaseOutlay,
      feedOutlay,
      medOutlay,
      totalInfraOpsOutlay,
      totalOperationalSpent,
      feedPct,
      chickPct,
      medPct,
      infraPct,
      recoveryProgress
    };
  }, [expenses, batches, infraExpenses, activeBatchNo, aggregateMetrics.totalSalesRevenue]);

  // Next Flock Working Capital Calculator
  const nextFlockPlan = useMemo(() => {
    const chicksBudget = nextChickCount * projectedChickRate;
    const feedReserve = nextChickCount * projectedFeedCostPerBird;
    const totalWorkingCapitalNeeded = chicksBudget + feedReserve;

    const availableProfit = Math.max(0, aggregateMetrics.totalNetProfit);
    const selfFundedFromProfit = Math.min(availableProfit, totalWorkingCapitalNeeded);
    const selfFundedPercent =
      totalWorkingCapitalNeeded > 0
        ? (selfFundedFromProfit / totalWorkingCapitalNeeded) * 100
        : 0;
    const externalCapitalRequired = Math.max(0, totalWorkingCapitalNeeded - availableProfit);

    return {
      chicksBudget,
      feedReserve,
      totalWorkingCapitalNeeded,
      selfFundedFromProfit,
      selfFundedPercent,
      externalCapitalRequired
    };
  }, [
    nextChickCount,
    projectedChickRate,
    projectedFeedCostPerBird,
    aggregateMetrics.totalNetProfit
  ]);

  // CSV Export Handler
  const handleExportCSV = () => {
    const exportData = processedSales.map((s) => ({
      Invoice_No: `INV-${s.id}`,
      Date: s.date,
      Batch: `Batch #${s.batchNo}`,
      Customer: s.customerObj?.customer_name || 'Walk-in',
      Phone: s.customerObj?.contact_number || '',
      Purpose: s.sale_type,
      Birds_Sold: s.totalBirds,
      Biomass_Kg: s.kg,
      Incoming_Sales_Revenue: s.amt,
      Investment_To_Put_Back: s.investmentAmount.toFixed(2),
      Net_Profit: s.netProfit.toFixed(2),
      ROI_Percentage: `${s.roiPercent.toFixed(1)}%`,
      Reinvestment_Deployment: s.deploymentTag
    }));

    exportToCSV(exportData, `CoopOS_Reinvestment_ROI_Ledger_Batch_${activeBatchNo}`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & INTERACTIVE FLOCK FILTER                                   */}
      {/* ========================================================================= */}
      <div className="bg-[#10141f] border border-white/[0.08] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-semibold text-white tracking-tight">
                Sales Cash Inflow &amp; Capital Reinvestment
              </h1>
              <span className="badge-emerald font-mono text-[10px]">
                Live Capital Rotation
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Reconcile incoming revenue, calculate replacement cost basis, and track operational redeployment
            </p>
          </div>
        </div>

        {/* Global Flock Filter Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap self-start md:self-auto">
          <span className="text-xs font-medium text-slate-400 mr-1">Flock:</span>
          <button
            type="button"
            onClick={() => {
              setActiveBatchNo('ALL');
              if (setSelectedBatchFilter) setSelectedBatchFilter('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition cursor-pointer border ${
              activeBatchNo === 'ALL'
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-950/40'
                : 'bg-[#151926] text-slate-400 hover:text-slate-200 border-white/[0.08]'
            }`}
          >
            All Flocks
          </button>
          {batches.map((b) => (
            <button
              key={b.batch_no}
              type="button"
              onClick={() => {
                setActiveBatchNo(b.batch_no);
                if (setSelectedBatchFilter) setSelectedBatchFilter(b.batch_no);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition cursor-pointer border ${
                activeBatchNo === b.batch_no
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm shadow-emerald-950/40'
                  : 'bg-[#151926] text-slate-400 hover:text-slate-200 border-white/[0.08]'
              }`}
            >
              #{b.batch_no}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. THE 4 FINANCIAL PILLARS (INCOMING, REINVESTMENT, PROFIT, ROI)           */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* PILLAR 1: INCOMING AMOUNT FROM SALES */}
        <div className="bg-[#10141f] rounded-2xl p-5 border border-white/[0.08] space-y-3 relative overflow-hidden transition">
          <div className="flex justify-between items-center text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Incoming Sales</span>
            </span>
            <span className="badge-emerald font-mono text-[10px]">
              Gross Inflow
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400 tracking-tight">
              {formatCurrency(aggregateMetrics.totalSalesRevenue)}
            </span>
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>{aggregateMetrics.transactionsCount} sales</span>
            <span className="text-slate-300">
              {aggregateMetrics.totalBirdsSold} birds ({aggregateMetrics.totalKgSold.toFixed(1)} kg)
            </span>
          </div>
        </div>

        {/* PILLAR 2: REINVESTMENT AMOUNT (PRINCIPAL TO PUT BACK INTO BUSINESS) */}
        <div className="bg-[#10141f] rounded-2xl p-5 border border-white/[0.08] space-y-3 relative overflow-hidden transition">
          <div className="flex justify-between items-center text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <RefreshCw className="w-4 h-4 text-amber-400" />
              <span>Reinvestment Base</span>
            </span>
            <span className="badge-amber font-mono text-[10px]">
              Cost Basis
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-amber-400 tracking-tight">
              {formatCurrency(aggregateMetrics.totalInvestmentToPutBack)}
            </span>
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Replacement Capital</span>
            <span className="text-amber-300 font-medium">To Farm Balance</span>
          </div>
        </div>

        {/* PILLAR 3: PURE NET PROFIT REALIZED */}
        <div className="bg-[#10141f] rounded-2xl p-5 border border-white/[0.08] space-y-3 relative overflow-hidden transition">
          <div className="flex justify-between items-center text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>Net Surplus</span>
            </span>
            <span className="badge-sky font-mono text-[10px]">
              Realized
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-sky-400 tracking-tight">
              {aggregateMetrics.totalNetProfit >= 0 ? '+' : ''}
              {formatCurrency(aggregateMetrics.totalNetProfit)}
            </span>
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Free Farm Dividend</span>
            <span className="text-sky-300">
              {aggregateMetrics.totalSalesRevenue > 0
                ? `${((aggregateMetrics.totalNetProfit / aggregateMetrics.totalSalesRevenue) * 100).toFixed(1)}% margin`
                : '0%'}
            </span>
          </div>
        </div>

        {/* PILLAR 4: WEIGHTED ROI % (RETURN ON INVESTMENT) */}
        <div className="bg-[#10141f] rounded-2xl p-5 border border-white/[0.08] space-y-3 relative overflow-hidden transition">
          <div className="flex justify-between items-center text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <Percent className="w-4 h-4 text-emerald-400" />
              <span>Overall ROI</span>
            </span>
            <span className="badge-emerald font-mono text-[10px]">
              Yield
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400 tracking-tight">
              {aggregateMetrics.overallROI >= 0 ? '+' : ''}
              {aggregateMetrics.overallROI.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-slate-400">
              ({aggregateMetrics.totalInvestmentToPutBack > 0
                ? `${(aggregateMetrics.totalSalesRevenue / aggregateMetrics.totalInvestmentToPutBack).toFixed(2)}x`
                : '1.0x'})
            </span>
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Capital Efficiency</span>
            <span className="text-emerald-300 font-medium">
              {aggregateMetrics.overallROI >= 100
                ? 'High Yield (>100%)'
                : aggregateMetrics.overallROI >= 50
                ? 'Strong Gain'
                : aggregateMetrics.overallROI >= 0
                ? 'Positive'
                : 'Sub-Cost'}
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TRACKING HOW AND FOR WHAT IT IS SPENT AGAIN (RE-SPENDING STREAM)       */}
      {/* ========================================================================= */}
      <div className="bg-[#10141f] border border-white/[0.08] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span>Where Reinvestment Is Redeployed</span>
                <span className="badge-amber font-mono text-[10px]">
                  Cash Redeployment
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Tracking how recovered capital is redeployed into feed, chick restock, vaccines, and infrastructure
              </p>
            </div>
          </div>

          <div className="text-right flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => openModal && openModal('expense')}
              className="px-3.5 py-2 rounded-xl bg-[#151926] hover:bg-white/[0.06] text-slate-200 border border-white/[0.08] text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Record Expense</span>
            </button>
          </div>
        </div>

        {/* Re-spending Category Stream Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* CATEGORY 1: FEED & RATION */}
          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <Wheat className="w-4 h-4 text-amber-400" />
                <span>1. Feed &amp; Rations</span>
              </span>
              <span className="text-[10px] font-mono text-amber-400 font-medium">
                {operationalSpendingBreakdown.feedPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(operationalSpendingBreakdown.feedOutlay)}
            </div>
            <p className="text-[11px] text-slate-400">
              Mash, starter, finisher pellets &amp; broken grains
            </p>
            <div className="w-full bg-[#0c0f17] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-amber-400 h-full rounded-full"
                style={{ width: `${Math.min(100, operationalSpendingBreakdown.feedPct)}%` }}
              ></div>
            </div>
          </div>

          {/* CATEGORY 2: DAY-OLD CHICKS RESTOCKING */}
          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>2. Chick Stocking</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-medium">
                {operationalSpendingBreakdown.chickPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(operationalSpendingBreakdown.chickPurchaseOutlay)}
            </div>
            <p className="text-[11px] text-slate-400">
              Hatchery chick purchases to seed flocks
            </p>
            <div className="w-full bg-[#0c0f17] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full"
                style={{ width: `${Math.min(100, operationalSpendingBreakdown.chickPct)}%` }}
              ></div>
            </div>
          </div>

          {/* CATEGORY 3: MEDICINES & VACCINES */}
          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <span>3. Meds &amp; Vaccines</span>
              </span>
              <span className="text-[10px] font-mono text-rose-400 font-medium">
                {operationalSpendingBreakdown.medPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(operationalSpendingBreakdown.medOutlay)}
            </div>
            <p className="text-[11px] text-slate-400">
              Antibiotics, RDVK, Lasota, tonics &amp; deworming
            </p>
            <div className="w-full bg-[#0c0f17] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-rose-400 h-full rounded-full"
                style={{ width: `${Math.min(100, operationalSpendingBreakdown.medPct)}%` }}
              ></div>
            </div>
          </div>

          {/* CATEGORY 4: INFRA & MAINTENANCE */}
          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <span>4. Infra &amp; Repairs</span>
              </span>
              <span className="text-[10px] font-mono text-sky-400 font-medium">
                {operationalSpendingBreakdown.infraPct.toFixed(1)}%
              </span>
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(operationalSpendingBreakdown.totalInfraOpsOutlay)}
            </div>
            <p className="text-[11px] text-slate-400">
              Feeders, drinkers, lighting, bedding &amp; shed maintenance
            </p>
            <div className="w-full bg-[#0c0f17] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-sky-400 h-full rounded-full"
                style={{ width: `${Math.min(100, operationalSpendingBreakdown.infraPct)}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Macro Reinvestment Recovery Progress Bar */}
        <div className="bg-[#0c0f17] border border-white/[0.08] p-4 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <span>Overall Capital Outlay Covered by Sales:</span>
              <strong className="text-white">
                {formatCurrency(aggregateMetrics.totalSalesRevenue)} / {formatCurrency(operationalSpendingBreakdown.totalOperationalSpent)}
              </strong>
            </span>
            <span
              className={`font-semibold ${
                operationalSpendingBreakdown.recoveryProgress >= 100
                  ? 'text-emerald-400'
                  : 'text-amber-400'
              }`}
            >
              {operationalSpendingBreakdown.recoveryProgress.toFixed(1)}% RECOVERED
            </span>
          </div>

          <div className="relative w-full h-2.5 bg-[#151926] rounded-full overflow-hidden border border-white/[0.06]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                operationalSpendingBreakdown.recoveryProgress >= 100
                  ? 'bg-emerald-500'
                  : 'bg-amber-500'
              }`}
              style={{
                width: `${Math.min(100, operationalSpendingBreakdown.recoveryProgress)}%`
              }}
            ></div>
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>₹0 Start</span>
            <span className="text-amber-400">100% Operating Break-Even</span>
            <span className="text-emerald-400">Surplus (&gt; 100%)</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. THE MASTER SALES-TO-REINVESTMENT & ROI LEDGER                           */}
      {/* ========================================================================= */}
      <div className="bg-[#10141f] border border-white/[0.08] rounded-2xl shadow-xl overflow-hidden space-y-4 p-5 sm:p-6">
        {/* Table Header Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
                <span>Per-Sale Reinvestment &amp; ROI Ledger</span>
                <span className="badge-emerald font-mono text-[10px]">
                  {processedSales.length} Inflow Entries
                </span>
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Itemized ledger calculating replacement cost basis, realized margin, and yield per transaction
            </p>
          </div>

          {/* Search, Filter & CSV Export Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search invoice or customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-[#0c0f17] border border-white/[0.08] rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 font-sans"
              />
            </div>

            {/* Purpose Filter */}
            <select
              value={purposeFilter}
              onChange={(e) => setPurposeFilter(e.target.value)}
              className="bg-[#0c0f17] border border-white/[0.08] rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 font-sans cursor-pointer"
            >
              <option value="ALL">All Purposes</option>
              <option value="meat">Meat Sales</option>
              <option value="breeding">Breeding Stock</option>
            </select>

            {/* Sort by */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#0c0f17] border border-white/[0.08] rounded-xl px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50 font-sans cursor-pointer"
            >
              <option value="DATE_DESC">Date (Latest)</option>
              <option value="ROI_DESC">ROI % (Highest)</option>
              <option value="AMOUNT_DESC">Revenue (Largest)</option>
            </select>

            {/* CSV Export */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium font-mono flex items-center gap-1.5 transition cursor-pointer shadow-sm shadow-emerald-950/40"
              title="Download Excel / CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#151926]/40 border-b border-white/[0.06] text-[11px] font-medium text-slate-400 uppercase tracking-wider font-mono">
                <th className="py-3 px-4">Invoice / Date</th>
                <th className="py-3 px-3">Batch</th>
                <th className="py-3 px-4">Buyer Account</th>
                <th className="py-3 px-3 text-center">Volume (Birds / Kg)</th>
                <th className="py-3 px-4 text-right">Incoming Sales</th>
                <th className="py-3 px-4 text-right text-amber-300">Replacement Base</th>
                <th className="py-3 px-4 text-right text-sky-300">Net Margin</th>
                <th className="py-3 px-4 text-right text-emerald-400 bg-emerald-500/[0.04]">
                  Yield / ROI
                </th>
                <th className="py-3 px-3 text-center">Redeployment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] font-mono">
              {processedSales.length > 0 ? (
                processedSales.map((s) => {
                  const isPositive = s.netProfit >= 0;
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      {/* Invoice & Date */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-white block">
                          #INV-{s.id.toString().padStart(4, '0')}
                        </span>
                        <span className="text-[11px] text-slate-400 font-sans">
                          {formatDate(s.date)}
                        </span>
                      </td>

                      {/* Batch */}
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md font-medium bg-white/[0.04] text-slate-200 border border-white/[0.08] text-[11px]">
                          #{s.batchNo}
                        </span>
                      </td>

                      {/* Buyer Account */}
                      <td className="py-3 px-4 font-sans">
                        <div className="font-medium text-white text-xs truncate max-w-[150px]">
                          {s.customerObj?.customer_name || 'Walk-in Cash Buyer'}
                        </div>
                        {s.customerObj?.contact_number && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            {s.customerObj.contact_number}
                          </div>
                        )}
                      </td>

                      {/* Volume Sold */}
                      <td className="py-3 px-3 text-center">
                        <span className="font-medium text-slate-200 block">
                          {formatNumber(s.totalBirds)} birds
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {s.kg > 0 ? `${s.kg.toFixed(2)} kg` : s.sale_type}
                        </span>
                      </td>

                      {/* Incoming Sales Revenue */}
                      <td className="py-3 px-4 text-right font-semibold text-emerald-400">
                        +{formatCurrency(s.amt)}
                      </td>

                      {/* Capital to Put Back into Business (Reinvestment Principal) */}
                      <td className="py-3 px-4 text-right font-medium text-amber-300">
                        {formatCurrency(s.investmentAmount)}
                      </td>

                      {/* Net Profit */}
                      <td
                        className={`py-3 px-4 text-right font-medium ${
                          isPositive ? 'text-sky-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {formatCurrency(s.netProfit)}
                      </td>

                      {/* ROI COLUMN */}
                      <td className="py-3 px-4 text-right bg-emerald-500/[0.02]">
                        <div className="inline-flex flex-col items-end">
                          <span
                            className={`inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${
                              s.roiPercent >= 100
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : s.roiPercent >= 50
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : s.roiPercent >= 0
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                            }`}
                          >
                            {s.roiPercent >= 0 ? '+' : ''}
                            {s.roiPercent.toFixed(1)}% ROI
                          </span>
                          <span className="text-[9.5px] text-slate-500 font-mono mt-0.5">
                            {s.investmentAmount > 0
                              ? `${(s.amt / s.investmentAmount).toFixed(2)}x yield`
                              : '1.0x'}
                          </span>
                        </div>
                      </td>

                      {/* Reinvestment Deployment Tag */}
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-white/[0.04] text-slate-300 border border-white/[0.06] font-sans">
                          {s.deploymentTag}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500 font-sans">
                    No sales recorded matching current filters.
                  </td>
                </tr>
              )}
            </tbody>

            {/* Summary Footer */}
            {processedSales.length > 0 && (
              <tfoot>
                <tr className="bg-[#151926]/80 border-t-2 border-white/[0.08] font-mono font-semibold text-xs text-slate-200">
                  <td colSpan={4} className="py-3.5 px-4 uppercase text-slate-400">
                    Total Portfolio ({processedSales.length} Sales):
                  </td>
                  <td className="py-3.5 px-4 text-right text-emerald-400 text-sm font-bold">
                    +{formatCurrency(aggregateMetrics.totalSalesRevenue)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-amber-300 text-sm font-bold">
                    {formatCurrency(aggregateMetrics.totalInvestmentToPutBack)}
                  </td>
                  <td className="py-3.5 px-4 text-right text-sky-300 text-sm font-bold">
                    {aggregateMetrics.totalNetProfit >= 0 ? '+' : ''}
                    {formatCurrency(aggregateMetrics.totalNetProfit)}
                  </td>
                  <td className="py-3.5 px-4 text-right bg-emerald-500/[0.04] text-emerald-400 text-sm font-bold">
                    +{aggregateMetrics.overallROI.toFixed(1)}% ROI
                  </td>
                  <td className="py-3.5 px-3 text-center text-slate-400 font-sans text-[11px]">
                    Revolving
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. NEXT FLOCK GROWTH & REINVESTMENT PLANNER                                */}
      {/* ========================================================================= */}
      <div className="bg-[#10141f] border border-white/[0.08] rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Next Flock Growth &amp; Self-Funding Capability
              </h3>
              <p className="text-xs text-slate-400">
                Determine how much of your next flock can be self-funded directly from current sales profits
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-mono text-slate-400">Next Target:</span>
            <div className="text-sm font-bold font-mono text-emerald-400">
              Batch #{typeof activeBatchNo === 'number' ? activeBatchNo + 1 : 'Next'}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06]">
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Next Flock Size (Chicks)
            </label>
            <input
              type="number"
              value={nextChickCount}
              onChange={(e) => setNextChickCount(Math.max(10, Number(e.target.value) || 0))}
              className="w-full bg-[#0c0f17] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-emerald-500/50 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">Number of day-old chicks</span>
          </div>

          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06]">
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Projected Chick Rate (₹ / Chick)
            </label>
            <input
              type="number"
              value={projectedChickRate}
              onChange={(e) => setProjectedChickRate(Math.max(1, Number(e.target.value) || 0))}
              className="w-full bg-[#0c0f17] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-emerald-500/50 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">Hatchery acquisition rate</span>
          </div>

          <div className="bg-[#151926]/70 p-4 rounded-xl border border-white/[0.06]">
            <label className="text-xs font-medium text-slate-300 block mb-1.5">
              Feed Reserve Buffer (₹ / Bird)
            </label>
            <input
              type="number"
              value={projectedFeedCostPerBird}
              onChange={(e) =>
                setProjectedFeedCostPerBird(Math.max(1, Number(e.target.value) || 0))
              }
              className="w-full bg-[#0c0f17] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-emerald-500/50 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 mt-1 block">Expected feed budget per bird</span>
          </div>
        </div>

        {/* Projection Outputs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-[#151926]/70 border border-white/[0.06]">
            <div className="text-xs text-slate-400 font-medium mb-1">
              1. Day-Old Chick Outlay
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(nextFlockPlan.chicksBudget)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              {formatNumber(nextChickCount)} chicks @ ₹{projectedChickRate}/chick
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#151926]/70 border border-white/[0.06]">
            <div className="text-xs text-slate-400 font-medium mb-1">
              2. Initial Feed &amp; Health Fund
            </div>
            <div className="text-lg font-mono font-bold text-white">
              {formatCurrency(nextFlockPlan.feedReserve)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Feed buffer @ ₹{projectedFeedCostPerBird}/bird
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
            <div className="text-xs text-emerald-400 font-medium mb-1">
              3. Self-Funded from Current Profit
            </div>
            <div className="text-lg font-mono font-bold text-emerald-400">
              {formatCurrency(nextFlockPlan.selfFundedFromProfit)} ({nextFlockPlan.selfFundedPercent.toFixed(1)}%)
            </div>
            <div className="text-[11px] text-emerald-300 mt-1">
              {nextFlockPlan.externalCapitalRequired > 0
                ? `Need ₹${formatCurrency(nextFlockPlan.externalCapitalRequired)} external capital`
                : '100% Self-Funded from Sales'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
