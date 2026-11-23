import React, { useState, useMemo } from 'react';
import {
  ShoppingCart,
  Plus,
  Download,
  Printer,
  Trash2,
  Pencil,
  Calendar,
  Layers,
  Users,
  Search,
  Filter,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Scale,
  Egg,
  PieChart as PieChartIcon,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUpRight,
  Activity,
  FileText,
  RotateCcw,
  SlidersHorizontal,
  Home,
  ShieldCheck,
  Building2,
  Store,
  Utensils,
  User,
  ShoppingBag,
  ExternalLink,
  MessageCircle,
  Clock,
  Sparkles,
  Info,
  Check,
  Zap
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  formatCurrency,
  formatNumber,
  formatDate,
  exportToCSV,
  CUSTOMER_CATEGORIES,
  translations
} from '../utils';

// Helper for category presentation
function getCategoryMeta(catId) {
  if (catId && CUSTOMER_CATEGORIES[catId]) {
    return CUSTOMER_CATEGORIES[catId];
  }
  // Fallbacks
  if (catId === 'wholesale' || catId === 'market') {
    return {
      label: 'Wholesale / Mandi',
      icon: '🏪',
      badgeClass: 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
    };
  }
  if (catId === 'restaurant' || catId === 'hotel') {
    return {
      label: 'Hotel / Restaurant',
      icon: '🍽️',
      badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
    };
  }
  if (catId === 'butcher') {
    return {
      label: 'Retail Stall / Butcher',
      icon: '🔪',
      badgeClass: 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
    };
  }
  return {
    label: 'Farm Gate / Walk-in',
    icon: '👤',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
  };
}

