import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  Syringe,
  Droplets,
  Eye,
  Scissors,
  Check,
  RotateCcw,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  Activity,
  Layers,
  FileSpreadsheet,
  Info
} from 'lucide-react';
import { fetchBatchVaccinations, toggleVaccination, updateVaccination } from '../api';
import { formatDate, translations } from '../utils';

export default function VaccinationBoard({
  batches,
  selectedBatchNo,
  setSelectedBatchNo,
  showToast,
  lang
}) {
  const t = translations[lang] || translations.en;

  const currentBatch = useMemo(() => {
    if (!batches || batches.length === 0) return null;
    const found = batches.find((b) => b.batch_no === selectedBatchNo);
    return found || batches[batches.length - 1];
  }, [batches, selectedBatchNo]);

  const [vaccines, setVaccines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'COMPLETED'
  const [administerModal, setAdministerModal] = useState({ open: false, record: null, date: '' });

  // Calculate current age of the flock in days
  const flockAgeDays = useMemo(() => {
    if (!currentBatch || !currentBatch.date) return 0;
    const start = new Date(currentBatch.date);
    const today = new Date();
    const diffTime = today - start;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }, [currentBatch]);

  // Load vaccinations for the current batch
  const loadVaccinations = async () => {
    if (!currentBatch) return;
    setLoading(true);
    try {
      const data = await fetchBatchVaccinations(currentBatch.batch_no);
      setVaccines(data);
    } catch (err) {
      console.error('Error fetching vaccinations:', err);
      showToast && showToast('Failed to load vaccination schedule', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVaccinations();
  }, [currentBatch?.batch_no]);

  // Handle Mark Done / Undo
  const handleToggle = async (v, customDate = null) => {
    try {
      let targetDate = null;
      if (!v.is_completed) {
        targetDate = customDate || new Date().toISOString().slice(0, 10);
      }
      const updated = await toggleVaccination(v.id, targetDate);
      setVaccines((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (updated.is_completed) {
        showToast && showToast(`Milestone recorded: ${v.vaccine_name}`);
      } else {
        showToast && showToast(`Milestone reverted to pending: ${v.vaccine_name}`, 'info');
      }
    } catch (err) {
      showToast && showToast('Error updating milestone: ' + err.message, 'error');
    }
  };

  // Open custom date modal
  const openAdministerDialog = (v) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    setAdministerModal({ open: true, record: v, date: todayStr });
  };

  const confirmAdministerDialog = async () => {
    if (!administerModal.record) return;
    await handleToggle(administerModal.record, administerModal.date);
    setAdministerModal({ open: false, record: null, date: '' });
  };

  // Metrics
  const completedCount = vaccines.filter((v) => v.is_completed).length;
  const totalCount = vaccines.length;
  const protectionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Identify next upcoming or overdue vaccine
  const nextVaccine = useMemo(() => {
    const pending = vaccines.filter((v) => !v.is_completed);
    if (pending.length === 0) return null;
    return pending.sort((a, b) => a.day - b.day)[0];
  }, [vaccines]);

  // Filtered list
  const filteredVaccines = useMemo(() => {
    if (filter === 'COMPLETED') return vaccines.filter((v) => v.is_completed);
    if (filter === 'PENDING') return vaccines.filter((v) => !v.is_completed);
    return vaccines;
  }, [vaccines, filter]);

  // Export CSV
  const handleExportCSV = () => {
    if (!vaccines || vaccines.length === 0 || !currentBatch) return;
    const headers = [
      'Day Milestone',
      'Scheduled Date',
      'Vaccine / Procedure',
      'Dosage',
      'Target Disease / Purpose',
      'Delivery Route',
      'Status',
      'Administered Date'
    ];
    const rows = vaccines.map((v) => [
      `Day ${v.day}`,
      v.scheduled_date,
      `"${v.vaccine_name.replace(/"/g, '""')}"`,
      `"${(v.dosage || '').replace(/"/g, '""')}"`,
      `"${(v.disease || '').replace(/"/g, '""')}"`,
      `"${(v.route || '').replace(/"/g, '""')}"`,
      v.is_completed ? 'Completed' : 'Pending',
      v.administered_date || ''
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Batch_${currentBatch.batch_no}_Vaccination_Protocol.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper for route icon
  const getRouteIcon = (route, vaccineName = '') => {
    const r = (route || '').toLowerCase();
    const v = (vaccineName || '').toLowerCase();
    if (v.includes('nose') || v.includes('chipping') || r.includes('debeak') || r.includes('வெட்டு')) {
      return <Scissors className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    }
    if (r.includes('eye') || r.includes('nasal') || r.includes('சொட்டு')) {
      return <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    }
    if (r.includes('water') || r.includes('குடிநீர்')) {
      return <Droplets className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    }
    if (r.includes('wing') || r.includes('தோல் குத்து')) {
      return <Activity className="w-3.5 h-3.5 text-purple-400 shrink-0" />;
    }
    return <Syringe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
  };

  // Helper for batch navigation
  const currentBatchIndex = batches ? batches.findIndex((b) => b.batch_no === currentBatch?.batch_no) : -1;
  const prevBatch = currentBatchIndex > 0 ? batches[currentBatchIndex - 1] : null;
  const nextBatch = currentBatchIndex >= 0 && currentBatchIndex < batches.length - 1 ? batches[currentBatchIndex + 1] : null;

  if (!batches || batches.length === 0) {
    return (
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-12 text-center">
        <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400 flex items-center justify-center mx-auto mb-3">
          <Layers className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-white mb-1">No Active Batches Available</h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Create a commercial flock batch in the Batches module to initialize and track its 10-milestone biosecurity vaccination protocol.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Toolbar & Batch Scope Selector */}
      <div className="bg-[#10141f] p-4 rounded-2xl border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Scope Selection with Prev / Next */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-[#0c0f17] p-1 rounded-xl border border-white/[0.08]">
            <button
              onClick={() => prevBatch && setSelectedBatchNo(prevBatch.batch_no)}
              disabled={!prevBatch}
              title={prevBatch ? `Go to Batch #${prevBatch.batch_no}` : 'No previous batch'}
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-300 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="px-2">
              <label htmlFor="batchSelect" className="sr-only">Select Batch</label>
              <select
                id="batchSelect"
                value={currentBatch ? currentBatch.batch_no : ''}
                onChange={(e) => setSelectedBatchNo(Number(e.target.value))}
                className="bg-transparent text-xs font-semibold font-mono text-white focus:outline-none cursor-pointer"
              >
                {batches.map((b) => (
                  <option key={b.batch_no} value={b.batch_no} className="bg-[#10141f] text-white">
                    Batch #{b.batch_no} ({b.no_of_chicks} chicks • {b.date})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => nextBatch && setSelectedBatchNo(nextBatch.batch_no)}
              disabled={!nextBatch}
              title={nextBatch ? `Go to Batch #${nextBatch.batch_no}` : 'No next batch'}
              className="p-1.5 rounded-lg hover:bg-white/[0.06] text-slate-300 disabled:opacity-30 disabled:hover:bg-transparent transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Pill Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {batches.map((b) => (
              <button
                key={b.batch_no}
                onClick={() => setSelectedBatchNo(b.batch_no)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition cursor-pointer ${
                  currentBatch && currentBatch.batch_no === b.batch_no
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/40'
                    : 'bg-[#151926] text-slate-300 hover:bg-white/[0.06] border border-white/[0.08]'
                }`}
              >
                #{b.batch_no}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Filter & Utility Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Filter */}
          <div className="flex items-center bg-[#0c0f17] p-1 rounded-xl border border-white/[0.08] text-xs font-medium">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                filter === 'ALL' ? 'bg-[#151926] text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({vaccines.length})
            </button>
            <button
              onClick={() => setFilter('PENDING')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                filter === 'PENDING' ? 'bg-[#151926] text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              Pending ({totalCount - completedCount})
            </button>
            <button
              onClick={() => setFilter('COMPLETED')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                filter === 'COMPLETED' ? 'bg-[#151926] text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              Completed ({completedCount})
            </button>
          </div>

          {/* CSV Export */}
          <button
            onClick={handleExportCSV}
            title="Export Protocol CSV"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] text-slate-300 text-xs font-medium transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>

          {/* Print Schedule */}
          <button
            onClick={() => window.print()}
            title="Print Schedule Sheet"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] text-slate-300 text-xs font-medium transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* 2. Flock Status & Active Milestone Banner */}
      {currentBatch && (
        <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="badge-emerald font-mono text-[10px]">
                  BATCH #{currentBatch.batch_no}
                </span>
                <h2 className="text-sm font-semibold text-white">
                  10-Milestone Vaccination &amp; Biosecurity Protocol
                </h2>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Placement: {formatDate(currentBatch.date)} • Flock: {currentBatch.no_of_chicks} Chicks • Target Cycle: Day 1 to 57
              </p>
            </div>

            {/* Flock Age & Protocol Progress Meters */}
            <div className="flex items-center gap-4 bg-[#0c0f17] px-4 py-2.5 rounded-xl border border-white/[0.08]">
              <div>
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block">
                  Flock Age
                </span>
                <span className="text-base font-bold text-white font-mono">
                  Day {flockAgeDays}{' '}
                  <span className="text-xs font-normal text-slate-400">/ 57 Days</span>
                </span>
              </div>
              <div className="w-px h-7 bg-white/[0.08]" />
              <div>
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider block">
                  Milestones Completed
                </span>
                <span className="text-base font-bold text-emerald-400 font-mono">
                  {completedCount}/{totalCount}{' '}
                  <span className="text-xs font-normal text-slate-400">({protectionPercent}%)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Progress Bar (Day 1 - 57) */}
          <div>
            <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 mb-1.5">
              <span>Day 1 (Hatch / Placement)</span>
              <span className="font-semibold text-slate-200">
                Flock Day {flockAgeDays} of 57
              </span>
              <span>Day 57 (Core Immunity &amp; RDVK)</span>
            </div>
            <div className="w-full bg-[#0c0f17] h-2 rounded-full overflow-hidden border border-white/[0.08]">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (flockAgeDays / 57) * 100)}%` }}
              />
            </div>
          </div>

          {/* Active Action Alert Card */}
          {nextVaccine ? (
            <div
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                flockAgeDays > nextVaccine.day
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : flockAgeDays === nextVaccine.day
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-[#151926] border border-white/[0.08] text-slate-300'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {flockAgeDays > nextVaccine.day ? (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : flockAgeDays === nextVaccine.day ? (
                    <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold uppercase tracking-wider text-[11px]">
                      {flockAgeDays > nextVaccine.day
                        ? 'Protocol Action Overdue'
                        : flockAgeDays === nextVaccine.day
                        ? 'Protocol Action Due Today'
                        : 'Next Scheduled Protocol'}
                    </span>
                    <span className="font-mono px-1.5 py-0.5 rounded bg-black/40 font-semibold border border-white/[0.08] text-[10px]">
                      DAY {nextVaccine.day}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-white">
                    {nextVaccine.vaccine_name}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5 space-x-2">
                    <span>Target: {nextVaccine.disease}</span>
                    <span>•</span>
                    <span>Route: {nextVaccine.route}</span>
                    {nextVaccine.dosage && (
                      <>
                        <span>•</span>
                        <span className="font-medium text-slate-200">Dosage: {nextVaccine.dosage}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>Scheduled: {formatDate(nextVaccine.scheduled_date)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  onClick={() => openAdministerDialog(nextVaccine)}
                  className="bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-medium text-xs px-3.5 py-1.5 rounded-xl transition cursor-pointer shadow-sm shadow-emerald-950/40"
                >
                  Record Administered
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                All 10 biosecurity milestones completed for Batch #{currentBatch.batch_no}. Full core immunity established.
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3. High-Density 10-Milestone Table */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/[0.08] bg-[#151926]/70 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Flock Biosecurity Schedule &amp; Administration Log
            </h3>
            <p className="text-[11px] text-slate-400 font-mono">
              Displaying {filteredVaccines.length} of 10 milestones for Batch #{currentBatch?.batch_no}
            </p>
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            Standard Farm SOP: Day 1 to 57
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#151926]/40 border-b border-white/[0.06] text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 w-20">Milestone</th>
                <th className="py-3 px-4 w-32">Scheduled</th>
                <th className="py-3 px-4">Vaccine &amp; Procedure</th>
                <th className="py-3 px-4">Dosage</th>
                <th className="py-3 px-4">Target Purpose</th>
                <th className="py-3 px-4">Method / Route</th>
                <th className="py-3 px-4 text-center w-28">Status</th>
                <th className="py-3 px-4 text-center w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filteredVaccines.length > 0 ? (
                filteredVaccines.map((v) => {
                  const isPast = flockAgeDays > v.day;
                  const isDueToday = flockAgeDays === v.day;

                  return (
                    <tr
                      key={v.id}
                      className={`hover:bg-white/[0.02] transition ${
                        v.is_completed ? 'bg-white/[0.01] text-slate-400' : ''
                      }`}
                    >
                      {/* Milestone Day */}
                      <td className="py-3.5 px-4 font-mono font-medium text-white whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/[0.04] text-slate-300 border border-white/[0.08] text-[11px]">
                          DAY {v.day}
                        </span>
                      </td>

                      {/* Scheduled Date */}
                      <td className="py-3.5 px-4 font-mono text-white whitespace-nowrap">
                        <div className="font-medium text-slate-200">{formatDate(v.scheduled_date)}</div>
                        <div className="text-[10px] text-slate-400">
                          {v.is_completed ? (
                            <span className="text-emerald-400">Done: {formatDate(v.administered_date)}</span>
                          ) : isDueToday ? (
                            <span className="text-amber-400 font-medium">Due Today</span>
                          ) : isPast ? (
                            <span className="text-rose-400 font-medium">{flockAgeDays - v.day}d overdue</span>
                          ) : (
                            <span className="text-slate-400">In {v.day - flockAgeDays} days</span>
                          )}
                        </div>
                      </td>

                      {/* Vaccine Name & Tamil */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-white">{v.vaccine_name}</div>
                        {v.day === 10 && (
                          <div className="text-[10px] text-amber-400 font-normal mt-0.5">
                            தமிழ்: மூக்கு நுனி வெட்டுதல் (Debeaking / Beak Trimming)
                          </div>
                        )}
                      </td>

                      {/* Dosage */}
                      <td className="py-3.5 px-4">
                        {v.dosage ? (
                          <span className="inline-block px-2 py-0.5 rounded-md bg-white/[0.04] text-slate-300 font-mono text-[11px] border border-white/[0.08]">
                            {v.dosage}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-[11px]">Standard</span>
                        )}
                      </td>

                      {/* Target Disease */}
                      <td className="py-3.5 px-4 text-slate-300">
                        <div>{v.disease}</div>
                      </td>

                      {/* Route */}
                      <td className="py-3.5 px-4 text-white">
                        <div className="flex items-center gap-1.5 font-medium">
                          {getRouteIcon(v.route, v.vaccine_name)}
                          <span>{v.route}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {v.is_completed ? (
                          <span className="badge-emerald inline-flex items-center gap-1 text-[11px]">
                            <Check className="w-3 h-3" />
                            <span>Done</span>
                          </span>
                        ) : isDueToday ? (
                          <span className="badge-amber inline-flex items-center gap-1 text-[11px]">
                            <Clock className="w-3 h-3" />
                            <span>Due Today</span>
                          </span>
                        ) : isPast ? (
                          <span className="badge-rose inline-flex items-center gap-1 text-[11px]">
                            <AlertCircle className="w-3 h-3" />
                            <span>Overdue</span>
                          </span>
                        ) : (
                          <span className="badge-neutral text-[11px]">
                            Pending
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {v.is_completed ? (
                          <button
                            onClick={() => handleToggle(v)}
                            title="Revert status to pending"
                            className="text-xs px-2.5 py-1 rounded-lg border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.06] text-slate-300 font-medium inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Undo</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => openAdministerDialog(v)}
                            title="Mark as completed with date"
                            className="text-xs px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium inline-flex items-center gap-1 transition cursor-pointer shadow-sm shadow-emerald-950/40"
                          >
                            <Check className="w-3 h-3" />
                            <span>Mark Done</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No milestone records matching filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Professional Biosecurity Guidelines Notes */}
      <div className="bg-[#10141f] rounded-2xl border border-white/[0.08] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Info className="w-4 h-4 text-slate-400" />
          <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
            Poultry Farm Clinical SOP &amp; Administration Reference
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-400">
          <div className="p-3.5 bg-[#151926]/70 rounded-xl border border-white/[0.06]">
            <span className="font-semibold text-white block mb-1">
              Day 10 — Beak Trimming (மூக்கு நுனி)
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Trimming upper 1/3 beak with electric cauterizing blade prevents feather pecking and feed wastage. Supplement with Vitamin K in water 24h prior.
            </p>
          </div>
          <div className="p-3.5 bg-[#151926]/70 rounded-xl border border-white/[0.06]">
            <span className="font-semibold text-white block mb-1">
              Day 35 — Fowl Pox (0.02 ml)
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Administer by wing web puncture using a bifurcated needle. Inspect birds 7 days later for take marks (nodules) confirming immunity.
            </p>
          </div>
          <div className="p-3.5 bg-[#151926]/70 rounded-xl border border-white/[0.06]">
            <span className="font-semibold text-white block mb-1">
              Day 55 — Albomar Deworming
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Dosage: 45 ml per 100 chicks administered in early morning cool drinking water. Purges roundworms and gastrointestinal parasites.
            </p>
          </div>
          <div className="p-3.5 bg-[#151926]/70 rounded-xl border border-white/[0.06]">
            <span className="font-semibold text-white block mb-1">
              Day 57 — RDVK Injection (0.05 ml)
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Ranikhet Disease Vaccine K Strain administered via intramuscular thigh injection. Provides lifelong immunity against virulent Newcastle strains.
            </p>
          </div>
        </div>
      </div>

      {/* 5. Administer Date Confirmation Dialog */}
      {administerModal.open && administerModal.record && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 no-print animate-fade-in">
          <div className="bg-[#10141f] rounded-2xl max-w-sm w-full p-5 border border-white/[0.08] shadow-2xl space-y-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Confirm Milestone Completion
              </span>
              <h4 className="text-sm font-semibold text-white mt-0.5">
                Day {administerModal.record.day} — {administerModal.record.vaccine_name}
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                Dosage: {administerModal.record.dosage || 'Standard'} • Route: {administerModal.record.route}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Date Administered
              </label>
              <input
                type="date"
                value={administerModal.date}
                onChange={(e) => setAdministerModal({ ...administerModal, date: e.target.value })}
                className="w-full px-3 py-2 bg-[#0c0f17] border border-white/[0.08] rounded-xl text-xs font-mono text-white focus:border-emerald-500/50 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdministerModal({ open: false, record: null, date: '' })}
                className="px-3.5 py-2 rounded-xl border border-white/[0.08] text-slate-300 text-xs font-medium hover:bg-white/[0.06] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAdministerDialog}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-medium shadow-sm shadow-emerald-950/40 transition cursor-pointer"
              >
                Save Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
