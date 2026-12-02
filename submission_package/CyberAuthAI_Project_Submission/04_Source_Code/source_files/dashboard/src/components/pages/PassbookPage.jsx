import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Search, 
  Download, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Filter, 
  Calendar, 
  CheckCircle2, 
  X,
  CreditCard,
  Building2,
  DollarSign
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';

export default function PassbookPage({
  user,
  transactions = [],
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  const [txFilter, setTxFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState('pdf');
  const [downloadPeriod, setDownloadPeriod] = useState('current_month');
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  // Filtered transactions
  const filteredTxs = useMemo(() => {
    return (transactions || []).filter(tx => {
      const matchFilter = 
        txFilter === 'all' || 
        (txFilter === 'debit' && tx.type === 'debit') ||
        (txFilter === 'credit' && tx.type === 'credit') ||
        (txFilter === 'Investments' && tx.category === 'Investments') ||
        (txFilter === 'Cashback' && (tx.category === 'Cashback' || tx.type === 'credit'));
      
      const matchSearch = !searchQuery.trim() || 
        tx.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.note?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.reference?.toLowerCase().includes(searchQuery.toLowerCase());

      return matchFilter && matchSearch;
    });
  }, [transactions, txFilter, searchQuery]);

  // Aggregate stats
  const totalDebits = useMemo(() => {
    return (transactions || [])
      .filter(tx => tx.type === 'debit')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  }, [transactions]);

  const totalCredits = useMemo(() => {
    return (transactions || [])
      .filter(tx => tx.type === 'credit')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  }, [transactions]);

  const handleDownload = () => {
    setIsDownloading(true);
    setTimeout(() => {
      setIsDownloading(false);
      setDownloadSuccess(true);
      setTimeout(() => {
        setDownloadSuccess(false);
        setIsDownloadModalOpen(false);
      }, 1500);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>Passbook & Transaction History</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-blue-500/10 text-blue-600 border border-blue-500/20">
              {transactions.length} Records
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Verified ledger for Account <span className="font-mono">{user.accountNumber}</span> • Continuous audit log
          </p>
        </div>

        {/* Download Statement Trigger */}
        <button
          type="button"
          onClick={() => setIsDownloadModalOpen(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20 transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Official Statement</span>
        </button>
      </div>

      {/* Aggregate Cashflow Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${t.card} p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext}`}>Total Outflow (Debits)</span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold font-mono text-rose-600`}>
            -${totalDebits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className={`text-[11px] ${t.subtext} mt-1`}>Settled wire transfers & payments</div>
        </div>

        <div className={`${t.card} p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext}`}>Total Inflow (Credits)</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold font-mono text-emerald-600`}>
            +${totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className={`text-[11px] ${t.subtext} mt-1`}>Deposits, interest & cashback rewards</div>
        </div>

        <div className={`${t.card} p-5`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext}`}>Net Session Flow</span>
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold font-mono ${totalCredits >= totalDebits ? 'text-emerald-600' : 'text-slate-800'}`}>
            {totalCredits >= totalDebits ? '+' : '-'}${Math.abs(totalCredits - totalDebits).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className={`text-[11px] ${t.subtext} mt-1`}>Reconciled financial balance</div>
        </div>
      </div>

      {/* Main Ledger Card */}
      <div className={`${t.card} overflow-hidden`}>
        {/* Search & Category Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Transactions' },
              { id: 'debit', label: 'Outbound Debits' },
              { id: 'credit', label: 'Inbound Credits' },
              { id: 'Investments', label: 'SIP & Wealth' },
              { id: 'Cashback', label: 'Cashbacks & Bonuses' }
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setTxFilter(cat.id)}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                  txFilter === cat.id
                    ? 'bg-cyan-600 text-white font-bold shadow-sm'
                    : `${t.pill} hover:bg-slate-200`
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memo, reference..."
              className={`w-full pl-9 pr-3.5 py-1.5 rounded-xl text-xs ${t.input} transition`}
            />
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${t.rowBorder} font-mono uppercase tracking-wider text-[11px] ${t.subtext} ${t.tableHeaderBg}`}>
                <th className="py-3.5 px-4 font-semibold">Date & Reference</th>
                <th className="py-3.5 px-4 font-semibold">Merchant / Recipient</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold text-right">Amount</th>
                <th className="py-3.5 px-4 font-semibold text-right">Verification Status</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${t.divider}`}>
              {filteredTxs.length === 0 ? (
                <tr>
                  <td colSpan={5} className={`py-12 text-center ${t.subtext}`}>
                    No transactions matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTxs.map(tx => {
                  const isCredit = tx.type === 'credit';
                  return (
                    <tr key={tx.id} className={`${t.rowHover} transition`}>
                      <td className="py-3.5 px-4">
                        <div className={`font-semibold ${t.heading}`}>{tx.date}</div>
                        <div className="text-[10px] font-mono text-slate-400">{tx.reference}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className={`font-bold ${t.heading}`}>{tx.title}</div>
                        <div className={`text-[11px] ${t.subtext}`}>{tx.note || 'Direct wire transfer'}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          tx.category === 'Investments' ? 'bg-purple-500/10 text-purple-600 border border-purple-500/20' :
                          tx.category === 'Cashback' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
                          isCredit ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
                          `${t.pill}`
                        }`}>
                          {tx.category || (isCredit ? 'Inflow' : 'Transfer')}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className={`font-mono font-bold text-sm ${isCredit ? 'text-emerald-600' : t.heading}`}>
                          {isCredit ? '+' : '-'}${Number(tx.amount || 0).toFixed(2)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{tx.status || 'Settled'}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Download Statement Modal */}
      {isDownloadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${t.card} w-full max-w-md p-6 shadow-2xl relative animate-in zoom-in-95 duration-150`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${t.heading}`}>Official E-Statement</h3>
                  <p className={`text-xs ${t.subtext}`}>Digitally signed financial statement</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDownloadModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {downloadSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <div className="font-bold text-sm">Statement Generated!</div>
                <div className="text-xs">Your certified statement file has been dispatched to your download manager.</div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>Statement Period</label>
                  <select
                    value={downloadPeriod}
                    onChange={(e) => setDownloadPeriod(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-medium ${t.input}`}
                  >
                    <option value="current_month">Current Billing Cycle (October 2026)</option>
                    <option value="last_quarter">Previous Quarter (Q3 2026)</option>
                    <option value="fy_year">Current Financial Year (FY 2026-27)</option>
                    <option value="all_time">All-Time Comprehensive Statement</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>Export Format</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDownloadFormat('pdf')}
                      className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                        downloadFormat === 'pdf'
                          ? 'bg-cyan-50 border-cyan-500 text-cyan-800 font-bold'
                          : `${t.pill} hover:bg-slate-100`
                      }`}
                    >
                      <span className="block text-xs">PDF Document</span>
                      <span className="text-[10px] text-slate-500">Official Bank Seal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDownloadFormat('csv')}
                      className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                        downloadFormat === 'csv'
                          ? 'bg-cyan-50 border-cyan-500 text-cyan-800 font-bold'
                          : `${t.pill} hover:bg-slate-100`
                      }`}
                    >
                      <span className="block text-xs">Excel / CSV</span>
                      <span className="text-[10px] text-slate-500">Spreadsheet Ledger</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-150 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDownloadModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isDownloading ? 'Generating...' : 'Generate Statement'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
