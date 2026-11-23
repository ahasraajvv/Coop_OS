import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  isAuthenticated,
  logout,
  fetchBatches,
  createBatch,
  updateBatch,
  deleteBatch,
  fetchBatchFullMetrics,
  fetchCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  fetchSales,
  createSale,
  updateSale,
  deleteSale,
  fetchExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  fetchInfraExpenses,
  createInfraExpense,
  updateInfraExpense,
  deleteInfraExpense,
  fetchMortalityLogs,
  createMortality,
  updateMortality,
  deleteMortality
} from './api';
import TopNavbar from './components/TopNavbar';

import DashboardView from './components/DashboardView';
import BatchesView from './components/BatchesView';
import CustomersView from './components/CustomersView';
import SalesView from './components/SalesView';
import ExpensesView from './components/ExpensesView';
import MortalityView from './components/MortalityView';
import ReportsView from './components/ReportsView';
import BatchCalculatorView from './components/BatchCalculatorView';
import ReinvestmentView from './components/ReinvestmentView';
import VaccinationBoard from './components/VaccinationBoard';
import LoginView from './components/LoginView';
import InvoiceModal from './components/InvoiceModal';
import MobileAppView from './components/MobileAppView';
import {
  AddBatchModal,
  CreateSaleModal,
  RecordExpenseModal,
  AddCustomerModal,
  LogMortalityModal
} from './components/Modals';
import Toast from './components/Toast';

