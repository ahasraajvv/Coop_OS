import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShoppingCart,
  Receipt,
  Users,
  HeartPulse,
  Coins,
  ShieldPlus,
  FileSpreadsheet,
  LayoutDashboard,
  ChevronsUpDown,
  Plus,
  RefreshCw,
  Calendar,
  Layers,
  Search,
  LogOut,
  User,
  Shield,
  TrendingUp,
  X,
  Cloud,
  CheckCircle2,
  Calculator,
  Command,
  Smartphone
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate, translations } from '../utils';
import { trigger3LevelSync } from '../api';

export default function TopNavbar({
  currentView,
  setCurrentView,
  searchQuery,
  setSearchQuery,
  selectedBatchFilter = 'ALL',
  setSelectedBatchFilter,
  batches = [],
  batchMetrics = {},
  sales = [],
  expenses = [],
  mortalityLogs = [],
  customers = [],
  onRefresh,
  loading = false,
  openModal,
  lang = 'en',
  setLang,
  onLogout,
  onSwitchToMobile
}) {
  const t = translations[lang] || translations.en;
  const [batchMenuOpen, setBatchMenuOpen] = useState(false);
  const [quickEntryOpen, setQuickEntryOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [batchSearch, setBatchSearch] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  const searchInputRef = useRef(null);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await trigger3LevelSync(false);
      if (res && res.success) {
        setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (err) {
      console.warn('Auto sync notice:', err);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    handleSync();
  }, []);

  const batchMenuRef = useRef(null);
  const quickEntryRef = useRef(null);
  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (batchMenuRef.current && !batchMenuRef.current.contains(e.target)) {
        setBatchMenuOpen(false);
      }
      if (quickEntryRef.current && !quickEntryRef.current.contains(e.target)) {
        setQuickEntryOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearchInput(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Determine active batch
  const activeBatch = useMemo(() => {
    if (selectedBatchFilter && selectedBatchFilter !== 'ALL') {
      const found = batches.find((b) => String(b.batch_no) === String(selectedBatchFilter));
      if (found) return found;
    }
    return batches.length > 0 ? batches[batches.length - 1] : null;
  }, [batches, selectedBatchFilter]);

  // Compute live active batch stats
  const activeBatchMeta = useMemo(() => {
    if (!activeBatch) {
      return {
        batchNo: 1,
        breed: 'Commercial Broiler Flock',
        startDate: new Date().toISOString().split('T')[0],
        initialChicks: 0,
        liveChicks: 0,
        survivalPercent: '100.0',
        dayAge: 1,
        status: 'Active'
      };
    }

    const bNo = activeBatch.batch_no;
    const initialChicks = Number(activeBatch.no_of_chicks) || 0;

    const breeds = {
      4: 'Cobb 500 Commercial Broiler',
      3: 'Ross 308 Heavy Broiler',
      2: 'Country Nattu Kozhi',
      1: 'Giriraja Dual-Purpose'
    };
    const breed = breeds[bNo] || `Flock Batch #${bNo}`;

    let dayAge = 1;
    try {
      const bDate = new Date(activeBatch.date);
      const diffTime = Math.abs(new Date() - bDate);
      dayAge = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    } catch {
      dayAge = 28;
    }

    const bDeaths = mortalityLogs
      .filter((m) => m.batch === bNo || m.batch_id === bNo)
      .reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);

    const bSold = sales
      .filter((s) => s.batch === bNo || s.batch_id === bNo)
      .reduce((sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0), 0);

    const liveChicks = Math.max(0, initialChicks - bDeaths - bSold);
    const survivalPercent = initialChicks > 0 ? (((initialChicks - bDeaths) / initialChicks) * 100).toFixed(1) : '100.0';
    const status = dayAge <= 45 ? `Day ${dayAge} • Active` : `Day ${dayAge} • Mature`;

    return {
      batchNo: bNo,
      breed,
      startDate: activeBatch.date,
      initialChicks,
      liveChicks,
      survivalPercent,
      dayAge,
      status
    };
  }, [activeBatch, mortalityLogs, sales]);

  // Tab count badges
  const tabCounts = useMemo(() => {
    return {
      batches: batches.length > 0 ? `${batches.length}` : null,
      sales: sales.length > 0 ? `${sales.length}` : null,
      customers: customers.length > 0 ? `${customers.length}` : null,
    };
  }, [batches, sales, customers]);

  // Filtered batches for selector dropdown
  const filteredBatchesList = useMemo(() => {
    if (!batchSearch) return batches;
    return batches.filter(
      (b) =>
        b.batch_no.toString().includes(batchSearch) ||
        (b.date && b.date.includes(batchSearch))
    );
  }, [batches, batchSearch]);

  const navItems = [
    { id: 'dashboard', label: t.dashboard || 'Dashboard', icon: LayoutDashboard },
    { id: 'batches', label: t.batches || 'Batches', icon: Layers, badge: tabCounts.batches },
    { id: 'sales', label: t.sales || 'Sales & Orders', icon: ShoppingCart, badge: tabCounts.sales },
    { id: 'expenses', label: t.expenses || 'Expenses & Feed', icon: Receipt },
    { id: 'mortality', label: t.mortality || 'Mortality', icon: HeartPulse },
    { id: 'vaccinations', label: t.vaccinations || 'Vaccinations', icon: ShieldPlus },
    { id: 'customers', label: t.customers || 'Buyers CRM', icon: Users, badge: tabCounts.customers },
    { id: 'reports', label: t.reports || 'Financials', icon: FileSpreadsheet },
    { id: 'reinvestment', label: 'Reinvestment', icon: Coins },
    { id: 'calculator', label: t.calculator || 'Calculator', icon: Calculator }
  ];

  return (
    <header className="sticky top-0 z-50 glass-header text-slate-100 no-print transition-all">
      {/* ===================================================================== */}
      {/* TIER 1: BRAND + CENTER DYNAMIC BATCH ISLAND + GLOBAL ACTIONS          */}
      {/* ===================================================================== */}
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        
        {/* Left: Brand Identity */}
        <div 
          onClick={() => setCurrentView('dashboard')}
          className="flex items-center gap-3 shrink-0 cursor-pointer group select-none"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shadow-sm group-hover:border-emerald-500/40 transition">
            <Layers className="w-5 h-5" />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-white leading-none">
                Coop<span className="text-emerald-400">OS</span>
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                ERP
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              VVA Farms Workstation
            </p>
          </div>
        </div>

        {/* =================================================================== */}
        {/* CENTER: THE DYNAMIC BATCH COMMAND SELECTOR                          */}
        {/* =================================================================== */}
        <div className="relative flex-1 max-w-lg" ref={batchMenuRef}>
          <button
            type="button"
            onClick={() => setBatchMenuOpen(!batchMenuOpen)}
            className="w-full bg-[#10141f] hover:bg-[#151926] border border-white/[0.08] hover:border-white/[0.16] rounded-xl px-3 py-1.5 transition text-left flex items-center justify-between gap-3 cursor-pointer shadow-sm"
            title="Click to switch flock batch"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-6 px-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono font-semibold text-xs flex items-center shrink-0">
                {selectedBatchFilter === 'ALL' ? 'ALL FLOCKS' : `BATCH #${activeBatchMeta.batchNo}`}
              </span>

              <div className="min-w-0 flex items-center gap-2 truncate text-xs">
                <span className="font-medium text-slate-200 truncate">
                  {selectedBatchFilter === 'ALL' ? 'All Batches Consolidated' : activeBatchMeta.breed}
                </span>
                {selectedBatchFilter !== 'ALL' && (
                  <>
                    <span className="text-slate-600 hidden md:inline">•</span>
                    <span className="text-slate-400 font-mono hidden md:inline">
                      {formatNumber(activeBatchMeta.liveChicks)} alive
                    </span>
                    <span className="text-slate-600 hidden md:inline">•</span>
                    <span className="text-emerald-400/90 font-mono hidden md:inline">
                      {activeBatchMeta.survivalPercent}%
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 text-slate-400 shrink-0">
              <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </button>

          {/* Interactive Batch Popover */}
          {batchMenuOpen && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-[#10141f] border border-white/[0.1] rounded-2xl shadow-float p-3 z-50 space-y-2 backdrop-blur-xl animate-fade-in">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.08] text-xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Select Flock Batch
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setBatchMenuOpen(false);
                    openModal('batch');
                  }}
                  className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 text-xs transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> New Batch
                </button>
              </div>

              {/* Search Inside Batches */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={batchSearch}
                  onChange={(e) => setBatchSearch(e.target.value)}
                  placeholder="Filter by batch number or date..."
                  className="w-full bg-[#0c0f17] border border-white/[0.08] rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Batches List */}
              <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                {filteredBatchesList.map((b) => {
                  const isSelected = String(selectedBatchFilter) === String(b.batch_no);
                  return (
                    <div
                      key={b.batch_no}
                      onClick={() => {
                        setSelectedBatchFilter(b.batch_no);
                        setBatchMenuOpen(false);
                      }}
                      className={`p-2.5 rounded-xl flex items-center justify-between cursor-pointer transition ${
                        isSelected
                          ? 'bg-emerald-500/10 border border-emerald-500/30 text-white'
                          : 'hover:bg-white/[0.04] text-slate-300 hover:text-white border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-lg font-mono font-semibold text-xs flex items-center justify-center ${
                          isSelected ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-white/[0.06] text-slate-300'
                        }`}>
                          #{b.batch_no}
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                            Batch #{b.batch_no}
                            {isSelected && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-medium">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {formatDate(b.date)} • {formatNumber(b.no_of_chicks)} chicks
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-mono font-medium text-slate-200">
                          {formatCurrency(b.buying_price)}
                        </div>
                        <div className="text-[10px] text-slate-500">Initial Outlay</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Lifetime Consolidated Option */}
              <div className="pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBatchFilter('ALL');
                    setBatchMenuOpen(false);
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-center text-xs font-medium transition flex items-center justify-center gap-2 cursor-pointer ${
                    selectedBatchFilter === 'ALL'
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.04] border border-white/[0.06]'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  View All Batches Combined (Lifetime View)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* =================================================================== */}
        {/* RIGHT ZONE: + QUICK ENTRY, SEARCH, AUTO-SYNC, LANG, USER          */}
        {/* =================================================================== */}
        <div className="flex items-center gap-2 shrink-0">
          
          {/* Quick Entry Dropdown */}
          <div className="relative" ref={quickEntryRef}>
            <button
              type="button"
              onClick={() => setQuickEntryOpen(!quickEntryOpen)}
              className="h-8 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-semibold text-xs transition flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Entry</span>
            </button>

            {quickEntryOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-[#10141f] border border-white/[0.1] rounded-2xl shadow-float p-1.5 z-50 text-xs backdrop-blur-xl animate-fade-in">
                <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-white/[0.06] mb-1">
                  Quick Data Entry
                </div>
                <button
                  onClick={() => { setQuickEntryOpen(false); openModal('sale'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:bg-white/[0.04] hover:text-emerald-400 font-medium flex items-center justify-between transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Commercial Sale</span>
                  </div>
                  <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-white/[0.06] text-slate-400">S</span>
                </button>
                <button
                  onClick={() => { setQuickEntryOpen(false); openModal('expense'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:bg-white/[0.04] hover:text-amber-400 font-medium flex items-center justify-between transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Receipt className="w-3.5 h-3.5 text-amber-400" />
                    <span>Record Expense</span>
                  </div>
                  <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-white/[0.06] text-slate-400">E</span>
                </button>
                <button
                  onClick={() => { setQuickEntryOpen(false); openModal('mortality'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:bg-white/[0.04] hover:text-rose-400 font-medium flex items-center justify-between transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                    <span>Log Mortality</span>
                  </div>
                  <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-white/[0.06] text-slate-400">M</span>
                </button>
                <div className="h-px bg-white/[0.06] my-1"></div>
                <button
                  onClick={() => { setQuickEntryOpen(false); openModal('customer'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:bg-white/[0.04] hover:text-sky-400 font-medium flex items-center gap-2 transition cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  <span>New Buyer Account</span>
                </button>
                <button
                  onClick={() => { setQuickEntryOpen(false); openModal('batch'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-200 hover:bg-white/[0.04] hover:text-emerald-400 font-medium flex items-center gap-2 transition cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  <span>New Flock Batch</span>
                </button>
              </div>
            )}
          </div>

          {/* Global Search Input or Trigger */}
          <div className="relative">
            {showSearchInput ? (
              <div className="flex items-center bg-[#0c0f17] border border-white/[0.12] rounded-xl px-2.5 h-8">
                <Search className="w-3.5 h-3.5 text-slate-400 mr-2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search orders, buyers..."
                  className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-36 sm:w-48"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => { setSearchQuery(''); setShowSearchInput(false); }}
                  className="text-slate-500 hover:text-white ml-1 text-xs p-0.5"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearchInput(true)}
                title="Search (Ctrl+K)"
                className="h-8 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-400 hover:text-white flex items-center gap-1.5 text-xs transition cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden md:inline font-mono text-[10px] text-slate-500">⌘K</span>
              </button>
            )}
          </div>

          {/* Auto Sync Status */}
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            title={lastSyncTime ? `Vault Synced at ${lastSyncTime}. Click to sync now.` : "Auto Cloud Sync"}
            className="h-8 px-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white flex items-center gap-1.5 text-xs transition cursor-pointer"
          >
            <Cloud className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
            <span className="hidden md:inline text-xs font-medium">
              {syncing ? 'Syncing...' : 'Synced'}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          </button>

          {/* Refresh Action */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title={t.refresh || "Refresh Data"}
            className="h-8 w-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          </button>

          {/* Switch to Mobile Mode */}
          {onSwitchToMobile && (
            <button
              type="button"
              onClick={onSwitchToMobile}
              title="Open Mobile App View"
              className="h-8 px-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Mobile App</span>
            </button>
          )}

          {/* Bilingual Switcher */}
          <div className="h-8 bg-[#0c0f17] border border-white/[0.08] rounded-xl p-0.5 flex items-center">
            <button
              type="button"
              onClick={() => setLang && setLang('en')}
              className={`px-2 h-full rounded-lg text-xs font-medium transition cursor-pointer ${
                lang === 'en' ? 'bg-[#151926] text-emerald-400 shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang && setLang('ta')}
              className={`px-2 h-full rounded-lg text-xs font-medium transition cursor-pointer ${
                lang === 'ta' ? 'bg-[#151926] text-emerald-400 shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              தமிழ்
            </button>
          </div>

          {/* User Profile Avatar */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="h-8 w-8 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] flex items-center justify-center text-xs font-semibold text-slate-200 transition cursor-pointer"
            >
              AR
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-[#10141f] border border-white/[0.1] rounded-2xl shadow-float p-1.5 z-50 text-xs space-y-1 backdrop-blur-xl animate-fade-in">
                <div className="px-3 py-2 border-b border-white/[0.06]">
                  <div className="font-semibold text-white text-xs">Ahas Raaj</div>
                  <div className="text-[11px] text-emerald-400 font-mono">Farm Owner & Admin</div>
                </div>
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); setCurrentView('batches'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-white/[0.04] hover:text-white flex items-center gap-2 font-medium transition cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>Flock Batches</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); setCurrentView('reports'); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-300 hover:bg-white/[0.04] hover:text-white flex items-center gap-2 font-medium transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" />
                  <span>Financial Statement</span>
                </button>
                <div className="h-px bg-white/[0.06] my-1"></div>
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); onLogout && onLogout(); }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 font-medium transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-400" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* ===================================================================== */}
      {/* TIER 2: REFINED HORIZONTAL MODULE NAVIGATION TABS                     */}
      {/* ===================================================================== */}
      <div className="border-t border-white/[0.06] bg-[#0c0f17]/80 backdrop-blur-md">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto py-1 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentView(item.id)}
                className={`py-1.5 px-3 text-xs flex items-center gap-2 rounded-lg cursor-pointer transition-colors relative shrink-0 ${
                  isActive
                    ? 'bg-white/[0.08] text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03] font-medium'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                      isActive
                        ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                        : 'bg-white/[0.05] text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-emerald-400 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
