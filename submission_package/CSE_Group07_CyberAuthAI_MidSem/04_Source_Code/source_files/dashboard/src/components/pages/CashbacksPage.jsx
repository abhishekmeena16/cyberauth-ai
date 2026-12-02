import React, { useState } from 'react';
import { 
  Gift, 
  Sparkles, 
  Wallet, 
  CheckCircle2, 
  Award, 
  ExternalLink, 
  Copy, 
  Check, 
  RefreshCw,
  ShoppingBag,
  Coffee,
  Car,
  Laptop
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { claimScratchCard } from '../../services/api.js';

export default function CashbacksPage({
  user,
  cashbackData,
  onBalanceUpdate,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  const [scratchingId, setScratchingId] = useState(null);
  const [scratchSuccess, setScratchSuccess] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

  const walletBalance = Number(cashbackData?.walletBalance || 185.50);
  const cards = cashbackData?.scratchCards || [
    { id: 'sc_01', title: 'Weekend Merchant Payout', maxReward: '$25.00', claimed: false },
    { id: 'sc_02', title: 'UPI Milestone Bonus', maxReward: '$50.00', claimed: false },
    { id: 'sc_03', title: 'SIP Investor Loyalty Perk', maxReward: '$15.00', claimed: true, reward: '$12.50' }
  ];

  const PARTNER_DEALS = [
    {
      brand: 'Apple Store Online',
      offer: '5% Instant Cash Rebate',
      desc: 'Applicable on MacBook Pro, iPad Air, and iPhone 16 series via NeoBank cards.',
      code: 'NEO-APPLE-2026',
      icon: Laptop,
      category: 'Electronics'
    },
    {
      brand: 'Uber & Uber Eats',
      offer: '$15 Monthly Commute Credit',
      desc: 'Automatic fare deduction applied at checkout for city rides and dining.',
      code: 'NEO-UBER-PASS',
      icon: Car,
      category: 'Travel'
    },
    {
      brand: 'Amazon Electronics',
      offer: '10% Cashback on Tech',
      desc: 'Instant wallet credit on premium audio, laptops, and home appliances.',
      code: 'NEO-AMZ-PRIME',
      icon: ShoppingBag,
      category: 'Retail'
    },
    {
      brand: 'Starbucks Coffee',
      offer: '20% Morning Beverage Discount',
      desc: 'Valid at all international airport lounges and city branch outlets.',
      code: 'NEO-BREW-SAVE',
      icon: Coffee,
      category: 'Dining'
    }
  ];

  const handleScratch = async (cardId) => {
    setScratchingId(cardId);
    setScratchSuccess(null);
    try {
      const res = await claimScratchCard({ userId: user.id, cardId });
      if (res.success) {
        if (onBalanceUpdate && res.newBalance !== null) {
          onBalanceUpdate(res.newBalance);
        }
        setScratchSuccess(`Congratulations! $${Number(res.rewardAmount || 15).toFixed(2)} instant cash bonus was credited directly to your checking account!`);
      }
    } catch (e) {
      console.warn('Scratch error:', e);
    } finally {
      setScratchingId(null);
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>Cashbacks & Bonus Rewards</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-amber-500/10 text-amber-600 border border-amber-500/20">
              Rewards Hub
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Scratch authentic reward cards to earn instant account credits and redeem exclusive merchant partnerships.
          </p>
        </div>

        {/* Cashback Balance Badge */}
        <div className={`${t.card} px-4 py-2 flex items-center gap-3`}>
          <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </div>
          <div>
            <span className={`text-[10px] uppercase font-mono tracking-wider ${t.subtext} block`}>Cashback Wallet</span>
            <span className={`text-base font-bold font-mono text-amber-600`}>
              ${walletBalance.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Success Notification */}
      {scratchSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{scratchSuccess}</span>
        </div>
      )}

      {/* Interactive Scratchcards Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className={`text-base font-bold ${t.heading} flex items-center gap-2`}>
            <span>Interactive Scratchcards</span>
            <span className="text-xs font-normal text-slate-400">Click to scratch & reveal instant money</span>
          </h2>
          <span className="text-xs font-mono text-cyan-600 font-semibold">Instant Direct Credit</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {cards.map(card => {
            const isClaimed = card.claimed || (scratchSuccess && scratchingId === card.id);
            const isScratching = scratchingId === card.id;

            return (
              <div
                key={card.id}
                onClick={() => !isClaimed && !isScratching && handleScratch(card.id)}
                className={`rounded-2xl p-6 border transition relative overflow-hidden flex flex-col justify-between ${
                  isClaimed
                    ? `${t.card} opacity-80 cursor-default`
                    : 'bg-gradient-to-br from-amber-500/20 via-orange-500/10 to-slate-900 border-amber-500/40 hover:border-amber-400 shadow-lg shadow-amber-500/10 cursor-pointer hover:scale-[1.02]'
                }`}
              >
                {/* Top Badge */}
                <div className="flex items-center justify-between mb-4">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-500 flex items-center justify-center">
                    <Gift className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                    isClaimed
                      ? 'bg-slate-100 text-slate-600 border border-slate-200'
                      : 'bg-amber-500 text-slate-950 font-bold'
                  }`}>
                    {isClaimed ? 'Claimed & Deposited' : 'Tap to Scratch'}
                  </span>
                </div>

                {/* Card Title & Reward */}
                <div className="my-2">
                  <h3 className={`text-sm font-bold ${t.heading} mb-1`}>{card.title}</h3>
                  <div className="text-xs text-slate-500">
                    {isClaimed ? (
                      <span className="font-mono text-emerald-600 font-bold text-sm">
                        +${card.reward || '15.00'} Credited
                      </span>
                    ) : (
                      <span>Win up to <strong className="font-mono text-amber-600">{card.maxReward}</strong> instant cash</span>
                    )}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-slate-150/60 mt-2 flex items-center justify-between text-xs">
                  <span className="text-[10px] font-mono text-slate-400">Zero fees • Auto-credited</span>
                  {isScratching ? (
                    <span className="flex items-center gap-1 text-amber-600 font-semibold font-mono">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Revealing...
                    </span>
                  ) : isClaimed ? (
                    <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> In Account
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-amber-600 font-bold">
                      <Sparkles className="w-3.5 h-3.5" /> Scratch Now
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Partner Merchant Deals & Coupons */}
      <div>
        <h2 className={`text-base font-bold ${t.heading} mb-3 flex items-center gap-2`}>
          <span>Exclusive Merchant Partner Perks</span>
          <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-blue-500/10 text-blue-600 border border-blue-500/20">
            Cardholder Exclusive
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PARTNER_DEALS.map(deal => {
            const Icon = deal.icon;
            const isCopied = copiedCode === deal.code;

            return (
              <div key={deal.brand} className={`${t.card} p-5 flex flex-col justify-between hover:border-cyan-500 transition`}>
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className={`text-sm font-bold ${t.heading}`}>{deal.brand}</h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                        {deal.category}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-emerald-600 font-mono mt-0.5">
                      {deal.offer}
                    </div>
                    <p className={`text-xs ${t.subtext} mt-1`}>{deal.desc}</p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-150 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <span className="text-slate-400 text-[11px]">Promo:</span>
                    <code className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 font-bold">
                      {deal.code}
                    </code>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyCode(deal.code)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition flex items-center gap-1 cursor-pointer"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 font-bold">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