export default function App() {
  const [authed, setAuthed] = useState(isAuthenticated());
  const [lang, setLang] = useState(() => localStorage.getItem('coopOS_lang') || 'en');
  const [isMobileMode, setIsMobileMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('mode') === 'desktop') return false;
      if (urlParams.get('mode') === 'mobile' || window.location.hash.includes('mobile')) return true;
      return window.innerWidth < 768;
    }
    return false;
  });
  const [currentView, setCurrentView] = useState(() => {
    const hash = (typeof window !== 'undefined' ? window.location.hash.replace('#', '') : '');
    const validViews = ['sales', 'expenses', 'reinvestment', 'customers', 'mortality', 'vaccinations', 'reports', 'dashboard', 'batches', 'calculator'];
    return validViews.includes(hash) ? hash : 'sales';
  });

  const handleNavigateView = (view) => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      window.location.hash = view;
    }
  };

  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'mobile') {
        setIsMobileMode(true);
        return;
      }
      const validViews = ['sales', 'expenses', 'reinvestment', 'customers', 'mortality', 'vaccinations', 'reports', 'dashboard', 'batches', 'calculator'];
      if (validViews.includes(hash)) {
        setCurrentView(hash);
      }
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('ALL');
  const [selectedBatchNo, setSelectedBatchNo] = useState(null);

  // Entities
  const [batches, setBatches] = useState([]);
  const [batchMetrics, setBatchMetrics] = useState({});
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [infraExpenses, setInfraExpenses] = useState([]);
  const [mortalityLogs, setMortalityLogs] = useState([]);

  // Modals & Feedback
  const [activeModal, setActiveModal] = useState(null); // 'batch' | 'sale' | 'expense' | 'customer' | 'mortality' | 'invoice'
  const [modalInitialData, setModalInitialData] = useState(null);
  const [printableSale, setPrintableSale] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleLangChange = (newLang) => {
    setLang(newLang);
    localStorage.setItem('coopOS_lang', newLang);
  };

  // Auth Error Listener (401 from API)
  useEffect(() => {
    const handleAuthError = () => {
      setAuthed(false);
      showToast('Session expired. Please log in again.', 'error');
    };
    window.addEventListener('coop_auth_error', handleAuthError);
    return () => window.removeEventListener('coop_auth_error', handleAuthError);
  }, []);

  // Main Data Fetcher
  const loadAllData = useCallback(async () => {
    if (!isAuthenticated()) return;
    setLoading(true);
    try {
      const [
        fetchedBatches,
        fetchedCustomers,
        fetchedSales,
        fetchedExpenses,
        fetchedInfra,
        fetchedMortality
      ] = await Promise.all([
        fetchBatches().catch(() => []),
        fetchCustomers().catch(() => []),
        fetchSales().catch(() => []),
        fetchExpenses().catch(() => []),
        fetchInfraExpenses().catch(() => []),
        fetchMortalityLogs().catch(() => [])
      ]);

      setBatches(fetchedBatches);
      setCustomers(fetchedCustomers);
      setSales(fetchedSales);
      setExpenses(fetchedExpenses);
      setInfraExpenses(fetchedInfra);
      setMortalityLogs(fetchedMortality);

      // Compute deep metrics for each batch locally (instant 0ms, zero extra network roundtrips)
      const metricsMap = {};
      fetchedBatches.forEach((b) => {
        const bNo = b.batch_no;
        const bSales = fetchedSales.filter(
          (s) => (s.batch?.batch_no ?? s.batch)?.toString() === bNo?.toString()
        );
        const bExpenses = fetchedExpenses.filter(
          (e) => (e.batch?.batch_no ?? e.batch)?.toString() === bNo?.toString()
        );
        const bDeaths = fetchedMortality.filter(
          (m) => (m.batch?.batch_no ?? m.batch)?.toString() === bNo?.toString()
        );

        const revenue = bSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
        const feedExpense = bExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        const chickCost = Number(b.buying_price) || 0;
        const totalExpense = chickCost + feedExpense;
        const pnl = revenue - totalExpense;

        const totalDead = bDeaths.reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);
        const totalSold = bSales.reduce(
          (sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
          0
        );
        const placed = Number(b.no_of_chicks) || 0;
        const remaining = Math.max(0, placed - totalDead - totalSold);
        const mortalityRate = placed > 0 ? (totalDead / placed) * 100 : 0;

        // Group weekly sales for chart
        const weeklyMap = {};
        bSales.forEach((s) => {
          if (!s.date) return;
          const d = new Date(s.date);
          const wk = `Wk ${Math.ceil(d.getDate() / 7)}`;
          weeklyMap[wk] = (weeklyMap[wk] || 0) + (Number(s.amount) || 0);
        });
        const weekly_sales = Object.entries(weeklyMap).map(([week, total_amount]) => ({
          week,
          total_amount
        }));

        metricsMap[bNo] = {
          pnl: {
            revenue,
            expense: feedExpense,
            profit_or_loss: pnl,
            status: pnl > 0 ? 'Profit' : pnl < 0 ? 'Loss' : 'Break-Even'
          },
          mortality: {
            mortality_rate: mortalityRate,
            no_of_deaths: totalDead,
            total_sold: totalSold,
            Remaining_chicks: remaining
          },
          weekly: { weekly_sales }
        };
      });
      setBatchMetrics(metricsMap);
      return {
        batches: fetchedBatches,
        customers: fetchedCustomers,
        sales: fetchedSales,
        expenses: fetchedExpenses,
        infraExpenses: fetchedInfra,
        mortalityLogs: fetchedMortality
      };
    } catch (err) {
      console.error('Error fetching farm data:', err);
      showToast('Failed to load farm data from backend', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authed) {
      loadAllData();
    }
  }, [authed, loadAllData]);

  // Aggregate Executive Metrics
  const summaryMetrics = useMemo(() => {
    const totalRevenue = sales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    const totalBatchExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalInfraExpenses = infraExpenses.reduce((sum, ie) => sum + (Number(ie.amount) || 0), 0);
    const totalChickBuyingCost = batches.reduce((sum, b) => sum + (Number(b.buying_price) || 0), 0);
    const totalExpenses = totalChickBuyingCost + totalBatchExpenses + totalInfraExpenses;
    const netProfit = totalRevenue - totalExpenses;

    const totalChicksBought = batches.reduce((sum, b) => sum + (Number(b.no_of_chicks) || 0), 0);
    const totalDeaths = mortalityLogs.reduce((sum, m) => sum + (Number(m.no_of_deaths) || 0), 0);
    const totalSoldBirds = sales.reduce(
      (sum, s) => sum + (Number(s.no_of_hens) || 0) + (Number(s.no_of_roosters) || 0),
      0
    );
    const totalRemainingChicks = Math.max(0, totalChicksBought - totalDeaths - totalSoldBirds);
    const mortalityPercent =
      totalChicksBought > 0 ? (totalDeaths / totalChicksBought) * 100 : 0;

    return {
      totalRevenue,
      totalBatchExpenses,
      totalInfraExpenses,
      totalExpenses,
      netProfit,
      totalChicksBought,
      totalDeaths,
      totalSoldBirds,
      totalRemainingChicks,
      mortalityPercent,
      batchesCount: batches.length,
      customersCount: customers.length,
      salesCount: sales.length
    };
  }, [batches, sales, expenses, infraExpenses, mortalityLogs]);

  // Modal Handlers
  const openModal = (type, data = null) => {
    setModalInitialData(data);
    setActiveModal(type);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalInitialData(null);
  };

  const handlePrintInvoice = (sale) => {
    setPrintableSale(sale);
    setActiveModal('invoice');
  };

  // CRUD Actions (Create & Edit)
  const handleSaveBatch = async (payload) => {
    try {
      if (payload.isEditing) {
        await updateBatch(payload.batch_no, {
          date: payload.date,
          no_of_chicks: payload.no_of_chicks,
          buying_price: payload.buying_price
        });
        showToast(`Batch #${payload.batch_no} details updated.`);
      } else {
        await createBatch(payload);
        showToast(`Batch #${payload.batch_no} created successfully!`);
      }
      closeModal();
      loadAllData();
    } catch (err) {
      console.error('Error saving batch:', err);
      showToast(`Error saving batch: ${err.message}`, 'error');
      throw err;
    }
  };

  const handleDeleteBatch = async (batchNo) => {
    try {
      await deleteBatch(batchNo);
      showToast(`Batch #${batchNo} deleted.`);
      loadAllData();
    } catch (err) {
      showToast(`Error deleting batch: ${err.message}`, 'error');
    }
  };

  const handleSaveSale = async (payload) => {
    try {
      if (payload.id) {
        await updateSale(payload.id, {
          batch: payload.batch,
          customer: payload.customer,
          date: payload.date,
          sale_type: payload.sale_type,
          payment_method: payload.payment_method || 'cash',
          no_of_hens: payload.no_of_hens,
          no_of_roosters: payload.no_of_roosters,
          kg: payload.kg,
          price_per_kg: payload.price_per_kg,
          price_per_bird: payload.price_per_bird,
          amount: payload.amount
        });
        showToast(`Sale #INV-${payload.id} updated successfully!`);
        closeModal();
        loadAllData();
      } else {
        const newSale = await createSale(payload);
        showToast(`Sale recorded successfully! +₹${payload.amount}`);
        closeModal();
        const refreshedData = await loadAllData();
        if (newSale && newSale.id) {
          const fullSale =
            refreshedData?.sales?.find((s) => s.id === newSale.id) || newSale;
          handlePrintInvoice(fullSale);
        }
      }
    } catch (err) {
      console.error('Error saving sale:', err);
      showToast(`Error saving sale: ${err.message}`, 'error');
      throw err;
    }
  };

  const handleDeleteSale = async (saleId) => {
    try {
      await deleteSale(saleId);
      showToast('Sale entry removed.');
      loadAllData();
    } catch (err) {
      showToast(`Error deleting sale: ${err.message}`, 'error');
    }
  };

  const handleSaveExpense = async (payload) => {
    try {
      let bodyData;
      if (payload.bill_image instanceof File) {
        const fd = new FormData();
        if (payload.date) fd.append('date', payload.date);
        if (payload.expense_type) fd.append('expense_type', payload.expense_type);
        if (payload.amount) fd.append('amount', payload.amount);
        if (payload.notes !== undefined) fd.append('notes', payload.notes || '');
        if (!payload.isInfra && payload.batch) fd.append('batch', payload.batch);
        fd.append('bill_image', payload.bill_image);
        bodyData = fd;
      } else {
        bodyData = {
          date: payload.date,
          expense_type: payload.expense_type,
          amount: payload.amount,
          notes: payload.notes || ''
        };
        if (!payload.isInfra && payload.batch) {
          bodyData.batch = payload.batch;
        }
      }

      if (payload.isInfra) {
        if (payload.id) {
          await updateInfraExpense(payload.id, bodyData);
          showToast(`Infra expense updated: ${payload.expense_type}`);
        } else {
          await createInfraExpense(bodyData);
          showToast(`Infra expense logged: ${payload.expense_type}`);
        }
      } else {
        if (payload.id) {
          await updateExpense(payload.id, bodyData);
          showToast(`Batch #${payload.batch} expense updated: ${payload.expense_type}`);
        } else {
          await createExpense(bodyData);
          showToast(`Batch #${payload.batch} expense saved: ${payload.expense_type}`);
        }
      }
      closeModal();
      loadAllData();
    } catch (err) {
      console.error('Error saving expense:', err);
      showToast(`Error saving expense: ${err.message}`, 'error');
      throw err;
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    await deleteExpense(expenseId);
    showToast('Expense entry deleted.');
    loadAllData();
  };

  const handleDeleteInfraExpense = async (infraId) => {
    await deleteInfraExpense(infraId);
    showToast('Infrastructure expense deleted.');
    loadAllData();
  };

  const handleSaveCustomer = async (payload) => {
    try {
      if (payload.customer_id) {
        await updateCustomer(payload.customer_id, {
          customer_name: payload.customer_name,
          contact_number: payload.contact_number,
          email: payload.email,
          address: payload.address,
          category: payload.category || 'individual',
          sub_category: payload.sub_category || ''
        });
        showToast(`Buyer account "${payload.customer_name}" updated.`);
      } else {
        await createCustomer({
          ...payload,
          category: payload.category || 'individual',
          sub_category: payload.sub_category || ''
        });
        showToast(`Buyer account "${payload.customer_name}" added!`);
      }
      closeModal();
      loadAllData();
    } catch (err) {
      console.error('Error saving customer:', err);
      showToast(`Error saving customer: ${err.message}`, 'error');
      throw err;
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    try {
      await deleteCustomer(customerId);
      showToast('Customer account deleted.');
      loadAllData();
    } catch (err) {
      showToast(`Error deleting customer: ${err.message}`, 'error');
    }
  };

  const handleSaveMortality = async (payload) => {
    try {
      if (payload.id) {
        await updateMortality(payload.id, {
          batch: payload.batch,
          date: payload.date,
          no_of_deaths: payload.no_of_deaths,
          reason_of_death: payload.reason_of_death
        });
        showToast(`Mortality incident updated (${payload.no_of_deaths} deaths)`);
      } else {
        await createMortality(payload);
        showToast(`Mortality incident logged (${payload.no_of_deaths} deaths)`);
      }
      closeModal();
      loadAllData();
    } catch (err) {
      console.error('Error saving mortality:', err);
      showToast(`Error saving mortality: ${err.message}`, 'error');
      throw err;
    }
  };

  const handleDeleteMortality = async (mortalityId) => {
    await deleteMortality(mortalityId);
    showToast('Mortality entry removed.');
    loadAllData();
  };

  const handleLogout = async () => {
    await logout();
    setAuthed(false);
    showToast('Logged out of CoopOS.');
  };

  if (!authed) {
    return (
      <LoginView
        onLoginSuccess={() => setAuthed(true)}
        lang={lang}
        setLang={handleLangChange}
      />
    );
  }

  // Mobile App Dedicated Interface
  if (isMobileMode) {
    return (
      <div className="min-h-screen bg-[#090b10] text-slate-100 flex flex-col font-sans">
        <MobileAppView
          batches={batches}
          batchMetrics={batchMetrics}
          sales={sales}
          expenses={expenses}
          infraExpenses={infraExpenses}
          customers={customers}
          mortalityLogs={mortalityLogs}
          summaryMetrics={summaryMetrics}
          loading={loading}
          onRefresh={loadAllData}
          onSaveSale={handleSaveSale}
          onSaveExpense={handleSaveExpense}
          onOpenInvoice={(sale) => {
            setPrintableSale(sale);
            setActiveModal('invoice');
          }}
          onSwitchToDesktop={() => {
            setIsMobileMode(false);
            if (typeof window !== 'undefined' && window.location.hash === '#mobile') {
              window.location.hash = '';
            }
          }}
          lang={lang}
          setLang={handleLangChange}
          onLogout={handleLogout}
        />

        {/* Invoice Generator Modal if triggered from mobile */}
        {activeModal === 'invoice' && printableSale && (
          <InvoiceModal
            sale={printableSale}
            customers={customers}
            onClose={closeModal}
          />
        )}

        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100 flex flex-col font-sans selection:bg-emerald-500/20 selection:text-emerald-400">
      {/* Universal Top Bar (Replaces Sidebar) */}
      <TopNavbar
        currentView={currentView}
        setCurrentView={handleNavigateView}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedBatchFilter={selectedBatchFilter}
        setSelectedBatchFilter={setSelectedBatchFilter}
        batches={batches}
        batchMetrics={batchMetrics}
        sales={sales}
        expenses={expenses}
        mortalityLogs={mortalityLogs}
        customers={customers}
        onRefresh={loadAllData}
        loading={loading}
        openModal={openModal}
        lang={lang}
        setLang={handleLangChange}
        onLogout={handleLogout}
        onSwitchToMobile={() => setIsMobileMode(true)}
      />

      {/* Main Full-Width Workstation Canvas */}
      <main className="flex-1 max-w-[1720px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {currentView === 'dashboard' && (
            <DashboardView
              batches={batches}
              batchMetrics={batchMetrics}
              sales={sales}
              expenses={expenses}
              infraExpenses={infraExpenses}
              mortalityLogs={mortalityLogs}
              summaryMetrics={summaryMetrics}
              selectedBatchFilter={selectedBatchFilter}
              setSelectedBatchFilter={setSelectedBatchFilter}
              onSelectBatch={(bNo) => {
                setSelectedBatchFilter(bNo);
                setSelectedBatchNo(bNo);
                setCurrentView('batches');
              }}
              onNavigateToView={setCurrentView}
              showToast={showToast}
              openModal={openModal}
              lang={lang}
            />
          )}

          {currentView === 'vaccinations' && (
            <VaccinationBoard
              batches={batches}
              selectedBatchNo={selectedBatchNo}
              setSelectedBatchNo={setSelectedBatchNo}
              showToast={showToast}
              lang={lang}
            />
          )}

          {currentView === 'batches' && (
            <BatchesView
              batches={batches}
              batchMetrics={batchMetrics}
              sales={sales}
              expenses={expenses}
              mortalityLogs={mortalityLogs}
              selectedBatchNo={selectedBatchNo}
              setSelectedBatchNo={setSelectedBatchNo}
              onDeleteBatch={handleDeleteBatch}
              openModal={openModal}
              lang={lang}
              searchQuery={searchQuery}
            />
          )}

          {currentView === 'customers' && (
            <CustomersView
              customers={customers}
              sales={sales}
              onDeleteCustomer={handleDeleteCustomer}
              openModal={openModal}
              onPrintInvoice={handlePrintInvoice}
              lang={lang}
              searchQuery={searchQuery}
            />
          )}

          {currentView === 'sales' && (
            <SalesView
              sales={sales}
              batches={batches}
              customers={customers}
              expenses={expenses}
              infraExpenses={infraExpenses}
              mortalityLogs={mortalityLogs}
              onDeleteSale={handleDeleteSale}
              openModal={openModal}
              onPrintInvoice={handlePrintInvoice}
              selectedBatchFilter={selectedBatchFilter}
              setSelectedBatchFilter={setSelectedBatchFilter}
              searchQuery={searchQuery}
              onNavigateToView={setCurrentView}
              lang={lang}
            />
          )}

          {currentView === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              infraExpenses={infraExpenses}
              batches={batches}
              sales={sales}
              mortalityLogs={mortalityLogs}
              onDeleteExpense={handleDeleteExpense}
              onDeleteInfraExpense={handleDeleteInfraExpense}
              openModal={openModal}
              selectedBatchFilter={selectedBatchFilter}
              setSelectedBatchFilter={setSelectedBatchFilter}
              searchQuery={searchQuery}
              onNavigateToView={setCurrentView}
              lang={lang}
            />
          )}

          {currentView === 'mortality' && (
            <MortalityView
              mortalityLogs={mortalityLogs}
              batches={batches}
              summaryMetrics={summaryMetrics}
              onDeleteMortality={handleDeleteMortality}
              openModal={openModal}
              selectedBatchFilter={selectedBatchFilter}
              setSelectedBatchFilter={setSelectedBatchFilter}
              searchQuery={searchQuery}
              lang={lang}
            />
          )}

          {currentView === 'reports' && (
            <ReportsView
              batches={batches}
              batchMetrics={batchMetrics}
              sales={sales}
              expenses={expenses}
              infraExpenses={infraExpenses}
              customers={customers}
              mortalityLogs={mortalityLogs}
              summaryMetrics={summaryMetrics}
              lang={lang}
            />
          )}

          {currentView === 'reinvestment' && (
            <ReinvestmentView
              batches={batches}
              sales={sales}
              expenses={expenses}
              infraExpenses={infraExpenses}
              mortalityLogs={mortalityLogs}
              customers={customers}
              selectedBatchFilter={selectedBatchFilter}
              setSelectedBatchFilter={setSelectedBatchFilter}
              openModal={openModal}
              lang={lang}
            />
          )}

          {currentView === 'calculator' && (
            <BatchCalculatorView
              batches={batches}
              expenses={expenses}
              mortalityLogs={mortalityLogs}
              sales={sales}
              lang={lang}
            />
          )}
        </main>

      {/* Interactive Business Entry Modals */}
      {activeModal === 'batch' && (
        <AddBatchModal
          isOpen={true}
          onClose={closeModal}
          onSubmit={handleSaveBatch}
          batches={batches}
          initialData={modalInitialData}
        />
      )}

      {activeModal === 'sale' && (
        <CreateSaleModal
          isOpen={true}
          onClose={closeModal}
          onSubmit={handleSaveSale}
          batches={batches}
          customers={customers}
          batchMetrics={batchMetrics}
          openQuickCustomerModal={() => openModal('customer')}
          initialData={modalInitialData}
        />
      )}

      {activeModal === 'expense' && (
        <RecordExpenseModal
          isOpen={true}
          onClose={closeModal}
          onSubmit={handleSaveExpense}
          batches={batches}
          initialData={modalInitialData}
        />
      )}

      {activeModal === 'customer' && (
        <AddCustomerModal
          isOpen={true}
          onClose={closeModal}
          onSubmit={handleSaveCustomer}
          customers={customers}
          initialData={modalInitialData}
        />
      )}

      {activeModal === 'mortality' && (
        <LogMortalityModal
          isOpen={true}
          onClose={closeModal}
          onSubmit={handleSaveMortality}
          batches={batches}
          initialData={modalInitialData}
        />
      )}

      {/* Invoice Generator Modal */}
      {activeModal === 'invoice' && printableSale && (
        <InvoiceModal
          sale={printableSale}
          customers={customers}
          onClose={closeModal}
        />
      )}

      {/* Toast Feedback */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
