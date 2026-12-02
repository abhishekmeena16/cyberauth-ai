import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, 
  Calculator, 
  Sparkles, 
  ArrowUpRight, 
  ShieldCheck, 
  Award, 
  Percent, 
  DollarSign, 
  Calendar,
  CheckCircle2,
  PieChart
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';

export default function SipPage({
  user,
  investmentsData,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  // Interactive SIP Calculator State
  const [monthlySip, setMonthlySip] = useState(250);
  const [sipReturnRate, setSipReturnRate] = useState(14.5);
  const [sipYears, setSipYears] = useState(10);
  const [activePlanNotice, setActivePlanNotice] = useState(null);

  // Calculate compound interest in real-time
  const sipCalculation = useMemo(() => {
    const P = Number(monthlySip) || 0;
    const r = Number(sipReturnRate) || 0;
    const y = Number(sipYears) || 1;
    const months = y * 12;
    const monthlyRate = r / (12 * 100);

    const investedTotal = P * months;
    let maturity = 0;
    if (monthlyRate > 0) {
      maturity = P * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
    } else {
      maturity = investedTotal;
    }
    const wealthGain = Math.max(0, maturity - investedTotal);

    return {
      investedTotal: Math.round(investedTotal),
      wealthGain: Math.round(wealthGain),
      maturityTotal: Math.round(maturity)
    };
  }, [monthlySip, sipReturnRate, sipYears]);

  const gainRatio = sipCalculation.maturityTotal > 0
    ? Math.round((sipCalculation.wealthGain / sipCalculation.maturityTotal) * 100)
    : 0;

  const handleStartPlan = (schemeName) => {
    setActivePlanNotice(`Auto-debit mandate registered for ${schemeName}! $${monthlySip}/mo scheduled from your checking account.`);
    setTimeout(() => setActivePlanNotice(null), 4000);
  };

  const CURATED_SCHEMES = [
    {
      name: 'Alpha Tech Bluechip Fund',
      cagr: '18.2% 3Y Return',
      risk: 'Moderate',
      desc: 'Top 50 global technology, AI, and cloud infrastructure companies with high cashflow.',
      minMonthly: '$100',
      rating: '5-Star Morningstar'
    },
    {
      name: 'Sovereign Gold Interest Bond',
      cagr: '11.5% APY',
      risk: 'Low / Guaranteed',
      desc: 'Backed by physical gold reserves plus annual 2.5% statutory coupon interest.',
      minMonthly: '$50',
      rating: 'Sovereign Grade AAA'
    },
    {
      name: 'Dynamic Asset Allocation Fund',
      cagr: '14.2% 5Y Return',
      risk: 'Balanced',
      desc: 'Algorithmic dynamic rebalancing between global equity, debt, and dividend yields.',
      minMonthly: '$150',
      rating: '4-Star Morningstar'
    },
    {
      name: 'Green Clean Energy Infrastructure',
      cagr: '16.8% 3Y Return',
      risk: 'Moderate Growth',
      desc: 'Solar, wind, green hydrogen, and next-generation battery grid systems.',
      minMonthly: '$100',
      rating: 'ESG Leader'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>SIP & Wealth Investments</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              Wealth Portal
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Simulate compound interest returns and explore curated investment opportunities designed for long-term compounding.
          </p>
        </div>
      </div>

      {activePlanNotice && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{activePlanNotice}</span>
        </div>
      )}

      {/* Main Grid: Interactive SIP Calculator + Visual Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Calculator Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className={`${t.card} p-6`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-5">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-cyan-600" />
                <h2 className={`text-base font-bold ${t.heading}`}>SIP Compound Interest Simulator</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Monthly Compounding</span>
            </div>

            <div className="space-y-6">
              {/* Slider 1: Monthly Deposit */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <DollarSign className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Monthly Investment Amount</span>
                  </label>
                  <span className="text-sm font-mono font-bold text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-lg border border-cyan-200">
                    ${monthlySip} / month
                  </span>
                </div>
                <input
                  type="range"
                  min="25"
                  max="2500"
                  step="25"
                  value={monthlySip}
                  onChange={(e) => setMonthlySip(Number(e.target.value))}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>$25/mo</span>
                  <span>$1,000/mo</span>
                  <span>$2,500/mo</span>
                </div>
              </div>

              {/* Slider 2: Expected CAGR */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <Percent className="w-3.5 h-3.5 text-purple-600" />
                    <span>Expected Annual Return Rate (CAGR)</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2.5 py-0.5 rounded-lg ${t.badgePurple}`}>
                    {sipReturnRate}% p.a.
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="28"
                  step="0.5"
                  value={sipReturnRate}
                  onChange={(e) => setSipReturnRate(Number(e.target.value))}
                  className="w-full accent-purple-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>5% (Conservative)</span>
                  <span>14.5% (Market Historical)</span>
                  <span>28% (Aggressive Tech)</span>
                </div>
              </div>

              {/* Slider 3: Time Horizon */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Investment Horizon Duration</span>
                  </label>
                  <span className={`text-sm font-mono font-bold px-2.5 py-0.5 rounded-lg ${t.badgeEmerald}`}>
                    {sipYears} {sipYears === 1 ? 'Year' : 'Years'} ({sipYears * 12} installments)
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={sipYears}
                  onChange={(e) => setSipYears(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>1 Year</span>
                  <span>10 Years</span>
                  <span>30 Years</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Projected Corpus & Compound Breakdown Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className={`${t.isDark ? 'bg-gradient-to-br from-slate-900 to-slate-850' : 'bg-gradient-to-br from-slate-900 to-slate-950'} border border-slate-800 rounded-2xl p-6 shadow-xl text-white relative overflow-hidden`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-wider">
                PROJECTED MATURITY CORPUS
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                Rule of 72 Compounding
              </span>
            </div>

            <div className="text-3xl font-extrabold font-mono text-white mb-4">
              ${sipCalculation.maturityTotal.toLocaleString()}
            </div>

            {/* Split Metrics */}
            <div className="grid grid-cols-2 gap-3 mb-5 font-mono">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-1">TOTAL INVESTED</span>
                <span className="text-base font-bold text-slate-200">
                  ${sipCalculation.investedTotal.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-emerald-400 block mb-1">ESTIMATED GAIN</span>
                <span className="text-base font-bold text-emerald-400">
                  +${sipCalculation.wealthGain.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Visual Progress Bar Ratio */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-1.5 text-slate-300">
                <span>Invested: {100 - gainRatio}%</span>
                <span className="text-emerald-400">Wealth Multiplier: {gainRatio}%</span>
              </div>
              <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden flex">
                <div 
                  className="bg-cyan-500 h-full transition-all duration-300" 
                  style={{ width: `${100 - gainRatio}%` }}
                  title="Invested Capital"
                />
                <div 
                  className="bg-emerald-400 h-full transition-all duration-300" 
                  style={{ width: `${gainRatio}%` }}
                  title="Estimated Wealth Gain"
                />
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => handleStartPlan('Custom High-Growth SIP')}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Start This SIP Plan ($ {monthlySip}/mo)</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Curated Mutual Fund & Investment Schemes */}
      <div>
        <h2 className={`text-base font-bold ${t.heading} mb-3 flex items-center gap-2`}>
          <span>Curated Banking Investment Schemes</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-cyan-500/10 text-cyan-600 border border-cyan-500/20">
            Top Rated
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CURATED_SCHEMES.map(scheme => (
            <div key={scheme.name} className={`${t.card} p-5 flex flex-col justify-between hover:border-cyan-500 transition`}>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`text-sm font-bold ${t.heading}`}>{scheme.name}</h3>
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-full ${t.badgeEmerald}`}>
                    {scheme.cagr}
                  </span>
                </div>
                <p className={`text-xs ${t.subtext} mb-3`}>{scheme.desc}</p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className={`px-2 py-0.5 rounded ${t.pill}`}>
                    Risk: {scheme.risk}
                  </span>
                  <span className={`px-2 py-0.5 rounded ${t.pill}`}>
                    Min: {scheme.minMonthly}/mo
                  </span>
                  <span className={`px-2 py-0.5 rounded font-sans ${t.badgeAmber}`}>
                    {scheme.rating}
                  </span>
                </div>
              </div>

              <div className={`mt-4 pt-3 border-t ${t.divider} flex items-center justify-between`}>
                <span className={`text-[11px] ${t.subtext}`}>Direct Zero-Commission Plan</span>
                <button
                  type="button"
                  onClick={() => handleStartPlan(scheme.name)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white transition flex items-center gap-1 cursor-pointer"
                >
                  <span>Invest Now</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
