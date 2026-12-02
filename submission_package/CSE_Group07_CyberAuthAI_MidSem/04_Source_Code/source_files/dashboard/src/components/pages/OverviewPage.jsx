import React, { useState } from 'react';
import { 
  Eye, 
  EyeOff, 
  RefreshCw, 
  ArrowUpRight, 
  ArrowDownLeft, 
  CreditCard, 
  PiggyBank, 
  TrendingUp, 
  Gift, 
  Calculator, 
  Send, 
  ShieldCheck, 
  Clock, 
  ChevronRight,
  Landmark,
  FileText
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';

export default function OverviewPage({
  user,
  session,
  transactions = [],
  onNavigate,
  onResetBalance,
  isResetting,
  theme = 'combo'
}) {
  const [hideBalance, setHideBalance] = useState(false);
  const t = getThemeClasses(theme);

  const checkingBalance = Number(user.balance || 0);
  const savingsBalance = checkingBalance * 1.35;
  const fixedDeposit = 25000.00;
  const totalNetWorth = checkingBalance + savingsBalance + fixedDeposit;

  const recentTxs = (transactions || []).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>Accounts & Financial Overview</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              Live Active
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Welcome back, <span className="font-semibold">{user.name}</span> • Account {user.accountNumber}
          </p>
        </div>

        {/* Action Shortcuts */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('transfer')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20 transition flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Wire</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('passbook')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${t.card} hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer`}
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span>Statements</span>
          </button>
        </div>
      </div>

      {/* Main Account Highlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Primary Checking Card */}
        <div className={`${t.isDark ? 'bg-gradient-to-br from-slate-900 to-slate-850' : 'bg-gradient-to-br from-slate-900 to-slate-950'} border border-slate-800 rounded-2xl p-6 shadow-xl text-white relative overflow-hidden`}>
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
              {user.accountType || 'Personal Checking'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHideBalance(prev => !prev)}
                title={hideBalance ? "Show balance" : "Hide balance"}
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              {onResetBalance && (
                <button
                  type="button"
                  onClick={onResetBalance}
                  disabled={isResetting}
                  title="Reset funds to default"
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isResetting ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <div className="text-3xl font-extrabold font-mono tracking-tight text-white mb-2">
            {hideBalance ? '••••••••••' : `$${checkingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-800/80 font-mono">
            <span>•••• •••• •••• 4102</span>
            <span className="text-emerald-400 font-sans flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Continuous Shield
            </span>
          </div>
        </div>

        {/* High-Yield Savings Vault Card */}
        <div className={`${t.card} p-6 relative overflow-hidden flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext} flex items-center gap-1.5`}>
                <PiggyBank className="w-3.5 h-3.5 text-amber-500" />
                <span>High-Yield Savings</span>
              </span>
              <span className="text-[11px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
                4.85% APY
              </span>
            </div>
            <div className={`text-2xl font-bold font-mono tracking-tight ${t.heading}`}>
              {hideBalance ? '••••••••' : `$${savingsBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
            <div className={`text-xs ${t.subtext} mt-1`}>
              Accruing daily interest payout
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className={t.subtext}>Monthly Accrual</span>
            <span className="font-mono font-bold text-emerald-500">+$76.40 / mo</span>
          </div>
        </div>

        {/* Fixed Deposit & Investment Card */}
        <div className={`${t.card} p-6 relative overflow-hidden flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext} flex items-center gap-1.5`}>
                <Landmark className="w-3.5 h-3.5 text-blue-500" />
                <span>Term Deposit Vault</span>
              </span>
              <span className="text-[11px] font-bold text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full">
                7.25% Fixed
              </span>
            </div>
            <div className={`text-2xl font-bold font-mono tracking-tight ${t.heading}`}>
              {hideBalance ? '••••••••' : `$${fixedDeposit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
            <div className={`text-xs ${t.subtext} mt-1`}>
              Locked until Nov 2027 • Compound returns
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className={t.subtext}>Total Net Worth</span>
            <span className="font-mono font-bold text-cyan-600">
              {hideBalance ? '••••••••' : `$${totalNetWorth.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Feature Navigation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('transfer')}
          className={`${t.card} p-4 hover:border-cyan-500 transition cursor-pointer flex flex-col items-center text-center group`}
        >
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center mb-2 group-hover:scale-110 transition">
            <Send className="w-5 h-5" />
          </div>
          <span className={`text-xs font-bold ${t.heading}`}>Wire Transfer</span>
          <span className={`text-[10px] ${t.subtext}`}>High Security</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('passbook')}
          className={`${t.card} p-4 hover:border-cyan-500 transition cursor-pointer flex flex-col items-center text-center group`}
        >
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center mb-2 group-hover:scale-110 transition">
            <FileText className="w-5 h-5" />
          </div>
          <span className={`text-xs font-bold ${t.heading}`}>Passbook</span>
          <span className={`text-[10px] ${t.subtext}`}>Full History</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('sip')}
          className={`${t.card} p-4 hover:border-cyan-500 transition cursor-pointer flex flex-col items-center text-center group`}
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-110 transition">
            <TrendingUp className="w-5 h-5" />
          </div>
          <span className={`text-xs font-bold ${t.heading}`}>SIP Calculator</span>
          <span className={`text-[10px] ${t.subtext}`}>Wealth Growth</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cashbacks')}
          className={`${t.card} p-4 hover:border-cyan-500 transition cursor-pointer flex flex-col items-center text-center group`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-2 group-hover:scale-110 transition">
            <Gift className="w-5 h-5" />
          </div>
          <span className={`text-xs font-bold ${t.heading}`}>Cashbacks</span>
          <span className={`text-[10px] ${t.subtext}`}>Scratch & Win</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('loans')}
          className={`${t.card} p-4 hover:border-cyan-500 transition cursor-pointer flex flex-col items-center text-center group`}
        >
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center mb-2 group-hover:scale-110 transition">
            <Calculator className="w-5 h-5" />
          </div>
          <span className={`text-xs font-bold ${t.heading}`}>Loan EMIs</span>
          <span className={`text-[10px] ${t.subtext}`}>Prime Rates</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('calibration')}
          className={`${t.card} p-4 hover:border-cyan-500 transition cursor-pointer flex flex-col items-center text-center group`}
        >
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center mb-2 group-hover:scale-110 transition">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className={`text-xs font-bold ${t.heading}`}>AI Calibration</span>
          <span className={`text-[10px] ${t.subtext}`}>Rhythm Profile</span>
        </button>
      </div>

      {/* Recent Activity Table Card */}
      <div className={`${t.card} overflow-hidden`}>
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className={`text-sm font-bold ${t.heading}`}>Recent Account Activity</h2>
            <p className={`text-xs ${t.subtext}`}>Live synchronized transaction ledger</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('passbook')}
            className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
          >
            <span>View All Passbook Records</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {recentTxs.length === 0 ? (
            <div className={`p-8 text-center text-xs ${t.subtext}`}>
              No transactions recorded yet in this session.
            </div>
          ) : (
            recentTxs.map((tx) => {
              const isCredit = tx.type === 'credit';
              return (
                <div key={tx.id} className={`p-4 flex items-center justify-between ${t.rowHover} transition`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      isCredit ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
                    }`}>
                      {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className={`text-xs font-bold ${t.heading}`}>{tx.title}</div>
                      <div className={`text-[11px] ${t.subtext} flex items-center gap-2`}>
                        <span>{tx.date}</span>
                        <span>•</span>
                        <span className="font-mono">{tx.reference}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`text-xs font-bold font-mono ${isCredit ? 'text-emerald-600' : 'text-slate-900'}`}>
                      {isCredit ? '+' : '-'}${Number(tx.amount || 0).toFixed(2)}
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400">
                      {tx.status || 'Settled'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
