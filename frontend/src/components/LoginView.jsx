import React, { useState, useEffect } from 'react';
import { Lock, User, ArrowRight, ShieldCheck, Layers, TrendingUp, Users, CheckCircle2 } from 'lucide-react';
import { login } from '../api';

export default function LoginView({ onLoginSuccess, lang = 'en', setLang }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(username, password);
      onLoginSuccess();
    } catch (err) {
      setError(
        lang === 'ta'
          ? 'தவறான பயனர் பெயர் அல்லது கடவுச்சொல். மீண்டும் முயற்சிக்கவும்.'
          : 'Invalid username or password. Please verify credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setUsername('admin');
    setPassword('admin123');
  };

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('autologin') === '1') {
      handleSubmit({ preventDefault: () => {} });
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#090a0f] bg-subtle-grid flex items-center justify-center p-4 selection:bg-emerald-500/20 selection:text-emerald-400">
      <div className="w-full max-w-4xl bg-[#10141f] rounded-3xl border border-white/[0.08] shadow-float overflow-hidden grid grid-cols-1 md:grid-cols-12">
        
        {/* Left Enterprise Branding Panel (5 Cols) */}
        <div className="md:col-span-5 p-8 bg-[#0c0e16] text-white flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/[0.08] relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-56 h-56 bg-emerald-500/[0.07] rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-base tracking-tight text-white leading-none">
                    Coop<span className="text-emerald-400">OS</span>
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-300 border border-white/[0.08]">
                    v2.0
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium mt-1">
                  Commercial Poultry ERP
                </p>
              </div>
            </div>

            <h2 className="text-xl font-semibold text-white tracking-tight mb-3">
              Flock Intelligence & Financial Control
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed mb-6">
              Full lifecycle batch accounting, feed & medicine logging, mortality tracking, real-time live bird weighment, and realized net margins.
            </p>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs text-slate-300">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <Layers className="w-3.5 h-3.5" />
                </div>
                <span>Batch-by-batch flock economics</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs text-slate-300">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <span>Precision weighment & invoice billing</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs text-slate-300">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </div>
                <span>Commercial buyers directory & CRM</span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-500 font-mono relative z-10">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Secure Data Vault
            </span>
            <span>VVA Farms</span>
          </div>
        </div>

        {/* Right Sign-in Form (7 Cols) */}
        <div className="md:col-span-7 p-8 md:p-10 flex flex-col justify-between bg-[#10141f]">
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-semibold text-white tracking-tight">Sign In</h3>
                <p className="text-xs text-slate-400 mt-1">Access farm operations and financial ledger</p>
              </div>

              {/* Language toggle */}
              <div className="flex items-center bg-[#0c0e16] p-0.5 rounded-xl border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setLang && setLang('en')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition cursor-pointer ${
                    lang === 'en' ? 'bg-[#151926] text-emerald-400 shadow-sm border border-white/[0.06]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang && setLang('ta')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition cursor-pointer ${
                    lang === 'ta' ? 'bg-[#151926] text-emerald-400 shadow-sm border border-white/[0.06]' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  தமிழ்
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1.5 text-xs">
                  Username (பயனர் பெயர்)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="w-full bg-[#0c0f17] border border-white/[0.1] rounded-xl pl-10 pr-3.5 py-2.5 text-slate-100 font-medium placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1.5 text-xs">
                  Password (கடவுச்சொல்)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#0c0f17] border border-white/[0.1] rounded-xl pl-10 pr-3.5 py-2.5 text-slate-100 font-medium placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-semibold py-2.5 rounded-xl transition text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In to Workstation'}</span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </div>

          <div className="mt-8 pt-5 border-t border-white/[0.08] flex items-center justify-between text-xs">
            <span className="text-slate-400">Quick Demo Access:</span>
            <button
              type="button"
              onClick={handleFillDemo}
              className="text-emerald-400 hover:text-emerald-300 font-medium hover:underline cursor-pointer flex items-center gap-1.5"
            >
              <span>Fill admin / admin123</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
