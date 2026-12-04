import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  ShieldCheck, 
  ShieldAlert, 
  ShieldX, 
  Lock, 
  Zap, 
  Bot, 
  KeyRound, 
  CheckCircle2, 
  RefreshCw, 
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Info,
  Flame,
  Radio,
  FileSearch,
  MousePointer,
  Timer,
  Smartphone,
  MessageSquareWarning,
  Keyboard
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { evaluatePaymentRisk } from '../../services/api.js';
import { PinBiometricTracker, classifyTypistSpeedBand } from '../../sdk/cyberauth.js';

export default function TransferPage({
  user,
  users = [],
  session,
  liveTelemetry,
  onExecuteTransfer,
  onVerifyStepUp,
  onSimulateAttack,
  onResetBalance,
  onResetSession,
  stepUpChallenge,
  onCloseStepUp,
  isLoading,
  feedback,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  const [recipient, setRecipient] = useState('Alex Rivera (NB-9901-2244)');
  const [amount, setAmount] = useState('1500');
  const [note, setNote] = useState('Consulting invoice payout');

  // 3-Stage Verification Modal state (Stage 1: PIN Only, Stage 2: PIN + OTP)
  const [pinInput, setPinInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [livePinStats, setLivePinStats] = useState(null);
  const pinTrackerRef = useRef(new PinBiometricTracker());

  useEffect(() => {
    setPinInput('');
    setOtpInput('');
    setAuthError('');
    setLivePinStats(null);
    pinTrackerRef.current.reset();
  }, [stepUpChallenge?.authStage, Boolean(stepUpChallenge)]);

  // Live pre-flight payment risk assessment
  const [preFlightEval, setPreFlightEval] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const currentTier = session?.tier || 'low';
  const riskScorePct = ((session?.riskScore || 0) * 100).toFixed(1);
  const userBalance = Number(user.balance || 0);

  // Debounced real-time evaluation of payment risk
  useEffect(() => {
    const numAmt = Number(amount);
    if (!session?.sessionId || !recipient || !Number.isFinite(numAmt) || numAmt <= 0) {
      setPreFlightEval(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setIsEvaluating(true);
        const evalRes = await evaluatePaymentRisk({
          sessionId: session.sessionId,
          recipient,
          amount: numAmt,
          note
        });
        if (evalRes) {
          setPreFlightEval(evalRes);
        }
      } catch (err) {
        console.warn('Pre-flight evaluation warning:', err);
      } finally {
        setIsEvaluating(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [session?.sessionId, recipient, amount, note]);

  // Presets for rapid attack & normal behavior demonstration
  const handleApplyPreset = (type) => {
    if (type === 'drain') {
      const drainAmt = Math.max(100, Math.floor(userBalance * 0.95));
      setRecipient('Mule Cashout Exchange (NB-9901-MULE)');
      setAmount(String(drainAmt));
      setNote('Emergency complete account drain');
    } else if (type === 'mule') {
      setRecipient('Attacker Extraction Wallet (NB-0000-DARK)');
      setAmount('450');
      setNote('Bypass security exfiltration');
    } else if (type === 'ransom') {
      setRecipient('Offshore Escrow Ltd');
      setAmount('750');
      setNote('Ransomware decryption recovery payout');
    } else if (type === 'trusted') {
      setRecipient('Alex Rivera (NB-9901-2244)');
      setAmount('120');
      setNote('Monthly utility invoice');
    }
  };

  const QUICK_BENEFICIARIES = [
    { name: 'Alex Rivera', acct: 'NB-9901-2244' },
    { name: 'Priya Sharma', acct: 'NB-4412-8809' },
    { name: 'Liam Smith', acct: 'NB-3390-1122' },
    { name: 'Elena Rostova', acct: 'NB-7721-6540' }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    onExecuteTransfer({
      recipient,
      amount: Number(amount),
      note
    });
  };

  const handleStepUpSubmit = (e) => {
    e.preventDefault();
    const isPinOnly = stepUpChallenge?.authStage === 'pin_only';
    if (!pinInput.trim() || pinInput.trim().length < 4) {
      setAuthError('Please enter your 4-digit Transaction PIN.');
      return;
    }
    if (!isPinOnly && (!otpInput.trim() || otpInput.trim().length < 6)) {
      setAuthError('Elevated risk detected: both 4-digit Transaction PIN AND 6-digit OTP are required.');
      return;
    }
    const pinMetrics = pinTrackerRef.current.getMetrics();
    onVerifyStepUp(
      {
        pin: pinInput.trim(),
        otp: isPinOnly ? '' : otpInput.trim(),
        pinMetrics,
        authStage: stepUpChallenge?.authStage || 'pin_and_otp'
      },
      setAuthError
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>Wire Transfer & Continuous Biometrics</span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-medium ${
              currentTier === 'low' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' :
              currentTier === 'medium' ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20' :
              'bg-red-500/10 text-red-600 border border-red-500/20'
            }`}>
              Tier: {currentTier.toUpperCase()}
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Every keystroke, dwell duration, and gesture timing is continuously analyzed by AI to prevent unauthorized wire exfiltration.
          </p>
        </div>

        {/* Current Available Balance Badge */}
        <div className={`${t.card} px-4 py-2 flex items-center gap-3`}>
          <div>
            <div className={`text-[10px] uppercase font-mono tracking-wider ${t.subtext}`}>Available Balance</div>
            <div className={`text-lg font-bold font-mono ${t.heading}`}>
              ${userBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>
      </div>

      {/* Blocked / High-Risk Session Recovery Banner */}
      {(currentTier === 'high' || session?.riskStatus === 'BLOCKED') && onResetSession && (
        <div className="p-4 rounded-xl bg-red-950/70 border border-red-500/50 text-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldX className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-sm">Session Security Block Active (Stage 3 High Risk)</div>
              <div className="text-xs text-red-200/85 mt-0.5">
                Outgoing transfers are paused on this session due to high-risk behavioral or attack simulation triggers.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onResetSession}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Start Clean Session</span>
          </button>
        </div>
      )}

      {/* Feedback Banner + Stage 3 Owner SMS Alert Dispatch Preview */}
      {feedback && (
        <div className="space-y-3">
          <div className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
            feedback.type === 'success' ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200' :
            feedback.type === 'warning' ? 'bg-amber-950/60 border-amber-800 text-amber-200' :
            'bg-red-950/60 border-red-800 text-red-200'
          }`}>
            {feedback.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />}
            {feedback.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />}
            {feedback.type === 'danger' && <ShieldX className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
            <div>
              <div className="font-bold text-sm">{feedback.title}</div>
              <div className="text-xs mt-0.5 opacity-90">{feedback.message}</div>
            </div>
          </div>

          {feedback.smsNotification && (
            <div className="p-4 rounded-xl bg-slate-900 border border-rose-500/40 shadow-lg flex items-start gap-3.5 text-slate-100 animate-in fade-in duration-200">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                <MessageSquareWarning className="w-5 h-5 text-rose-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                    <span>SMS Security Alert Dispatched to Owner ({feedback.smsNotification.maskedPhone})</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                    {feedback.smsNotification.deliveryStatus || 'DELIVERED'} • {feedback.smsNotification.channel || 'SMS_GATEWAY'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-rose-200 leading-relaxed">
                  {feedback.smsNotification.message}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Transfer Form (Light in Combo) + Biometrics Terminal (Dark Cyber in Combo) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Transfer Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className={`${t.card} p-6`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-5">
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-cyan-600" />
                <h2 className={`text-base font-bold ${t.heading}`}>Outbound Wire Details</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Fedwire / RTGS Instant</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Recipient Account */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                  Beneficiary Name & Account
                </label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="e.g. Alex Rivera (NB-9901-2244)"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium ${t.input} transition`}
                  required
                />

                {/* Peer-to-Peer Registered NeoBank Account Holders (Live Debit & Credit) */}
                {users && users.filter(u => u.id !== user?.id).length > 0 && (
                  <div className={`mt-2.5 p-2.5 rounded-xl border ${theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/60 border-slate-700/60'}`}>
                    <span className="text-[10px] font-mono font-bold text-cyan-500 block mb-1.5 uppercase tracking-wider">
                      Peer-to-Peer Bank Accounts (Deducts Yours → Credits Theirs):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {users
                        .filter(u => u.id !== user?.id)
                        .map((peer) => {
                          const label = `${peer.name} (${peer.accountNumber})`;
                          const isSelected = recipient.includes(peer.accountNumber) || recipient.includes(peer.name);
                          return (
                            <button
                              key={peer.id}
                              type="button"
                              onClick={() => setRecipient(label)}
                              className={`text-[10px] px-2.5 py-1 rounded-lg font-medium transition cursor-pointer flex items-center gap-1.5 border ${
                                isSelected
                                  ? 'bg-cyan-600 text-white border-cyan-500 font-bold shadow-sm'
                                  : theme === 'light'
                                    ? 'bg-white text-slate-700 border-slate-300 hover:border-cyan-500'
                                    : 'bg-slate-950 text-slate-200 border-slate-700 hover:border-cyan-500'
                              }`}
                            >
                              <span>{peer.name.split(' ')[0]}</span>
                              <span className={`font-mono text-[9.5px] ${isSelected ? 'text-cyan-100' : 'text-emerald-400'}`}>
                                ${Number(peer.balance || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {/* Quick Beneficiary Chips */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className={`text-[10px] font-mono ${t.subtext} mr-1`}>Saved Vendors:</span>
                  {QUICK_BENEFICIARIES.map((b) => (
                    <button
                      key={b.acct}
                      type="button"
                      onClick={() => setRecipient(`${b.name} (${b.acct})`)}
                      className={`text-[10px] px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                        recipient.includes(b.name)
                          ? 'bg-cyan-600 text-white font-bold'
                          : `${t.pill} hover:bg-slate-200`
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                  Transfer Amount ($ USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    max={userBalance}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className={`w-full pl-7 pr-4 py-2.5 rounded-xl text-sm font-mono font-bold ${t.input} transition`}
                    required
                  />
                </div>

                {/* Amount Quick Chips */}
                <div className="flex items-center gap-2 mt-2">
                  {[50, 250, 500, 1500].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmount(String(amt))}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-md transition cursor-pointer ${
                        Number(amount) === amt
                          ? 'bg-cyan-600 text-white font-bold'
                          : `${t.pill} hover:bg-slate-200`
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setAmount(String(userBalance))}
                    className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-600 border border-amber-500/30 font-bold hover:bg-amber-500/20 transition cursor-pointer"
                  >
                    Max (${userBalance.toFixed(0)})
                  </button>
                </div>
              </div>

              {/* Purpose Note */}
              <div>
                <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                  Transaction Memo / Reference Note
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Consulting invoice payout"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium ${t.input} transition`}
                />
              </div>

              {/* Red-Team Quick Attack & Normal Presets */}
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Flame className="w-3 h-3 text-amber-500" />
                    <span>Quick-Test Fraud &amp; Attack Presets:</span>
                  </span>
                  <span className="text-[9px] font-mono text-cyan-400">Click to autofill</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('drain')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-800 transition cursor-pointer text-left"
                  >
                    💀 Drain 95%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('mule')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-red-950/80 hover:bg-red-900 text-red-200 border border-red-800 transition cursor-pointer text-left"
                  >
                    👾 Mule Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('ransom')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-amber-950/80 hover:bg-amber-900 text-amber-200 border border-amber-800 transition cursor-pointer text-left"
                  >
                    ⚠️ Ransom Memo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('trusted')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-800 transition cursor-pointer text-left"
                  >
                    ✅ Genuine $120
                  </button>
                </div>
              </div>

              {/* Real-Time Payment Risk & Fraud Model Pre-Flight Card */}
              {preFlightEval && (
                <div className={`p-3.5 rounded-xl border transition-all bg-slate-900 ${
                  preFlightEval.tier === 'high' ? 'border-red-500/50 text-red-100' :
                  preFlightEval.tier === 'medium' ? 'border-amber-500/50 text-amber-100' :
                  'border-emerald-500/50 text-emerald-100'
                }`}>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase text-slate-200">
                        AI Payment Fraud Model: Pre-Flight Analysis
                      </span>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                      preFlightEval.tier === 'high' ? 'bg-red-500/20 text-red-300 border border-red-500/40' :
                      preFlightEval.tier === 'medium' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                      'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}>
                      {preFlightEval.tier === 'high' ? 'Stage 3 (Block + SMS)' :
                       preFlightEval.tier === 'medium' ? 'Stage 2 (PIN + OTP)' :
                       'Stage 1 (PIN Only)'} • {((preFlightEval.paymentRiskScore || 0) * 100).toFixed(1)}%
                    </span>
                  </div>

                  {/* Component Breakdown Pills */}
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono mb-2">
                    <div className="p-1.5 rounded-lg bg-black/25 border border-white/5">
                      <span className="opacity-70 block text-[9px]">DRAIN RATIO</span>
                      <span className="font-bold">
                        {preFlightEval.componentScores?.drainRatio ? `${(preFlightEval.componentScores.drainRatio * 100).toFixed(1)}%` : '0%'}
                      </span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/25 border border-white/5">
                      <span className="opacity-70 block text-[9px]">BENEFICIARY</span>
                      <span className="font-bold truncate block">
                        {preFlightEval.componentScores?.beneficiaryScore >= 0.70 ? 'Flagged Mule' :
                         preFlightEval.componentScores?.beneficiaryScore <= 0.05 ? 'Trusted' : 'External'}
                      </span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-black/25 border border-white/5">
                      <span className="opacity-70 block text-[9px]">THREAT NLP</span>
                      <span className="font-bold truncate block">
                        {preFlightEval.componentScores?.memoScore >= 0.70 ? 'Suspicious' : 'Normal'}
                      </span>
                    </div>
                  </div>

                  {/* Top SHAP Factor Attribution */}
                  {preFlightEval.shapFactors && preFlightEval.shapFactors.length > 0 && (
                    <div className="text-[10px] space-y-0.5 pt-1.5 border-t border-white/10">
                      <div className="font-semibold opacity-85 flex items-center gap-1">
                        <FileSearch className="w-3 h-3 text-cyan-400" />
                        <span>Explainable Factor: {preFlightEval.shapFactors[0].feature}</span>
                      </div>
                      <p className="text-[9.5px] opacity-75 leading-tight">
                        {preFlightEval.shapFactors[0].desc}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-600/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Evaluating Continuous Behavioral Biometrics...
                    </span>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Authorize & Execute Secure Wire (${Number(amount || 0).toFixed(2)})</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: High-Tech Cyber Security & Telemetry Terminal */}
        <div className="lg:col-span-5 space-y-6">
          <div className={`${t.cyberCard} p-6 relative overflow-hidden`}>
            {/* Ambient cyber glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold font-mono tracking-wider text-slate-200 uppercase">
                  Continuous Biometrics Telemetry
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800">
                Live Sensor
              </span>
            </div>

            {/* Risk Gauge */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 mb-5">
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-slate-400">CURRENT COMPOSITE RISK</span>
                <span className={`font-bold ${
                  currentTier === 'low' ? 'text-emerald-400' :
                  currentTier === 'medium' ? 'text-amber-400' : 'text-red-400'
                }`}>
                  {riskScorePct}% ({currentTier.toUpperCase()})
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    currentTier === 'low' ? 'bg-gradient-to-r from-emerald-500 to-teal-400' :
                    currentTier === 'medium' ? 'bg-gradient-to-r from-amber-500 to-orange-400' :
                    'bg-gradient-to-r from-red-500 to-rose-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(5, session?.riskScore ? session.riskScore * 100 : 8))}%` }}
                />
              </div>

              <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 mt-2">
                <span>0% (PIN Only)</span>
                <span>40% (PIN + OTP)</span>
                <span>70% (Block + SMS)</span>
              </div>
            </div>

            {/* Live Modality Measurements (Expanded 21D Behavioral Vector HUD) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5 font-mono">
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">KEY PRESS (DWELL)</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.dwellTimeMean ? `${liveTelemetry.dwellTimeMean.toFixed(1)}ms` : 'Calibrating'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  {liveTelemetry?.keystrokeCount || 0} keys • Rollover {((liveTelemetry?.overlapRatio || 0) * 100).toFixed(0)}%
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">NEXT-KEY LATENCY</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.flightTimeMean ? `${liveTelemetry.flightTimeMean.toFixed(1)}ms` : 'Calibrating'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  DD: {liveTelemetry?.downDownMean ? `${Math.round(liveTelemetry.downDownMean)}ms` : '—'} • UU: {liveTelemetry?.upUpMean ? `${Math.round(liveTelemetry.upUpMean)}ms` : '—'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">SPATIAL KEY PATTERN</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.distanceTimeRatio ? `${Math.round(liveTelemetry.distanceTimeRatio)}ms/u` : 'Calibrating'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  Reach: {liveTelemetry?.keyDistanceMean ? `${Number(liveTelemetry.keyDistanceMean).toFixed(2)}u` : '—'} • Hand: {liveTelemetry?.crossHandSpeedup ? `${Number(liveTelemetry.crossHandSpeedup).toFixed(2)}x` : '1.0x'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">TYPING SPEED</span>
                {(() => {
                  const cps = Number(liveTelemetry?.typingSpeedCps || 0);
                  const cpm = liveTelemetry?.typingSpeedCpm || Math.round(cps * 60);
                  const wpm = liveTelemetry?.typingSpeedWpm || Math.round(cpm / 5);
                  const band = classifyTypistSpeedBand(cpm);
                  return (
                    <>
                      <span className="text-xs font-bold text-cyan-400">
                        {cpm > 0 ? `${cpm} chars/min` : 'Calibrating'}
                      </span>
                      <span className="text-[9px] text-slate-500 block truncate">
                        {cpm > 0 ? `${band.label} (${wpm} WPM • ${cps.toFixed(1)} cps)` : 'Slow ~125 · Bal 240–280 · Fast 280–400'}
                      </span>
                    </>
                  );
                })()}
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">CURSOR KINEMATICS</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.mouseVelocity ? `${liveTelemetry.mouseVelocity.toFixed(2)} px/ms` : 'Tracking Ready'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  {liveTelemetry?.mouseTotalDistance ? `${liveTelemetry.mouseTotalDistance}px • ` : ''}Jitter: {liveTelemetry?.mouseLateralJitter ? `${Number(liveTelemetry.mouseLateralJitter).toFixed(2)}px` : '—'} • Turns: {liveTelemetry?.mouseSharpTurns || 0}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">CLICK &amp; REACTION</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.clickDwellMean ? `${Number(liveTelemetry.clickDwellMean).toFixed(1)}ms` : 'Active'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  Deliberation: {liveTelemetry?.responseTimeMs ? `${Math.round(liveTelemetry.responseTimeMs)}ms` : '—'}
                </span>
              </div>
            </div>

            {/* Red-Team Attack Simulators */}
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <span className="text-[11px] font-mono text-slate-400 block mb-2">
                RED-TEAM THREAT SIMULATOR:
              </span>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSimulateAttack('slow_pecker')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border border-amber-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Stage 2 Trigger: Moderate cadence deviation (PIN + OTP)"
                >
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  <span>Cadence Drift (Stage 2)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('bot_replay')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-red-950/40 hover:bg-red-900/50 text-red-300 border border-red-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Stage 3 Trigger: Zero-jitter replay (Block + SMS)"
                >
                  <Bot className="w-3 h-3 text-red-400" />
                  <span>Bot Replay (Stage 3)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('spatial_mismatch')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-orange-950/40 hover:bg-orange-900/50 text-orange-300 border border-orange-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject impossible keyboard distance-time travel"
                >
                  <Keyboard className="w-3 h-3 text-orange-400" />
                  <span>Spatial Hijack</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('pin_impostor')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-pink-950/40 hover:bg-pink-900/50 text-pink-300 border border-pink-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject synthetic automated PIN entry timing"
                >
                  <KeyRound className="w-3 h-3 text-pink-400" />
                  <span>Bot PIN Attack</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('synthetic_click')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-purple-950/40 hover:bg-purple-900/50 text-purple-300 border border-purple-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject headless DOM synthetic click (< 8ms)"
                >
                  <MousePointer className="w-3 h-3 text-purple-400" />
                  <span>Bot Click (&lt;8ms)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('instant_script')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject instantaneous script submission with 0ms deliberation"
                >
                  <Zap className="w-3 h-3 text-rose-400" />
                  <span>Instant Script (&lt;20ms)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('bot_cursor_turns')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-indigo-950/40 hover:bg-indigo-900/50 text-indigo-300 border border-indigo-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject straight-segment bot cursor path with sharp turns & zero micro-jitter"
                >
                  <MousePointer className="w-3 h-3 text-indigo-400" />
                  <span>Bot Cursor Turns</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('high_speed_surge')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-red-950/40 hover:bg-red-900/50 text-red-300 border border-red-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject extreme high-speed typing surge vs balanced user baseline"
                >
                  <Flame className="w-3 h-3 text-red-400" />
                  <span>High Speed Surge</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                {onResetSession && (
                  <button
                    type="button"
                    onClick={onResetSession}
                    className="w-full py-2 rounded-lg text-[11px] font-mono text-emerald-300 hover:text-white bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-800/80 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3 text-emerald-400" />
                    <span>Reset Clean Session</span>
                  </button>
                )}
                {onResetBalance && (
                  <button
                    type="button"
                    onClick={onResetBalance}
                    className="w-full py-2 rounded-lg text-[11px] font-mono text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-850 border border-slate-800 transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3 text-cyan-400" />
                    <span>Reset All User Balances</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Stage Transaction Verification Modal: Stage 1 (PIN Only) vs Stage 2 (PIN + OTP) */}
      {stepUpChallenge && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`bg-slate-900 border ${
            stepUpChallenge.authStage === 'pin_only' ? 'border-emerald-500/40' : 'border-amber-500/40'
          } rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in zoom-in-95 duration-150 text-slate-100`}>
            <div className="flex items-center gap-3 pb-4 border-b border-slate-800 mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                stepUpChallenge.authStage === 'pin_only'
                  ? 'bg-emerald-500/20 border border-emerald-500/40'
                  : 'bg-amber-500/20 border border-amber-500/40'
              }`}>
                {stepUpChallenge.authStage === 'pin_only'
                  ? <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  : <AlertTriangle className="w-5 h-5 text-amber-400" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                    stepUpChallenge.authStage === 'pin_only'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {stepUpChallenge.authStage === 'pin_only'
                      ? 'Stage 1 • Low Risk • No OTP Needed'
                      : 'Stage 2 • Medium Risk • PIN + OTP'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  {stepUpChallenge.authStage === 'pin_only'
                    ? 'Authorize Transfer with Transaction PIN'
                    : 'Dual Verification: PIN + OTP Required'}
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  Evaluated Risk: {((stepUpChallenge.riskScore || 0) * 100).toFixed(1)}%
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 mb-4">
              {stepUpChallenge.reason}
            </p>

            {authError && (
              <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-300 text-xs mb-4">
                {authError}
              </div>
            )}

            <form onSubmit={handleStepUpSubmit} className="space-y-4">
              {/* Transaction PIN Input with Live Biometric Rhythm Sensor */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    Enter 4-Digit Transaction PIN
                  </label>
                  <span className="text-[10px] font-mono text-cyan-400">
                    PIN Keystroke Sensor Active
                  </span>
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onKeyDown={(e) => {
                    pinTrackerRef.current.onKeyDown(e);
                  }}
                  onKeyUp={(e) => {
                    pinTrackerRef.current.onKeyUp(e);
                    setLivePinStats(pinTrackerRef.current.getMetrics());
                  }}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    if (cleaned.length === 0) {
                      pinTrackerRef.current.reset();
                      setLivePinStats(null);
                    }
                    setPinInput(cleaned);
                  }}
                  placeholder="••••"
                  autoFocus
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] text-white focus:outline-none focus:border-cyan-500"
                />
                <div className="flex items-center justify-between mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      pinTrackerRef.current.reset();
                      for (let i = 0; i < 4; i++) pinTrackerRef.current.onVirtualPadTap(i);
                      setPinInput('1234');
                      setLivePinStats(pinTrackerRef.current.getMetrics());
                    }}
                    className="text-[11px] text-cyan-400 underline hover:text-cyan-300 cursor-pointer"
                  >
                    Demo PIN: 1234 (type manually to test rhythm)
                  </button>
                  {livePinStats && (
                    <span className="text-[10px] font-mono text-emerald-400">
                      Gap: {Math.round(livePinStats.pinInterKeyMean || 0)}ms • {livePinStats.pinTypingSpeed || 0} digits/s
                    </span>
                  )}
                </div>
              </div>

              {/* Stage 2 Only: 6-Digit OTP Input */}
              {stepUpChallenge.authStage !== 'pin_only' && (
                <div>
                  <label className="block text-xs font-medium text-amber-300 mb-1.5">
                    Enter 6-Digit Out-of-Band OTP
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest text-white focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setOtpInput('123456')}
                    className="text-[11px] text-cyan-400 underline hover:text-cyan-300 mt-1 inline-block cursor-pointer"
                  >
                    Click to autofill test OTP (123456)
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={onCloseStepUp}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isLoading ||
                    pinInput.length < 4 ||
                    (stepUpChallenge.authStage !== 'pin_only' && otpInput.length < 6)
                  }
                  className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                    stepUpChallenge.authStage === 'pin_only'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {stepUpChallenge.authStage === 'pin_only'
                      ? 'Verify PIN & Complete Wire'
                      : 'Verify PIN + OTP & Complete'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
