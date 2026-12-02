import React, { useState, useEffect } from 'react';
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
  Timer
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { evaluatePaymentRisk } from '../../services/api.js';

export default function TransferPage({
  user,
  session,
  liveTelemetry,
  onExecuteTransfer,
  onVerifyStepUp,
  onSimulateAttack,
  onResetBalance,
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

  // Step-up OTP form state
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');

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
    if (!otpInput.trim()) {
      setOtpError('Please enter the 6-digit verification code.');
      return;
    }
    onVerifyStepUp(otpInput.trim(), setOtpError);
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

      {/* Feedback Banner */}
      {feedback && (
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

                {/* Quick Beneficiary Chips */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className={`text-[10px] font-mono ${t.subtext} mr-1`}>Quick Beneficiaries:</span>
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
              <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-700/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Flame className="w-3 h-3 text-amber-500" />
                    <span>Quick-Test Fraud & Attack Presets:</span>
                  </span>
                  <span className="text-[9px] font-mono text-cyan-400">Click to autofill</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('drain')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/80 transition cursor-pointer text-left"
                  >
                    💀 Drain 95%
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('mule')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/80 transition cursor-pointer text-left"
                  >
                    👾 Mule Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('ransom')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 border border-amber-800/80 transition cursor-pointer text-left"
                  >
                    ⚠️ Ransom Memo
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset('trusted')}
                    className="px-2 py-1.5 rounded-lg text-[10px] font-mono font-semibold bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800/80 transition cursor-pointer text-left"
                  >
                    ✅ Genuine $120
                  </button>
                </div>
              </div>

              {/* Real-Time Payment Risk & Fraud Model Pre-Flight Card */}
              {preFlightEval && (
                <div className={`p-3.5 rounded-xl border transition-all ${
                  preFlightEval.tier === 'high' ? 'bg-red-950/40 border-red-800/80 text-red-200' :
                  preFlightEval.tier === 'medium' ? 'bg-amber-950/40 border-amber-800/80 text-amber-200' :
                  'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                }`}>
                  <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
                      <span className="text-[11px] font-mono font-bold tracking-wider uppercase">
                        AI Payment Fraud Model: Pre-Flight Analysis
                      </span>
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                      preFlightEval.tier === 'high' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                      preFlightEval.tier === 'medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                      'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    }`}>
                      {preFlightEval.tier === 'high' ? 'High Risk (Block)' :
                       preFlightEval.tier === 'medium' ? 'Medium Risk (Step-Up)' :
                       'Low Risk (Allow)'} • {((preFlightEval.paymentRiskScore || 0) * 100).toFixed(1)}%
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
                <span>0% (Frictionless)</span>
                <span>40% (2FA Step-Up)</span>
                <span>70% (Block)</span>
              </div>
            </div>

            {/* Live Modality Measurements */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-5 font-mono">
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">KEYSTROKE CADENCE</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.dwellTimeMean ? `${liveTelemetry.dwellTimeMean.toFixed(1)}ms` : 'Calibrating'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  {liveTelemetry?.keystrokeCount || 0} keys burst
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">FLIGHT INTERVAL</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.flightTimeMean ? `${liveTelemetry.flightTimeMean.toFixed(1)}ms` : 'Calibrating'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">Inter-key latency</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">POINTER DYNAMICS</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.mouseVelocity ? `${liveTelemetry.mouseVelocity.toFixed(2)} px/ms` : '0.00'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  Curvature: {liveTelemetry?.mouseCurvature ? `${Number(liveTelemetry.mouseCurvature).toFixed(2)}x` : '1.0x'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">CLICK CONTACT TIME</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.clickDwellMean ? `${Number(liveTelemetry.clickDwellMean).toFixed(1)}ms` : (liveTelemetry?.clickCount > 0 ? `${liveTelemetry.clickCount} clicks` : 'Calibrating')}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">
                  {liveTelemetry?.clickCount ? `${liveTelemetry.clickCount} total clicks` : 'Neuromuscular'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">RESPONSE LATENCY</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.responseTimeMs ? `${Math.round(liveTelemetry.responseTimeMs)}ms` : 'Active'}
                </span>
                <span className="text-[9px] text-slate-500 block truncate">Cognitive deliberation</span>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <span className="text-[9.5px] text-slate-400 block mb-0.5">TRANSIT PAUSES</span>
                <span className="text-xs font-bold text-cyan-400">
                  {liveTelemetry?.mousePauseCount || 0} pauses
                </span>
                <span className="text-[9px] text-slate-500 block truncate">Trajectory hesitations</span>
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
                  title="Inject moderate typing cadence deviation"
                >
                  <AlertTriangle className="w-3 h-3 text-amber-400" />
                  <span>Cadence Drift</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSimulateAttack('bot_replay')}
                  disabled={isLoading}
                  className="px-2.5 py-2 rounded-lg text-[10px] font-bold bg-red-950/40 hover:bg-red-900/50 text-red-300 border border-red-800/80 transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Inject zero-jitter automated bot replay"
                >
                  <Bot className="w-3 h-3 text-red-400" />
                  <span>Bot Replay</span>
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
              </div>

              {onResetBalance && (
                <button
                  type="button"
                  onClick={onResetBalance}
                  className="w-full py-2 rounded-lg text-[11px] font-mono text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-850 border border-slate-800 transition flex items-center justify-center gap-1.5 mt-2 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-cyan-400" />
                  <span>Reset All User Balances</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Step-Up Challenge Modal */}
      {stepUpChallenge && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in zoom-in-95 duration-150 text-slate-100">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-800 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Step-Up Inherence Challenge</h3>
                <p className="text-xs text-amber-300 font-mono">
                  Risk Tier Escalated: {((stepUpChallenge.riskScore || 0) * 100).toFixed(1)}%
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 mb-4">
              {stepUpChallenge.reason || 'Behavioral drift detected. Two-factor inherence verification required under RBI 2025 guidelines.'}
            </p>

            {otpError && (
              <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-300 text-xs mb-4">
                {otpError}
              </div>
            )}

            <form onSubmit={handleStepUpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Enter 6-Digit Inherence OTP
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  autoFocus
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

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCloseStepUp}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || otpInput.length < 6}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <span>Verify & Complete Transfer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
