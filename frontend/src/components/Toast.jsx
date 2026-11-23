import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isInfo = toast.type === 'info';

  return (
    <div className="fixed top-5 right-5 z-50 max-w-sm w-full animate-fade-in no-print pointer-events-none">
      <div
        className={`pointer-events-auto p-3.5 pl-4 pr-3 rounded-2xl shadow-float border backdrop-blur-xl flex items-center justify-between text-xs font-medium transition-all ${
          isError
            ? 'bg-[#181116]/95 text-rose-200 border-rose-500/30 shadow-rose-950/30'
            : isInfo
            ? 'bg-[#101622]/95 text-sky-200 border-sky-500/30 shadow-sky-950/30'
            : 'bg-[#101918]/95 text-emerald-200 border-emerald-500/30 shadow-emerald-950/30'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {isError ? (
            <div className="w-6 h-6 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/20">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          ) : isInfo ? (
            <div className="w-6 h-6 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/20">
              <Info className="w-3.5 h-3.5" />
            </div>
          ) : (
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          )}
          <span className="truncate text-slate-100">{toast.message}</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 transition ml-2 text-slate-400 hover:text-white cursor-pointer shrink-0"
          aria-label="Close notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
