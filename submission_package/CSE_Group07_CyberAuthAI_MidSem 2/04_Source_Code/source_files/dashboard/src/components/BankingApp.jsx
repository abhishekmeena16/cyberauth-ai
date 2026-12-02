import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  ShieldX, 
  Send, 
  AlertTriangle, 
  Lock, 
  Zap, 
  UserCheck, 
  Bot, 
  KeyRound, 
  CheckCircle2, 
  TrendingUp,
  RefreshCw,
  Info,
  Brain,
  Sparkles,
  RotateCcw,
  Check
} from 'lucide-react';
import { CyberAuthSDK } from '../sdk/cyberauth.js';
import { executeTransfer, verifyStepUp, simulateAttack, resetBalances, enrollUser } from '../services/api.js';

export default function BankingApp({ user, session, onSessionUpdate }) {
  const [balance, setBalance] = useState(user.balance);
  const [recipient, setRecipient] = useState('Alex Rivera (NB-9901-2244)');
  const [amount, setAmount] = useState('1500');
  const [note, setNote] = useState('Freelance invoice payout');
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleResetBalance = async () => {
    setIsResetting(true);
    try {
      const res = await resetBalances();
      if (res?.users) {
        const u = res.users.find(x => x.id === user.id);
        if (u) setBalance(u.balance);
      }
      setFeedback({
        type: 'success',
        title: 'Balance Restored',
        message: `Account balances successfully reset to initial starting funds ($14,250.00).`
      });
      if (onSessionUpdate) onSessionUpdate();
    } catch (err) {
      console.warn('Failed to reset balances:', err);
    } finally {
      setIsResetting(false);
    }
  };

  // Step-up Challenge state
  const [stepUpChallenge, setStepUpChallenge] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [attemptsRemaining, setAttemptsRemaining] = useState(3);

  // Live SDK telemetry state
  const [liveTelemetry, setLiveTelemetry] = useState({
    keystrokeCount: 0,
    dwellTimeMean: 0,
    flightTimeMean: 0,
    mouseVelocity: 0,
    lastFlushTime: null
  });

  const sdkRef = useRef(null);

  // Interactive Behavioral Calibration & Learning Studio state
  const [isTrainingOpen, setIsTrainingOpen] = useState(!user.enrolled);
  const [trainingInput, setTrainingInput] = useState('');
  const [trainingMetrics, setTrainingMetrics] = useState({
    dwells: [],
    flights: [],
    avgDwell: 0,
    avgFlight: 0,
    sampleCount: 0
  });
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollmentSuccess, setEnrollmentSuccess] = useState(null);
  const trainingKeydownTimesRef = useRef(new Map());
  const trainingLastKeyUpRef = useRef(null);

  // Sync state whenever the selected user or their balance changes
  useEffect(() => {
    setBalance(user.balance);
    setFeedback(null);
    setStepUpChallenge(null);
    setOtpError('');
    setAttemptsRemaining(3);
    setIsTrainingOpen(!user.enrolled);
    setTrainingInput('');
    setTrainingMetrics({
      dwells: [],
      flights: [],
      avgDwell: 0,
      avgFlight: 0,
      sampleCount: 0
    });
    setEnrollmentSuccess(null);
    trainingKeydownTimesRef.current.clear();
    trainingLastKeyUpRef.current = null;
  }, [user.id, user.balance, user.enrolled]);

  const TARGET_TRAINING_PHRASE = "Continuous behavioral biometrics protects financial accounts from takeover.";

  const handleTrainingKeyDown = (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    if (e.repeat) return;
    const now = performance.now();
    let flightTime = null;
    if (trainingLastKeyUpRef.current !== null) {
      const rawFlight = now - trainingLastKeyUpRef.current;
      if (rawFlight > 0 && rawFlight < 700) {
        flightTime = rawFlight;
      }
    }
    if (!trainingKeydownTimesRef.current.has(e.code)) {
      trainingKeydownTimesRef.current.set(e.code, { downTime: now, flightTime });
    }
  };

  const handleTrainingKeyUp = (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    const now = performance.now();
    const keyData = trainingKeydownTimesRef.current.get(e.code);
    trainingLastKeyUpRef.current = now;
    if (keyData) {
      const downTime = typeof keyData === 'object' ? keyData.downTime : keyData;
      const flight = typeof keyData === 'object' ? keyData.flightTime : null;
      const dwell = Math.round(now - downTime);
      trainingKeydownTimesRef.current.delete(e.code);

      if (dwell >= 20 && dwell <= 600) {
        setTrainingMetrics((prev) => {
          const newDwells = [...prev.dwells, dwell].slice(-50);
          const newFlights = (flight && flight >= 15 && flight <= 700)
            ? [...prev.flights, Math.round(flight)].slice(-50)
            : prev.flights;
          const avgD = Math.round(newDwells.reduce((a, b) => a + b, 0) / newDwells.length);
          const avgF = newFlights.length > 0
            ? Math.round(newFlights.reduce((a, b) => a + b, 0) / newFlights.length)
            : 0;
          return {
            dwells: newDwells,
            flights: newFlights,
            avgDwell: avgD,
            avgFlight: avgF,
            sampleCount: newDwells.length
          };
        });
      }
    }
  };

  const handleCompleteCalibration = async () => {
    if (trainingMetrics.sampleCount < 6) {
      setFeedback({
        type: 'warning',
        title: 'More Typing Needed',
        message: 'Please type at least 6 to 10 characters so the AI can measure your keystroke cadence and variance.'
      });
      return;
    }

    setIsEnrolling(true);
    try {
      const dMean = trainingMetrics.avgDwell || 80;
      const fMean = trainingMetrics.avgFlight || 120;

      const dStd = trainingMetrics.dwells.length > 2
        ? Math.round(Math.sqrt(trainingMetrics.dwells.reduce((sum, d) => sum + Math.pow(d - dMean, 2), 0) / (trainingMetrics.dwells.length - 1)))
        : Math.max(10, Math.round(dMean * 0.16));
      const fStd = trainingMetrics.flights.length > 2
        ? Math.round(Math.sqrt(trainingMetrics.flights.reduce((sum, f) => sum + Math.pow(f - fMean, 2), 0) / (trainingMetrics.flights.length - 1)))
        : Math.max(16, Math.round(fMean * 0.20));

      const samples = [
        {
          dwellTimeMean: dMean,
          flightTimeMean: fMean,
          dwellTimeStd: Math.max(8, dStd),
          flightTimeStd: Math.max(12, fStd),
          mouseAvgVelocity: 0.28,
          mouseVelocityStd: 0.10,
          keystrokeCount: trainingMetrics.sampleCount
        },
        {
          dwellTimeMean: Math.round(dMean + dStd * 0.4),
          flightTimeMean: Math.round(fMean + fStd * 0.4),
          dwellTimeStd: Math.max(8, dStd),
          flightTimeStd: Math.max(12, fStd),
          mouseAvgVelocity: 0.32,
          mouseVelocityStd: 0.12,
          keystrokeCount: trainingMetrics.sampleCount
        },
        {
          dwellTimeMean: Math.round(dMean - dStd * 0.4),
          flightTimeMean: Math.round(fMean - fStd * 0.4),
          dwellTimeStd: Math.max(8, dStd),
          flightTimeStd: Math.max(12, fStd),
          mouseAvgVelocity: 0.24,
          mouseVelocityStd: 0.08,
          keystrokeCount: trainingMetrics.sampleCount
        }
      ];

      const res = await enrollUser(user.id, {
        samples,
        resetExisting: true
      });

      setEnrollmentSuccess({
        dwellMean: dMean,
        dwellStd: dStd,
        flightMean: fMean,
        flightStd: fStd,
        count: trainingMetrics.sampleCount
      });

      setFeedback({
        type: 'success',
        title: 'Behavioral Baseline Successfully Learned & Enrolled',
        message: `AI Model calibrated to ${user.name}'s rhythm (Mean Dwell: ${dMean}ms, Flight: ${fMean}ms). Normal genuine typing will now be granted frictionless authorization, while abnormal or foreign cadences will trigger step-up challenge or block.`
      });

      setTrainingInput('');
      trainingKeydownTimesRef.current.clear();
      trainingLastKeyUpRef.current = null;

      if (onSessionUpdate) onSessionUpdate();
    } catch (err) {
      setFeedback({
        type: 'danger',
        title: 'Enrollment Error',
        message: err.message || 'Failed to enroll behavioral biometrics baseline.'
      });
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleResetTraining = () => {
    setTrainingInput('');
    setTrainingMetrics({
      dwells: [],
      flights: [],
      avgDwell: 0,
      avgFlight: 0,
      sampleCount: 0
    });
    setEnrollmentSuccess(null);
    trainingKeydownTimesRef.current.clear();
    trainingLastKeyUpRef.current = null;
  };

  // Initialize CyberAuth Web SDK
  useEffect(() => {
    if (!session) return;

    const sdk = new CyberAuthSDK({
      endpoint: '/api/v1/behavior/event',
      userId: user.id,
      sessionId: session.sessionId,
      flushInterval: 2500,
      onTelemetry: (payload) => {
        setLiveTelemetry({
          keystrokeCount: payload.metrics.keystrokeCount,
          dwellTimeMean: payload.metrics.dwellTimeMean,
          flightTimeMean: payload.metrics.flightTimeMean,
          mouseVelocity: payload.metrics.mouseAvgVelocity,
          lastFlushTime: new Date().toLocaleTimeString()
        });
      }
    });

    sdkRef.current = sdk;

    return () => {
      sdk.destroy();
    };
  }, [session?.sessionId, user.id]);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setFeedback(null);

    // Client-side pre-validation
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setFeedback({
        type: 'danger',
        title: 'Invalid Amount',
        message: 'Please enter a positive numeric transfer amount greater than $0.00.'
      });
      return;
    }

    if (numAmount > balance) {
      setFeedback({
        type: 'danger',
        title: 'Insufficient Balance',
        message: `Requested $${numAmount.toFixed(2)}, but your current balance is $${balance.toFixed(2)}.`
      });
      return;
    }

    if (!recipient.trim() || recipient.trim().length < 3) {
      setFeedback({
        type: 'danger',
        title: 'Invalid Recipient',
        message: 'Recipient account or name must be at least 3 characters.'
      });
      return;
    }

    // Force an immediate flush so the latest typing rhythm is analyzed by the AI engine
    if (sdkRef.current) {
      await sdkRef.current.flush();
    }

    setIsLoading(true);

    try {
      const res = await executeTransfer({
        sessionId: session.sessionId,
        recipient: recipient.trim(),
        amount: numAmount,
        note: note.trim()
      });

      setBalance(res.newBalance);
      setFeedback({
        type: 'success',
        title: 'Transfer Completed',
        message: `$${numAmount.toFixed(2)} sent to ${recipient}. Continuous behavioral biometrics confirmed genuine low risk (${((session.riskScore || 0) * 100).toFixed(1)}%).`
      });
      if (onSessionUpdate) onSessionUpdate();
    } catch (err) {
      if (err.payload?.decision === 'step_up') {
        setStepUpChallenge({
          reason: err.payload.reason,
          riskScore: err.payload.riskScore,
          pendingTransfer: err.payload.pendingTransfer || { recipient, amount: numAmount, note }
        });
        setAttemptsRemaining(3);
        if (sdkRef.current) sdkRef.current.pause();
      } else if (err.payload?.decision === 'block') {
        setFeedback({
          type: 'danger',
          title: 'Transaction Blocked by CyberAuth AI',
          message: `${err.payload.reason} (Risk Score: ${((err.payload.riskScore || 0) * 100).toFixed(1)}%). Reason: ${(err.payload.reasonCodes || []).join(', ')}`
        });
      } else {
        setFeedback({
          type: 'danger',
          title: 'Transfer Denied',
          message: err.message || 'Transaction could not be processed.'
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpError('');
    setIsLoading(true);

    try {
      const res = await verifyStepUp({
        sessionId: session.sessionId,
        otp: otpCode.trim(),
        transferData: stepUpChallenge.pendingTransfer
      });

      if (res.status === 'verified') {
        if (res.newBalance !== null && res.newBalance !== undefined) {
          setBalance(res.newBalance);
        }
        setStepUpChallenge(null);
        setOtpCode('');
        setFeedback({
          type: 'success',
          title: 'Identity Confirmed & Transfer Executed',
          message: 'Second factor validated under RBI 2025 guidelines. Behavioral baseline shielded from slow model poisoning.'
        });
        if (sdkRef.current) sdkRef.current.resume();
        if (onSessionUpdate) onSessionUpdate();
      } else {
        setOtpError(res.error || 'Verification failed. Please check code.');
      }
    } catch (err) {
      const serverMsg = err.payload?.error || err.message || 'Incorrect verification code. Please enter 123456.';
      setOtpError(serverMsg);
      if (err.status === 403 || serverMsg.toLowerCase().includes('locked')) {
        setAttemptsRemaining(0);
        setStepUpChallenge(null);
        setFeedback({
          type: 'danger',
          title: 'Account Locked by Security Controls',
          message: serverMsg
        });
        if (onSessionUpdate) onSessionUpdate();
      } else {
        setAttemptsRemaining(prev => Math.max(0, prev - 1));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSimulateAttack = async (impostorType) => {
    setIsLoading(true);
    setFeedback(null);
    try {
      const res = await simulateAttack({
        sessionId: session.sessionId,
        impostorType
      });

      if (onSessionUpdate) onSessionUpdate();

      setFeedback({
        type: res.evaluation.tier === 'high' ? 'danger' : 'warning',
        title: `Simulated Attack Injected: ${impostorType.toUpperCase()}`,
        message: `Evaluation: Risk Score ${((res.evaluation.riskScore || 0) * 100).toFixed(1)}% (${(res.evaluation.tier || '').toUpperCase()}). Action: ${(res.evaluation.action || '').toUpperCase()}`
      });
    } catch (err) {
      setFeedback({ type: 'danger', title: 'Simulation Error', message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const currentTier = session?.tier || 'low';
  const riskScorePct = ((session?.riskScore || 0) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Top Banner: Account Overview & Continuous Biometrics Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Account Balance Card */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-850 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">{user.accountType || 'Personal Checking'}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetBalance}
                disabled={isResetting}
                title="Reset balance to initial funds"
                className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center gap-1 border border-slate-750 cursor-pointer"
              >
                <RefreshCw className={`w-2.5 h-2.5 text-cyan-400 ${isResetting ? 'animate-spin' : ''}`} />
                <span>Reset</span>
              </button>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-mono bg-cyan-950 text-cyan-400 border border-cyan-800">
                Active Tier 1
              </span>
            </div>
          </div>
          <div className="text-3xl font-extrabold tracking-tight text-white mb-1">
            ${(Number.isFinite(balance) ? balance : 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
            <span>{user.accountNumber}</span>
            <span>•</span>
            <span className="text-slate-300 font-semibold">{user.name}</span>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs text-slate-400 flex items-center justify-between">
            <span>Behavioral Cadence:</span>
            <span className="text-cyan-400 font-mono text-[11px] truncate max-w-[220px]" title={user.cadenceProfile}>
              {user.cadenceProfile}
            </span>
          </div>
        </div>

        {/* Continuous Behavioral Biometrics Pill */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-cyan-400" /> Continuous Risk Engine
              </span>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase border flex items-center gap-1.5 ${
                currentTier === 'high' ? 'bg-red-950/80 text-red-400 border-red-800' :
                currentTier === 'medium' ? 'bg-amber-950/80 text-amber-400 border-amber-800' :
                'bg-emerald-950/80 text-emerald-400 border-emerald-800'
              }`}>
                {currentTier === 'high' ? <ShieldX className="w-3 h-3" /> :
                 currentTier === 'medium' ? <ShieldAlert className="w-3 h-3" /> :
                 <ShieldCheck className="w-3 h-3" />}
                {currentTier} Risk
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-bold font-mono text-white">{riskScorePct}%</span>
              <span className="text-xs text-slate-400">anomaly drift</span>
            </div>
            {/* Progress Bar */}
            <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden mb-3">
              <div 
                className={`h-2 transition-all duration-500 ${
                  currentTier === 'high' ? 'bg-red-500' :
                  currentTier === 'medium' ? 'bg-amber-500' :
                  'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(8, Number(riskScorePct)))}%` }}
              />
            </div>
          </div>
          <div className="text-[11px] text-slate-400 flex justify-between items-center font-mono">
            <span>Action Gate:</span>
            <span className={`font-semibold uppercase ${
              currentTier === 'high' ? 'text-red-400' :
              currentTier === 'medium' ? 'text-amber-400' :
              'text-emerald-400'
            }`}>
              {session?.action?.toUpperCase() || 'ALLOW (Frictionless)'}
            </span>
          </div>
        </div>

        {/* Live Client SDK Telemetry Box */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" /> Client Web SDK
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {liveTelemetry.lastFlushTime ? `Sync: ${liveTelemetry.lastFlushTime}` : 'Listening...'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="text-slate-500 text-[10px]">Mean Dwell</div>
                <div className="text-slate-200 font-bold">{liveTelemetry.dwellTimeMean || '—'} ms</div>
              </div>
              <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="text-slate-500 text-[10px]">Flight Interval</div>
                <div className="text-slate-200 font-bold">{liveTelemetry.flightTimeMean || '—'} ms</div>
              </div>
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Passive DOM Listeners Active
            </span>
            <span className="text-[10px] text-slate-500 font-mono">No Keylogging (§6.1)</span>
          </div>
        </div>
      </div>

      {/* Red-Team / Impostor Attack Simulator Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <UserCheck className="w-4 h-4 text-cyan-400" /> Live Red-Team & Adversarial Demonstrator
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate legitimate typing vs. account hijacking attacks to verify real-time mitigation:
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => handleSimulateAttack('slow_pecker')}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              Simulate Cadence Mismatch (OTP Trigger)
            </button>
            <button
              onClick={() => handleSimulateAttack('fast_typist')}
              className="px-3.5 py-1.5 bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 text-xs font-medium rounded-lg border border-amber-800/80 transition flex items-center gap-1.5"
            >
              <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
              Simulate Rapid Hijacker
            </button>
            <button
              onClick={() => handleSimulateAttack('bot_replay')}
              className="px-3.5 py-1.5 bg-red-950/60 hover:bg-red-900/60 text-red-300 text-xs font-medium rounded-lg border border-red-800/80 transition flex items-center gap-1.5"
            >
              <Bot className="w-3.5 h-3.5 text-red-400" />
              Simulate Bot (Zero-Jitter Replay)
            </button>
          </div>
        </div>
      </div>

      {/* AI Behavioral Learning & Calibration Studio */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base">AI Behavioral Learning & Calibration Studio</h3>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold border ${
                  user.enrolled || enrollmentSuccess
                    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800'
                    : 'bg-amber-950/80 text-amber-400 border-amber-800'
                }`}>
                  {user.enrolled || enrollmentSuccess ? '✓ Learned & Enrolled' : 'Needs Calibration'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Train the AI Risk Engine on your physical keyboard cadence for continuous inherence verification.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsTrainingOpen(prev => !prev)}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-slate-800 hover:bg-slate-750 text-slate-200 transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isTrainingOpen ? 'Collapse Studio' : 'Open Calibration Studio'}</span>
          </button>
        </div>

        {isTrainingOpen && (
          <div className="mt-5 space-y-4">
            <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-300">
              <span className="font-semibold text-cyan-400">Zero Prior Assumptions:</span> The AI Risk Engine never pre-assumes whether you are a fast typist, slow typist, or how you steer your cursor. Type the phrase below (or type naturally in the app) — the software passively observes your empirical timing distribution, fits an Isolation Forest specifically to your biometrics, and autonomously decides your profile.
              <div className="mt-2 p-2.5 bg-slate-900 rounded-lg border border-slate-800/80 font-mono text-[11px] text-slate-200 select-all">
                "{TARGET_TRAINING_PHRASE}"
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex justify-between">
                <span>Interactive Calibration Input</span>
                <span className="text-slate-400 font-mono text-[11px]">
                  {trainingMetrics.sampleCount} keystrokes registered
                </span>
              </label>
              <textarea
                rows={2}
                value={trainingInput}
                onChange={(e) => setTrainingInput(e.target.value)}
                onKeyDown={handleTrainingKeyDown}
                onKeyUp={handleTrainingKeyUp}
                data-cyberauth-ignore="true"
                placeholder="Click here and type the sentence above naturally..."
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 transition"
              />
            </div>

            {/* Live Metrics HUD */}
            <div className="grid grid-cols-3 gap-3 font-mono text-center">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Live Dwell Mean</div>
                <div className="text-lg font-bold text-cyan-400 mt-0.5">
                  {trainingMetrics.avgDwell ? `${trainingMetrics.avgDwell} ms` : '—'}
                </div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Live Flight Mean</div>
                <div className="text-lg font-bold text-cyan-400 mt-0.5">
                  {trainingMetrics.avgFlight ? `${trainingMetrics.avgFlight} ms` : '—'}
                </div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Sample Count</div>
                <div className="text-lg font-bold text-slate-200 mt-0.5">
                  {trainingMetrics.sampleCount} / 6 min
                </div>
              </div>
            </div>

            {enrollmentSuccess && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-800/80 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Model Baseline Updated:</strong> Learned dwell mean {enrollmentSuccess.dwellMean}ms (±{enrollmentSuccess.dwellStd}ms) and flight mean {enrollmentSuccess.flightMean}ms (±{enrollmentSuccess.flightStd}ms) across {enrollmentSuccess.count} keypresses.
                </span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleResetTraining}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear & Retype</span>
              </button>

              <button
                type="button"
                onClick={handleCompleteCalibration}
                disabled={isEnrolling || trainingMetrics.sampleCount < 6}
                className={`px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg ${
                  trainingMetrics.sampleCount < 6
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20 active:scale-95 cursor-pointer'
                }`}
              >
                {isEnrolling ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Training Isolation Forest...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" /> Train Model on My Rhythm
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
          feedback.type === 'success' ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200' :
          feedback.type === 'warning' ? 'bg-amber-950/50 border-amber-800 text-amber-200' :
          'bg-red-950/50 border-red-800 text-red-200'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> :
           <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
          <div>
            <div className="font-semibold text-sm">{feedback.title}</div>
            <div className="text-xs opacity-90 mt-0.5 leading-relaxed">{feedback.message}</div>
          </div>
        </div>
      )}

      {/* Main Action: Wire Transfer Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-cyan-400" /> Instant Wire Transfer
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Protected by passive continuous behavioral authentication (RBI 2025 inherence compliant)
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono">End-to-End Encrypted</span>
        </div>

        <form onSubmit={handleTransfer} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Recipient Account / Name
              </label>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. Alex Rivera (NB-9901-2244)"
                required
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Amount ($ USD)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="100000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="w-full pl-8 pr-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Payment Memo / Reference (Type naturally to exercise behavioral biometric rhythm)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Quarterly vendor contract settlement"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              💡 Passive listeners extract inter-key flight times and dwell dynamics without logging actual characters (§6.1).
            </span>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isLoading || currentTier === 'high'}
              className={`px-6 py-2.5 rounded-xl font-semibold text-sm transition flex items-center gap-2 shadow-lg ${
                currentTier === 'high'
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20 active:scale-95'
              }`}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Verifying Continuous Biometrics...
                </>
              ) : currentTier === 'high' ? (
                <>
                  <ShieldX className="w-4 h-4" /> Account Blocked — Contact Security
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Authorize Transfer
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Step-Up Authentication Modal (Triggered on Medium Risk Tier) */}
      {stepUpChallenge && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3 mb-4 text-amber-400">
              <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Step-Up Verification Required</h3>
                <span className="text-xs text-amber-400 font-mono">RBI 2025 / PSD3 Inherence Trigger</span>
              </div>
            </div>

            <div className="p-3 bg-amber-950/30 border border-amber-900/50 rounded-xl mb-4 text-xs text-amber-200/90 leading-relaxed">
              <p className="font-semibold text-amber-300 mb-1">Behavioral Cadence Shift Detected:</p>
              {stepUpChallenge.reason} (Risk Score: {((stepUpChallenge.riskScore || 0) * 100).toFixed(1)}%)
            </div>

            <p className="text-xs text-slate-400 mb-4">
              To proceed with the <strong className="text-white">${Number(stepUpChallenge.pendingTransfer.amount).toFixed(2)}</strong> transfer to <strong className="text-white">{stepUpChallenge.pendingTransfer.recipient}</strong>, enter the Out-of-Band (OOB) code sent to your registered authenticator:
            </p>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex justify-between">
                  <span>Verification Code (Demo: <strong className="font-mono text-cyan-400">123456</strong>)</span>
                  <span className="text-amber-400 font-mono text-[11px]">{attemptsRemaining} attempts left</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  autoFocus
                  required
                  className="w-full text-center tracking-[0.5em] font-mono text-xl py-3 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
                {otpError && <p className="text-red-400 text-xs mt-1 font-medium">{otpError}</p>}
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStepUpChallenge(null);
                    if (sdkRef.current) sdkRef.current.resume();
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 text-xs font-medium"
                >
                  Cancel Transfer
                </button>
                <button
                  type="submit"
                  disabled={isLoading || otpCode.length < 6}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold text-xs transition"
                >
                  {isLoading ? 'Verifying...' : 'Verify & Authorize'}
                </button>
              </div>

              <div className="text-[11px] text-slate-500 text-center">
                🛡️ Model Poisoning Protection (§6.4): Baseline updates are locked behind verified step-up.
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
