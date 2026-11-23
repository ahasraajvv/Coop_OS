import React, { useState, useMemo, useEffect } from 'react';
import {
  Calculator,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Layers,
  ArrowRight,
  Tag,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Coins,
  Scale,
  Zap,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { formatCurrency, formatNumber } from '../utils';

export default function BatchCalculatorView({
  batches = [],
  expenses = [],
  mortalityLogs = [],
  sales = [],
  lang = 'en'
}) {
  // Selection state for real batches: map of batch_no -> boolean
  const [selectedRealBatches, setSelectedRealBatches] = useState(() => {
    const initial = {};
    batches.forEach((b, idx) => {
      initial[b.batch_no] = idx >= batches.length - 2;
    });
    return initial;
  });

  const [customBatches, setCustomBatches] = useState([]);
  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: '',
    totalCost: '',
    birdCount: ''
  });

  const [countMode, setCountMode] = useState('alive');

  const [sellPricePerBird, setSellPricePerBird] = useState('423');
  const [profitMarginPercent, setProfitMarginPercent] = useState('60');
  const [totalDealRevenue, setTotalDealRevenue] = useState('176814');
  const [hasInitializedPricing, setHasInitializedPricing] = useState(false);

  const [harvestBatchNo, setHarvestBatchNo] = useState(() => {
    return batches.length > 0 ? batches[batches.length - 1].batch_no : 4;
  });

  const [isManualOverride, setIsManualOverride] = useState(false);
  const [manualSoldBirds, setManualSoldBirds] = useState('6');
  const [manualSoldRevenue, setManualSoldRevenue] = useState('3125');
  const [manualRemainingBirds, setManualRemainingBirds] = useState('240');
  const [manualTotalCost, setManualTotalCost] = useState('54380');
  const [manualAvgWeight, setManualAvgWeight] = useState('1.6');

  const [targetProfitPercent, setTargetProfitPercent] = useState('35');
  const [targetProfitAmount, setTargetProfitAmount] = useState('19033');
  const [targetRemainingPrice, setTargetRemainingPrice] = useState('292.85');

  // Compute live harvest metrics for selected batch
  const liveHarvestData = useMemo(() => {
    const b = batches.find((item) => Number(item.batch_no) === Number(harvestBatchNo)) || batches[batches.length - 1] || null;
    if (!b) {
      return {
        batchNo: harvestBatchNo,
        initialCount: 0,
        buyingPrice: 0,
        feedExpenses: 0,
        totalCost: 0,
        deaths: 0,
        soldCount: 0,
        soldKg: 0,
        soldRevenue: 0,
        avgSoldPrice: 0,
        remainingBirds: 0,
        avgWeight: 1.6
      };
    }

    const bNo = Number(b.batch_no);
    const buyingPrice = Number(b.buying_price) || 0;
    const initialCount = Number(b.no_of_chicks) || 0;

    const bExpenses = expenses.filter((e) => Number(e.batch?.batch_no ?? e.batch) === bNo);
    const feedExpenses = bExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalCost = buyingPrice + feedExpenses;

    const bDeaths = mortalityLogs.filter((m) => Number(m.batch?.batch_no ?? m.batch) === bNo);
    const deaths = bDeaths.reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);

    const bSales = sales.filter((s) => Number(s.batch?.batch_no ?? s.batch) === bNo);
    const soldCount = bSales.reduce((sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0), 0);
    const soldKg = bSales.reduce((sum, s) => sum + (Number(s.kg) || 0), 0);
    const soldRevenue = bSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

    const avgSoldPrice = soldCount > 0 ? soldRevenue / soldCount : 0;
    const remainingBirds = Math.max(0, initialCount - deaths - soldCount);
    const avgWeight = soldKg > 0 && soldCount > 0 ? soldKg / soldCount : 1.6;

    return {
      batchNo: bNo,
      initialCount,
      buyingPrice,
      feedExpenses,
      totalCost,
      deaths,
      soldCount,
      soldKg,
      soldRevenue,
      avgSoldPrice,
      remainingBirds,
      avgWeight
    };
  }, [batches, expenses, mortalityLogs, sales, harvestBatchNo]);

  const effectiveHarvest = useMemo(() => {
    if (isManualOverride) {
      const soldCount = Math.max(0, Number(manualSoldBirds) || 0);
      const soldRevenue = Math.max(0, Number(manualSoldRevenue) || 0);
      const remainingBirds = Math.max(1, Number(manualRemainingBirds) || 1);
      const totalCost = Math.max(0, Number(manualTotalCost) || 0);
      const avgWeight = Math.max(0.5, Number(manualAvgWeight) || 1.6);
      const avgSoldPrice = soldCount > 0 ? soldRevenue / soldCount : 0;

      return {
        batchNo: harvestBatchNo,
        soldCount,
        soldRevenue,
        remainingBirds,
        totalCost,
        avgWeight,
        avgSoldPrice,
        unrecoveredCost: Math.max(0, totalCost - soldRevenue),
        breakevenRemainingPrice: remainingBirds > 0 ? Math.max(0, totalCost - soldRevenue) / remainingBirds : 0
      };
    }

    const soldCount = liveHarvestData.soldCount;
    const soldRevenue = liveHarvestData.soldRevenue;
    const remainingBirds = Math.max(1, liveHarvestData.remainingBirds);
    const totalCost = liveHarvestData.totalCost;
    const avgWeight = liveHarvestData.avgWeight;
    const avgSoldPrice = liveHarvestData.avgSoldPrice;

    return {
      batchNo: liveHarvestData.batchNo,
      soldCount,
      soldRevenue,
      remainingBirds,
      totalCost,
      avgWeight,
      avgSoldPrice,
      unrecoveredCost: Math.max(0, totalCost - soldRevenue),
      breakevenRemainingPrice: remainingBirds > 0 ? Math.max(0, totalCost - soldRevenue) / remainingBirds : 0
    };
  }, [isManualOverride, manualSoldBirds, manualSoldRevenue, manualRemainingBirds, manualTotalCost, manualAvgWeight, liveHarvestData]);

  useEffect(() => {
    const cost = effectiveHarvest.totalCost;
    const soldRev = effectiveHarvest.soldRevenue;
    const remCount = effectiveHarvest.remainingBirds;

    const defaultProfitPct = 35;
    const targetRev = cost * (1 + defaultProfitPct / 100);
    const targetProfit = targetRev - cost;
    const remRevNeeded = targetRev - soldRev;
    const remPrice = remCount > 0 ? Math.max(0, remRevNeeded / remCount) : 0;

    setTargetProfitPercent(defaultProfitPct.toString());
    setTargetProfitAmount(Math.round(targetProfit).toString());
    setTargetRemainingPrice(remPrice.toFixed(2));
  }, [effectiveHarvest.totalCost, effectiveHarvest.soldRevenue, effectiveHarvest.remainingBirds]);

  const handleTargetProfitPercentChange = (val) => {
    setTargetProfitPercent(val);
    const pctNum = Number(val) || 0;
    const cost = effectiveHarvest.totalCost;
    const soldRev = effectiveHarvest.soldRevenue;
    const remCount = effectiveHarvest.remainingBirds;

    const targetRev = cost * (1 + pctNum / 100);
    const profitAmt = targetRev - cost;
    const remRevNeeded = targetRev - soldRev;
    const remPrice = remCount > 0 ? Math.max(0, remRevNeeded / remCount) : 0;

    setTargetProfitAmount(Math.round(profitAmt).toString());
    setTargetRemainingPrice(remPrice.toFixed(2));
  };

  const handleTargetProfitAmountChange = (val) => {
    setTargetProfitAmount(val);
    const amtNum = Number(val) || 0;
    const cost = effectiveHarvest.totalCost;
    const soldRev = effectiveHarvest.soldRevenue;
    const remCount = effectiveHarvest.remainingBirds;

    const targetRev = cost + amtNum;
    const pct = cost > 0 ? (amtNum / cost) * 100 : 0;
    const remRevNeeded = targetRev - soldRev;
    const remPrice = remCount > 0 ? Math.max(0, remRevNeeded / remCount) : 0;

    setTargetProfitPercent(pct.toFixed(1));
    setTargetRemainingPrice(remPrice.toFixed(2));
  };

  const handleTargetRemainingPriceChange = (val) => {
    setTargetRemainingPrice(val);
    const priceNum = Number(val) || 0;
    const cost = effectiveHarvest.totalCost;
    const soldRev = effectiveHarvest.soldRevenue;
    const remCount = effectiveHarvest.remainingBirds;

    const projectedRemRev = priceNum * remCount;
    const totalProjectedRev = soldRev + projectedRemRev;
    const profitAmt = totalProjectedRev - cost;
    const pct = cost > 0 ? (profitAmt / cost) * 100 : 0;

    setTargetProfitAmount(Math.round(profitAmt).toString());
    setTargetProfitPercent(pct.toFixed(1));
  };

  const realBatchStats = useMemo(() => {
    return batches.map((b) => {
      const bNo = Number(b.batch_no);
      const buyingPrice = Number(b.buying_price) || 0;
      const initialCount = Number(b.no_of_chicks) || 0;

      const batchExpenses = expenses.filter((e) => Number(e.batch) === bNo);
      const operationalExpense = batchExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const totalCost = buyingPrice + operationalExpense;

      const batchDeaths = mortalityLogs.filter((m) => Number(m.batch) === bNo);
      const totalDeaths = batchDeaths.reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);

      const batchSales = sales.filter((s) => {
        const sBatch = Number(s.batch?.batch_no || s.batch);
        return sBatch === bNo;
      });
      const totalSold = batchSales.reduce(
        (sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
        0
      );

      const aliveCount = Math.max(0, initialCount - totalDeaths - totalSold);
      const unitCost = aliveCount > 0 ? totalCost / aliveCount : initialCount > 0 ? totalCost / initialCount : 0;

      return {
        id: `real_${b.batch_no}`,
        batch_no: b.batch_no,
        name: `Batch #${b.batch_no}`,
        date: b.date,
        buyingPrice,
        operationalExpense,
        totalCost,
        initialCount,
        totalDeaths,
        totalSold,
        aliveCount,
        unitCost,
        isCustom: false
      };
    });
  }, [batches, expenses, mortalityLogs, sales]);

  const allBatchesForCalc = useMemo(() => {
    const list = [];
    realBatchStats.forEach((b) => {
      const isChecked = selectedRealBatches[b.batch_no] ?? true;
      list.push({ ...b, checked: isChecked });
    });
    customBatches.forEach((cb) => {
      list.push(cb);
    });
    return list;
  }, [realBatchStats, selectedRealBatches, customBatches]);

  const handleToggleRealBatch = (batchNo) => {
    setSelectedRealBatches((prev) => ({
      ...prev,
      [batchNo]: !prev[batchNo]
    }));
  };

  const handleToggleCustomBatch = (id) => {
    setCustomBatches((prev) =>
      prev.map((cb) => (cb.id === id ? { ...cb, checked: !cb.checked } : cb))
    );
  };

  const handleDeleteCustomBatch = (id) => {
    setCustomBatches((prev) => prev.filter((cb) => cb.id !== id));
  };

  const handleSelectAll = (val) => {
    const nextReal = {};
    batches.forEach((b) => {
      nextReal[b.batch_no] = val;
    });
    setSelectedRealBatches(nextReal);
    setCustomBatches((prev) => prev.map((cb) => ({ ...cb, checked: val })));
  };

  const handleAddCustomBatch = (e) => {
    e.preventDefault();
    const name = customForm.name.trim() || `Custom Batch #${customBatches.length + 1}`;
    const cost = Math.max(0, Number(customForm.totalCost) || 0);
    const count = Math.max(1, Number(customForm.birdCount) || 1);

    const newCustom = {
      id: `custom_${Date.now()}`,
      name,
      totalCost: cost,
      initialCount: count,
      aliveCount: count,
      totalDeaths: 0,
      totalSold: 0,
      unitCost: cost / count,
      isCustom: true,
      checked: true
    };

    setCustomBatches((prev) => [...prev, newCustom]);
    setCustomForm({ name: '', totalCost: '', birdCount: '' });
    setShowAddCustomModal(false);
  };

  const baseMetrics = useMemo(() => {
    const selected = allBatchesForCalc.filter((b) => b.checked);
    let combinedCost = 0;
    let combinedCount = 0;

    selected.forEach((b) => {
      combinedCost += b.totalCost;
      combinedCount += countMode === 'alive' ? b.aliveCount : b.initialCount;
    });

    const effectiveCount = Math.max(1, combinedCount);
    const unitBaseCost = combinedCount > 0 ? combinedCost / effectiveCount : 0;

    return {
      selectedCount: selected.length,
      combinedCost,
      combinedCount,
      unitBaseCost
    };
  }, [allBatchesForCalc, countMode]);

  useEffect(() => {
    if (baseMetrics.unitBaseCost > 0 && !hasInitializedPricing) {
      const defaultSell = Math.round(baseMetrics.unitBaseCost * 1.6);
      const defaultRev = Math.round(defaultSell * baseMetrics.combinedCount);
      setSellPricePerBird(defaultSell.toString());
      setProfitMarginPercent('60');
      setTotalDealRevenue(defaultRev.toString());
      setHasInitializedPricing(true);
    }
  }, [baseMetrics.unitBaseCost, baseMetrics.combinedCount, hasInitializedPricing]);

  const handleSellPricePerBirdChange = (val) => {
    setSellPricePerBird(val);
    const priceNum = Number(val) || 0;
    const baseCost = baseMetrics.unitBaseCost;
    const count = baseMetrics.combinedCount;

    if (baseCost > 0) {
      const margin = ((priceNum - baseCost) / baseCost) * 100;
      setProfitMarginPercent(margin.toFixed(1));
    }
    setTotalDealRevenue(Math.round(priceNum * count).toString());
  };

  const handleMarginChange = (val) => {
    setProfitMarginPercent(val);
    const marginNum = Number(val) || 0;
    const baseCost = baseMetrics.unitBaseCost;
    const count = baseMetrics.combinedCount;

    const newPrice = baseCost * (1 + marginNum / 100);
    setSellPricePerBird(newPrice.toFixed(2));
    setTotalDealRevenue(Math.round(newPrice * count).toString());
  };

  const handleTotalRevenueChange = (val) => {
    setTotalDealRevenue(val);
    const revNum = Number(val) || 0;
    const count = baseMetrics.combinedCount;

    if (count > 0) {
      const newPrice = revNum / count;
      setSellPricePerBird(newPrice.toFixed(2));

      if (baseMetrics.combinedCost > 0) {
        const margin = ((revNum - baseMetrics.combinedCost) / baseMetrics.combinedCost) * 100;
        setProfitMarginPercent(margin.toFixed(1));
      }
    }
  };

  const applyPresetPrice = (priceVal) => {
    handleSellPricePerBirdChange(priceVal.toString());
  };

  const applyPresetMargin = (marginVal) => {
    handleMarginChange(marginVal.toString());
  };

  const calculationResults = useMemo(() => {
    const { combinedCost, combinedCount, unitBaseCost, selectedCount } = baseMetrics;
    const currentPricePerBird = Number(sellPricePerBird) || 0;
    const currentRevenue = currentPricePerBird * combinedCount;
    const currentMargin = Number(profitMarginPercent) || 0;

    const profitPerBird = currentPricePerBird - unitBaseCost;
    const totalNetProfit = currentRevenue - combinedCost;

    const isProfitable = totalNetProfit > 0;
    const isLoss = totalNetProfit < 0;
    const isBreakeven = Math.abs(totalNetProfit) < 0.01;

    const effectiveRev = currentRevenue > 0 ? currentRevenue : 1;
    const costRatio = Math.min(100, Math.max(0, (combinedCost / effectiveRev) * 100));
    const profitRatio = isProfitable ? Math.min(100, Math.max(0, 100 - costRatio)) : 0;

    return {
      selectedCount,
      combinedCost,
      combinedCount,
      unitBaseCost,
      sellPricePerBird: currentPricePerBird,
      profitMarginPercent: currentMargin,
      profitPerBird,
      totalRevenue: currentRevenue,
      totalNetProfit,
      isProfitable,
      isLoss,
      isBreakeven,
      costRatio,
      profitRatio
    };
  }, [baseMetrics, sellPricePerBird, profitMarginPercent]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Banner / Indicator */}
      <div className="bg-[#10141f] text-white p-5 rounded-2xl border border-white/[0.08] shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-white flex items-center gap-2">
              Flock Cost & Selling Margin Calculator
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate individual or multi-batch production expenses: Total Cost ÷ Total Count
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-3 py-1 rounded-full">
            Real-time Economics
          </span>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-6 shadow-card space-y-8">
        
        {/* SECTION 1: BATCH SELECTION */}
        <div className="space-y-4 pb-6 border-b border-white/[0.06]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                1. Select Batches to Combine (Total Costs ÷ Total Count)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Select one or more active flocks to consolidate production expenses and divide by bird count.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleSelectAll(true)}
                className="text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 rounded-xl border border-white/[0.08] transition cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => handleSelectAll(false)}
                className="text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 rounded-xl border border-white/[0.08] transition cursor-pointer"
              >
                Deselect All
              </button>
              <button
                type="button"
                onClick={() => setShowAddCustomModal(true)}
                className="text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Custom Batch</span>
              </button>
            </div>
          </div>

          {/* BATCH CARDS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {allBatchesForCalc.map((b) => {
              const isChecked = b.checked;
              const currentPrice = Number(sellPricePerBird) || 0;
              const batchProfitPerBird = currentPrice - b.unitCost;

              return (
                <div
                  key={b.id}
                  onClick={() => {
                    if (b.isCustom) {
                      handleToggleCustomBatch(b.id);
                    } else {
                      handleToggleRealBatch(b.batch_no);
                    }
                  }}
                  className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                    isChecked
                      ? 'border-emerald-500/40 bg-emerald-500/[0.04]'
                      : 'border-white/[0.06] bg-[#0c0f17] opacity-60 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-white">{b.name}</span>
                        {b.isCustom && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                            Custom
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {b.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomBatch(b.id);
                            }}
                            className="text-slate-400 hover:text-rose-400 transition p-0.5 cursor-pointer"
                            title="Remove custom batch"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            e.stopPropagation();
                            if (b.isCustom) {
                              handleToggleCustomBatch(b.id);
                            } else {
                              handleToggleRealBatch(b.batch_no);
                            }
                          }}
                          className="accent-emerald-500 w-4 h-4 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="space-y-1 text-xs text-slate-400">
                      <div className="flex justify-between">
                        <span>Total Cost:</span>
                        <strong className="font-mono text-slate-200">{formatCurrency(b.totalCost)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Alive / Intake:</span>
                        <span className="font-mono text-slate-300">
                          {formatNumber(b.aliveCount)} / {formatNumber(b.initialCount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 mt-2 border-t border-white/[0.06] space-y-0.5 text-[11px]">
                    <div className="flex justify-between text-slate-400">
                      <span>Unit Base Cost:</span>
                      <strong className="font-mono text-slate-300">₹{b.unitCost.toFixed(2)}/bird</strong>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span className="text-emerald-400">Selling Price:</span>
                      <span className="font-mono text-emerald-300">
                        ₹{currentPrice.toFixed(2)} ({batchProfitPerBird >= 0 ? '+' : ''}₹{batchProfitPerBird.toFixed(2)})
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Divisor Toggle */}
          <div className="bg-[#0c0f17] border border-white/[0.06] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-medium text-slate-300">Count Divisor Method:</span>
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                <input
                  type="radio"
                  name="countMode"
                  value="alive"
                  checked={countMode === 'alive'}
                  onChange={() => setCountMode('alive')}
                  className="accent-emerald-500"
                />
                <span>Alive Birds in Shed (Recommended)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 ml-2">
                <input
                  type="radio"
                  name="countMode"
                  value="initial"
                  checked={countMode === 'initial'}
                  onChange={() => setCountMode('initial')}
                  className="accent-emerald-500"
                />
                <span>Initial Chicks Intake</span>
              </label>
            </div>
            <span className="text-slate-500 font-mono text-[11px]">
              Formula: <strong className="text-slate-300">Combined Costs ÷ Bird Count</strong>
            </span>
          </div>

          {/* COMBINED SUMMARY CARDS */}
          <div className="bg-emerald-500/[0.04] border border-emerald-500/20 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Consolidated Batch Economics
              </span>
              <span className="text-xs font-mono font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                {baseMetrics.selectedCount} Batches Combined
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#10141f] border border-white/[0.08] p-4 rounded-xl">
                <span className="text-xs text-slate-400 block font-medium">Combined Production Cost</span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white mt-1">
                  {formatCurrency(baseMetrics.combinedCost)}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Chick outlay + feed/ops expenses</p>
              </div>

              <div className="bg-[#10141f] border border-white/[0.08] p-4 rounded-xl">
                <span className="text-xs text-slate-400 block font-medium">Combined Bird Count</span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400 mt-1">
                  {formatNumber(baseMetrics.combinedCount)}{' '}
                  <span className="text-xs font-normal text-slate-400">birds</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {countMode === 'alive' ? 'Active live birds in sheds' : 'Initial placed chicks'}
                </p>
              </div>

              <div className="bg-[#10141f] border border-emerald-500/30 p-4 rounded-xl">
                <span className="text-xs text-emerald-300 block font-medium">Base Cost Per Single Bird</span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400 mt-1">
                  ₹{baseMetrics.unitBaseCost.toFixed(2)}
                  <span className="text-xs font-normal text-slate-400"> / bird</span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono mt-1">
                  {formatCurrency(baseMetrics.combinedCost)} ÷ {formatNumber(baseMetrics.combinedCount)} birds
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: SYNCHRONIZED PRICING ENGINE */}
        <div className="space-y-5 pb-6 border-b border-white/[0.06]">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-400" />
              <span>2. Selling Price & Profit Margin Engine</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter either your selling price per bird, profit margin %, or target total revenue — all fields recalculate synchronously.
            </p>
          </div>

          {/* 3-Way Inputs */}
          <div className="bg-[#0c0f17] border border-white/[0.08] rounded-2xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              
              {/* Input 1 */}
              <div className="bg-[#10141f] border border-white/[0.08] rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-200">
                    Selling Price Per Bird
                  </label>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Cost: ₹{baseMetrics.unitBaseCost.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center bg-[#0c0f17] border border-white/[0.1] rounded-xl px-3 py-2 focus-within:border-emerald-500 transition">
                  <span className="text-lg font-bold text-slate-400 mr-2">₹</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="350"
                    value={sellPricePerBird}
                    onChange={(e) => handleSellPricePerBirdChange(e.target.value)}
                    className="w-full text-2xl font-mono font-bold text-white focus:outline-none bg-transparent"
                  />
                  <span className="text-xs text-slate-400">/ bird</span>
                </div>

                <div className="flex items-center gap-1 flex-wrap pt-1 text-[11px]">
                  <span className="text-[10px] text-slate-500 mr-1">Presets:</span>
                  <button
                    type="button"
                    onClick={() => applyPresetPrice(Math.round(baseMetrics.unitBaseCost))}
                    className="px-2 py-0.5 rounded border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 transition cursor-pointer"
                  >
                    At Cost
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetPrice(Math.round(baseMetrics.unitBaseCost + 50))}
                    className="px-2 py-0.5 rounded border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 transition cursor-pointer"
                  >
                    +₹50
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetPrice(Math.round(baseMetrics.unitBaseCost + 100))}
                    className="px-2 py-0.5 rounded border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 transition cursor-pointer"
                  >
                    +₹100
                  </button>
                </div>
              </div>

              {/* Input 2 */}
              <div className="bg-[#10141f] border border-white/[0.08] rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Profit Margin %</span>
                  </label>
                  <span className="text-[11px] text-emerald-400 font-mono">
                    Markup
                  </span>
                </div>

                <div className="flex items-center bg-[#0c0f17] border border-white/[0.1] rounded-xl px-3 py-2 focus-within:border-emerald-500 transition">
                  <input
                    type="number"
                    step="any"
                    value={profitMarginPercent}
                    onChange={(e) => handleMarginChange(e.target.value)}
                    className="w-full text-2xl font-mono font-bold text-emerald-400 focus:outline-none bg-transparent"
                  />
                  <span className="text-base font-bold text-emerald-400">%</span>
                </div>

                <div className="flex items-center gap-1 flex-wrap pt-1 text-[11px]">
                  <span className="text-[10px] text-slate-500 mr-1">Tiers:</span>
                  {[40, 50, 60, 70, 80].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => applyPresetMargin(m)}
                      className={`px-1.5 py-0.5 rounded border transition cursor-pointer font-medium ${
                        Number(profitMarginPercent) === m
                          ? 'border-emerald-500 bg-emerald-500 text-slate-950 font-semibold'
                          : 'border-white/[0.08] bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {m}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Input 3 */}
              <div className="bg-[#10141f] border border-white/[0.08] rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-200 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    <span>Total Deal Amount</span>
                  </label>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {baseMetrics.combinedCount} birds
                  </span>
                </div>

                <div className="flex items-center bg-[#0c0f17] border border-white/[0.1] rounded-xl px-3 py-2 focus-within:border-emerald-500 transition">
                  <span className="text-lg font-bold text-slate-400 mr-2">₹</span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="150000"
                    value={totalDealRevenue}
                    onChange={(e) => handleTotalRevenueChange(e.target.value)}
                    className="w-full text-2xl font-mono font-bold text-white focus:outline-none bg-transparent"
                  />
                </div>

                <div className="text-[11px] text-slate-400 pt-1 flex justify-between">
                  <span>Production Cost:</span>
                  <strong className="font-mono text-slate-200">{formatCurrency(baseMetrics.combinedCost)}</strong>
                </div>
              </div>

            </div>
          </div>

          {/* Results Display Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-[#0c0f17] border border-white/[0.08] rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-medium text-slate-400 block mb-1">
                  Margin Percentage
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400">
                  {calculationResults.profitMarginPercent >= 0 ? '+' : ''}
                  {calculationResults.profitMarginPercent.toFixed(1)}%
                </div>
              </div>
              <div className="pt-2 mt-2 border-t border-white/[0.06] text-[11px] font-medium flex items-center gap-1">
                {calculationResults.isProfitable ? (
                  <>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Profitable</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
                    <span className="text-rose-400">Below Cost</span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-[#0c0f17] border border-white/[0.08] rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-medium text-slate-400 block mb-1">
                  Price Per Bird
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white">
                  ₹{calculationResults.sellPricePerBird.toFixed(2)}
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 font-mono">
                {calculationResults.profitPerBird >= 0 ? '+ ' : '- '}
                ₹{Math.abs(calculationResults.profitPerBird).toFixed(2)} profit/bird
              </p>
            </div>

            <div className="bg-[#0c0f17] border border-white/[0.08] rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-medium text-slate-400 block mb-1">
                  Total Deal Revenue
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-mono text-white">
                  {formatCurrency(calculationResults.totalRevenue)}
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                All {formatNumber(calculationResults.combinedCount)} birds
              </p>
            </div>

            <div className="bg-[#0c0f17] border border-emerald-500/30 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-medium text-emerald-400 block mb-1">
                  Net Realized Return
                </span>
                <div className={`text-2xl sm:text-3xl font-bold font-mono ${
                  calculationResults.totalNetProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}>
                  {calculationResults.totalNetProfit >= 0 ? '+ ' : '- '}
                  {formatCurrency(Math.abs(calculationResults.totalNetProfit))}
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                {calculationResults.totalNetProfit >= 0 ? 'Take-home profit' : 'Projected loss'}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 3: FLOCK HARVEST TARGET PRICER */}
        <div className="pt-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <span>Flock Harvest & Remaining Birds Target Pricing</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Calculate the exact price required for remaining birds in the shed to hit your overall flock profit target.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsManualOverride(false)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border ${
                  !isManualOverride
                    ? 'bg-emerald-500 text-slate-950 font-semibold border-emerald-400'
                    : 'bg-white/[0.04] text-slate-400 hover:text-white border-white/[0.08]'
                }`}
              >
                Live DB Auto-Sync
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsManualOverride(true);
                  setManualSoldBirds(liveHarvestData.soldCount.toString());
                  setManualSoldRevenue(liveHarvestData.soldRevenue.toString());
                  setManualRemainingBirds(liveHarvestData.remainingBirds.toString());
                  setManualTotalCost(liveHarvestData.totalCost.toString());
                  setManualAvgWeight(liveHarvestData.avgWeight.toFixed(2));
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border ${
                  isManualOverride
                    ? 'bg-amber-500 text-slate-950 font-semibold border-amber-400'
                    : 'bg-white/[0.04] text-slate-400 hover:text-white border-white/[0.08]'
                }`}
              >
                Manual Simulation
              </button>
            </div>
          </div>

          {/* Batch Selector Pills */}
          <div className="flex items-center gap-2 flex-wrap bg-[#0c0f17] p-3 rounded-2xl border border-white/[0.06]">
            <span className="text-xs text-slate-400 font-medium">Select Flock:</span>
            {batches.map((b) => (
              <button
                key={b.batch_no}
                type="button"
                onClick={() => setHarvestBatchNo(b.batch_no)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer border ${
                  Number(harvestBatchNo) === Number(b.batch_no)
                    ? 'bg-emerald-500 text-slate-950 font-semibold border-emerald-400'
                    : 'bg-white/[0.04] text-slate-400 hover:text-white border-white/[0.06]'
                }`}
              >
                Batch #{b.batch_no}
              </button>
            ))}
          </div>

          {/* Harvest Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#0c0f17] p-4 rounded-2xl border border-white/[0.06] space-y-1">
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
                <span>Already Dispatched</span>
              </span>
              <div className="text-lg font-bold font-mono text-emerald-400 pt-1">
                {formatNumber(effectiveHarvest.soldCount)} birds • {formatCurrency(effectiveHarvest.soldRevenue)}
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                Avg: {formatCurrency(effectiveHarvest.avgSoldPrice)} / bird
              </p>
            </div>

            <div className="bg-[#0c0f17] p-4 rounded-2xl border border-white/[0.06] space-y-1">
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Remaining in Shed</span>
              </span>
              <div className="text-lg font-bold font-mono text-amber-400 pt-1">
                {formatNumber(effectiveHarvest.remainingBirds)} birds
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                Est. {(effectiveHarvest.remainingBirds * effectiveHarvest.avgWeight).toFixed(1)} kg biomass
              </p>
            </div>

            <div className="bg-[#0c0f17] p-4 rounded-2xl border border-white/[0.06] space-y-1">
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-rose-400" />
                <span>Total Capital Invested</span>
              </span>
              <div className="text-lg font-bold font-mono text-white pt-1">
                {formatCurrency(effectiveHarvest.totalCost)}
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                Unrecovered: {formatCurrency(effectiveHarvest.unrecoveredCost)}
              </p>
            </div>

            <div className="bg-[#0c0f17] p-4 rounded-2xl border border-white/[0.06] space-y-1">
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-sky-400" />
                <span>Break-Even Floor</span>
              </span>
              <div className="text-lg font-bold font-mono text-sky-400 pt-1">
                {formatCurrency(effectiveHarvest.breakevenRemainingPrice)} / bird
              </div>
              <p className="text-[11px] text-slate-500 font-mono">
                0% net gain threshold
              </p>
            </div>
          </div>

          {/* Target Pricing Recommendation Box */}
          <div className="bg-[#0c0f17] rounded-2xl border border-emerald-500/25 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
              <div>
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                  <span>Target Pricing Controls (Remaining Birds)</span>
                </h3>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] text-slate-400 uppercase">Presets:</span>
                {[0, 20, 35, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleTargetProfitPercentChange(pct.toString())}
                    className={`px-2 py-0.5 rounded-lg text-xs font-mono transition cursor-pointer border ${
                      Number(targetProfitPercent) === pct
                        ? 'bg-emerald-500 text-slate-950 font-semibold border-emerald-400'
                        : 'bg-white/[0.04] text-slate-300 hover:text-white border-white/[0.08]'
                    }`}
                  >
                    {pct === 0 ? 'Break-Even' : `+${pct}%`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#10141f] border border-white/[0.06] rounded-xl p-3.5 space-y-2">
                <label className="text-xs text-slate-300 font-medium">Target Profit Margin %</label>
                <div className="flex items-center bg-[#0c0f17] border border-white/[0.1] rounded-lg px-3 py-1.5 focus-within:border-emerald-500">
                  <input
                    type="number"
                    step="0.5"
                    value={targetProfitPercent}
                    onChange={(e) => handleTargetProfitPercentChange(e.target.value)}
                    className="w-full text-xl font-mono font-bold text-emerald-400 bg-transparent focus:outline-none"
                  />
                  <span className="text-sm font-bold text-emerald-400">%</span>
                </div>
              </div>

              <div className="bg-[#10141f] border border-white/[0.06] rounded-xl p-3.5 space-y-2">
                <label className="text-xs text-slate-300 font-medium">Target Net Profit Amount (₹)</label>
                <div className="flex items-center bg-[#0c0f17] border border-white/[0.1] rounded-lg px-3 py-1.5 focus-within:border-emerald-500">
                  <span className="text-sm text-slate-400 mr-1.5">₹</span>
                  <input
                    type="number"
                    step="100"
                    value={targetProfitAmount}
                    onChange={(e) => handleTargetProfitAmountChange(e.target.value)}
                    className="w-full text-xl font-mono font-bold text-white bg-transparent focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-[#10141f] border border-emerald-500/30 rounded-xl p-3.5 space-y-2">
                <label className="text-xs text-emerald-300 font-medium">Required Remaining Price / Bird</label>
                <div className="flex items-center bg-[#0c0f17] border border-emerald-500/40 rounded-lg px-3 py-1.5 focus-within:border-emerald-400">
                  <span className="text-sm text-emerald-400 mr-1.5">₹</span>
                  <input
                    type="number"
                    step="0.5"
                    value={targetRemainingPrice}
                    onChange={(e) => handleTargetRemainingPriceChange(e.target.value)}
                    className="w-full text-xl font-mono font-bold text-white bg-transparent focus:outline-none"
                  />
                  <span className="text-xs text-slate-400 whitespace-nowrap">/ bird</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                Sold <strong className="text-white font-mono">{effectiveHarvest.soldCount} birds</strong> for{' '}
                <strong className="text-emerald-400 font-mono">{formatCurrency(effectiveHarvest.soldRevenue)}</strong>. You have{' '}
                <strong className="text-amber-300 font-mono">{effectiveHarvest.remainingBirds} birds</strong> remaining. To achieve a{' '}
                <strong className="text-emerald-300 font-mono">+{Number(targetProfitPercent).toFixed(1)}% profit margin (+{formatCurrency(Number(targetProfitAmount))})</strong> on this batch, sell the remaining birds at{' '}
                <strong className="text-emerald-400 font-mono font-bold">
                  {formatCurrency(Number(targetRemainingPrice))} / bird
                </strong>{' '}
                ({effectiveHarvest.avgWeight > 0 ? `${formatCurrency(Number(targetRemainingPrice) / effectiveHarvest.avgWeight)} / kg` : '—'}).
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: ADD CUSTOM BATCH */}
      {showAddCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.1] shadow-float max-w-md w-full p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="font-semibold text-sm text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                <span>Add Custom Simulation Batch</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCustomModal(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCustomBatch} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Custom Batch Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Experimental Flock #5"
                  value={customForm.name}
                  onChange={(e) => setCustomForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full text-xs px-3 py-2 bg-[#0c0f17] border border-white/[0.1] rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Total Production Cost (₹)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  placeholder="50000"
                  value={customForm.totalCost}
                  onChange={(e) => setCustomForm((prev) => ({ ...prev, totalCost: e.target.value }))}
                  className="w-full text-xs font-mono px-3 py-2 bg-[#0c0f17] border border-white/[0.1] rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">
                  Bird Count
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="1"
                  placeholder="500"
                  value={customForm.birdCount}
                  onChange={(e) => setCustomForm((prev) => ({ ...prev, birdCount: e.target.value }))}
                  className="w-full text-xs font-mono px-3 py-2 bg-[#0c0f17] border border-white/[0.1] rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowAddCustomModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-white/[0.08] text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.04] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold shadow-sm cursor-pointer"
                >
                  Add to Calculator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
