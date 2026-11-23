import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('CoopOS React ErrorBoundary caught an unhandled render error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090b10] flex items-center justify-center p-6 text-slate-100 font-sans selection:bg-emerald-500/20 selection:text-emerald-400">
          <div className="max-w-md w-full bg-[#10141f] border border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-2xl text-center space-y-4 animate-fade-in">
            <div className="w-12 h-12 bg-rose-500/10 text-rose-400 rounded-xl flex items-center justify-center mx-auto border border-rose-500/25">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Application Interface Notice</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                An unexpected view error was intercepted. All your commercial poultry data and database records remain completely intact and safe.
              </p>
              {this.state.error?.message && (
                <div className="mt-3 p-3 bg-[#0c0f17] rounded-xl text-left border border-white/[0.08] max-h-32 overflow-y-auto">
                  <p className="text-[11px] font-mono text-rose-300 break-words">
                    {this.state.error.message}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload Workstation</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
