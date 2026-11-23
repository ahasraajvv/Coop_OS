import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Phone,
  Mail,
  MapPin,
  Search,
  ShoppingCart,
  TrendingUp,
  ExternalLink,
  MessageCircle,
  FileText,
  Download,
  Trash2,
  Edit2,
  X,
  Tag,
  Filter,
  CheckCircle2,
  ChevronRight,
  Plus
} from 'lucide-react';
import {
  formatCurrency,
  formatNumber,
  formatDate,
  exportToCSV,
  CUSTOMER_CATEGORIES,
  CUSTOMER_CATEGORY_LIST,
  getAllSubCategoriesForCategory,
  translations
} from '../utils';

export default function CustomersView({
  customers = [],
  sales = [],
  onDeleteCustomer,
  openModal,
  onPrintInvoice,
  lang = 'en',
  searchQuery = ''
}) {
  const t = translations[lang] || translations.en;
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [localSearch, setLocalSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSubCategory, setSelectedSubCategory] = useState('ALL');

  const activeSearch = searchQuery || localSearch;

  // Compute CRM stats per customer
  const customerStats = useMemo(() => {
    const stats = {};
    sales.forEach((s) => {
      const custId = s.customer?.customer_id || s.customer;
      if (!custId) return;
      if (!stats[custId]) {
        stats[custId] = {
          totalSpent: 0,
          ordersCount: 0,
          totalHens: 0,
          totalRoosters: 0,
          totalKg: 0,
          lastOrderDate: null
        };
      }
      const item = stats[custId];
      item.totalSpent += Number(s.amount) || 0;
      item.ordersCount += 1;
      item.totalHens += Number(s.no_of_hens) || 0;
      item.totalRoosters += Number(s.no_of_roosters) || 0;
      item.totalKg += Number(s.kg) || 0;

      if (!item.lastOrderDate || new Date(s.date) > new Date(item.lastOrderDate)) {
        item.lastOrderDate = s.date;
      }
    });
    return stats;
  }, [sales]);

  // Aggregate Category performance metrics
  const categoryMetrics = useMemo(() => {
    const summary = {
      ALL: { count: customers.length, totalSpent: 0, totalKg: 0, totalBirds: 0 },
      restaurant: { count: 0, totalSpent: 0, totalKg: 0, totalBirds: 0 },
      butcher: { count: 0, totalSpent: 0, totalKg: 0, totalBirds: 0 },
      individual: { count: 0, totalSpent: 0, totalKg: 0, totalBirds: 0 },
      market: { count: 0, totalSpent: 0, totalKg: 0, totalBirds: 0 },
      business: { count: 0, totalSpent: 0, totalKg: 0, totalBirds: 0 }
    };

    customers.forEach((c) => {
      const cat = c.category || 'individual';
      if (!summary[cat]) {
        summary[cat] = { count: 0, totalSpent: 0, totalKg: 0, totalBirds: 0 };
      }
      summary[cat].count += 1;

      const stat = customerStats[c.customer_id];
      if (stat) {
        summary[cat].totalSpent += stat.totalSpent;
        summary[cat].totalKg += stat.totalKg;
        summary[cat].totalBirds += stat.totalHens + stat.totalRoosters;

        summary.ALL.totalSpent += stat.totalSpent;
        summary.ALL.totalKg += stat.totalKg;
        summary.ALL.totalBirds += stat.totalHens + stat.totalRoosters;
      }
    });

    return summary;
  }, [customers, customerStats]);

  // Available sub-categories in scope
  const availableSubCategoriesInScope = useMemo(() => {
    if (selectedCategory === 'ALL') {
      const set = new Set();
      customers.forEach((c) => {
        if (c.sub_category && c.sub_category.trim()) {
          set.add(c.sub_category.trim());
        }
      });
      return Array.from(set);
    }
    return getAllSubCategoriesForCategory(selectedCategory, customers);
  }, [selectedCategory, customers]);

  // Filter customers based on search, category, and sub-category
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const cat = c.category || 'individual';
      const sub = c.sub_category || '';

      if (selectedCategory !== 'ALL' && cat !== selectedCategory) {
        return false;
      }

      if (selectedSubCategory !== 'ALL' && sub !== selectedSubCategory) {
        return false;
      }

      if (activeSearch) {
        const q = activeSearch.toLowerCase();
        const catInfo = CUSTOMER_CATEGORIES[cat];
        return (
          (c.customer_name && c.customer_name.toLowerCase().includes(q)) ||
          (c.contact_number && c.contact_number.includes(q)) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.address && c.address.toLowerCase().includes(q)) ||
          (sub && sub.toLowerCase().includes(q)) ||
          (catInfo && catInfo.label.toLowerCase().includes(q)) ||
          c.customer_id.toString().includes(q)
        );
      }

      return true;
    });
  }, [customers, selectedCategory, selectedSubCategory, activeSearch]);

  const selectedCustomer = customers.find((c) => c.customer_id === selectedCustomerId);
  const selectedCustomerSales = selectedCustomer
    ? sales.filter((s) => (s.customer?.customer_id || s.customer) === selectedCustomer.customer_id)
    : [];

  const handleExportCSV = () => {
    const dataToExport = filteredCustomers.map((c) => {
      const stat = customerStats[c.customer_id] || {
        totalSpent: 0,
        ordersCount: 0,
        totalKg: 0,
        totalHens: 0,
        totalRoosters: 0,
        lastOrderDate: null
      };
      const catInfo = CUSTOMER_CATEGORIES[c.category] || CUSTOMER_CATEGORIES.individual;
      return {
        'Customer ID': c.customer_id,
        'Customer Name': c.customer_name,
        'Category': catInfo.label,
        'Sub-Category': c.sub_category || 'General',
        'Contact Number': c.contact_number,
        Email: c.email || 'N/A',
        Address: c.address || 'N/A',
        'Total Orders': stat.ordersCount,
        'Lifetime Value (INR)': stat.totalSpent,
        'Total Kg Bought': stat.totalKg.toFixed(2),
        'Total Birds Bought': stat.totalHens + stat.totalRoosters,
        'Last Purchase': stat.lastOrderDate || 'None'
      };
    });
    exportToCSV(`CoopOS_Customers_${selectedCategory}`, dataToExport);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Command Bar & Search */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#10141f] p-4 sm:p-5 rounded-2xl border border-white/[0.08] shadow-card">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-white tracking-tight">
                Buyers Directory & Client Ledger
              </h1>
              <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                {filteredCustomers.length} of {customers.length} Accounts
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Wholesale mandis, retail butchers, hotels/restaurants, and direct walk-in farm gate buyers
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search buyer, phone, tag..."
              className="w-full bg-[#0c0f17] text-xs text-white placeholder-slate-500 pl-8 pr-3 py-1.5 rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white text-xs font-medium px-3 py-1.5 rounded-xl border border-white/[0.08] transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          {/* Add Customer */}
          <button
            onClick={() => openModal('customer')}
            className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold px-3.5 py-1.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Add Buyer</span>
          </button>
        </div>
      </header>

      {/* 2. Background Category Tiles */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Commercial Buyer Categories
          </span>
          <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
            Click to filter by buyer segment
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {CUSTOMER_CATEGORY_LIST.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const cMeta = categoryMetrics[cat.id] || { count: 0, totalSpent: 0, totalBirds: 0, totalKg: 0 };

            return (
              <div
                key={cat.id}
                onClick={() => {
                  if (selectedCategory === cat.id) {
                    setSelectedCategory('ALL');
                    setSelectedSubCategory('ALL');
                  } else {
                    setSelectedCategory(cat.id);
                    setSelectedSubCategory('ALL');
                  }
                }}
                className={`relative rounded-2xl p-3.5 border transition-all cursor-pointer text-left select-none shadow-card ${
                  isSelected
                    ? 'bg-emerald-500/[0.06] border-emerald-500/40 ring-1 ring-emerald-500/20'
                    : 'bg-[#10141f] border-white/[0.08] hover:border-white/[0.16] hover:bg-[#151926]'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-emerald-500 text-slate-950 text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-full">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>Active</span>
                  </div>
                )}

                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-lg">{cat.icon}</span>
                  <div>
                    <h3 className="text-xs font-semibold text-white leading-tight">
                      {cat.label}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-sans truncate mt-0.5">
                      {cat.labelTa}
                    </p>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">
                      LTV
                    </span>
                    <span className="text-xs font-bold font-mono text-emerald-400">
                      {formatCurrency(cMeta.totalSpent)}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-slate-300 bg-white/[0.05] px-2 py-0.5 rounded-md border border-white/[0.06]">
                    {cMeta.count} buyers
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Sub-Category Filter Bar */}
      <div className="bg-[#10141f] p-3 rounded-2xl border border-white/[0.08] shadow-card flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span>Filter:</span>
          </span>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedSubCategory('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl font-medium transition cursor-pointer text-xs ${
              selectedCategory === 'ALL'
                ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08] border border-white/[0.06]'
            }`}
          >
            All Segments ({customers.length})
          </button>

          {CUSTOMER_CATEGORY_LIST.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const count = categoryMetrics[cat.id]?.count || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSelectedSubCategory('ALL');
                }}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition cursor-pointer text-xs border ${
                  isSelected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 font-semibold'
                    : 'bg-white/[0.04] text-slate-400 border-white/[0.06] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
                <span className="font-mono text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        {(selectedCategory !== 'ALL' || selectedSubCategory !== 'ALL' || localSearch) && (
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('ALL');
              setSelectedSubCategory('ALL');
              setLocalSearch('');
            }}
            className="text-xs font-medium text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* 4. Sub-Categories Granular Pill Filter */}
      {availableSubCategoriesInScope.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs">
          <span className="text-xs font-medium text-slate-400 mr-1 flex items-center gap-1">
            <Tag className="w-3 h-3 text-slate-500" />
            <span>Tag:</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedSubCategory('ALL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
              selectedSubCategory === 'ALL'
                ? 'bg-emerald-500 text-slate-950 font-semibold'
                : 'bg-white/[0.04] text-slate-400 border border-white/[0.06] hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            All Tags
          </button>

          {availableSubCategoriesInScope.map((sub) => {
            const isSubSelected = selectedSubCategory === sub;
            const matchCount = customers.filter((c) => {
              const matchesCat = selectedCategory === 'ALL' || (c.category || 'individual') === selectedCategory;
              return matchesCat && c.sub_category === sub;
            }).length;

            return (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubCategory(sub)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs transition cursor-pointer border ${
                  isSubSelected
                    ? 'bg-emerald-500 text-slate-950 font-semibold border-emerald-400'
                    : 'bg-white/[0.04] text-slate-300 border-white/[0.06] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span>{sub}</span>
                {matchCount > 0 && <span className="text-[10px] font-mono opacity-75">({matchCount})</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* 5. Customer CRM Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredCustomers.length > 0 ? (
          filteredCustomers.map((c) => {
            const stat = customerStats[c.customer_id] || {
              totalSpent: 0,
              ordersCount: 0,
              totalHens: 0,
              totalRoosters: 0,
              totalKg: 0,
              lastOrderDate: null
            };
            const cleanPhone = c.contact_number?.replace(/\D/g, '') || '';
            const catInfo = CUSTOMER_CATEGORIES[c.category] || CUSTOMER_CATEGORIES.individual;

            return (
              <div
                key={c.customer_id}
                onClick={() => setSelectedCustomerId(c.customer_id)}
                className={`bg-[#10141f] rounded-2xl p-5 border transition-all duration-150 cursor-pointer flex flex-col justify-between shadow-card ${
                  selectedCustomerId === c.customer_id
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                    : 'border-white/[0.08] hover:border-white/[0.16] hover:bg-[#151926]'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                        {c.customer_name ? c.customer_name.slice(0, 2).toUpperCase() : 'CU'}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white leading-snug">
                          {c.customer_name}
                        </h3>
                        <span className="text-[11px] font-mono text-slate-400">
                          ID: #{c.customer_id.toString().padStart(4, '0')}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal('customer', c);
                        }}
                        title="Edit Buyer Account"
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                        {stat.ordersCount} Orders
                      </span>
                    </div>
                  </div>

                  {/* Category & Sub-Category Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${catInfo.badgeClass}`}
                    >
                      <span>{catInfo.icon}</span>
                      <span>{catInfo.label}</span>
                    </span>

                    {c.sub_category && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.05] text-slate-300 border border-white/[0.08]">
                        <Tag className="w-2.5 h-2.5 text-slate-400" />
                        <span>{c.sub_category}</span>
                      </span>
                    )}
                  </div>

                  {/* Contact Links */}
                  <div className="space-y-1.5 text-xs text-slate-400 mb-3 bg-[#0c0f17] p-3 rounded-xl border border-white/[0.06]">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-300 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-500" />
                        {c.contact_number}
                      </span>
                      <div className="flex items-center gap-1">
                        <a
                          href={`tel:${c.contact_number}`}
                          onClick={(e) => e.stopPropagation()}
                          title="Call Buyer"
                          className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-white/[0.06] rounded"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/91${cleanPhone.slice(-10)}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title="Chat on WhatsApp"
                            className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>

                    {c.email && c.email !== 'no-email@farm.com' && (
                      <div className="flex items-center gap-1.5 text-slate-400 truncate">
                        <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{c.email}</span>
                      </div>
                    )}

                    {c.address && c.address !== 'Farm Walk-in' && (
                      <div className="flex items-center gap-1.5 text-slate-400 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </div>
                    )}
                  </div>

                  {/* LTV & Off-take Metrics */}
                  <div className="grid grid-cols-2 gap-2 text-center text-xs mb-3">
                    <div className="bg-emerald-500/[0.06] p-2.5 rounded-xl border border-emerald-500/20">
                      <span className="text-[10px] text-emerald-400 font-medium uppercase tracking-wider block">
                        Lifetime LTV
                      </span>
                      <span className="text-base font-bold text-emerald-300 font-mono mt-0.5 block">
                        {formatCurrency(stat.totalSpent)}
                      </span>
                    </div>

                    <div className="bg-white/[0.03] p-2.5 rounded-xl border border-white/[0.06]">
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">
                        Birds Bought
                      </span>
                      <span className="text-base font-bold text-slate-200 font-mono mt-0.5 block">
                        {formatNumber(stat.totalHens + stat.totalRoosters)}
                        {stat.totalKg > 0 && (
                          <span className="text-[10px] text-slate-400 font-normal"> ({stat.totalKg.toFixed(1)}kg)</span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500 font-mono">
                    Last: {stat.lastOrderDate ? formatDate(stat.lastOrderDate) : 'Never'}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCustomerId(c.customer_id);
                    }}
                    className="font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Orders</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-16 bg-[#10141f] rounded-2xl border border-white/[0.08] text-center p-6 space-y-2">
            <Users className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-white">
              No buyer accounts found in this segment
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              No customer records match the active category, sub-category, or search keywords.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedSubCategory('ALL');
                setLocalSearch('');
              }}
              className="mt-2 text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* 6. Customer Detail Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-md no-print">
          <div className="w-full max-w-xl bg-[#10141f] border-l border-white/[0.08] h-full shadow-float flex flex-col justify-between overflow-y-auto animate-fade-in">
            {/* Drawer Header */}
            <div>
              <div className="p-5 border-b border-white/[0.08] flex items-center justify-between sticky top-0 bg-[#151926] z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/[0.08] text-emerald-400 flex items-center justify-center font-bold text-sm">
                    {selectedCustomer.customer_name ? selectedCustomer.customer_name.slice(0, 2).toUpperCase() : 'CU'}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {selectedCustomer.customer_name}
                    </h3>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Account #{selectedCustomer.customer_id.toString().padStart(4, '0')} • {selectedCustomer.contact_number}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCustomerId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="p-6 space-y-6">
                {/* Category & Background Classification Card */}
                <div className="bg-[#0c0f17] p-4 rounded-xl border border-white/[0.06] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Business Background:</span>
                    {(() => {
                      const catInfo = CUSTOMER_CATEGORIES[selectedCustomer.category] || CUSTOMER_CATEGORIES.individual;
                      return (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${catInfo.badgeClass}`}>
                          <span>{catInfo.icon}</span>
                          <span>{catInfo.label}</span>
                        </span>
                      );
                    })()}
                  </div>

                  {selectedCustomer.sub_category && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium">Sub-Category Tag:</span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/[0.06] text-slate-200 border border-white/[0.08]">
                        <Tag className="w-3 h-3 text-slate-400" />
                        <span>{selectedCustomer.sub_category}</span>
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between pt-1 border-t border-white/[0.06]">
                    <span className="text-slate-400">Phone:</span>
                    <span className="font-semibold text-white font-mono">{selectedCustomer.contact_number}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Email:</span>
                    <span className="text-slate-300">{selectedCustomer.email || 'N/A'}</span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Billing Address:</span>
                    <span className="text-slate-300 text-right max-w-[280px]">
                      {selectedCustomer.address || 'Farm Walk-in Customer'}
                    </span>
                  </div>
                </div>

                {/* Purchase Summary */}
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-emerald-500/[0.06] p-3 rounded-xl border border-emerald-500/20">
                    <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider block">Lifetime LTV</span>
                    <span className="text-base font-bold text-emerald-300 font-mono mt-1 block">
                      {formatCurrency(
                        selectedCustomerSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0)
                      )}
                    </span>
                  </div>
                  <div className="bg-white/[0.03] p-3 rounded-xl border border-white/[0.06]">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Orders</span>
                    <span className="text-base font-bold text-white font-mono mt-1 block">
                      {selectedCustomerSales.length}
                    </span>
                  </div>
                  <div className="bg-sky-500/[0.06] p-3 rounded-xl border border-sky-500/20">
                    <span className="text-[10px] text-sky-400 font-semibold uppercase tracking-wider block">Birds</span>
                    <span className="text-base font-bold text-sky-300 font-mono mt-1 block">
                      {selectedCustomerSales.reduce(
                        (sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
                        0
                      )}
                    </span>
                  </div>
                </div>

                {/* Sales Ledger for this Customer */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                      Itemized Orders ({selectedCustomerSales.length})
                    </h4>
                    <button
                      onClick={() => openModal('sale', { customer: selectedCustomer.customer_id })}
                      className="text-xs font-medium text-emerald-400 hover:underline cursor-pointer"
                    >
                      + Create Sale
                    </button>
                  </div>

                  {selectedCustomerSales.length > 0 ? (
                    <div className="space-y-2">
                      {selectedCustomerSales.map((s) => (
                        <div
                          key={s.id}
                          className="p-3 bg-[#0c0f17] border border-white/[0.06] rounded-xl flex items-center justify-between text-xs font-mono"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="bg-white/[0.06] text-slate-300 font-semibold px-1.5 py-0.5 rounded text-[10px]">
                                Batch #{s.batch?.batch_no || s.batch}
                              </span>
                              <span className="font-medium text-slate-200 font-sans">{formatDate(s.date)}</span>
                              <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans ${
                                s.sale_type === 'breeding' ? 'bg-amber-500/10 text-amber-300' : 'bg-emerald-500/10 text-emerald-300'
                              }`}>
                                {s.sale_type === 'breeding' ? 'Breeding' : 'Meat'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1 font-sans">
                              {s.no_of_hens} Hens, {s.no_of_roosters} Roosters {s.kg ? `• ${s.kg} Kg` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-bold text-emerald-400 text-sm">
                              +{formatCurrency(s.amount)}
                            </span>
                            <button
                              onClick={() => onPrintInvoice(s)}
                              title="Print Invoice / Cash Memo"
                              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 text-center py-4 bg-[#0c0f17] rounded-xl border border-white/[0.06]">
                      No sales recorded for this customer yet.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-5 border-t border-white/[0.08] bg-[#0c0f17] flex items-center justify-between sticky bottom-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openModal('customer', selectedCustomer)}
                  className="text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] hover:bg-white/[0.06] transition cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete customer "${selectedCustomer.customer_name}"?`)) {
                      onDeleteCustomer(selectedCustomer.customer_id);
                      setSelectedCustomerId(null);
                    }
                  }}
                  className="text-xs font-medium text-rose-400 hover:text-rose-300 flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-rose-500/10 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
              <button
                onClick={() => setSelectedCustomerId(null)}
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
