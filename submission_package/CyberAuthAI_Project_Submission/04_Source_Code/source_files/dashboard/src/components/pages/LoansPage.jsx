import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  CreditCard, 
  CheckCircle2, 
  Calendar, 
  Percent, 
  DollarSign, 
  Award, 
  Clock, 
  ArrowUpRight, 
  Home, 
  Coins, 
  User, 
  Plus, 
  X, 
  Sparkles, 
  AlertTriangle,
  Building
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { applyForLoan, payLoanEmi } from '../../services/api.js';

export default function LoansPage({
  user,
  loansData,
  onBalanceUpdate,
  onRefreshLoans,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  // Category Filter: 'all' | 'personal' | 'home' | 'gold'
  const [loanCategoryTab, setLoanCategoryTab] = useState('all');

  // Interactive EMI Calculator State
  const [loanAmount, setLoanAmount] = useState(15000);
  const [loanRate, setLoanRate] = useState(8.5);
  const [loanMonths, setLoanMonths] = useState(36);
  const [payNotice, setPayNotice] = useState(null);

  // Apply Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [applyType, setApplyType] = useState('personal'); // 'personal' | 'home' | 'gold'
  const [applyAmount, setApplyAmount] = useState('25000');
  const [applyTenure, setApplyTenure] = useState('36');
  const [goldGrams, setGoldGrams] = useState('50');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Gold loan calculation (Gold price: $78 / gram, LTV: 75% -> $58.50 per gram)
  const GOLD_RATE_PER_GRAM = 78.00;
  const GOLD_LTV_RATE = 0.75;
  const eligibleGoldLoan = Math.round(Number(goldGrams || 0) * GOLD_RATE_PER_GRAM * GOLD_LTV_RATE);

  // Calculate Loan EMI in real-time
  const emiCalculation = useMemo(() => {
    const P = Number(loanAmount) || 0;
    const r = (Number(loanRate) || 0) / (12 * 100);
    const n = Number(loanMonths) || 1;

    let emi = 0;
    if (r > 0) {
      emi = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    } else {
      emi = P / n;
    }
    const totalPayment = emi * n;
    const totalInterest = Math.max(0, totalPayment - P);

    return {
      monthlyEmi: Math.round(emi * 100) / 100,
      totalInterest: Math.round(totalInterest),
      totalPayment: Math.round(totalPayment)
    };
  }, [loanAmount, loanRate, loanMonths]);

  const interestRatio = emiCalculation.totalPayment > 0
    ? Math.round((emiCalculation.totalInterest / emiCalculation.totalPayment) * 100)
    : 0;

  // Active Loans List from store or default
  const activeLoans = loansData?.activeLoans || [
    {
      id: 'ln_personal_1',
      type: 'Personal Loan',
      category: 'personal',
      title: 'Tech Gear & Hardware Equipment Loan',
      accountNumber: 'LN-8839-2041',
      principal: 15000,
      interestRate: 8.5,
      tenureMonths: 36,
      emiAmount: 473.50,
      emisPaid: 8,
      totalEmis: 36,
      remainingAmount: 11250,
      nextDueDate: '05 Nov 2026',
      status: 'Active'
    },
    {
      id: 'ln_home_1',
      type: 'Home Mortgage Loan',
      category: 'home',
      title: 'Green City Residential Apartment Loan',
      accountNumber: 'HL-4421-9902',
      principal: 120000,
      interestRate: 7.9,
      tenureMonths: 240,
      emiAmount: 998.20,
      emisPaid: 24,
      totalEmis: 240,
      remainingAmount: 98500,
      nextDueDate: '15 Nov 2026',
      status: 'Active'
    },
    {
      id: 'ln_gold_1',
      type: 'Sovereign Gold Loan',
      category: 'gold',
      title: 'Instant Gold Collateral Loan (75% LTV)',
      accountNumber: 'GL-3301-1184',
      principal: 20000,
      interestRate: 7.25,
      tenureMonths: 12,
      emiAmount: 1735.00,
      emisPaid: 3,
      totalEmis: 12,
      remainingAmount: 14500,
      goldGrams: 50,
      purity: '22 Karat / 916 Hallmarked',
      nextDueDate: '20 Nov 2026',
      status: 'Active'
    }
  ];

  const filteredLoans = activeLoans.filter(l => {
    if (loanCategoryTab === 'all') return true;
    return l.category === loanCategoryTab;
  });

  // Handle Pay EMI
  const handlePayEmi = async (loanId, amount, loanTitle) => {
    try {
      const res = await payLoanEmi({
        userId: user.id,
        loanId,
        amount
      });
      if (res.success) {
        if (onBalanceUpdate && res.newBalance !== null) {
          onBalanceUpdate(res.newBalance);
        }
        if (onRefreshLoans) onRefreshLoans();
        setPayNotice(`EMI payment of $${Number(amount).toFixed(2)} for ${loanTitle} settled successfully from Checking account.`);
        setTimeout(() => setPayNotice(null), 4000);
      }
    } catch (err) {
      setPayNotice(`Error: ${err.message}`);
      setTimeout(() => setPayNotice(null), 4000);
    }
  };

  // Handle Apply Loan Submission
  const handleApplyLoan = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const finalAmt = applyType === 'gold' ? eligibleGoldLoan : Number(applyAmount);
      const res = await applyForLoan({
        userId: user.id,
        loanType: applyType,
        amount: finalAmt,
        tenureMonths: Number(applyTenure),
        goldGrams: applyType === 'gold' ? Number(goldGrams) : undefined,
        title: applyType === 'gold'
          ? `Instant Sovereign Gold Loan (${goldGrams}g Collateral)`
          : applyType === 'home'
          ? 'Residential Home Mortgage Loan'
          : 'Express Personal Credit Line'
      });

      if (res.success) {
        if (onBalanceUpdate && res.newBalance !== null) {
          onBalanceUpdate(res.newBalance);
        }
        if (onRefreshLoans) onRefreshLoans();
        setIsApplyModalOpen(false);
        setPayNotice(`Congratulations! Loan approved. $${finalAmt.toLocaleString()} disbursed directly into your Checking account!`);
        setTimeout(() => setPayNotice(null), 5000);
      }
    } catch (err) {
      console.warn('Loan application error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>Loans, Mortgages & Gold Financing</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-purple-500/10 text-purple-600 border border-purple-500/20">
              Prime Tier 785
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Comprehensive credit facilities: Personal Loans from 8.5%, Home Mortgages from 7.9%, and Sovereign Gold Loans with instant 75% LTV.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsApplyModalOpen(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Apply for New Loan</span>
        </button>
      </div>

      {payNotice && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{payNotice}</span>
        </div>
      )}

      {/* 3 Loan Types Showcase Banners */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Personal Loan Showcase */}
        <div className={`${t.card} p-5 border-t-4 border-t-cyan-500 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext} flex items-center gap-1.5`}>
                <User className="w-3.5 h-3.5 text-cyan-600" />
                <span>Personal Loans</span>
              </span>
              <span className="text-xs font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded">
                8.5% APR
              </span>
            </div>
            <div className={`text-sm font-bold ${t.heading}`}>Instant Personal Credit Lines</div>
            <p className={`text-xs ${t.subtext} mt-1`}>
              Pre-approved limits up to $100,000. Zero physical paperwork, instant checking credit.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setApplyType('personal');
              setApplyAmount('20000');
              setApplyTenure('36');
              setIsApplyModalOpen(true);
            }}
            className="mt-4 text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Apply for Personal Loan</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Home Loan Showcase */}
        <div className={`${t.card} p-5 border-t-4 border-t-purple-500 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext} flex items-center gap-1.5`}>
                <Home className="w-3.5 h-3.5 text-purple-600" />
                <span>Home Mortgages</span>
              </span>
              <span className="text-xs font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                7.9% APR
              </span>
            </div>
            <div className={`text-sm font-bold ${t.heading}`}>Residential Housing Loans</div>
            <p className={`text-xs ${t.subtext} mt-1`}>
              Tenures up to 30 years (360 months). Zero prepayment penalties and balance transfer perks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setApplyType('home');
              setApplyAmount('150000');
              setApplyTenure('240');
              setIsApplyModalOpen(true);
            }}
            className="mt-4 text-xs font-bold text-purple-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Apply for Home Mortgage</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Gold Loan Showcase */}
        <div className={`${t.card} p-5 border-t-4 border-t-amber-500 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-mono uppercase tracking-wider ${t.subtext} flex items-center gap-1.5`}>
                <Coins className="w-3.5 h-3.5 text-amber-600" />
                <span>Sovereign Gold Loans</span>
              </span>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${t.badgeAmber}`}>
                7.25% APR
              </span>
            </div>
            <div className={`text-sm font-bold ${t.heading}`}>Instant Cash Against Gold (75% LTV)</div>
            <p className={`text-xs ${t.subtext} mt-1`}>
              Secured in certified bank vaults. Get up to $58.50 per gram of 22K/24K gold instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setApplyType('gold');
              setGoldGrams('50');
              setApplyTenure('12');
              setIsApplyModalOpen(true);
            }}
            className="mt-4 text-xs font-bold text-amber-600 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Apply for Gold Loan</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Grid: Interactive Loan Calculator + Visual EMI Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: EMI Calculator Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className={`${t.card} p-6`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-5">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-purple-600" />
                <h2 className={`text-base font-bold ${t.heading}`}>Loan EMI Interactive Simulator</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Reducing Balance Formula</span>
            </div>

            <div className="space-y-6">
              {/* Slider 1: Loan Principal */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <DollarSign className="w-3.5 h-3.5 text-purple-600" />
                    <span>Loan Principal Amount</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2.5 py-0.5 rounded-lg ${t.badgePurple}`}>
                    ${loanAmount.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="200000"
                  step="1000"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>$1,000</span>
                  <span>$100,000</span>
                  <span>$200,000</span>
                </div>
              </div>

              {/* Slider 2: Annual Interest Rate */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <Percent className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Annual Interest Rate (APR)</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2.5 py-0.5 rounded-lg ${t.badgeCyan}`}>
                    {loanRate}% p.a.
                  </span>
                </div>
                <input
                  type="range"
                  min="4.5"
                  max="22.0"
                  step="0.25"
                  value={loanRate}
                  onChange={(e) => setLoanRate(Number(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>7.25% (Gold)</span>
                  <span>7.9% (Home)</span>
                  <span>8.5% (Personal)</span>
                </div>
              </div>

              {/* Slider 3: Tenure Months */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Loan Repayment Tenure</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2.5 py-0.5 rounded-lg ${t.badgeEmerald}`}>
                    {loanMonths} Months ({(loanMonths / 12).toFixed(1)} Years)
                  </span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="240"
                  step="6"
                  value={loanMonths}
                  onChange={(e) => setLoanMonths(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>6 Months</span>
                  <span>36 Months (3 Yrs)</span>
                  <span>240 Months (20 Yrs)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: EMI Result & Repayment Summary Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className={`${t.isDark ? 'bg-gradient-to-br from-slate-900 to-slate-850' : 'bg-gradient-to-br from-slate-900 to-slate-950'} border border-slate-800 rounded-2xl p-6 shadow-xl text-white relative overflow-hidden`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <span className="text-xs font-mono text-purple-400 uppercase tracking-wider">
                MONTHLY EMI AMOUNT
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-400 border border-purple-800">
                Fixed Rate
              </span>
            </div>

            <div className="text-3xl font-extrabold font-mono text-white mb-4">
              ${emiCalculation.monthlyEmi.toFixed(2)} <span className="text-xs font-normal text-slate-400 font-sans">/ month</span>
            </div>

            {/* Split Metrics */}
            <div className="grid grid-cols-2 gap-3 mb-5 font-mono">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-1">PRINCIPAL BORROWED</span>
                <span className="text-base font-bold text-slate-200">
                  ${loanAmount.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-amber-400 block mb-1">TOTAL INTEREST COST</span>
                <span className="text-base font-bold text-amber-400">
                  +${emiCalculation.totalInterest.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Visual Progress Bar Ratio */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5 text-slate-300">
                <span>Principal: {100 - interestRatio}%</span>
                <span className="text-amber-400">Interest Ratio: {interestRatio}%</span>
              </div>
              <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                <div 
                  className="bg-purple-500 h-full transition-all duration-300" 
                  style={{ width: `${100 - interestRatio}%` }}
                  title="Principal"
                />
                <div 
                  className="bg-amber-400 h-full transition-all duration-300" 
                  style={{ width: `${interestRatio}%` }}
                  title="Total Interest"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800/80 text-xs text-slate-300 flex justify-between">
              <span>Total Payment (Principal + Interest):</span>
              <span className="font-mono font-bold text-white">${emiCalculation.totalPayment.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Active Loan Obligations with Category Filter */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <h2 className={`text-base font-bold ${t.heading} flex items-center gap-2`}>
            <span>Your Active Loan Portfolio</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-purple-500/10 text-purple-600 border border-purple-500/20">
              {filteredLoans.length} Loans
            </span>
          </h2>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: 'All Loans' },
              { id: 'personal', label: 'Personal' },
              { id: 'home', label: 'Home' },
              { id: 'gold', label: 'Gold Loans' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLoanCategoryTab(tab.id)}
                className={`text-xs px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                  loanCategoryTab === tab.id
                    ? 'bg-purple-600 text-white font-bold shadow-sm'
                    : `${t.pill} hover:bg-slate-200`
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLoans.map(loan => (
            <div key={loan.id} className={`${t.card} p-5 flex flex-col justify-between`}>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {loan.category === 'home' && <Home className="w-4 h-4 text-purple-600" />}
                    {loan.category === 'gold' && <Coins className="w-4 h-4 text-amber-600" />}
                    {loan.category === 'personal' && <User className="w-4 h-4 text-cyan-600" />}
                    <h3 className={`text-sm font-bold ${t.heading}`}>{loan.title}</h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                    {loan.interestRate}% APR
                  </span>
                </div>

                <div className="flex justify-between items-baseline mb-3">
                  <div className={`text-xl font-mono font-bold ${t.heading}`}>
                    ${Number(loan.remainingAmount || 0).toLocaleString()} <span className="text-xs font-normal text-slate-400">remaining</span>
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    of ${Number(loan.principal || 0).toLocaleString()} principal
                  </div>
                </div>

                {loan.goldGrams && (
                  <div className="p-2 rounded-lg bg-amber-50 text-amber-800 text-[11px] font-mono mb-3 border border-amber-200">
                    Vault Collateral: {loan.goldGrams}g 22K Hallmarked Gold
                  </div>
                )}

                <div className="text-xs text-slate-500 flex items-center gap-2 font-mono">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Next EMI: <strong>${Number(loan.emiAmount || 0).toFixed(2)}</strong> due on <strong>{loan.nextDueDate}</strong></span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-150 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-mono">Status: {loan.status}</span>
                <button
                  type="button"
                  onClick={() => handlePayEmi(loan.id, loan.emiAmount, loan.title)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white transition cursor-pointer"
                >
                  Pay EMI Now (${Number(loan.emiAmount || 0).toFixed(2)})
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Apply for New Loan Modal */}
      {isApplyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${t.card} w-full max-w-lg p-6 shadow-2xl relative animate-in zoom-in-95 duration-150`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${t.heading}`}>Instant Loan Application</h3>
                  <p className={`text-xs ${t.subtext}`}>Pre-approved financing with immediate checking disbursal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsApplyModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApplyLoan} className="space-y-4">
              {/* Loan Category Selection */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-2`}>Select Loan Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => { setApplyType('personal'); setApplyAmount('25000'); setApplyTenure('36'); }}
                    className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                      applyType === 'personal'
                        ? 'bg-cyan-50 border-cyan-500 text-cyan-900 font-bold shadow-sm'
                        : `${t.pill} hover:bg-slate-100`
                    }`}
                  >
                    <User className="w-4 h-4 mx-auto mb-1 text-cyan-600" />
                    <span className="block text-xs">Personal</span>
                    <span className="text-[10px] text-slate-500 font-normal">8.5% APR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setApplyType('home'); setApplyAmount('150000'); setApplyTenure('240'); }}
                    className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                      applyType === 'home'
                        ? 'bg-purple-50 border-purple-500 text-purple-900 font-bold shadow-sm'
                        : `${t.pill} hover:bg-slate-100`
                    }`}
                  >
                    <Home className="w-4 h-4 mx-auto mb-1 text-purple-600" />
                    <span className="block text-xs">Home</span>
                    <span className="text-[10px] text-slate-500 font-normal">7.9% APR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setApplyType('gold'); setApplyTenure('12'); }}
                    className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                      applyType === 'gold'
                        ? 'bg-amber-50 border-amber-500 text-amber-900 font-bold shadow-sm'
                        : `${t.pill} hover:bg-slate-100`
                    }`}
                  >
                    <Coins className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                    <span className="block text-xs">Gold Loan</span>
                    <span className="text-[10px] text-slate-500 font-normal">7.25% APR</span>
                  </button>
                </div>
              </div>

              {/* If Gold Loan: Input Gold Weight */}
              {applyType === 'gold' ? (
                <div className="space-y-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-amber-900">
                      Pledged Gold Weight (Grams)
                    </label>
                    <span className="text-xs font-mono font-bold text-amber-700">
                      {goldGrams} Grams
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="250"
                    step="5"
                    value={goldGrams}
                    onChange={(e) => setGoldGrams(e.target.value)}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-amber-900 font-mono pt-1">
                    <span>Eligible Loan (75% LTV):</span>
                    <span className="font-bold text-sm text-amber-700">${eligibleGoldLoan.toLocaleString()}</span>
                  </div>
                </div>
              ) : (
                <div>
                  <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                    Loan Amount ($ USD)
                  </label>
                  <input
                    type="number"
                    min="1000"
                    max={applyType === 'home' ? '500000' : '100000'}
                    step="1000"
                    value={applyAmount}
                    onChange={(e) => setApplyAmount(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold ${t.input}`}
                    required
                  />
                </div>
              )}

              {/* Loan Tenure Selection */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                  Repayment Tenure
                </label>
                <select
                  value={applyTenure}
                  onChange={(e) => setApplyTenure(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium ${t.input}`}
                >
                  {applyType === 'home' ? (
                    <>
                      <option value="120">10 Years (120 Months)</option>
                      <option value="180">15 Years (180 Months)</option>
                      <option value="240">20 Years (240 Months)</option>
                      <option value="360">30 Years (360 Months)</option>
                    </>
                  ) : applyType === 'gold' ? (
                    <>
                      <option value="6">6 Months Bullet Repayment</option>
                      <option value="12">12 Months (1 Year)</option>
                      <option value="24">24 Months (2 Years)</option>
                    </>
                  ) : (
                    <>
                      <option value="12">12 Months (1 Year)</option>
                      <option value="24">24 Months (2 Years)</option>
                      <option value="36">36 Months (3 Years)</option>
                      <option value="60">60 Months (5 Years)</option>
                    </>
                  )}
                </select>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 space-y-1">
                <div>• Disbursal: Immediate electronic credit to your Checking account.</div>
                <div>• Auto-Debit: Scheduled monthly from your checking balance.</div>
              </div>

              <div className="pt-3 border-t border-slate-150 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsApplyModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Approving & Disbursing...' : 'Confirm & Disburse Funds'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