export default function SalesView({
  sales = [],
  batches = [],
  customers = [],
  expenses = [],
  infraExpenses = [],
  mortalityLogs = [],
  onDeleteSale,
  openModal,
  onPrintInvoice,
  selectedBatchFilter = 'ALL',
  setSelectedBatchFilter,
  searchQuery = '',
  onNavigateToView,
  lang = 'en'
}) {
  const t = translations[lang] || translations.en;

  // View Mode: 'ledger' (Dispatch table & batch explorer) vs 'analytics' (Visual charts & intelligence)
  const [activeView, setActiveView] = useState('ledger');

  // Filters
  const [localSearch, setLocalSearch] = useState('');
  const [customerFilter, setCustomerFilter] = useState('ALL');
  const [purposeFilter, setPurposeFilter] = useState('ALL'); // 'ALL' | 'meat' | 'breeding'
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'cash' | 'gpay'
  const [datePreset, setDatePreset] = useState('ALL'); // 'ALL' | '7D' | '30D' | 'THIS_MONTH'
  const [sortBy, setSortBy] = useState('DATE_DESC'); // 'DATE_DESC' | 'DATE_ASC' | 'AMOUNT_DESC' | 'KG_DESC'

  // Batches sorted descending
  const sortedBatches = useMemo(() => {
    return [...batches].sort((a, b) => Number(b.batch_no) - Number(a.batch_no));
  }, [batches]);

  // Batch unit cost basis for ROI computation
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
      const costPerKg = costPerBird / 1.6;
      map[bNo] = { costPerBird, costPerKg, totalCost };
    });
    return map;
  }, [batches, expenses]);

  // Customer resolver
  const resolveCustomer = (s) => {
    if (s.customer && typeof s.customer === 'object') {
      return s.customer;
    }
    const found = customers.find(
      (c) => c.customer_id === s.customer || c.id === s.customer
    );
    return (
      found || {
        customer_name: 'Walk-in Cash Buyer',
        contact_number: '',
        category: 'walkin'
      }
    );
  };

  // -------------------------------------------------------------
  // MANDATORY TOP KPI BOX 1: Last 7 Days Sales Amount
  // -------------------------------------------------------------
  const sevenDaysAgo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const last7DaysStats = useMemo(() => {
    const matching = sales.filter((s) => {
      if (!s.date) return false;
      const d = new Date(s.date);
      return d >= sevenDaysAgo;
    });

    let totalAmount = 0;
    let totalBirds = 0;
    let totalKg = 0;
    let cashAmount = 0;
    let gpayAmount = 0;

    matching.forEach((s) => {
      const amt = Number(s.amount) || 0;
      const birds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
      const kg = Number(s.kg) || 0;
      totalAmount += amt;
      totalBirds += birds;
      totalKg += kg;
      if (s.payment_method === 'gpay') {
        gpayAmount += amt;
      } else {
        cashAmount += amt;
      }
    });

    const dailyAvg = totalAmount / 7;

    return {
      totalAmount,
      totalBirds,
      totalKg,
      count: matching.length,
      cashAmount,
      gpayAmount,
      dailyAvg
    };
  }, [sales, sevenDaysAgo]);

  // -------------------------------------------------------------
  // MANDATORY TOP KPI BOX 2: No of Chickens Sold in Which Batch
  // -------------------------------------------------------------
  const chickensSoldByBatch = useMemo(() => {
    const map = {};
    let totalSoldOverall = 0;
    let totalHensOverall = 0;
    let totalRoostersOverall = 0;
    let totalMeatKgOverall = 0;

    sales.forEach((s) => {
      const bNo = (s.batch?.batch_no ?? s.batch ?? 'Unassigned').toString();
      const hens = Number(s.no_of_hens) || 0;
      const roosters = Number(s.no_of_roosters) || 0;
      const birds = hens + roosters;
      const amt = Number(s.amount) || 0;
      const kg = Number(s.kg) || 0;

      totalSoldOverall += birds;
      totalHensOverall += hens;
      totalRoostersOverall += roosters;
      totalMeatKgOverall += kg;

      if (!map[bNo]) {
        map[bNo] = {
          batchNo: bNo,
          birdsSold: 0,
          hens: 0,
          roosters: 0,
          revenue: 0,
          kg: 0,
          count: 0
        };
      }
      map[bNo].birdsSold += birds;
      map[bNo].hens += hens;
      map[bNo].roosters += roosters;
      map[bNo].revenue += amt;
      map[bNo].kg += kg;
      map[bNo].count += 1;
    });

    const list = Object.values(map).sort((a, b) => {
      const numA = Number(a.batchNo);
      const numB = Number(b.batchNo);
      if (!isNaN(numA) && !isNaN(numB)) return numB - numA;
      return a.batchNo.localeCompare(b.batchNo);
    });

    return {
      totalSoldOverall,
      totalHensOverall,
      totalRoostersOverall,
      totalMeatKgOverall,
      byBatch: list
    };
  }, [sales]);

  // -------------------------------------------------------------
  // MANDATORY TOP KPI BOX 3: No of Birds in Shelter (Live Inventory)
  // -------------------------------------------------------------
  const shelterInventory = useMemo(() => {
    let totalPlacedAll = 0;
    let totalDeathsAll = 0;
    let totalSoldAll = 0;

    const batchMap = {};

    batches.forEach((b) => {
      const bNo = b.batch_no?.toString();
      const placed = Number(b.no_of_chicks) || 0;
      totalPlacedAll += placed;

      batchMap[bNo] = {
        batch: b,
        batchNo: bNo,
        breed: b.breed || 'Commercial Flock',
        startDate: b.date,
        placed,
        deaths: 0,
        sold: 0,
        inShelter: placed,
        status: b.status || 'active'
      };
    });

    mortalityLogs.forEach((m) => {
      const bNo = (m.batch?.batch_no ?? m.batch)?.toString();
      const deaths = Number(m.no_of_deaths) || 0;
      totalDeathsAll += deaths;
      if (batchMap[bNo]) {
        batchMap[bNo].deaths += deaths;
      }
    });

    sales.forEach((s) => {
      const bNo = (s.batch?.batch_no ?? s.batch)?.toString();
      const birds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
      totalSoldAll += birds;
      if (batchMap[bNo]) {
        batchMap[bNo].sold += birds;
      }
    });

    let totalLiveInShelter = 0;
    const batchList = [];

    Object.values(batchMap).forEach((item) => {
      item.inShelter = Math.max(0, item.placed - item.deaths - item.sold);
      totalLiveInShelter += item.inShelter;
      batchList.push(item);
    });

    batchList.sort((a, b) => Number(b.batchNo) - Number(a.batchNo));

    return {
      totalPlacedAll,
      totalDeathsAll,
      totalSoldAll,
      totalLiveInShelter,
      batches: batchList
    };
  }, [batches, mortalityLogs, sales]);

  // -------------------------------------------------------------
  // Filtered & Sorted Sales Dataset
  // -------------------------------------------------------------
  const filteredSales = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const query = (localSearch || searchQuery).trim().toLowerCase();

    return sales.filter((s) => {
      const bNo = (s.batch?.batch_no ?? s.batch)?.toString();
      const custObj = resolveCustomer(s);
      const custId = (custObj.customer_id ?? custObj.id ?? s.customer)?.toString();

      // Batch filter
      if (selectedBatchFilter !== 'ALL' && bNo !== selectedBatchFilter.toString()) {
        return false;
      }

      // Customer filter
      if (customerFilter !== 'ALL' && custId !== customerFilter.toString()) {
        return false;
      }

      // Purpose filter
      if (purposeFilter !== 'ALL') {
        const type = s.sale_type || 'meat';
        if (type !== purposeFilter) return false;
      }

      // Payment filter
      if (paymentFilter !== 'ALL') {
        const method = s.payment_method || 'cash';
        if (method !== paymentFilter) return false;
      }

      // Date Presets
      if (s.date && datePreset !== 'ALL') {
        const saleDate = new Date(s.date);
        if (datePreset === '7D' && saleDate < sevenDaysAgo) return false;
        if (datePreset === '30D' && saleDate < thirtyDaysAgo) return false;
        if (datePreset === 'THIS_MONTH' && saleDate < startOfMonth) return false;
      }

      // Text query
      if (query) {
        const name = (custObj.customer_name || '').toLowerCase();
        const contact = custObj.contact_number || '';
        const invId = `inv-${s.id}`.toLowerCase();
        const bText = `batch ${bNo}`.toLowerCase();
        const dateText = s.date || '';

        const matched =
          name.includes(query) ||
          contact.includes(query) ||
          invId.includes(query) ||
          bText.includes(query) ||
          bNo?.includes(query) ||
          dateText.includes(query);

        if (!matched) return false;
      }

      return true;
    });
  }, [
    sales,
    selectedBatchFilter,
    customerFilter,
    purposeFilter,
    paymentFilter,
    datePreset,
    localSearch,
    searchQuery,
    sevenDaysAgo
  ]);

  const sortedSales = useMemo(() => {
    const list = [...filteredSales];
    list.sort((a, b) => {
      const aAmt = Number(a.amount) || 0;
      const bAmt = Number(b.amount) || 0;
      const aKg = Number(a.kg) || 0;
      const bKg = Number(b.kg) || 0;

      if (sortBy === 'DATE_DESC') return new Date(b.date || 0) - new Date(a.date || 0);
      if (sortBy === 'DATE_ASC') return new Date(a.date || 0) - new Date(b.date || 0);
      if (sortBy === 'AMOUNT_DESC') return bAmt - aAmt;
      if (sortBy === 'KG_DESC') return bKg - aKg;
      return 0;
    });
    return list;
  }, [filteredSales, sortBy]);

  // Aggregate Metrics for Current Filter Selection
  const activeSelectionMetrics = useMemo(() => {
    let rev = 0;
    let birds = 0;
    let hens = 0;
    let roosters = 0;
    let kg = 0;
    let cash = 0;
    let gpay = 0;

    let meatRev = 0;
    let meatKg = 0;
    let meatBirds = 0;
    let breedingRev = 0;
    let breedingBirds = 0;

    filteredSales.forEach((s) => {
      const amt = Number(s.amount) || 0;
      const h = Number(s.no_of_hens) || 0;
      const r = Number(s.no_of_roosters) || 0;
      const b = h + r;
      const k = Number(s.kg) || 0;

      rev += amt;
      birds += b;
      hens += h;
      roosters += r;
      kg += k;

      if (s.payment_method === 'gpay') gpay += amt;
      else cash += amt;

      if (s.sale_type === 'breeding') {
        breedingRev += amt;
        breedingBirds += b;
      } else {
        meatRev += amt;
        meatKg += k;
        meatBirds += b;
      }
    });

    const avgMeatRate = meatKg > 0 ? meatRev / meatKg : 0;
    const avgBreedingRate = breedingBirds > 0 ? breedingRev / breedingBirds : 0;
    const avgWeight = birds > 0 ? kg / birds : 0;

    return {
      rev,
      birds,
      hens,
      roosters,
      kg,
      cash,
      gpay,
      meatRev,
      meatKg,
      meatBirds,
      breedingRev,
      breedingBirds,
      avgMeatRate,
      avgBreedingRate,
      avgWeight,
      count: filteredSales.length
    };
  }, [filteredSales]);

  // Stepper navigation for batches
  const handleStepPrev = () => {
    if (sortedBatches.length === 0) return;
    if (selectedBatchFilter === 'ALL') {
      setSelectedBatchFilter(sortedBatches[sortedBatches.length - 1].batch_no);
      return;
    }
    const idx = sortedBatches.findIndex(
      (b) => Number(b.batch_no) === Number(selectedBatchFilter)
    );
    if (idx !== -1 && idx < sortedBatches.length - 1) {
      setSelectedBatchFilter(sortedBatches[idx + 1].batch_no);
    }
  };

  const handleStepNext = () => {
    if (sortedBatches.length === 0) return;
    if (selectedBatchFilter === 'ALL') {
      setSelectedBatchFilter(sortedBatches[0].batch_no);
      return;
    }
    const idx = sortedBatches.findIndex(
      (b) => Number(b.batch_no) === Number(selectedBatchFilter)
    );
    if (idx !== -1 && idx > 0) {
      setSelectedBatchFilter(sortedBatches[idx - 1].batch_no);
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    const dataToExport = sortedSales.map((s) => {
      const custObj = resolveCustomer(s);
      const birds = Number(s.no_of_hens) + Number(s.no_of_roosters);
      const kg = Number(s.kg) || 0;
      const amt = Number(s.amount) || 0;
      const isBreeding = s.sale_type === 'breeding';

      return {
        'Invoice ID': `INV-${s.id.toString().padStart(4, '0')}`,
        Date: s.date,
        'Batch No': s.batch?.batch_no ?? s.batch,
        'Customer Name': custObj.customer_name || 'Walk-in Cash Buyer',
        'Contact Number': custObj.contact_number || 'N/A',
        Category: isBreeding ? 'Breeding Stock' : 'Meat Purpose',
        'Payment Mode': s.payment_method === 'gpay' ? 'GPay / UPI' : 'Cash',
        Hens: s.no_of_hens,
        Roosters: s.no_of_roosters,
        'Total Birds': birds,
        'Biomass (Kg)': kg > 0 ? kg.toFixed(2) : 'N/A',
        'Total Amount (INR)': amt.toFixed(2)
      };
    });
    exportToCSV(`CoopOS_Sales_${selectedBatchFilter}`, dataToExport);
  };

  // WhatsApp bill share
  const handleShareWhatsApp = (s) => {
    const custObj = resolveCustomer(s);
    const phone = (custObj.contact_number || '').replace(/[^0-9]/g, '');
    const birds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
    const msg = `🧾 *CoopOS Farm Invoice #INV-${s.id.toString().padStart(4, '0')}*
📅 Date: ${formatDate(s.date)}
👤 Customer: ${custObj.customer_name}
🐔 Birds: ${birds} (${s.no_of_hens || 0} Hens, ${s.no_of_roosters || 0} Roosters)
⚖️ Weight: ${s.kg ? s.kg + ' kg' : 'N/A'}
💰 *Total Realization: ₹${Number(s.amount || 0).toLocaleString('en-IN')}*
💳 Payment: ${s.payment_method === 'gpay' ? 'UPI / GPay' : 'Cash'}
Thank you for your business! 🌿`;

    const url = phone
      ? `https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  // -------------------------------------------------------------
  // ANALYTICS & VISUALS DATA ENGINES
  // -------------------------------------------------------------

  // 1. Sales Bar with Operational Expense Line Overlay (Monthly / Chronological)
  const salesExpenseTimeline = useMemo(() => {
    const timelineMap = {};

    // Group sales by month or week
    sales.forEach((s) => {
      if (!s.date) return;
      const key = s.date.slice(0, 7); // 'YYYY-MM'
      if (!timelineMap[key]) {
        timelineMap[key] = { period: key, salesAmount: 0, expenseAmount: 0, birdsSold: 0 };
      }
      timelineMap[key].salesAmount += Number(s.amount) || 0;
      timelineMap[key].birdsSold += (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
    });

    // Group operational expenses by month
    expenses.forEach((e) => {
      if (!e.date) return;
      const key = e.date.slice(0, 7);
      if (!timelineMap[key]) {
        timelineMap[key] = { period: key, salesAmount: 0, expenseAmount: 0, birdsSold: 0 };
      }
      timelineMap[key].expenseAmount += Number(e.amount) || 0;
    });

    const list = Object.values(timelineMap).sort((a, b) => a.period.localeCompare(b.period));

    return list.map((item) => {
      const [yr, mo] = item.period.split('-');
      const d = new Date(Number(yr), Number(mo) - 1, 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      return {
        ...item,
        label,
        netSpread: item.salesAmount - item.expenseAmount
      };
    });
  }, [sales, expenses]);

  // 2. Batch-wise Sales vs Total Batch Expense Comparison
  const batchComparisonData = useMemo(() => {
    return sortedBatches.map((b) => {
      const bNo = b.batch_no?.toString();
      const chickCost = Number(b.buying_price) || 0;

      // Batch specific expenses
      const batchExp = expenses
        .filter((e) => (e.batch?.batch_no ?? e.batch)?.toString() === bNo)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      const totalBatchCost = chickCost + batchExp;

      // Batch specific sales
      const batchSales = sales
        .filter((s) => (s.batch?.batch_no ?? s.batch)?.toString() === bNo)
        .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

      const netProfit = batchSales - totalBatchCost;
      const roi = totalBatchCost > 0 ? (netProfit / totalBatchCost) * 100 : 0;

      return {
        batchNo: `Batch #${bNo}`,
        rawBatchNo: bNo,
        sales: batchSales,
        expense: totalBatchCost,
        chickCost,
        feedExp: batchExp,
        netProfit,
        roi
      };
    });
  }, [sortedBatches, expenses, sales]);

  // 3. Category-wise Sales Distribution
  const categoryDistribution = useMemo(() => {
    const map = {};
    const COLORS = ['#38bdf8', '#f59e0b', '#f43f5e', '#10b981', '#a855f7', '#ec4899'];

    sales.forEach((s) => {
      const cust = resolveCustomer(s);
      const catKey = cust.category || 'walkin';
      const amt = Number(s.amount) || 0;
      const birds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
      const kg = Number(s.kg) || 0;

      if (!map[catKey]) {
        const meta = getCategoryMeta(catKey);
        map[catKey] = {
          key: catKey,
          name: meta.label,
          icon: meta.icon,
          revenue: 0,
          birds: 0,
          kg: 0,
          orders: 0
        };
      }
      map[catKey].revenue += amt;
      map[catKey].birds += birds;
      map[catKey].kg += kg;
      map[catKey].orders += 1;
    });

    const totalSalesRev = sales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0) || 1;

    const list = Object.values(map)
      .map((item, idx) => ({
        ...item,
        color: COLORS[idx % COLORS.length],
        sharePct: (item.revenue / totalSalesRev) * 100,
        avgRatePerKg: item.kg > 0 ? item.revenue / item.kg : 0
      }))
      .sort((a, b) => b.revenue - a.revenue);

    return list;
  }, [sales, customers]);

  // 4. Person-wise Top Buyers Leaderboard
  const topBuyersLeaderboard = useMemo(() => {
    const map = {};

    sales.forEach((s) => {
      const cust = resolveCustomer(s);
      const cid = cust.customer_id ?? cust.id ?? cust.customer_name ?? 'walkin';
      const name = cust.customer_name || 'Walk-in Cash Buyer';
      const phone = cust.contact_number || '';
      const cat = cust.category || 'walkin';

      if (!map[cid]) {
        map[cid] = {
          id: cid,
          name,
          phone,
          category: cat,
          spend: 0,
          birds: 0,
          kg: 0,
          orders: 0,
          lastDate: s.date
        };
      }
      map[cid].spend += Number(s.amount) || 0;
      map[cid].birds += (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
      map[cid].kg += Number(s.kg) || 0;
      map[cid].orders += 1;
      if (s.date && new Date(s.date) > new Date(map[cid].lastDate || 0)) {
        map[cid].lastDate = s.date;
      }
    });

    const list = Object.values(map)
      .map((b) => ({
        ...b,
        avgRatePerKg: b.kg > 0 ? b.spend / b.kg : 0,
        avgSpendPerOrder: b.orders > 0 ? b.spend / b.orders : 0
      }))
      .sort((a, b) => b.spend - a.spend);

    return list;
  }, [sales, customers]);

  // Selected Batch Context Details
  const selectedBatchObj = useMemo(() => {
    if (selectedBatchFilter === 'ALL') return null;
    return shelterInventory.batches.find(
      (b) => b.batchNo === selectedBatchFilter.toString()
    );
  }, [selectedBatchFilter, shelterInventory]);

  return (
    <div className="space-y-6 pb-12">
      {/* ============================================================ */}
      {/* 1. TOP EXECUTIVE COMMAND BAR & VIEW TOGGLE SWITCH */}
      {/* ============================================================ */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Title & Badge */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-semibold text-white tracking-tight">
                Commercial Sales &amp; Dispatch Register
              </h1>
              <span className="badge-emerald font-mono text-[10px]">
                Live Weighbridge Desk
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Farm-gate off-take records, customer commercial ledger &amp; unit realizations
            </p>
          </div>
        </div>

        {/* View Switcher Toggle & Record Action */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Switcher */}
          <div className="flex items-center bg-[#0c0f17] p-1 rounded-xl border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setActiveView('ledger')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeView === 'ledger'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Operations Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('analytics')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeView === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Intelligence &amp; Charts</span>
            </button>
          </div>

          {/* Export CSV */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 bg-[#151926] hover:bg-white/[0.06] text-slate-300 hover:text-white text-xs font-medium px-3.5 py-2 rounded-xl border border-white/[0.08] transition cursor-pointer"
            title="Export filtered records to CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          {/* Record Sale Primary Button */}
          <button
            type="button"
            onClick={() => openModal && openModal('sale')}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium px-4 py-2 rounded-xl shadow-sm shadow-emerald-950/40 transition cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>+ Record Sale</span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. THE THREE MANDATORY TOP KPI BOXES */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* BOX 1: Last 7 Days Sales Amount */}
        <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 relative overflow-hidden transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-emerald-400 block">
                Trailing 7-Day Performance
              </span>
              <h3 className="text-sm font-medium text-slate-300 mt-0.5">
                Last 7 Days Sales
              </h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-emerald-400 font-mono tracking-tight">
              {formatCurrency(last7DaysStats.totalAmount)}
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <span>{formatNumber(last7DaysStats.totalBirds)} birds dispatched</span>
              <span>•</span>
              <span>{last7DaysStats.count} sales logged</span>
            </p>
          </div>

          {/* Sub-breakdown: Daily average & payment split */}
          <div className="mt-4 pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#0c0f17] p-2.5 rounded-xl border border-white/[0.06]">
              <span className="text-[10px] uppercase font-medium text-slate-400 block">Daily Average</span>
              <span className="text-xs font-mono font-semibold text-slate-200">
                {formatCurrency(last7DaysStats.dailyAvg)}/day
              </span>
            </div>
            <div className="bg-[#0c0f17] p-2.5 rounded-xl border border-white/[0.06]">
              <span className="text-[10px] uppercase font-medium text-slate-400 block">UPI Volume</span>
              <span className="text-xs font-mono font-semibold text-slate-200">
                {formatCurrency(last7DaysStats.gpayAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* BOX 2: No of Chickens Sold in Which Batch */}
        <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 relative overflow-hidden transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-amber-400 block">
                Dispatches &amp; Attribution
              </span>
              <h3 className="text-sm font-medium text-slate-300 mt-0.5">
                Chickens Sold (Batch Attribution)
              </h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-amber-300 font-mono tracking-tight">
              {formatNumber(chickensSoldByBatch.totalSoldOverall)} <span className="text-sm font-normal text-slate-400">Birds</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {formatNumber(chickensSoldByBatch.totalHensOverall)} Hens • {formatNumber(chickensSoldByBatch.totalRoostersOverall)} Roosters
              {chickensSoldByBatch.totalMeatKgOverall > 0 && ` (${chickensSoldByBatch.totalMeatKgOverall.toFixed(1)} kg)`}
            </p>
          </div>

          {/* Attribution chips showing which batch they came from */}
          <div className="mt-3 pt-3 border-t border-white/[0.06]">
            <span className="text-[10px] uppercase font-medium text-slate-400 block mb-1.5">
              Sold Per Batch:
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto pr-1">
              {chickensSoldByBatch.byBatch.length > 0 ? (
                chickensSoldByBatch.byBatch.map((item) => (
                  <button
                    key={item.batchNo}
                    type="button"
                    onClick={() => setSelectedBatchFilter(item.batchNo)}
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-mono transition cursor-pointer border ${
                      selectedBatchFilter === item.batchNo
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-semibold'
                        : 'bg-[#0c0f17] text-slate-300 border-white/[0.08] hover:border-white/[0.15]'
                    }`}
                  >
                    <span>#{item.batchNo}:</span>
                    <span className="font-semibold">{formatNumber(item.birdsSold)} b</span>
                  </button>
                ))
              ) : (
                <span className="text-xs text-slate-500 italic">No batch sales logged</span>
              )}
            </div>
          </div>
        </div>

        {/* BOX 3: No of Birds in Shelter */}
        <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 relative overflow-hidden transition">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider text-sky-400 block">
                Live Shed Inventory
              </span>
              <h3 className="text-sm font-medium text-slate-300 mt-0.5">
                Live Birds in Shelter Now
              </h3>
            </div>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
              <Home className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-bold text-sky-400 font-mono tracking-tight">
              {formatNumber(shelterInventory.totalLiveInShelter)} <span className="text-sm font-normal text-slate-400">Live Birds</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              From {formatNumber(shelterInventory.totalPlacedAll)} placed ({formatNumber(shelterInventory.totalDeathsAll)} losses logged)
            </p>
          </div>

          {/* Active batches live status */}
          <div className="mt-3 pt-3 border-t border-white/[0.06]">
            <span className="text-[10px] uppercase font-medium text-slate-400 block mb-1.5">
              Live in Shelter by Batch:
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto pr-1">
              {shelterInventory.batches.map((b) => (
                <button
                  key={b.batchNo}
                  type="button"
                  onClick={() => setSelectedBatchFilter(b.batchNo)}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-mono transition cursor-pointer border ${
                    selectedBatchFilter === b.batchNo
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-semibold'
                      : 'bg-[#0c0f17] text-slate-300 border-white/[0.08] hover:border-white/[0.15]'
                  }`}
                >
                  <span>#{b.batchNo}:</span>
                  <span className="font-semibold">{formatNumber(b.inShelter)} alive</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 3. BATCH EXPLORER RAIL & QUICK SELECTION BAR */}
      {/* ============================================================ */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Batch Focus Selector:
            </span>
          </div>

          {/* Stepper buttons (< and >) */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleStepPrev}
              title="Previous batch"
              className="p-1.5 rounded-lg bg-[#151926] hover:bg-white/[0.06] text-slate-300 hover:text-white border border-white/[0.08] transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs text-slate-400 px-1 font-mono">
              {selectedBatchFilter === 'ALL' ? 'All Batches' : `Batch #${selectedBatchFilter}`}
            </span>
            <button
              type="button"
              onClick={handleStepNext}
              title="Next batch"
              className="p-1.5 rounded-lg bg-[#151926] hover:bg-white/[0.06] text-slate-300 hover:text-white border border-white/[0.08] transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Batch Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <button
            type="button"
            onClick={() => setSelectedBatchFilter('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer border ${
              selectedBatchFilter === 'ALL'
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-[#151926] text-slate-300 border-white/[0.08] hover:bg-white/[0.04]'
            }`}
          >
            All Batches
          </button>

          {sortedBatches.map((b) => {
            const isSelected = selectedBatchFilter.toString() === b.batch_no.toString();
            const shelterInfo = shelterInventory.batches.find(
              (item) => item.batchNo === b.batch_no.toString()
            );
            const liveCount = shelterInfo ? shelterInfo.inShelter : 0;

            return (
              <button
                key={b.id || b.batch_no}
                type="button"
                onClick={() => setSelectedBatchFilter(b.batch_no)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium transition-all shrink-0 cursor-pointer border flex items-center gap-2 ${
                  isSelected
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-semibold'
                    : 'bg-[#151926] text-slate-300 border-white/[0.08] hover:bg-white/[0.04]'
                }`}
              >
                <span>Batch #{b.batch_no}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                    liveCount > 0
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-white/[0.04] text-slate-400'
                  }`}
                >
                  {liveCount > 0 ? `${liveCount} in shed` : 'Closed'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Batch Context Insight Card */}
        {selectedBatchObj && (
          <div className="bg-[#0c0f17] p-3 rounded-xl border border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="font-medium text-white">Batch #{selectedBatchObj.batchNo}:</span>
              <span className="text-slate-400">
                {selectedBatchObj.breed} • Started {formatDate(selectedBatchObj.startDate)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-slate-300">
              <span>Placed: <b className="text-white">{selectedBatchObj.placed}</b></span>
              <span>•</span>
              <span>Losses: <b className="text-rose-400">{selectedBatchObj.deaths}</b></span>
              <span>•</span>
              <span>Dispatched: <b className="text-amber-400">{selectedBatchObj.sold}</b></span>
              <span>•</span>
              <span>In Shed: <b className="text-sky-400">{selectedBatchObj.inShelter}</b></span>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 4. VIEW CONTENT: LEDGER OR VISUAL INTELLIGENCE */}
      {/* ============================================================ */}

      {activeView === 'ledger' ? (
        /* ============================================================ */
        /* VIEW 1: SALES OPERATIONS LEDGER & FILTER SUITE               */
        /* ============================================================ */
        <div className="space-y-4">
          {/* Filter & Search Toolbar */}
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-3.5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search buyer, invoice #, phone, batch..."
                className="w-full bg-[#0c0f17] text-white text-xs pl-10 pr-8 py-2 rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 placeholder:text-slate-500 transition-colors"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Purpose Filter */}
              <select
                value={purposeFilter}
                onChange={(e) => setPurposeFilter(e.target.value)}
                className="bg-[#0c0f17] text-slate-300 text-xs px-3 py-2 rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500/50 cursor-pointer transition-colors"
              >
                <option value="ALL">All Purposes (Meat & Breed)</option>
                <option value="meat">Meat Purpose (₹/kg)</option>
                <option value="breeding">Breeding Stock (₹/bird)</option>
              </select>

              {/* Payment Filter */}
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="bg-[#0c0f17] text-slate-300 text-xs px-3 py-2 rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500/50 cursor-pointer transition-colors"
              >
                <option value="ALL">All Payment Channels</option>
                <option value="cash">Cash Settlement</option>
                <option value="gpay">UPI / GPay Direct</option>
              </select>

              {/* Date Presets */}
              <div className="flex items-center bg-[#0c0f17] p-0.5 rounded-xl border border-white/[0.08] text-xs">
                <button
                  type="button"
                  onClick={() => setDatePreset('ALL')}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-xs ${
                    datePreset === 'ALL'
                      ? 'bg-[#151926] text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset('7D')}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-xs ${
                    datePreset === '7D'
                      ? 'bg-[#151926] text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  7d
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset('30D')}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-xs ${
                    datePreset === '30D'
                      ? 'bg-[#151926] text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  30d
                </button>
                <button
                  type="button"
                  onClick={() => setDatePreset('THIS_MONTH')}
                  className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-xs ${
                    datePreset === 'THIS_MONTH'
                      ? 'bg-[#151926] text-white font-semibold shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Month
                </button>
              </div>

              {/* Sorting */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#0c0f17] text-slate-300 text-xs px-3 py-2 rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500/50 cursor-pointer transition-colors"
              >
                <option value="DATE_DESC">Date: Newest First</option>
                <option value="DATE_ASC">Date: Oldest First</option>
                <option value="AMOUNT_DESC">Amount: Highest First</option>
                <option value="KG_DESC">Biomass: Heaviest First</option>
              </select>
            </div>
          </div>

          {/* Master Dispatch Ledger Table */}
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#151926]/90 border-b border-white/[0.08] text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
                    <th className="py-3.5 px-4">Invoice / Date</th>
                    <th className="py-3.5 px-3">Batch</th>
                    <th className="py-3.5 px-4">Customer Account</th>
                    <th className="py-3.5 px-3">Purpose</th>
                    <th className="py-3.5 px-3">Pay Mode</th>
                    <th className="py-3.5 px-3 text-center">Birds (H / R)</th>
                    <th className="py-3.5 px-3 text-right">Biomass</th>
                    <th className="py-3.5 px-3 text-right">Unit Rate</th>
                    <th className="py-3.5 px-4 text-right">Realization</th>
                    <th className="py-3.5 px-3 text-right bg-emerald-500/5 text-emerald-400 font-bold">ROI</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono">
                  {sortedSales.length > 0 ? (
                    sortedSales.map((s) => {
                      const bNo = s.batch?.batch_no ?? s.batch;
                      const cust = resolveCustomer(s);
                      const catMeta = getCategoryMeta(cust.category);
                      const totalBirds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
                      const kgNum = Number(s.kg) || 0;
                      const isBreeding = s.sale_type === 'breeding';
                      const isGpay = s.payment_method === 'gpay';
                      const amt = Number(s.amount) || 0;

                      // Dynamic Cost Basis & ROI calculation
                      const costBasisObj = batchCostBasisMap[bNo] || { costPerBird: 0, costPerKg: 0 };
                      let invAmt = 0;
                      if (totalBirds > 0 && costBasisObj.costPerBird > 0) {
                        invAmt = totalBirds * costBasisObj.costPerBird;
                      } else if (kgNum > 0 && costBasisObj.costPerKg > 0) {
                        invAmt = kgNum * costBasisObj.costPerKg;
                      }
                      const roiVal = invAmt > 0 ? ((amt - invAmt) / invAmt) * 100 : (amt > 0 ? 100 : null);

                      return (
                        <tr
                          key={s.id}
                          className="hover:bg-white/[0.02] transition-colors group"
                        >
                          {/* Invoice / Date */}
                          <td className="py-3 px-4">
                            <span className="font-semibold text-white block tabular-nums">
                              #INV-{s.id.toString().padStart(4, '0')}
                            </span>
                            <span className="text-[11px] text-slate-400 font-sans">
                              {formatDate(s.date)}
                            </span>
                          </td>

                          {/* Batch Pill */}
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => setSelectedBatchFilter(bNo)}
                              title={`Focus on Batch #${bNo}`}
                              className="px-2 py-0.5 rounded-md font-semibold bg-[#151926] hover:bg-[#1f2538] text-slate-200 border border-white/[0.08] cursor-pointer text-[11px] transition-colors"
                            >
                              #{bNo}
                            </button>
                          </td>

                          {/* Customer */}
                          <td className="py-3 px-4 font-sans">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm">{catMeta.icon}</span>
                              <span className="font-semibold text-white text-xs truncate max-w-[140px]">
                                {cust.customer_name}
                              </span>
                            </div>
                            {cust.contact_number && (
                              <span className="text-[11px] text-slate-400 font-mono pl-5 block">
                                {cust.contact_number}
                              </span>
                            )}
                          </td>

                          {/* Purpose */}
                          <td className="py-3 px-3 font-sans">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                isBreeding
                                  ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                                  : 'bg-rose-500/10 text-rose-300 border-rose-500/25'
                              }`}
                            >
                              {isBreeding ? 'Breeding' : 'Meat'}
                            </span>
                          </td>

                          {/* Pay Mode */}
                          <td className="py-3 px-3 font-sans">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                isGpay
                                  ? 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                              }`}
                            >
                              {isGpay ? 'UPI' : 'Cash'}
                            </span>
                          </td>

                          {/* Birds (Hens / Roosters) */}
                          <td className="py-3 px-3 text-center tabular-nums">
                            <span className="font-semibold text-white block">
                              {formatNumber(totalBirds)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {s.no_of_hens || 0}H • {s.no_of_roosters || 0}R
                            </span>
                          </td>

                          {/* Biomass */}
                          <td className="py-3 px-3 text-right font-medium text-slate-200 tabular-nums">
                            {kgNum > 0 ? `${kgNum.toFixed(2)} kg` : '—'}
                          </td>

                          {/* Unit Rate */}
                          <td className="py-3 px-3 text-right tabular-nums">
                            {isBreeding ? (
                              <span className="text-amber-400 font-semibold">
                                {s.price_per_bird
                                  ? `${formatCurrency(s.price_per_bird)}/b`
                                  : totalBirds > 0
                                  ? `${formatCurrency(amt / totalBirds)}/b`
                                  : '—'}
                              </span>
                            ) : (
                              <span className="text-emerald-400 font-semibold">
                                {kgNum > 0 ? `${formatCurrency(amt / kgNum)}/kg` : '—'}
                              </span>
                            )}
                          </td>

                          {/* Realization Amount */}
                          <td className="py-3 px-4 text-right font-bold text-emerald-400 text-sm tabular-nums">
                            +{formatCurrency(amt)}
                          </td>

                          {/* ROI Column */}
                          <td className="py-3 px-3 text-right bg-emerald-500/[0.03]">
                            {roiVal !== null ? (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono border tabular-nums ${
                                  roiVal >= 100
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-xs'
                                    : roiVal >= 50
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                                    : roiVal >= 0
                                    ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                                    : 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                                }`}
                                title={`Investment Basis: ${formatCurrency(invAmt)} | Net Gain: ${formatCurrency(amt - invAmt)}`}
                              >
                                {roiVal >= 0 ? '+' : ''}{roiVal.toFixed(1)}%
                              </span>
                            ) : (
                              <span className="text-slate-500 text-[10px] font-mono">—</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {/* Print / View Invoice */}
                              <button
                                type="button"
                                onClick={() => onPrintInvoice && onPrintInvoice(s)}
                                title="Print / View Invoice"
                                className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>

                              {/* WhatsApp Share */}
                              <button
                                type="button"
                                onClick={() => handleShareWhatsApp(s)}
                                title="Share Bill on WhatsApp"
                                className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors cursor-pointer"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Sale */}
                              <button
                                type="button"
                                onClick={() => openModal && openModal('sale', s)}
                                title="Edit Record"
                                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Sale */}
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Delete Sale #INV-${s.id} (+${formatCurrency(s.amount)})?`
                                    )
                                  ) {
                                    onDeleteSale && onDeleteSale(s.id);
                                  }
                                }}
                                title="Delete Record"
                                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-500 font-sans">
                        <ShoppingCart className="w-8 h-8 mx-auto text-slate-600 mb-2 opacity-50" />
                        <p className="text-sm font-semibold text-slate-400">
                          No sales transactions match the current filters.
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Try resetting your search query or batch scope.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>

                {/* Table Footer Totals */}
                {sortedSales.length > 0 && (
                  <tfoot>
                    <tr className="bg-[#151926]/90 font-bold border-t border-white/[0.08] text-slate-200 font-mono">
                      <td colSpan={5} className="py-3.5 px-4 font-sans text-xs text-slate-400">
                        Active Filter Totals ({sortedSales.length} Invoices)
                      </td>
                      <td className="py-3.5 px-3 text-center text-white tabular-nums">
                        {formatNumber(activeSelectionMetrics.birds)} birds
                      </td>
                      <td className="py-3.5 px-3 text-right text-white tabular-nums">
                        {activeSelectionMetrics.kg.toFixed(2)} kg
                      </td>
                      <td className="py-3.5 px-3 text-right text-emerald-400 tabular-nums">
                        {activeSelectionMetrics.avgMeatRate > 0
                          ? `${formatCurrency(activeSelectionMetrics.avgMeatRate)}/kg`
                          : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right text-emerald-400 text-sm tabular-nums">
                        {formatCurrency(activeSelectionMetrics.rev)}
                      </td>
                      <td colSpan={2} className="py-3.5 px-4" />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* ============================================================ */
        /* VIEW 2: VISUAL INTELLIGENCE & ANALYTICS SUITE                */
        /* ============================================================ */
        <div className="space-y-6">
          {/* Top Analytics Banner */}
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-bold text-white">
                  Sales & Financial Intelligence Analytics
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Multi-dimensional insights: Revenue timelines, Expense line overlay, Batch profitability & Customer CRM concentration
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-[#151926] border border-white/[0.08] text-emerald-400 font-semibold tabular-nums">
                Lifetime Realization: {formatCurrency(activeSelectionMetrics.rev)}
              </span>
            </div>
          </div>

          {/* ROW 1: Sales Bar Graph with Expense Line Overlay (ComposedChart) */}
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Sales Revenue vs Operating Expense Timeline</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Monthly revenue bars overlaid with operational farm expenses line to track margin spreads
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                  Revenue (Bar)
                </span>
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="w-2.5 h-1 bg-rose-500 inline-block" />
                  Expenses (Line)
                </span>
              </div>
            </div>

            <div className="h-72 w-full pt-4">
              {salesExpenseTimeline.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={salesExpenseTimeline} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-[#0c0f17] text-white text-xs p-3 rounded-xl shadow-2xl border border-white/[0.12] space-y-1.5 font-mono">
                              <div className="font-semibold text-slate-200 border-b border-white/[0.08] pb-1">
                                {d.label} Performance
                              </div>
                              <div className="flex justify-between gap-4 text-emerald-400 tabular-nums">
                                <span>Sales Revenue:</span>
                                <span>{formatCurrency(d.salesAmount)}</span>
                              </div>
                              <div className="flex justify-between gap-4 text-rose-400 tabular-nums">
                                <span>Farm Expenses:</span>
                                <span>{formatCurrency(d.expenseAmount)}</span>
                              </div>
                              <div className="flex justify-between gap-4 text-sky-400 pt-1 border-t border-white/[0.08] tabular-nums">
                                <span>Net Spread:</span>
                                <span className={d.netSpread >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                  {formatCurrency(d.netSpread)}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-sans">
                                Dispatched: {d.birdsSold} birds
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="salesAmount"
                      name="Sales Revenue"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    />
                    <Line
                      type="monotone"
                      dataKey="expenseAmount"
                      name="Operating Expenses"
                      stroke="#f43f5e"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#f43f5e', stroke: '#10141f', strokeWidth: 2 }}
                      activeDot={{ r: 6 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                  Insufficient chronological data to plot timeline.
                </div>
              )}
            </div>
          </div>

          {/* ROW 2: Batch-wise Sales vs Expense Grouped Comparison */}
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  <span>Batch-wise Sales vs Expenses Comparison</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Side-by-side grouped comparison of Total Realized Revenue vs Total Direct Batch Costs (Chicks + Feed + Meds)
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
                  Revenue
                </span>
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
                  Total Costs
                </span>
              </div>
            </div>

            <div className="h-72 w-full pt-4">
              {batchComparisonData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchComparisonData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff0a" vertical={false} />
                    <XAxis
                      dataKey="batchNo"
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="bg-[#0c0f17] text-white text-xs p-3 rounded-xl shadow-2xl border border-white/[0.12] space-y-1.5 font-mono">
                              <div className="font-semibold text-slate-200 border-b border-white/[0.08] pb-1">
                                {d.batchNo} Economics
                              </div>
                              <div className="flex justify-between gap-4 text-emerald-400 tabular-nums">
                                <span>Realized Revenue:</span>
                                <span>{formatCurrency(d.sales)}</span>
                              </div>
                              <div className="flex justify-between gap-4 text-rose-400 tabular-nums">
                                <span>Total Direct Cost:</span>
                                <span>{formatCurrency(d.expense)}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 pl-2">
                                • Chick Cost: {formatCurrency(d.chickCost)}
                                <br />• Feed & Other: {formatCurrency(d.feedExp)}
                              </div>
                              <div className="flex justify-between gap-4 pt-1 border-t border-white/[0.08] tabular-nums">
                                <span>Net Batch Gain:</span>
                                <span className={d.netProfit >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                                  {formatCurrency(d.netProfit)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4 text-amber-300 tabular-nums">
                                <span>Return on Cost:</span>
                                <span>{d.roi.toFixed(1)}%</span>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar
                      dataKey="sales"
                      name="Revenue"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={36}
                    />
                    <Bar
                      dataKey="expense"
                      name="Total Direct Costs"
                      fill="#f43f5e"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                  No batch financial comparison data available.
                </div>
              )}
            </div>

            {/* Batch Cards Grid below the chart */}
            <div className="mt-4 pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {batchComparisonData.map((b) => (
                <div
                  key={b.batchNo}
                  className="bg-[#151926] p-3 rounded-xl border border-white/[0.08] space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white text-xs">{b.batchNo}</span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        b.netProfit >= 0
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                      }`}
                    >
                      {b.roi.toFixed(1)}% ROI
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                    <span>Revenue:</span>
                    <span className="text-emerald-400 font-semibold">{formatCurrency(b.sales)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                    <span>Costs:</span>
                    <span className="text-rose-400">{formatCurrency(b.expense)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-300 font-mono pt-1 border-t border-white/[0.08] tabular-nums">
                    <span>Margin:</span>
                    <span className={b.netProfit >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {formatCurrency(b.netProfit)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ROW 3: Customer Category Distribution & Channel Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Donut Chart: Category-wise Revenue Split */}
            <div className="lg:col-span-5 bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-sky-400" />
                  <span>Customer Category Revenue Share</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Revenue concentration by off-take channel (Hotels, Retail Stalls, Wholesale, Walk-ins)
                </p>
              </div>

              <div className="h-56 w-full my-3">
                {categoryDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryDistribution}
                        dataKey="revenue"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={4}
                      >
                        {categoryDistribution.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} stroke="#10141f" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const d = payload[0].payload;
                            return (
                              <div className="bg-[#0c0f17] text-white text-xs p-2.5 rounded-xl border border-white/[0.12] font-mono space-y-1">
                                <div className="font-semibold flex items-center gap-1.5">
                                  <span>{d.icon}</span>
                                  <span>{d.name}</span>
                                </div>
                                <div className="text-emerald-400 font-bold tabular-nums">
                                  {formatCurrency(d.revenue)} ({d.sharePct.toFixed(1)}%)
                                </div>
                                <div className="text-slate-400 text-[10px] tabular-nums">
                                  {d.birds} birds • {d.kg.toFixed(1)} kg
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                    No customer categorical data.
                  </div>
                )}
              </div>

              {/* Legend List */}
              <div className="space-y-2 pt-2 border-t border-white/[0.08]">
                {categoryDistribution.map((cat) => (
                  <div key={cat.key} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-slate-300 font-medium">
                        {cat.icon} {cat.name}
                      </span>
                    </div>
                    <div className="font-mono text-slate-300 tabular-nums">
                      <span className="text-white font-semibold">{formatCurrency(cat.revenue)}</span>
                      <span className="text-slate-500 text-[10px] ml-1.5">
                        ({cat.sharePct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Performance Matrix Cards */}
            <div className="lg:col-span-7 bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-xl space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-400" />
                  <span>Category Off-Take & Pricing Realization Matrix</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detailed off-take metrics, average price realization per kg, and bird liquidation per channel
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {categoryDistribution.map((cat) => (
                  <div
                    key={cat.key}
                    className="bg-[#151926] p-3.5 rounded-xl border border-white/[0.08] hover:border-white/[0.16] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{cat.icon}</span>
                        <span className="font-semibold text-white text-xs">{cat.name}</span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                        {cat.orders} Orders
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between text-slate-400 tabular-nums">
                        <span>Total Realized:</span>
                        <span className="text-emerald-400 font-bold">{formatCurrency(cat.revenue)}</span>
                      </div>
                      <div className="flex justify-between text-slate-400 tabular-nums">
                        <span>Birds Lifted:</span>
                        <span className="text-white">{formatNumber(cat.birds)} birds</span>
                      </div>
                      <div className="flex justify-between text-slate-400 tabular-nums">
                        <span>Biomass Lifted:</span>
                        <span className="text-white">{cat.kg.toFixed(1)} kg</span>
                      </div>
                      <div className="flex justify-between text-slate-300 pt-1 border-t border-white/[0.08] tabular-nums">
                        <span>Avg Price Realized:</span>
                        <span className="text-amber-300 font-semibold">
                          {cat.avgRatePerKg > 0 ? `${formatCurrency(cat.avgRatePerKg)}/kg` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ROW 4: Person-wise / Top Buyers CRM Intelligence */}
          <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-400" />
                  <span>Person-Wise Buyer Concentration (CRM Leaderboard)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ranked commercial accounts by cumulative spend, bird off-take volume, and average price paid
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {topBuyersLeaderboard.length} Tracked Accounts
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#151926]/90 border-b border-white/[0.08] text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
                    <th className="py-3 px-3">Rank</th>
                    <th className="py-3 px-4">Customer Name & Contact</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3 text-center">Orders</th>
                    <th className="py-3 px-3 text-center">Birds Lifted</th>
                    <th className="py-3 px-3 text-right">Biomass (kg)</th>
                    <th className="py-3 px-3 text-right">Avg Rate</th>
                    <th className="py-3 px-4 text-right">Total Spend</th>
                    <th className="py-3 px-3 text-right">Last Purchase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono">
                  {topBuyersLeaderboard.slice(0, 10).map((b, idx) => {
                    const catMeta = getCategoryMeta(b.category);
                    return (
                      <tr key={b.id || idx} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                              idx === 0
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs'
                                : idx === 1
                                ? 'bg-slate-300/20 text-slate-200 border border-slate-400/30'
                                : idx === 2
                                ? 'bg-amber-700/20 text-amber-300 border border-amber-600/30'
                                : 'bg-white/[0.06] text-slate-400 border border-white/[0.08]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-sans">
                          <span className="font-semibold text-white block">{b.name}</span>
                          {b.phone && <span className="text-[11px] text-slate-400 font-mono">{b.phone}</span>}
                        </td>
                        <td className="py-2.5 px-3 font-sans">
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
                            <span>{catMeta.icon}</span>
                            <span>{catMeta.label}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-300 tabular-nums">
                          {b.orders}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-white tabular-nums">
                          {formatNumber(b.birds)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-300 tabular-nums">
                          {b.kg > 0 ? `${b.kg.toFixed(1)} kg` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right text-amber-300 tabular-nums">
                          {b.avgRatePerKg > 0 ? `${formatCurrency(b.avgRatePerKg)}/kg` : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-400 tabular-nums">
                          {formatCurrency(b.spend)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[11px] text-slate-400 font-sans">
                          {formatDate(b.lastDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
