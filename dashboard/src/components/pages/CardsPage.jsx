import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Lock, 
  Unlock, 
  ShieldCheck, 
  ShieldAlert, 
  Sparkles, 
  CheckCircle2, 
  Eye, 
  EyeOff, 
  Globe, 
  ShoppingBag, 
  Sliders, 
  Plus, 
  X, 
  RefreshCw,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { getBankingCards, toggleCardStatus, applyForCard } from '../../services/api.js';

export default function CardsPage({
  user,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  const [cards, setCards] = useState([]);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [showCardNumber, setShowCardNumber] = useState(false);
  const [showCvv, setShowCvv] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  // Apply Modal state
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [newCardType, setNewCardType] = useState('credit'); // 'credit' | 'debit'
  const [newCardTier, setNewCardTier] = useState('Titanium Signature Credit Card');
  const [newCardNetwork, setNewCardNetwork] = useState('Visa');
  const [isApplying, setIsApplying] = useState(false);

  // Load cards for user
  const loadCards = async () => {
    try {
      const data = await getBankingCards(user.id);
      if (Array.isArray(data) && data.length > 0) {
        setCards(data);
        if (!selectedCardId || !data.some(c => c.id === selectedCardId)) {
          setSelectedCardId(data[0].id);
        }
      }
    } catch (e) {
      console.warn('Error loading cards:', e);
    }
  };

  useEffect(() => {
    loadCards();
  }, [user.id]);

  const activeCard = cards.find(c => c.id === selectedCardId) || cards[0] || null;

  // Toggle card security features
  const handleToggle = async (action, value) => {
    if (!activeCard) return;
    setIsLoading(true);
    setActionFeedback(null);
    try {
      const res = await toggleCardStatus({
        userId: user.id,
        cardId: activeCard.id,
        action,
        value
      });
      if (res.success && res.cards) {
        setCards(res.cards);
        setActionFeedback({
          type: 'success',
          message: `Card security settings updated successfully.`
        });
      }
    } catch (err) {
      setActionFeedback({
        type: 'danger',
        message: err.message || 'Failed to update card status.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Apply for new card
  const handleApplyCard = async (e) => {
    e.preventDefault();
    setIsApplying(true);
    try {
      const res = await applyForCard({
        userId: user.id,
        cardType: newCardType,
        cardTier: newCardTier,
        network: newCardNetwork
      });
      if (res.success && res.card) {
        await loadCards();
        setSelectedCardId(res.card.id);
        setIsApplyModalOpen(false);
        setActionFeedback({
          type: 'success',
          message: `Congratulations! Your new ${res.card.tier} has been issued and activated instantly.`
        });
      }
    } catch (err) {
      console.warn('Error applying for card:', err);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>Credit & Debit Cards Management</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-medium bg-cyan-500/10 text-cyan-600 border border-cyan-500/20">
              {cards.length} Cards Active
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Manage daily spending limits, freeze or unfreeze cards, enable international usage, and issue new instant virtual cards.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsApplyModalOpen(true)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20 transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Apply for New Card</span>
        </button>
      </div>

      {/* Action Feedback Banner */}
      {actionFeedback && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
          actionFeedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700' : 'bg-red-500/10 border-red-500/30 text-red-700'
        }`}>
          {actionFeedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          )}
          <div className="text-xs font-medium">{actionFeedback.message}</div>
        </div>
      )}

      {/* Main Grid: Visual Card & Cards List + Card Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Visual Card & Card Selector */}
        <div className="lg:col-span-5 space-y-5">
          {/* Visual Credit / Debit Card Render */}
          {activeCard && (
            <div className={`bg-gradient-to-br ${activeCard.cardColor || 'from-slate-900 via-slate-800 to-cyan-950'} border border-slate-700 rounded-3xl p-6 sm:p-7 shadow-2xl relative text-white space-y-6 overflow-hidden transition-all duration-300`}>
              {/* Card Status Watermark if Blocked */}
              {activeCard.status === 'blocked' && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/40 flex items-center justify-center">
                    <Lock className="w-6 h-6" />
                  </div>
                  <span className="font-mono font-bold text-sm text-red-300 uppercase tracking-wider">
                    Card Temporarily Frozen
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggle('unblock')}
                    className="px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition cursor-pointer mt-1"
                  >
                    Unblock Card Now
                  </button>
                </div>
              )}

              {/* Ambient blur */}
              <div className="absolute top-0 right-0 w-36 h-36 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-wider uppercase text-cyan-300">
                  {activeCard.tier}
                </span>
                <span className="text-base font-bold font-mono text-white">
                  {activeCard.network || 'VISA'}
                </span>
              </div>

              {/* Chip & Contactless */}
              <div className="flex items-center gap-3">
                <div className="w-11 h-8 rounded-md bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-md flex items-center justify-center">
                  <div className="w-6 h-4 border border-amber-800/60 rounded" />
                </div>
                <div className="text-slate-400 text-xs font-mono">
                  ))) Contactless
                </div>
              </div>

              {/* Card Number with Show/Hide toggle */}
              <div className="flex items-center justify-between">
                <div className="text-lg sm:text-xl font-mono tracking-widest text-slate-100 font-bold">
                  {showCardNumber ? activeCard.rawNumber : activeCard.cardNumber}
                </div>
                <button
                  type="button"
                  onClick={() => setShowCardNumber(prev => !prev)}
                  className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                  title={showCardNumber ? "Mask Card Number" : "Show Full Card Number"}
                >
                  {showCardNumber ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Cardholder, Expiry, CVV */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs font-mono">
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">Cardholder</div>
                  <div className="font-bold tracking-wide uppercase">{activeCard.cardholder || user.name}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">Valid Thru</div>
                  <div className="font-bold">{activeCard.expiry}</div>
                </div>
                <div>
                  <div className="text-[9px] text-slate-400 uppercase">CVV</div>
                  <div className="font-bold flex items-center gap-1">
                    <span>{showCvv ? activeCard.cvv : '•••'}</span>
                    <button
                      type="button"
                      onClick={() => setShowCvv(prev => !prev)}
                      className="text-slate-400 hover:text-white"
                    >
                      {showCvv ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Cards Switcher Pills */}
          <div className="space-y-2">
            <span className={`text-[10px] font-mono uppercase tracking-wider ${t.subtext} block`}>
              Your Issued Cards:
            </span>
            <div className="space-y-2">
              {cards.map(card => {
                const isSelected = card.id === activeCard?.id;
                return (
                  <div
                    key={card.id}
                    onClick={() => setSelectedCardId(card.id)}
                    className={`p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-cyan-950/30 border-cyan-500 shadow-sm'
                        : `${t.card} hover:border-slate-300`
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                        card.type === 'credit' ? 'bg-purple-500/10 text-purple-600' : 'bg-cyan-500/10 text-cyan-600'
                      }`}>
                        <CreditCard className="w-5 h-5" />
                      </div>
                      <div>
                        <div className={`text-xs font-bold ${t.heading}`}>{card.tier}</div>
                        <div className="text-[11px] font-mono text-slate-400">{card.cardNumber}</div>
                      </div>
                    </div>

                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      card.status === 'active' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-red-500/10 text-red-600 border border-red-500/20'
                    }`}>
                      {card.status.toUpperCase()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Card Controls & Security Settings */}
        {activeCard && (
          <div className="lg:col-span-7 space-y-6">
            {/* Card Security Controls Panel */}
            <div className={`${t.card} p-6 space-y-6`}>
              <div className="flex items-center justify-between pb-4 border-b border-slate-150">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-600" />
                  <h2 className={`text-base font-bold ${t.heading}`}>Security Controls & Permissions</h2>
                </div>
                <span className="text-xs font-mono font-bold text-slate-400">
                  {activeCard.type === 'credit' ? 'Credit Card' : 'Debit Card'}
                </span>
              </div>

              {/* Toggle 1: Block / Freeze Card */}
              <div className={`p-4 rounded-xl flex items-center justify-between ${t.innerCard}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    activeCard.status === 'blocked' ? 'bg-red-500/10 text-red-600' : 'bg-emerald-500/10 text-emerald-600'
                  }`}>
                    {activeCard.status === 'blocked' ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className={`text-xs font-bold ${t.heading}`}>
                      {activeCard.status === 'blocked' ? 'Card is Temporarily Frozen' : 'Card Status is Active'}
                    </div>
                    <div className={`text-[11px] ${t.subtext}`}>
                      Instantly freeze your card if misplaced or unfreeze whenever needed
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggle(activeCard.status === 'active' ? 'block' : 'unblock')}
                  disabled={isLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeCard.status === 'active'
                      ? 'bg-rose-500 hover:bg-rose-600 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {activeCard.status === 'active' ? 'Freeze Card' : 'Unfreeze Card'}
                </button>
              </div>

              {/* Toggle 2: Online Transactions */}
              <div className={`p-4 rounded-xl flex items-center justify-between ${t.innerCard}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div>
                    <div className={`text-xs font-bold ${t.heading}`}>Online E-Commerce Transactions</div>
                    <div className={`text-[11px] ${t.subtext}`}>
                      Enable or disable internet shopping and web payments
                    </div>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeCard.isOnlineActive)}
                    onChange={() => handleToggle('toggle_online')}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600" />
                </label>
              </div>

              {/* Toggle 3: International Usage */}
              <div className={`p-4 rounded-xl flex items-center justify-between ${t.innerCard}`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <div className={`text-xs font-bold ${t.heading}`}>International & Foreign Currency (Forex)</div>
                    <div className={`text-[11px] ${t.subtext}`}>
                      Enable cross-border multi-currency transactions abroad
                    </div>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeCard.isInternationalActive)}
                    onChange={() => handleToggle('toggle_intl')}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600" />
                </label>
              </div>

              {/* Daily Limit Slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={`text-xs font-bold ${t.heading} flex items-center gap-1.5`}>
                    <Sliders className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Daily Transaction Spending Limit</span>
                  </label>
                  <span className="text-xs font-mono font-bold text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-lg border border-cyan-200">
                    ${activeCard.dailyLimit?.toLocaleString() || '2,500'} / day
                  </span>
                </div>
                <input
                  type="range"
                  min="250"
                  max="25000"
                  step="250"
                  value={activeCard.dailyLimit || 2500}
                  onChange={(e) => handleToggle('set_limit', e.target.value)}
                  className="w-full accent-cyan-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                  <span>$250</span>
                  <span>$10,000</span>
                  <span>$25,000</span>
                </div>
              </div>

              {/* Credit Card Specific Balance Overview */}
              {activeCard.type === 'credit' && (
                <div className="pt-4 border-t border-slate-150">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-500 block mb-3 font-semibold">
                    Credit Card Statement & Due Amount:
                  </span>
                  <div className="grid grid-cols-3 gap-3 font-mono text-center">
                    <div className={`p-3 rounded-xl ${t.innerCard}`}>
                      <span className="text-[10px] text-slate-400 block mb-0.5">CREDIT LIMIT</span>
                      <span className={`text-sm font-bold ${t.heading}`}>${activeCard.creditLimit?.toLocaleString()}</span>
                    </div>
                    <div className={`p-3 rounded-xl ${t.innerCard}`}>
                      <span className="text-[10px] text-slate-400 block mb-0.5">AVAILABLE</span>
                      <span className="text-sm font-bold text-emerald-600">${activeCard.availableCredit?.toLocaleString()}</span>
                    </div>
                    <div className={`p-3 rounded-xl ${t.innerCard}`}>
                      <span className="text-[10px] text-slate-400 block mb-0.5">OUTSTANDING</span>
                      <span className="text-sm font-bold text-rose-600">${activeCard.currentOutstanding?.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Apply for New Card Modal */}
      {isApplyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${t.card} w-full max-w-lg p-6 shadow-2xl relative animate-in zoom-in-95 duration-150`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${t.heading}`}>Apply for New Bank Card</h3>
                  <p className={`text-xs ${t.subtext}`}>Instant pre-approval with zero paperwork</p>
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

            <form onSubmit={handleApplyCard} className="space-y-4">
              {/* Card Type Selector */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-2`}>Select Card Category</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCardType('credit');
                      setNewCardTier('Titanium Signature Credit Card');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      newCardType === 'credit'
                        ? 'bg-purple-50 border-purple-500 text-purple-900 font-bold shadow-sm'
                        : `${t.pill} hover:bg-slate-100`
                    }`}
                  >
                    <div className="text-xs">Credit Card</div>
                    <div className="text-[10px] text-slate-500 font-normal">Pre-approved credit line up to $25,000</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNewCardType('debit');
                      setNewCardTier('Emerald Global Debit Card');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      newCardType === 'debit'
                        ? 'bg-cyan-50 border-cyan-500 text-cyan-900 font-bold shadow-sm'
                        : `${t.pill} hover:bg-slate-100`
                    }`}
                  >
                    <div className="text-xs">Debit Card</div>
                    <div className="text-[10px] text-slate-500 font-normal">Linked directly to your checking account</div>
                  </button>
                </div>
              </div>

              {/* Card Tier Selection */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>Card Tier</label>
                <select
                  value={newCardTier}
                  onChange={(e) => setNewCardTier(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium ${t.input}`}
                >
                  {newCardType === 'credit' ? (
                    <>
                      <option value="Titanium Signature Credit Card">Titanium Signature (Cashback & Travel)</option>
                      <option value="Sapphire World Elite Credit Card">Sapphire World Elite (Airport Lounges & Concierge)</option>
                      <option value="Zero Forex Voyager Credit Card">Zero Forex Voyager (No Foreign Transaction Fees)</option>
                    </>
                  ) : (
                    <>
                      <option value="Emerald Global Debit Card">Emerald Global Debit Card (Free Global ATMs)</option>
                      <option value="Platinum Contactless Debit Card">Platinum Contactless (Daily Limit $10,000)</option>
                    </>
                  )}
                </select>
              </div>

              {/* Payment Network */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>Payment Network</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input
                      type="radio"
                      name="network"
                      value="Visa"
                      checked={newCardNetwork === 'Visa'}
                      onChange={() => setNewCardNetwork('Visa')}
                      className="text-cyan-600"
                    />
                    <span className="text-xs font-bold">VISA</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input
                      type="radio"
                      name="network"
                      value="Mastercard"
                      checked={newCardNetwork === 'Mastercard'}
                      onChange={() => setNewCardNetwork('Mastercard')}
                      className="text-cyan-600"
                    />
                    <span className="text-xs font-bold">Mastercard</span>
                  </label>
                </div>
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
                  disabled={isApplying}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/20 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isApplying ? 'Issuing Card...' : 'Issue & Activate Instantly'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
