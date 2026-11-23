import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Receipt,
  ShoppingCart,
  Layers,
  Plus,
  RefreshCw,
  Calendar,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Camera,
  X,
  Search,
  Monitor,
  ArrowRight,
  ShieldAlert,
  Coins,
  DollarSign,
  ChevronRight,
  ExternalLink,
  Sliders,
  Check,
  UserPlus
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate, EXPENSE_CATEGORIES, INFRA_CATEGORIES } from '../utils';
import {
  getApiBase,
  setApiBase,
  getCloudKey,
  setCloudKey,
  testCloudConnection,
  createCustomer
} from '../api';

export default function MobileAppView({
  batches = [],
  batchMetrics = {},
  sales = [],
  expenses = [],
  infraExpenses = [],
  customers = [],
  mortalityLogs = [],
  summaryMetrics = {},
  loading = false,
  onRefresh,
  onSaveSale,
  onSaveExpense,
  onOpenInvoice,
  onSwitchToDesktop,
  lang = 'en',
  setLang,
  onLogout
}) {
  // Navigation tabs: 'batches' | 'sales' | 'expenses' | 'entry' | 'settings'
  const [activeTab, setActiveTab] = useState('batches');

  // Filter by batch
  const [selectedBatch, setSelectedBatch] = useState('ALL');

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Entry Form state
  const [entryType, setEntryType] = useState('sale'); // 'sale' | 'expense'
  const [entrySubmitting, setEntrySubmitting] = useState(false);
  const [entrySuccessToast, setEntrySuccessToast] = useState('');

  // Sale Entry fields
  const [saleBatchNo, setSaleBatchNo] = useState(batches[0]?.batch_no || '');
  const [saleCustomerId, setSaleCustomerId] = useState('');
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [saleType, setSaleType] = useState('meat'); // 'meat' | 'breeding'
  const [salePayment, setSalePayment] = useState('cash'); // 'cash' | 'gpay'
  const [saleHens, setSaleHens] = useState('');
  const [saleRoosters, setSaleRoosters] = useState('');
  const [saleKg, setSaleKg] = useState('');
  const [saleRate, setSaleRate] = useState('');

  // Quick Customer Create inline modal/toggle
  const [showQuickCust, setShowQuickCust] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustCategory, setNewCustCategory] = useState('individual');
  const [quickCustLoading, setQuickCustLoading] = useState(false);

  // Expense Entry fields
  const [expScope, setExpScope] = useState('flock'); // 'flock' | 'infra'
  const [expBatchNo, setExpBatchNo] = useState(batches[0]?.batch_no || '');
  const [expType, setExpType] = useState('Starter Feed');
  const [expCustomType, setExpCustomType] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expAmount, setExpAmount] = useState('');
  const [expNotes, setExpNotes] = useState('');
  const [expBillFile, setExpBillFile] = useState(null);
  const [expBillPreview, setExpBillPreview] = useState(null);

  // Cloud & API Key configuration
  const [cloudUrlInput, setCloudUrlInput] = useState(() => getApiBase());
  const [cloudKeyInput, setCloudKeyInput] = useState(() => getCloudKey() || '');
  const [cloudTesting, setCloudTesting] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(null); // { success: boolean, msg: string }

  // Receipt image popup
  const [previewImage, setPreviewImage] = useState(null);

  // Filtered sales
  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const bMatch = selectedBatch === 'ALL' || (s.batch?.batch_no ?? s.batch)?.toString() === selectedBatch.toString();
      const q = searchQuery.toLowerCase().trim();
      const cName = (s.customer_name || s.customer?.customer_name || '').toLowerCase();
      const qMatch = !q || cName.includes(q) || (s.date && s.date.includes(q));
      return bMatch && qMatch;
    });
  }, [sales, selectedBatch, searchQuery]);

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    const list = [...expenses];
    if (selectedBatch === 'ALL') {
      infraExpenses.forEach(ie => list.push({ ...ie, isInfra: true }));
    }
    return list.filter(e => {
      const bMatch = selectedBatch === 'ALL' || (!e.isInfra && (e.batch?.batch_no ?? e.batch)?.toString() === selectedBatch.toString());
      const q = searchQuery.toLowerCase().trim();
      const type = (e.expense_type || '').toLowerCase();
      const notes = (e.notes || '').toLowerCase();
      const qMatch = !q || type.includes(q) || notes.includes(q);
      return bMatch && qMatch;
    }).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [expenses, infraExpenses, selectedBatch, searchQuery]);

  // Computed sale total
  const computedSaleTotal = useMemo(() => {
    const hens = Number(saleHens) || 0;
    const roosters = Number(saleRoosters) || 0;
    const totalBirds = hens + roosters;
    const kg = Number(saleKg) || 0;
    const rate = Number(saleRate) || 0;

    if (saleType === 'meat') {
      return (kg * rate).toFixed(2);
    } else {
      return (totalBirds * rate).toFixed(2);
    }
  }, [saleHens, saleRoosters, saleKg, saleRate, saleType]);

  // Handle Quick Customer Creation
  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    setQuickCustLoading(true);
    try {
      const created = await createCustomer({
        customer_name: newCustName.trim(),
        contact_number: newCustPhone.trim() || '0000000000',
        category: newCustCategory
      });
      setSaleCustomerId(created.customer_id);
      setShowQuickCust(false);
      setNewCustName('');
      setNewCustPhone('');
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(`Could not create customer: ${err.message}`);
    } finally {
      setQuickCustLoading(false);
    }
  };

  // Submit Sale Entry
  const handleSubmitSale = async (e) => {
    e.preventDefault();
    const batchTarget = saleBatchNo || batches[0]?.batch_no;
    if (!batchTarget) {
      alert('Please select or create a batch first.');
      return;
    }
    const hens = Number(saleHens) || 0;
    const roosters = Number(saleRoosters) || 0;
    const totalBirds = hens + roosters;
    if (totalBirds <= 0) {
      alert('Please enter at least 1 hen or rooster.');
      return;
    }
    const amountNum = Number(computedSaleTotal);
    if (amountNum <= 0) {
      alert('Calculated sale amount must be greater than 0.');
      return;
    }

    setEntrySubmitting(true);
    try {
      const payload = {
        batch: Number(batchTarget),
        customer: saleCustomerId ? Number(saleCustomerId) : null,
        date: saleDate,
        sale_type: saleType,
        payment_method: salePayment,
        no_of_hens: hens,
        no_of_roosters: roosters,
        kg: saleType === 'meat' ? (Number(saleKg) || null) : null,
        price_per_kg: saleType === 'meat' ? (Number(saleRate) || null) : null,
        price_per_bird: saleType === 'breeding' ? (Number(saleRate) || null) : null,
        amount: amountNum
      };

      if (onSaveSale) {
        await onSaveSale(payload);
      }
      setEntrySuccessToast('Sale recorded successfully!');
      setTimeout(() => setEntrySuccessToast(''), 3500);

      // Reset form
      setSaleHens('');
      setSaleRoosters('');
      setSaleKg('');
      setSaleRate('');
      setActiveTab('sales');
    } catch (err) {
      alert(`Failed to save sale: ${err.message}`);
    } finally {
      setEntrySubmitting(false);
    }
  };

  // Submit Expense Entry
  const handleSubmitExpense = async (e) => {
    e.preventDefault();
    const amountNum = Number(expAmount);
    if (!amountNum || amountNum <= 0) {
      alert('Please enter a valid expense amount.');
      return;
    }

    const typeStr = expType === 'Custom / Other' ? expCustomType.trim() : expType;
    if (!typeStr) {
      alert('Please specify an expense category.');
      return;
    }

    setEntrySubmitting(true);
    try {
      const batchTarget = expBatchNo || batches[0]?.batch_no;
      let payload;

      if (expBillFile) {
        payload = new FormData();
        payload.append('date', expDate);
        payload.append('expense_type', typeStr);
        payload.append('amount', amountNum.toString());
        payload.append('notes', expNotes);
        payload.append('bill_image', expBillFile);
        if (expScope === 'flock') {
          payload.append('batch', Number(batchTarget).toString());
        }
      } else {
        payload = {
          date: expDate,
          expense_type: typeStr,
          amount: amountNum,
          notes: expNotes
        };
        if (expScope === 'flock') {
          payload.batch = Number(batchTarget);
        }
      }

      if (onSaveExpense) {
        await onSaveExpense(payload, expScope === 'infra');
      }
      setEntrySuccessToast('Expense recorded successfully!');
      setTimeout(() => setEntrySuccessToast(''), 3500);

      // Reset
      setExpAmount('');
      setExpNotes('');
      setExpBillFile(null);
      setExpBillPreview(null);
      setActiveTab('expenses');
    } catch (err) {
      alert(`Failed to save expense: ${err.message}`);
    } finally {
      setEntrySubmitting(false);
    }
  };

  // Test Cloud Connection
  const handleTestCloud = async () => {
    setCloudTesting(true);
    setCloudStatus(null);
    try {
      const res = await testCloudConnection(cloudUrlInput, cloudKeyInput);
      setCloudStatus({
        success: true,
        msg: `Connected successfully! Found ${Array.isArray(res) ? res.length : 0} batches.`
      });
      // Save valid settings
      setApiBase(cloudUrlInput);
      if (cloudKeyInput) setCloudKey(cloudKeyInput);
    } catch (err) {
      setCloudStatus({
        success: false,
        msg: `Connection failed: ${err.message}`
      });
    } finally {
      setCloudTesting(false);
    }
  };

  const handleSaveCloudSettings = () => {
    setApiBase(cloudUrlInput);
    if (cloudKeyInput) {
      setCloudKey(cloudKeyInput);
    }
    alert('Cloud configuration saved!');
    if (onRefresh) onRefresh();
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#090a0f] text-slate-100 font-sans pb-24 select-none">
      {/* Top Mobile Bar */}
      <header className="sticky top-0 z-40 bg-[#10141f]/95 backdrop-blur-md border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xl">🐔</span>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-bold text-base tracking-tight text-white">CoopOS</span>
                <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  Mobile
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-mono">
                {batches.length} Active {batches.length === 1 ? 'Flock' : 'Flocks'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Sync Button */}
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-2 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-300 hover:text-white active:scale-95 transition"
              title="Sync latest data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
            </button>

            {/* Language Toggle */}
            <button
              onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-300 hover:text-white"
            >
              {lang === 'en' ? 'தமிழ்' : 'ENG'}
            </button>

            {/* Switch to Desktop */}
            <button
              onClick={onSwitchToDesktop}
              className="p-2 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-300 hover:text-white active:scale-95 transition"
              title="Switch to Desktop Workstation View"
            >
              <Monitor className="w-4 h-4 text-sky-400" />
            </button>
          </div>
        </div>

        {/* Batch Filter Scroller (Visible on Batches, Sales, Expenses) */}
        {['batches', 'sales', 'expenses'].includes(activeTab) && (
          <div className="mt-2.5 flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
            <button
              onClick={() => setSelectedBatch('ALL')}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                selectedBatch === 'ALL'
                  ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                  : 'bg-white/[0.04] text-slate-400 border border-white/[0.06]'
              }`}
            >
              All Flocks
            </button>
            {batches.map(b => (
              <button
                key={b.batch_no}
                onClick={() => setSelectedBatch(b.batch_no)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  selectedBatch === b.batch_no
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                    : 'bg-white/[0.04] text-slate-400 border border-white/[0.06]'
                }`}
              >
                Batch #{b.batch_no}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Floating Success Feedback */}
      {entrySuccessToast && (
        <div className="fixed top-16 left-4 right-4 z-50 p-3 rounded-xl bg-emerald-500 text-slate-950 font-medium text-sm flex items-center shadow-lg animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 mr-2 flex-shrink-0" />
          <span>{entrySuccessToast}</span>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 px-4 py-4 max-w-lg mx-auto w-full">
        {/* ========================================================================= */}
        {/* TAB 1: BATCH DASHBOARD                                                    */}
        {/* ========================================================================= */}
        {activeTab === 'batches' && (
          <div className="space-y-4">
            {/* Quick KPI Overview Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#10141f] to-[#151926] border border-white/[0.08] shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <span className="text-xs uppercase font-mono tracking-wider text-slate-400">Farm Birds Alive</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                  {summaryMetrics.batchesCount || batches.length} Flocks
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <div className="text-3xl font-extrabold font-mono text-emerald-400 tracking-tight">
                    {formatNumber(summaryMetrics.totalRemainingChicks || 0)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Live birds in shed right now</div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold font-mono ${summaryMetrics.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {summaryMetrics.netProfit >= 0 ? '+' : ''}{formatCurrency(summaryMetrics.netProfit || 0)}
                  </div>
                  <div className="text-[11px] text-slate-400">Total Farm P&L</div>
                </div>
              </div>

              {/* 3 Stats Grid */}
              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/[0.06] text-center">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Placed</div>
                  <div className="text-sm font-bold font-mono text-slate-200 mt-0.5">
                    {formatNumber(summaryMetrics.totalChicksBought || 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Sold</div>
                  <div className="text-sm font-bold font-mono text-sky-400 mt-0.5">
                    {formatNumber(summaryMetrics.totalSoldBirds || 0)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Mortality</div>
                  <div className="text-sm font-bold font-mono text-rose-400 mt-0.5">
                    {(summaryMetrics.mortalityPercent || 0).toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Individual Batch Cards */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs uppercase font-mono tracking-wider text-slate-400 font-semibold">
                  {selectedBatch === 'ALL' ? 'All Active Batches' : `Batch #${selectedBatch} Overview`}
                </h3>
                <button
                  onClick={() => {
                    setEntryType('sale');
                    if (selectedBatch !== 'ALL') setSaleBatchNo(selectedBatch);
                    setActiveTab('entry');
                  }}
                  className="text-xs text-emerald-400 font-semibold flex items-center hover:underline"
                >
                  <Plus className="w-3.5 h-3.5 mr-0.5" /> Quick Entry
                </button>
              </div>

              {batches
                .filter(b => selectedBatch === 'ALL' || b.batch_no.toString() === selectedBatch.toString())
                .map(b => {
                  const m = batchMetrics[b.batch_no] || {
                    pnl: { revenue: 0, expense: 0, profit_or_loss: 0 },
                    mortality: { Remaining_chicks: b.no_of_chicks, mortality_rate: 0, no_of_deaths: 0, total_sold: 0 }
                  };
                  const remaining = m.mortality.Remaining_chicks ?? b.no_of_chicks;
                  const placed = Number(b.no_of_chicks) || 0;
                  const dead = Number(m.mortality.no_of_deaths) || 0;
                  const sold = Number(m.mortality.total_sold) || 0;
                  const pnl = m.pnl.profit_or_loss || 0;

                  // Age in days
                  let ageDays = 0;
                  if (b.date) {
                    const start = new Date(b.date);
                    const now = new Date();
                    ageDays = Math.max(0, Math.floor((now - start) / (1000 * 60 * 60 * 24)));
                  }

                  return (
                    <div
                      key={b.batch_no}
                      className="p-4 rounded-xl bg-[#10141f] border border-white/[0.08] shadow-sm hover:border-emerald-500/30 transition"
                    >
                      <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.06]">
                        <div className="flex items-center space-x-2">
                          <span className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 flex items-center justify-center font-mono font-bold text-xs">
                            #{b.batch_no}
                          </span>
                          <div>
                            <div className="font-semibold text-sm text-white">Batch #{b.batch_no}</div>
                            <div className="text-[11px] text-slate-400 flex items-center space-x-1.5 font-mono">
                              <span>Arrived: {formatDate(b.date)}</span>
                              <span>•</span>
                              <span className="text-amber-400 font-bold">D+{ageDays}</span>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-mono font-bold ${
                            pnl >= 0
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                              : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                          }`}
                        >
                          {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}
                        </span>
                      </div>

                      {/* Bird Count Progress / Status */}
                      <div className="mt-3">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-slate-400 font-mono text-[11px]">Birds in Shed:</span>
                          <span className="font-mono font-extrabold text-sm text-emerald-400">
                            {formatNumber(remaining)} / {formatNumber(placed)} alive
                          </span>
                        </div>
                        {/* Mini Progress Bar */}
                        <div className="w-full h-1.5 rounded-full bg-white/[0.06] mt-1.5 overflow-hidden flex">
                          <div
                            className="bg-emerald-500 h-full"
                            style={{ width: `${placed > 0 ? (remaining / placed) * 100 : 0}%` }}
                            title="Remaining"
                          />
                          <div
                            className="bg-sky-500 h-full"
                            style={{ width: `${placed > 0 ? (sold / placed) * 100 : 0}%` }}
                            title="Sold"
                          />
                          <div
                            className="bg-rose-500 h-full"
                            style={{ width: `${placed > 0 ? (dead / placed) * 100 : 0}%` }}
                            title="Dead"
                          />
                        </div>
                      </div>

                      {/* Stats Grid */}
                      <div className="grid grid-cols-4 gap-1.5 mt-3 pt-2.5 border-t border-white/[0.04] text-center font-mono">
                        <div className="p-1 rounded bg-white/[0.02]">
                          <div className="text-[9px] text-slate-400">PLACED</div>
                          <div className="text-xs font-semibold text-slate-200">{placed}</div>
                        </div>
                        <div className="p-1 rounded bg-white/[0.02]">
                          <div className="text-[9px] text-sky-400">SOLD</div>
                          <div className="text-xs font-semibold text-sky-400">{sold}</div>
                        </div>
                        <div className="p-1 rounded bg-white/[0.02]">
                          <div className="text-[9px] text-rose-400">DEAD</div>
                          <div className="text-xs font-semibold text-rose-400">{dead}</div>
                        </div>
                        <div className="p-1 rounded bg-white/[0.02]">
                          <div className="text-[9px] text-emerald-400">MORT %</div>
                          <div className="text-xs font-semibold text-emerald-400">
                            {(m.mortality.mortality_rate || 0).toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-white/[0.06]">
                        <button
                          onClick={() => {
                            setEntryType('sale');
                            setSaleBatchNo(b.batch_no);
                            setActiveTab('entry');
                          }}
                          className="py-1.5 px-3 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-xs font-semibold flex items-center justify-center space-x-1 active:scale-98 transition"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>+ New Sale</span>
                        </button>
                        <button
                          onClick={() => {
                            setEntryType('expense');
                            setExpBatchNo(b.batch_no);
                            setActiveTab('entry');
                          }}
                          className="py-1.5 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] text-xs font-semibold flex items-center justify-center space-x-1 active:scale-98 transition"
                        >
                          <Receipt className="w-3.5 h-3.5 text-amber-400" />
                          <span>+ Expense</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

              {batches.length === 0 && (
                <div className="text-center py-10 rounded-xl bg-[#10141f] border border-white/[0.08] text-slate-400 text-sm">
                  No batches found in cloud database.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: SALES DATA VIEW                                                    */}
        {/* ========================================================================= */}
        {activeTab === 'sales' && (
          <div className="space-y-4">
            {/* Sales Summary Card */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-[#10141f] to-[#151926] border border-white/[0.08]">
              <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-mono">
                <span>Total Realized Sales</span>
                <span className="font-semibold text-emerald-400 font-mono">
                  {filteredSales.length} {filteredSales.length === 1 ? 'Dispatch' : 'Dispatches'}
                </span>
              </div>
              <div className="text-2xl font-extrabold font-mono text-emerald-400 mt-1">
                {formatCurrency(
                  filteredSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/[0.06] text-center text-xs font-mono">
                <div>
                  <div className="text-[10px] text-slate-400">BIRDS SOLD</div>
                  <div className="font-bold text-slate-200 mt-0.5">
                    {formatNumber(
                      filteredSales.reduce((sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0), 0)
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">BIOMASS (KG)</div>
                  <div className="font-bold text-slate-200 mt-0.5">
                    {filteredSales.reduce((sum, s) => sum + (Number(s.kg) || 0), 0).toFixed(1)} kg
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">CASH / GPAY</div>
                  <div className="font-bold text-amber-400 mt-0.5">
                    {filteredSales.filter(s => s.payment_method === 'gpay').length} UPI
                  </div>
                </div>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search by customer name or date..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-[#10141f] border border-white/[0.08] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Sales Feed List */}
            <div className="space-y-2.5">
              {filteredSales.map(s => {
                const totalBirds = (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0);
                const bNo = s.batch?.batch_no ?? s.batch;
                const custName = s.customer_name || s.customer?.customer_name || 'Direct Buyer';

                return (
                  <div
                    key={s.sale_id || s.id}
                    className="p-3.5 rounded-xl bg-[#10141f] border border-white/[0.08] hover:border-white/[0.15] transition"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.04]">
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                          B#{bNo}
                        </span>
                        <span className="font-semibold text-sm text-white">{custName}</span>
                      </div>
                      <span className="font-extrabold text-sm font-mono text-emerald-400">
                        {formatCurrency(s.amount)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-slate-300 font-mono">
                      <div>
                        <span>{totalBirds} birds</span>
                        {s.kg ? <span className="text-slate-400"> ({Number(s.kg).toFixed(1)} kg)</span> : null}
                      </div>
                      <div className="flex items-center space-x-2 text-[11px]">
                        <span className={`px-1.5 py-0.5 rounded ${s.payment_method === 'gpay' ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                          {s.payment_method === 'gpay' ? 'UPI / GPay' : 'Cash'}
                        </span>
                        <span className="text-slate-400">{formatDate(s.date)}</span>
                      </div>
                    </div>

                    {/* View Invoice button */}
                    {onOpenInvoice && (
                      <div className="mt-2.5 pt-2 border-t border-white/[0.04] flex justify-end">
                        <button
                          onClick={() => onOpenInvoice(s)}
                          className="text-[11px] text-slate-400 hover:text-white flex items-center space-x-1"
                        >
                          <Receipt className="w-3 h-3 text-emerald-400" />
                          <span>View Thermal Bill</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredSales.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No sales found for this filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: EXPENSES DATA VIEW                                                 */}
        {/* ========================================================================= */}
        {activeTab === 'expenses' && (
          <div className="space-y-4">
            {/* Expense Summary Card */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-[#10141f] to-[#151926] border border-white/[0.08]">
              <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-mono">
                <span>Total Outlay Recorded</span>
                <span className="font-semibold text-rose-400 font-mono">
                  {filteredExpenses.length} Records
                </span>
              </div>
              <div className="text-2xl font-extrabold font-mono text-rose-400 mt-1">
                {formatCurrency(
                  filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/[0.06] text-center text-xs font-mono">
                <div>
                  <div className="text-[10px] text-slate-400">FEED</div>
                  <div className="font-bold text-slate-200 mt-0.5">
                    {formatCurrency(
                      filteredExpenses
                        .filter(e => (e.expense_type || '').toLowerCase().includes('feed'))
                        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">MEDICINES</div>
                  <div className="font-bold text-slate-200 mt-0.5">
                    {formatCurrency(
                      filteredExpenses
                        .filter(e => {
                          const t = (e.expense_type || '').toLowerCase();
                          return t.includes('vacc') || t.includes('med');
                        })
                        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">OVERHEAD</div>
                  <div className="font-bold text-amber-400 mt-0.5">
                    {formatCurrency(
                      filteredExpenses
                        .filter(e => e.isInfra || (e.expense_type || '').toLowerCase().includes('repair') || (e.expense_type || '').toLowerCase().includes('eb'))
                        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0)
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search by category or notes..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-[#10141f] border border-white/[0.08] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Expense Feed List */}
            <div className="space-y-2.5">
              {filteredExpenses.map((e, idx) => {
                const bNo = e.isInfra ? 'Infra' : `B#${e.batch?.batch_no ?? e.batch}`;
                return (
                  <div
                    key={e.expense_id || e.id || idx}
                    className="p-3.5 rounded-xl bg-[#10141f] border border-white/[0.08] hover:border-white/[0.15] transition"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-white/[0.04]">
                      <div className="flex items-center space-x-2">
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${e.isInfra ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                          {bNo}
                        </span>
                        <span className="font-semibold text-sm text-white">{e.expense_type}</span>
                      </div>
                      <span className="font-extrabold text-sm font-mono text-rose-400">
                        {formatCurrency(e.amount)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                      <span className="truncate max-w-[200px] text-[11px]">{e.notes || 'No notes added'}</span>
                      <span className="font-mono text-[11px]">{formatDate(e.date)}</span>
                    </div>

                    {/* Bill Receipt Preview */}
                    {e.bill_image && (
                      <div className="mt-2 pt-2 border-t border-white/[0.04] flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                          <Camera className="w-3 h-3 text-emerald-400" />
                          <span>Receipt Attached</span>
                        </span>
                        <button
                          onClick={() => setPreviewImage(e.bill_image)}
                          className="text-[11px] text-emerald-400 font-semibold hover:underline"
                        >
                          View Bill Photo
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredExpenses.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No expenses found for this filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: MAKE DATA ENTRY (SALE OR EXPENSE)                                  */}
        {/* ========================================================================= */}
        {activeTab === 'entry' && (
          <div className="space-y-4">
            {/* Toggle Button: New Sale vs New Expense */}
            <div className="p-1 rounded-xl bg-[#10141f] border border-white/[0.08] flex">
              <button
                type="button"
                onClick={() => setEntryType('sale')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1.5 ${
                  entryType === 'sale'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>+ Record Sale</span>
              </button>
              <button
                type="button"
                onClick={() => setEntryType('expense')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1.5 ${
                  entryType === 'expense'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>+ Record Expense</span>
              </button>
            </div>

            {/* --- FORM A: NEW SALE ENTRY --- */}
            {entryType === 'sale' && (
              <form onSubmit={handleSubmitSale} className="p-4 rounded-2xl bg-[#10141f] border border-white/[0.08] space-y-3.5">
                <div className="text-xs uppercase font-mono tracking-wider text-emerald-400 font-bold">
                  Quick Commercial Sale Entry
                </div>

                {/* Target Batch */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                    Select Flock / Batch *
                  </label>
                  <select
                    value={saleBatchNo}
                    onChange={e => setSaleBatchNo(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  >
                    {batches.map(b => (
                      <option key={b.batch_no} value={b.batch_no}>
                        Batch #{b.batch_no} ({b.no_of_chicks} placed)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Customer Picker + Quick Add */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-mono text-slate-400 uppercase">
                      Buyer / Customer
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowQuickCust(!showQuickCust)}
                      className="text-[11px] text-emerald-400 font-semibold flex items-center space-x-0.5 hover:underline"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>{showQuickCust ? 'Cancel' : '+ New Customer'}</span>
                    </button>
                  </div>

                  {showQuickCust ? (
                    <div className="p-3 rounded-xl bg-[#151926] border border-emerald-500/30 space-y-2 mb-2">
                      <div className="text-xs font-bold text-emerald-400">Add New Buyer Quick</div>
                      <input
                        type="text"
                        placeholder="Customer Name *"
                        value={newCustName}
                        onChange={e => setNewCustName(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#090b10] border border-white/[0.08] text-white"
                      />
                      <input
                        type="tel"
                        placeholder="Phone / WhatsApp"
                        value={newCustPhone}
                        onChange={e => setNewCustPhone(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#090b10] border border-white/[0.08] text-white"
                      />
                      <div className="flex justify-end space-x-2 pt-1">
                        <button
                          type="button"
                          onClick={handleCreateCustomer}
                          disabled={quickCustLoading}
                          className="px-3 py-1 text-xs rounded-lg bg-emerald-500 text-slate-950 font-bold"
                        >
                          {quickCustLoading ? 'Saving...' : 'Save Customer'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <select
                      value={saleCustomerId}
                      onChange={e => setSaleCustomerId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">Direct Farm Gate Buyer (No account)</option>
                      {customers.map(c => (
                        <option key={c.customer_id} value={c.customer_id}>
                          {c.customer_name} ({c.contact_number || c.category})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Sale Type & Payment Method */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Sale Type
                    </label>
                    <select
                      value={saleType}
                      onChange={e => setSaleType(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-xs text-slate-100 font-semibold focus:outline-none"
                    >
                      <option value="meat">🥩 Meat (Per Kg)</option>
                      <option value="breeding">🐣 Breeding (Per Bird)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Payment
                    </label>
                    <select
                      value={salePayment}
                      onChange={e => setSalePayment(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-xs text-slate-100 font-semibold focus:outline-none"
                    >
                      <option value="cash">💵 Cash In Hand</option>
                      <option value="gpay">📱 UPI / GPay</option>
                    </select>
                  </div>
                </div>

                {/* Bird Counts */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      No. of Hens
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="0"
                      value={saleHens}
                      onChange={e => setSaleHens(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      No. of Roosters
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      placeholder="0"
                      value={saleRoosters}
                      onChange={e => setSaleRoosters(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Weighment & Rate */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      {saleType === 'meat' ? 'Live Weight (Kg) *' : 'Weight (Optional)'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={saleKg}
                      onChange={e => setSaleKg(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      {saleType === 'meat' ? 'Rate (₹ / Kg) *' : 'Rate (₹ / Bird) *'}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={saleRate}
                      onChange={e => setSaleRate(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                    Date of Sale
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={e => setSaleDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none"
                  />
                </div>

                {/* Live Computed Amount Banner */}
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                  <span className="text-xs font-mono text-emerald-300 font-semibold">
                    Calculated Total
                  </span>
                  <span className="text-xl font-extrabold font-mono text-emerald-400">
                    ₹{computedSaleTotal}
                  </span>
                </div>

                {/* Big Submit Button */}
                <button
                  type="submit"
                  disabled={entrySubmitting}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-extrabold text-sm tracking-wide shadow-md transition flex items-center justify-center space-x-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{entrySubmitting ? 'Saving Sale...' : 'Save & Record Sale'}</span>
                </button>
              </form>
            )}

            {/* --- FORM B: NEW EXPENSE ENTRY --- */}
            {entryType === 'expense' && (
              <form onSubmit={handleSubmitExpense} className="p-4 rounded-2xl bg-[#10141f] border border-white/[0.08] space-y-3.5">
                <div className="text-xs uppercase font-mono tracking-wider text-amber-400 font-bold">
                  Quick Commercial Expense Entry
                </div>

                {/* Scope: Flock vs Infra */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpScope('flock')}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      expScope === 'flock'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-[#090b10] text-slate-400 border-white/[0.08]'
                    }`}
                  >
                    Flock Direct Cost
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpScope('infra')}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      expScope === 'infra'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-[#090b10] text-slate-400 border-white/[0.08]'
                    }`}
                  >
                    Farm Infrastructure
                  </button>
                </div>

                {/* Batch target if flock */}
                {expScope === 'flock' && (
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Target Flock / Batch *
                    </label>
                    <select
                      value={expBatchNo}
                      onChange={e => setExpBatchNo(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                    >
                      {batches.map(b => (
                        <option key={b.batch_no} value={b.batch_no}>
                          Batch #{b.batch_no} ({b.no_of_chicks} chicks)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Category Preset Chips */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1.5">
                    Category Preset *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(expScope === 'flock'
                      ? ['Starter Feed', 'Finisher Feed', 'Vaccines', 'Medicines', 'Bedding / Sawdust', 'Labour', 'Custom / Other']
                      : ['Electricity / EB', 'Shed Repair', 'Water / Plumbing', 'Equipment', 'Custom / Other']
                    ).map(cat => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setExpType(cat)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                          expType === cat
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-[#090b10] text-slate-300 border border-white/[0.08]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {expType === 'Custom / Other' && (
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Custom Category Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Disinfectant spray"
                      value={expCustomType}
                      onChange={e => setExpCustomType(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 focus:outline-none"
                    />
                  </div>
                )}

                {/* Amount & Date */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Amount (₹) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={expAmount}
                      onChange={e => setExpAmount(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={expDate}
                      onChange={e => setExpDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 font-mono focus:outline-none"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                    Notes / Bill Memo
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5 bags from supplier"
                    value={expNotes}
                    onChange={e => setExpNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#090b10] border border-white/[0.08] text-sm text-slate-100 focus:outline-none"
                  />
                </div>

                {/* Mobile Camera Receipt Capture */}
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                    Receipt / Bill Photo
                  </label>
                  <label className="flex items-center justify-center p-3 rounded-xl border border-dashed border-white/[0.15] bg-[#090b10] hover:bg-white/[0.02] cursor-pointer text-slate-400 text-xs space-x-2">
                    <Camera className="w-4 h-4 text-amber-400" />
                    <span>{expBillFile ? expBillFile.name : 'Snap Bill with Camera / Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files[0];
                        if (file) {
                          setExpBillFile(file);
                          setExpBillPreview(URL.createObjectURL(file));
                        }
                      }}
                    />
                  </label>
                  {expBillPreview && (
                    <div className="mt-2 relative inline-block">
                      <img src={expBillPreview} alt="Bill Preview" className="h-16 w-16 object-cover rounded-lg border border-white/[0.1]" />
                      <button
                        type="button"
                        onClick={() => { setExpBillFile(null); setExpBillPreview(null); }}
                        className="absolute -top-1.5 -right-1.5 bg-rose-500 rounded-full p-0.5 text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Big Submit Button */}
                <button
                  type="submit"
                  disabled={entrySubmitting}
                  className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-98 text-slate-950 font-extrabold text-sm tracking-wide shadow-md transition flex items-center justify-center space-x-2"
                >
                  <Receipt className="w-4 h-4" />
                  <span>{entrySubmitting ? 'Saving Expense...' : 'Save & Record Expense'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: CLOUD API KEY & SETTINGS                                           */}
        {/* ========================================================================= */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            {/* Cloud Connection Configuration */}
            <div className="p-4 rounded-2xl bg-[#10141f] border border-white/[0.08] space-y-3.5">
              <div className="flex items-center space-x-2 pb-2 border-b border-white/[0.06]">
                <Cloud className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">Cloud API & Key Settings</h3>
                  <p className="text-[11px] text-slate-400">Connect mobile frontend to your cloud database</p>
                </div>
              </div>

              {/* Cloud Base URL */}
              <div>
                <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                  Cloud Backend URL
                </label>
                <input
                  type="text"
                  placeholder="https://Ahas.pythonanywhere.com"
                  value={cloudUrlInput}
                  onChange={e => setCloudUrlInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-[#090b10] border border-white/[0.08] text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Default: Relative <code className="text-emerald-400">/api</code> or PythonAnywhere URL.
                </p>
              </div>

              {/* Cloud Key / Token */}
              <div>
                <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                  Cloud Auth Key / API Token
                </label>
                <input
                  type="password"
                  placeholder="Enter or paste token..."
                  value={cloudKeyInput}
                  onChange={e => setCloudKeyInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-[#090b10] border border-white/[0.08] text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Passed as <code className="text-emerald-400">Authorization: Token &lt;key&gt;</code> to Django REST.
                </p>
              </div>

              {/* Status Message */}
              {cloudStatus && (
                <div className={`p-3 rounded-xl text-xs flex items-center space-x-2 ${cloudStatus.success ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                  {cloudStatus.success ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
                  <span>{cloudStatus.msg}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleTestCloud}
                  disabled={cloudTesting}
                  className="py-2.5 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] text-slate-200 border border-white/[0.08] text-xs font-semibold flex items-center justify-center space-x-1.5 active:scale-98 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cloudTesting ? 'animate-spin' : ''}`} />
                  <span>{cloudTesting ? 'Testing...' : 'Test Cloud'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveCloudSettings}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center justify-center space-x-1.5 active:scale-98 transition"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Config</span>
                </button>
              </div>
            </div>

            {/* PWA "Add to Home Screen" Instructions */}
            <div className="p-4 rounded-2xl bg-[#10141f] border border-white/[0.08] space-y-2 text-xs">
              <div className="font-bold text-white flex items-center space-x-1.5">
                <span>📱 Install as Mobile App</span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                To run full-screen without address bars:
              </p>
              <ul className="list-disc list-inside text-slate-400 space-y-1 pl-1">
                <li><strong className="text-slate-200">Android:</strong> Tap Chrome menu (⋮) ➔ <em>"Add to Home Screen"</em> / <em>"Install App"</em>.</li>
                <li><strong className="text-slate-200">iPhone:</strong> Tap Safari Share (↑) ➔ <em>"Add to Home Screen"</em>.</li>
              </ul>
            </div>

            {/* Switch to Desktop & Logout */}
            <div className="space-y-2">
              <button
                onClick={onSwitchToDesktop}
                className="w-full py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] text-sky-400 border border-white/[0.08] text-xs font-semibold flex items-center justify-center space-x-2"
              >
                <Monitor className="w-4 h-4" />
                <span>Switch to Desktop Workstation Mode</span>
              </button>

              {onLogout && (
                <button
                  onClick={onLogout}
                  className="w-full py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-semibold flex items-center justify-center space-x-2"
                >
                  <span>Log Out of Farm Account</span>
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bill Preview Modal Popup */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#10141f] border border-white/[0.1] rounded-2xl p-4 max-w-sm w-full max-h-[85vh] flex flex-col items-center">
            <div className="w-full flex justify-between items-center pb-2 border-b border-white/[0.06] mb-3">
              <span className="text-xs font-bold text-white">Bill Receipt Image</span>
              <button onClick={() => setPreviewImage(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img src={previewImage} alt="Receipt Full" className="max-h-[60vh] object-contain rounded-lg" />
            <a
              href={previewImage}
              target="_blank"
              rel="noreferrer"
              className="mt-3 text-xs text-emerald-400 flex items-center space-x-1"
            >
              <span>Open in new window</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* FIXED BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#10141f]/95 backdrop-blur-lg border-t border-white/[0.08] px-2 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1 text-center">
          {/* 1. Batches Dashboard */}
          <button
            onClick={() => setActiveTab('batches')}
            className={`py-1.5 rounded-xl flex flex-col items-center transition ${
              activeTab === 'batches' ? 'text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span className="text-[10px] mt-1">Batches</span>
          </button>

          {/* 2. Sales Data */}
          <button
            onClick={() => setActiveTab('sales')}
            className={`py-1.5 rounded-xl flex flex-col items-center transition ${
              activeTab === 'sales' ? 'text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="text-[10px] mt-1">Sales</span>
          </button>

          {/* 3. CENTER ACTION: QUICK ENTRY */}
          <button
            onClick={() => setActiveTab('entry')}
            className="flex flex-col items-center justify-center -mt-5"
          >
            <div className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition active:scale-95 ${
              activeTab === 'entry' ? 'bg-emerald-400 text-slate-950 ring-4 ring-emerald-500/30' : 'bg-emerald-500 text-slate-950'
            }`}>
              <Plus className="w-6 h-6 stroke-[3]" />
            </div>
            <span className="text-[10px] font-bold text-emerald-400 mt-1">Entry</span>
          </button>

          {/* 4. Expenses Data */}
          <button
            onClick={() => setActiveTab('expenses')}
            className={`py-1.5 rounded-xl flex flex-col items-center transition ${
              activeTab === 'expenses' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Receipt className="w-5 h-5" />
            <span className="text-[10px] mt-1">Expenses</span>
          </button>

          {/* 5. Cloud & Settings */}
          <button
            onClick={() => setActiveTab('settings')}
            className={`py-1.5 rounded-xl flex flex-col items-center transition ${
              activeTab === 'settings' ? 'text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cloud className="w-5 h-5" />
            <span className="text-[10px] mt-1">Cloud</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
