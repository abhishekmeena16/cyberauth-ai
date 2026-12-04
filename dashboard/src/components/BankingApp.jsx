import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Check, 
  Eye, 
  EyeOff, 
  PiggyBank, 
  Receipt, 
  Gift, 
  CreditCard, 
  Calculator, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Search, 
  Download, 
  Percent, 
  Calendar, 
  DollarSign, 
  ChevronRight, 
  Award,
  Wallet,
  Clock,
  ExternalLink,
  ShieldQuestion
} from 'lucide-react';
import { CyberAuthSDK } from '../sdk/cyberauth.js';
import { BEHAVIOR_EVENT_ENDPOINT } from '../config/endpoints.js';
import { 
  executeTransfer, 
  verifyStepUp, 
  simulateAttack, 
  resetBalances, 
  enrollUser,
  getBankingTransactions,
  getBankingCashbacks,
  claimScratchCard,
  getBankingInvestments,
  getBankingLoans
} from '../services/api.js';

export default function BankingApp({ user, session, onSessionUpdate, onOpenLoginModal }) {
  // Navigation tabs inside Digital Banking
  const [bankingTab, setBankingTab] = useState('overview'); // 'overview' | 'transactions' | 'sip' | 'cashbacks' | 'loans' | 'transfer' | 'calibrate'
  const [hideBalance, setHideBalance] = useState(false);
  const [balance, setBalance] = useState(user.balance);

  // Wire Transfer Form State
  const [recipient, setRecipient] = useState('Alex Rivera (NB-9901-2244)');
  const [amount, setAmount] = useState('1500');
  const [note, setNote] = useState('Consulting invoice payout');
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [feedback, setFeedback] = useState(null);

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

  // Contextual Navigation Trail Tracking (Fuses feature engagement habits into ML biometrics)
  const [navTrail, setNavTrail] = useState(['overview']);
  const tabEnterTimeRef = useRef(Date.now());
  const rapidExfiltrationDetectedRef = useRef(false);

  const handleTabChange = (newTab) => {
    setBankingTab(newTab);
    setNavTrail(prev => prev.includes(newTab) ? prev : [...prev, newTab]);
    tabEnterTimeRef.current = Date.now();
  };

  // Banking Feature Data
  const [transactions, setTransactions] = useState([]);
  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

  const [cashbackData, setCashbackData] = useState(null);
  const [scratchingId, setScratchingId] = useState(null);
  const [scratchSuccess, setScratchSuccess] = useState(null);

  const [investmentsData, setInvestmentsData] = useState(null);
  const [loansData, setLoansData] = useState(null);

  // Interactive SIP Calculator State
  const [monthlySip, setMonthlySip] = useState(250);
  const [sipReturnRate, setSipReturnRate] = useState(14.5);
  const [sipYears, setSipYears] = useState(10);

  // Interactive Loan EMI Calculator State
  const [loanAmount, setLoanAmount] = useState(15000);
  const [loanRate, setLoanRate] = useState(8.5);
  const [loanMonths, setLoanMonths] = useState(36);

  // Behavioral Calibration & Learning Studio state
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

  // Load Banking Features Data
  useEffect(() => {
    getBankingTransactions(user.id).then(setTransactions).catch(console.warn);
    getBankingCashbacks(user.id).then(setCashbackData).catch(console.warn);
    getBankingInvestments(user.id).then(setInvestmentsData).catch(console.warn);
    getBankingLoans(user.id).then(setLoansData).catch(console.warn);
  }, [user.id, balance]);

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
    setNavTrail(['overview']);
    tabEnterTimeRef.current = Date.now();
    rapidExfiltrationDetectedRef.current = false;
  }, [user.id, user.balance, user.enrolled]);

  // Calculate SIP returns in real-time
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

  // Filter transactions
  const filteredTransactions = useMemo(() => {
    return (transactions || []).filter(tx => {
      const matchFilter = 
        txFilter === 'all' || 
        (txFilter === 'debit' && tx.type === 'debit') ||
        (txFilter === 'credit' && tx.type === 'credit') ||
        (txFilter === 'Investments' && tx.category === 'Investments') ||
        (txFilter === 'Cashback' && (tx.category === 'Cashback' || tx.type === 'credit'));
      
      const matchSearch = !txSearch.trim() || 
        tx.title?.toLowerCase().includes(txSearch.toLowerCase()) ||
        tx.note?.toLowerCase().includes(txSearch.toLowerCase()) ||
        tx.reference?.toLowerCase().includes(txSearch.toLowerCase());

      return matchFilter && matchSearch;
    });
  }, [transactions, txFilter, txSearch]);

  // Handle Scratchcard claim
  const handleClaimScratch = async (cardId) => {
    setScratchingId(cardId);
    try {
      const res = await claimScratchCard({ userId: user.id, cardId });
      if (res.success) {
        if (res.newBalance !== null) {
          setBalance(res.newBalance);
        }
        setScratchSuccess(`Congratulations! $${res.rewardAmount.toFixed(2)} instant bonus credited to your checking account!`);
        getBankingCashbacks(user.id).then(setCashbackData).catch(console.warn);
        getBankingTransactions(user.id).then(setTransactions).catch(console.warn);
        if (onSessionUpdate) onSessionUpdate();
      }
    } catch (e) {
      console.warn('Scratch error:', e);
    } finally {
      setScratchingId(null);
    }
  };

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

  // Behavioral Calibration Studio Typing Handlers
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

  // Initialize CyberAuth Web SDK with Contextual Navigation Metadata
  useEffect(() => {
    if (!session) return;

    const sdk = new CyberAuthSDK({
      endpoint: BEHAVIOR_EVENT_ENDPOINT,
      userId: user.id,
      sessionId: session.sessionId,
      flushInterval: 2500,
      getContextMetadata: () => {
        const dwellMs = Date.now() - tabEnterTimeRef.current;
        const isDirectTransferJump = (bankingTab === 'transfer' && navTrail.length === 1 && dwellMs < 1500);
        return {
          activeTab: bankingTab,
          navigationTrail: navTrail,
          pageDwellMs: dwellMs,
          rapidExfiltration: isDirectTransferJump || rapidExfiltrationDetectedRef.current
        };
      },
      onTelemetry: (payload) => {
        setLiveTelemetry({
          keystrokeCount: payload.metrics.keystrokeCount || 0,
          dwellTimeMean: payload.metrics.dwellTimeMean || 0,
          flightTimeMean: payload.metrics.flightTimeMean || 0,
          mouseVelocity: payload.metrics.mouseAvgVelocity || 0,
          clickCount: payload.metrics.clickCount || 0,
          clickDwellMean: payload.metrics.clickDwellMean || 0,
          clickDwellStd: payload.metrics.clickDwellStd || 0,
          responseTimeMs: payload.metrics.responseTimeMs || 0,
          responseTimeStd: payload.metrics.responseTimeStd || 0,
          mouseCurvature: payload.metrics.mouseCurvature || 1.0,
          mouseAcceleration: payload.metrics.mouseAcceleration || 0,
          mousePauseCount: payload.metrics.mousePauseCount || 0,
          lastFlushTime: new Date().toLocaleTimeString()
        });
      }
    });

    sdkRef.current = sdk;

    return () => {
      sdk.destroy();
    };
  }, [session?.sessionId, user.id, bankingTab, navTrail]);

  // Wire Transfer Execution
  const handleTransfer = async (e) => {
    e.preventDefault();
    setFeedback(null);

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
        title: 'Transfer Authorized & Completed',
        message: `$${numAmount.toFixed(2)} sent to ${recipient}. Continuous behavioral biometrics confirmed legitimate user (${((session.riskScore || 0) * 100).toFixed(1)}%).`
      });
      getBankingTransactions(user.id).then(setTransactions).catch(console.warn);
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
          title: 'Transaction Blocked by CyberAuth AI Engine',
          message: `${err.payload.reason} (Risk: ${((err.payload.riskScore || 0) * 100).toFixed(1)}%). Reason: ${(err.payload.reasonCodes || []).join(', ')}`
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

  // Step-Up OTP Verification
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
          message: 'Out-of-band inherence factor validated under RBI 2025 guidelines. Behavioral baseline protected from model poisoning.'
        });
        getBankingTransactions(user.id).then(setTransactions).catch(console.warn);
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
                onClick={() => setHideBalance(prev => !prev)}
                title={hideBalance ? "Show balance" : "Hide balance"}
                className="p-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              >
                {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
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
            {hideBalance ? '••••••••' : `$${(Number.isFinite(balance) ? balance : 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
              <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="text-slate-500 text-[9px]">Mean Dwell</div>
                <div className="text-slate-200 font-bold">{liveTelemetry.dwellTimeMean ? `${Number(liveTelemetry.dwellTimeMean).toFixed(1)} ms` : '—'}</div>
              </div>
              <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="text-slate-500 text-[9px]">Flight Interval</div>
                <div className="text-slate-200 font-bold">{liveTelemetry.flightTimeMean ? `${Number(liveTelemetry.flightTimeMean).toFixed(1)} ms` : '—'}</div>
              </div>
              <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="text-slate-500 text-[9px]">Click Dwell</div>
                <div className="text-slate-200 font-bold">{liveTelemetry.clickDwellMean ? `${Number(liveTelemetry.clickDwellMean).toFixed(1)} ms` : (liveTelemetry.clickCount ? `${liveTelemetry.clickCount} clicks` : '—')}</div>
              </div>
              <div className="p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="text-slate-500 text-[9px]">Reaction Deliberation</div>
                <div className="text-slate-200 font-bold">{liveTelemetry.responseTimeMs ? `${Math.round(liveTelemetry.responseTimeMs)} ms` : '—'}</div>
              </div>
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Passive Habit Profiling
            </span>
            <span className="text-[10px] text-slate-500 font-mono">RBI / GDPR Inherence</span>
          </div>
        </div>
      </div>

      {/* Banking Feature Navigation Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-2 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => handleTabChange('overview')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'overview'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Accounts Overview</span>
            </button>

            <button
              onClick={() => handleTabChange('transactions')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'transactions'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Passbook & Statement</span>
            </button>

            <button
              onClick={() => handleTabChange('sip')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'sip'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>SIP & Investments</span>
            </button>

            <button
              onClick={() => handleTabChange('cashbacks')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'cashbacks'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Bonuses & Cashbacks</span>
            </button>

            <button
              onClick={() => handleTabChange('loans')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'loans'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Loans & EMIs</span>
            </button>

            <button
              onClick={() => handleTabChange('transfer')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'transfer'
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'text-emerald-400 hover:text-white hover:bg-emerald-950/40 border border-emerald-900/40'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Secure Wire Transfer</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleTabChange('calibrate')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 cursor-pointer ${
                bankingTab === 'calibrate'
                  ? 'border-cyan-500 bg-cyan-950 text-cyan-300'
                  : 'border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Brain className="w-3 h-3 text-cyan-400" />
              <span>AI Learning Studio</span>
            </button>

            {onOpenLoginModal && (
              <button
                type="button"
                onClick={onOpenLoginModal}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1 cursor-pointer"
              >
                <KeyRound className="w-3 h-3 text-amber-400" />
                <span>Switch / OTP Login</span>
              </button>
            )}
          </div>
        </div>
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

      {/* TAB 1: ACCOUNTS OVERVIEW & FINANCIAL HABITS */}
      {bankingTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Checking Vault</span>
                <Wallet className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono">
                {hideBalance ? '••••••' : `$${(Number.isFinite(balance) ? balance : 0).toFixed(2)}`}
              </div>
              <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                <span>Daily Wire Limit:</span>
                <span className="text-slate-200 font-mono">$100,000</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Wealth Reserve (Savings)</span>
                <PiggyBank className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-400 font-mono">
                {hideBalance ? '••••••' : '$24,500.00'}
              </div>
              <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                <span>Annual APY:</span>
                <span className="text-emerald-400 font-mono">5.25% p.a.</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                <span>Fixed Deposit (Locked)</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-amber-400 font-mono">
                {hideBalance ? '••••••' : '$10,000.00'}
              </div>
              <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                <span>Maturity Yield:</span>
                <span className="text-amber-400 font-mono">8.5% (April 2027)</span>
              </div>
            </div>
          </div>

          {/* Monthly Cashflow Analysis */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-sm">Monthly Banking Cashflow & Habit Distribution</h3>
                <p className="text-xs text-slate-400 mt-0.5">Continuous behavioral analytics tracks typical user activity to differentiate genuine habits from automated fraud.</p>
              </div>
              <span className="text-xs font-mono text-cyan-400 bg-cyan-950 border border-cyan-800 px-2 py-0.5 rounded-full">
                October 2026
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-center font-mono">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[11px] text-slate-400">Total Inflow (Credits)</div>
                <div className="text-lg font-bold text-emerald-400 mt-1">+$4,885.00</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[11px] text-slate-400">Total Outflow (Debits)</div>
                <div className="text-lg font-bold text-slate-200 mt-1">-$1,720.90</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[11px] text-slate-400">Net Month Savings</div>
                <div className="text-lg font-bold text-cyan-400 mt-1">+$3,164.10</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <button
                onClick={() => handleTabChange('transactions')}
                className="p-3 bg-slate-950/70 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition group cursor-pointer"
              >
                <Receipt className="w-4 h-4 text-cyan-400 mb-1 group-hover:scale-110 transition" />
                <div className="text-xs font-bold text-white">View Statement</div>
                <div className="text-[10px] text-slate-500">Passbook history</div>
              </button>

              <button
                onClick={() => handleTabChange('sip')}
                className="p-3 bg-slate-950/70 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition group cursor-pointer"
              >
                <TrendingUp className="w-4 h-4 text-emerald-400 mb-1 group-hover:scale-110 transition" />
                <div className="text-xs font-bold text-white">SIP Calculator</div>
                <div className="text-[10px] text-slate-500">Mutual funds growth</div>
              </button>

              <button
                onClick={() => handleTabChange('cashbacks')}
                className="p-3 bg-slate-950/70 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition group cursor-pointer"
              >
                <Gift className="w-4 h-4 text-amber-400 mb-1 group-hover:scale-110 transition" />
                <div className="text-xs font-bold text-white">Scratch Rewards</div>
                <div className="text-[10px] text-slate-500">Bonuses & cashback</div>
              </button>

              <button
                onClick={() => handleTabChange('transfer')}
                className="p-3 bg-slate-950/70 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition group cursor-pointer"
              >
                <Send className="w-4 h-4 text-purple-400 mb-1 group-hover:scale-110 transition" />
                <div className="text-xs font-bold text-white">Wire Transfer</div>
                <div className="text-[10px] text-slate-500">Biometrics protected</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PASSBOOK & TRANSACTION STATEMENT */}
      {bankingTab === 'transactions' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-cyan-400" /> Account Passbook & Transaction Ledger
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Filter by transaction type, search merchant notes, and verify digital biometric stamps.</p>
            </div>

            <button
              onClick={() => setIsDownloadModalOpen(true)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Download E-Statement</span>
            </button>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                placeholder="Search transactions..."
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
              {['all', 'debit', 'credit', 'Investments', 'Cashback'].map((filterKey) => (
                <button
                  key={filterKey}
                  onClick={() => setTxFilter(filterKey)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition cursor-pointer ${
                    txFilter === filterKey
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {filterKey}
                </button>
              ))}
            </div>
          </div>

          {/* Transaction List */}
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredTransactions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 font-mono">
                No transactions found matching criteria.
              </div>
            ) : (
              filteredTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 bg-slate-950/80 border border-slate-800/80 rounded-xl flex items-center justify-between gap-3 hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
                      tx.type === 'credit'
                        ? 'bg-emerald-950/60 border border-emerald-800/60 text-emerald-400'
                        : 'bg-slate-800 border border-slate-700 text-slate-300'
                    }`}>
                      {tx.type === 'credit' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>

                    <div>
                      <div className="font-semibold text-xs text-white">{tx.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                        <span>{tx.date} • {tx.time}</span>
                        <span>•</span>
                        <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 uppercase text-[9px]">{tx.category}</span>
                        <span>•</span>
                        <span className="text-slate-500">{tx.reference}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className={`font-mono font-bold text-sm ${
                      tx.type === 'credit' ? 'text-emerald-400' : 'text-slate-200'
                    }`}>
                      {tx.type === 'credit' ? '+' : '-'}${Number(tx.amount).toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-end gap-1">
                      <ShieldCheck className="w-3 h-3 text-cyan-400" />
                      <span>{tx.verifiedBy || 'Biometric Verified'}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SIP & MUTUAL FUND INVESTMENTS */}
      {bankingTab === 'sip' && (
        <div className="space-y-6">
          {/* SIP Return Calculator */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-emerald-400" /> Interactive SIP Return & Compounding Calculator
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Calculate wealth growth based on monthly contributions and expected market CAGR return.</p>
              </div>
              <span className="text-xs font-mono text-emerald-400 bg-emerald-950 border border-emerald-800 px-2.5 py-0.5 rounded-full">
                Compound Yield Engine
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Sliders Column */}
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                    <span>Monthly Investment</span>
                    <span className="font-mono text-cyan-400 text-sm font-bold">${monthlySip}/month</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="2000"
                    step="50"
                    value={monthlySip}
                    onChange={(e) => setMonthlySip(Number(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>$50/mo</span>
                    <span>$1,000/mo</span>
                    <span>$2,000/mo</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                    <span>Expected Annual Return Rate (CAGR)</span>
                    <span className="font-mono text-emerald-400 text-sm font-bold">{sipReturnRate}% p.a.</span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="22"
                    step="0.5"
                    value={sipReturnRate}
                    onChange={(e) => setSipReturnRate(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>6% (Conservative)</span>
                    <span>14% (Index/Large Cap)</span>
                    <span>22% (Aggressive)</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                    <span>Investment Horizon</span>
                    <span className="font-mono text-amber-400 text-sm font-bold">{sipYears} Years</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="25"
                    step="1"
                    value={sipYears}
                    onChange={(e) => setSipYears(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>1 Year</span>
                    <span>10 Years</span>
                    <span>25 Years</span>
                  </div>
                </div>
              </div>

              {/* Calculator Results HUD */}
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-400 uppercase font-mono tracking-wider mb-3">Projected Maturity Corpus</div>
                  <div className="text-3xl font-extrabold text-emerald-400 font-mono mb-4">
                    ${sipCalculation.maturityTotal.toLocaleString()}
                  </div>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                      <span className="text-slate-400">Total Invested Amount:</span>
                      <span className="text-white font-bold">${sipCalculation.investedTotal.toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between items-center p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                      <span className="text-slate-400">Estimated Returns (Wealth Gain):</span>
                      <span className="text-emerald-400 font-bold">+${sipCalculation.wealthGain.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Growth Distribution Bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                      <span>Invested ({Math.round((sipCalculation.investedTotal / Math.max(1, sipCalculation.maturityTotal)) * 100)}%)</span>
                      <span>Gain ({Math.round((sipCalculation.wealthGain / Math.max(1, sipCalculation.maturityTotal)) * 100)}%)</span>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden flex">
                      <div 
                        className="bg-cyan-500 h-2" 
                        style={{ width: `${(sipCalculation.investedTotal / Math.max(1, sipCalculation.maturityTotal)) * 100}%` }} 
                      />
                      <div 
                        className="bg-emerald-500 h-2" 
                        style={{ width: `${(sipCalculation.wealthGain / Math.max(1, sipCalculation.maturityTotal)) * 100}%` }} 
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                  <span className="text-cyan-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Compounded Monthly
                  </span>
                  <span className="text-slate-500 font-mono">SEBI / RBI Aligned</span>
                </div>
              </div>
            </div>
          </div>

          {/* Active Portfolios & Popular Schemes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Large-Cap Index Scheme</span>
                <span className="text-emerald-400 font-mono font-bold">14.2% CAGR</span>
              </div>
              <div className="text-sm font-bold text-white">BlueChip Indian Equity Index</div>
              <div className="text-[11px] text-slate-400 mt-1">Nifty 50 weighted replication fund with ultra-low expense ratio (0.12%).</div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">Active SIP: $250/mo</span>
                <span className="text-cyan-400 font-semibold cursor-pointer">View Holdings →</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Thematic ESG Fund</span>
                <span className="text-emerald-400 font-mono font-bold">16.8% CAGR</span>
              </div>
              <div className="text-sm font-bold text-white">Green Energy Infrastructure</div>
              <div className="text-[11px] text-slate-400 mt-1">Solar, wind, and battery manufacturing equities with high long-term alpha.</div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">Active SIP: $150/mo</span>
                <span className="text-cyan-400 font-semibold cursor-pointer">View Holdings →</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span>Guaranteed Term Yield</span>
                <span className="text-amber-400 font-mono font-bold">8.5% p.a.</span>
              </div>
              <div className="text-sm font-bold text-white">Senior Golden Vault (FD)</div>
              <div className="text-[11px] text-slate-400 mt-1">Quarterly compounded fixed deposit insured under DICGC banking safety reserves.</div>
              <div className="mt-4 pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">Locked: $10,000</span>
                <span className="text-cyan-400 font-semibold cursor-pointer">Renew / Add Funds →</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BONUSES, CASHBACKS & REWARDS */}
      {bankingTab === 'cashbacks' && (
        <div className="space-y-6">
          {scratchSuccess && (
            <div className="p-4 bg-emerald-950/70 border border-emerald-800 rounded-2xl text-emerald-200 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold text-sm">Reward Claimed!</div>
                <div className="text-xs mt-0.5">{scratchSuccess}</div>
              </div>
            </div>
          )}

          {/* Cashback Wallet Card */}
          <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-slate-900 border border-amber-800/40 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase font-mono text-amber-400 tracking-wider flex items-center gap-1.5 mb-1">
                <Award className="w-4 h-4 text-amber-400" /> NeoBank Cashback Rewards Wallet
              </div>
              <div className="text-3xl font-extrabold text-white font-mono">
                ${(cashbackData?.walletBalance || 142.50).toFixed(2)}
              </div>
              <p className="text-xs text-slate-400 mt-1">Total lifetime cashbacks earned: ${cashbackData?.totalEarned || 380.00}. Automatically offset against fees.</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setFeedback({
                  type: 'success',
                  title: 'Cashback Transferred',
                  message: `Available cashback of $${(cashbackData?.walletBalance || 142.50).toFixed(2)} transferred to your main Checking account balance!`
                })}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20 transition cursor-pointer"
              >
                Transfer to Checking Account
              </button>
            </div>
          </div>

          {/* Scratch Cards Section */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Mystery Reward Scratchcards
            </h3>
            <p className="text-xs text-slate-400 mb-4">Click to scratch your milestone cards and reveal instant real-money credits.</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(cashbackData?.scratchCards || []).map((card) => (
                <div
                  key={card.id}
                  className={`p-5 rounded-2xl border text-center transition-all ${
                    card.isScratched
                      ? 'bg-slate-950 border-slate-800 opacity-80'
                      : 'bg-gradient-to-br from-amber-950/50 to-slate-900 border-amber-600/60 shadow-lg shadow-amber-500/10 hover:border-amber-400 cursor-pointer'
                  }`}
                  onClick={() => !card.isScratched && handleClaimScratch(card.id)}
                >
                  <div className="text-xs font-mono text-slate-400 mb-2">{card.title}</div>
                  {card.isScratched ? (
                    <div className="text-2xl font-bold font-mono text-emerald-400 my-3">
                      +${card.amount.toFixed(2)}
                    </div>
                  ) : (
                    <div className="my-3 py-3 px-4 bg-amber-500/20 border border-dashed border-amber-500/50 rounded-xl text-amber-300 font-bold text-sm flex items-center justify-center gap-2">
                      <Sparkles className={`w-4 h-4 ${scratchingId === card.id ? 'animate-spin' : ''}`} />
                      <span>{scratchingId === card.id ? 'Scratching...' : 'Click to Scratch'}</span>
                    </div>
                  )}
                  <div className="text-[10px] text-slate-500 font-mono">
                    {card.isScratched ? 'Claimed to account' : card.expires}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Partner Merchant Offers */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
              <Gift className="w-4 h-4 text-cyan-400" /> Active Merchant Cashbacks & Deals
            </h3>
            <p className="text-xs text-slate-400 mb-4">Discounts credited directly to your account when transacting with NeoBank Debit Card.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {(cashbackData?.offers || []).map((offer) => (
                <div key={offer.id} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-white">{offer.merchant}</div>
                    <div className="text-emerald-400 font-bold text-sm mt-1">{offer.discount}</div>
                    <div className="text-[10px] text-slate-500 mt-1">Min Spend: {offer.minSpend}</div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-cyan-400 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800">
                      {offer.code}
                    </span>
                    <span className="text-[10px] text-slate-400 cursor-pointer hover:text-white">Copy Code</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LOANS & EMI MANAGER */}
      {bankingTab === 'loans' && (
        <div className="space-y-6">
          {/* Active Loan Status */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2 mb-4">
              <div>
                <span className="text-xs font-mono text-cyan-400 uppercase">Active Credit Profile</span>
                <h3 className="text-base font-bold text-white flex items-center gap-2 mt-0.5">
                  <CreditCard className="w-4 h-4 text-cyan-400" /> Education & Personal Tech Loan (LN-8839-2041)
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  Credit Score: 785 (Prime+)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-center mb-4">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Monthly EMI</div>
                <div className="text-base font-bold text-white mt-1">$385.40</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Interest Rate</div>
                <div className="text-base font-bold text-cyan-400 mt-1">8.5% p.a.</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">EMIs Paid</div>
                <div className="text-base font-bold text-emerald-400 mt-1">18 / 36</div>
              </div>
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase">Next Due Date</div>
                <div className="text-base font-bold text-amber-400 mt-1">12 Nov 2026</div>
              </div>
            </div>

            {/* Loan Repayment Progress */}
            <div>
              <div className="flex justify-between text-xs text-slate-400 font-mono mb-1">
                <span>Principal Repaid: $8,062.80 (50%)</span>
                <span>Remaining: $6,937.20</span>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                <div className="bg-cyan-500 h-2 w-1/2" />
              </div>
            </div>
          </div>

          {/* Interactive Loan EMI Calculator */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5 border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-cyan-400" /> Interactive Loan EMI Calculator
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Simulate EMIs, total interest, and amortized repayment schedules for personal, auto, or home loans.</p>
              </div>
              <span className="text-xs font-mono text-cyan-400 bg-cyan-950 border border-cyan-800 px-2.5 py-0.5 rounded-full">
                Zero Hidden Charges
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-5">
                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                    <span>Desired Loan Amount</span>
                    <span className="font-mono text-cyan-400 text-sm font-bold">${loanAmount.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min="1000"
                    max="50000"
                    step="1000"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(Number(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>$1,000</span>
                    <span>$25,000</span>
                    <span>$50,000</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                    <span>Annual Interest Rate</span>
                    <span className="font-mono text-cyan-400 text-sm font-bold">{loanRate}% p.a.</span>
                  </div>
                  <input
                    type="range"
                    min="7.5"
                    max="18"
                    step="0.5"
                    value={loanRate}
                    onChange={(e) => setLoanRate(Number(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>7.5% (Prime)</span>
                    <span>12.0% (Standard)</span>
                    <span>18.0% (Consumer)</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-2">
                    <span>Tenure (Months)</span>
                    <span className="font-mono text-cyan-400 text-sm font-bold">{loanMonths} Months</span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="60"
                    step="6"
                    value={loanMonths}
                    onChange={(e) => setLoanMonths(Number(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>6 Months</span>
                    <span>36 Months</span>
                    <span>60 Months</span>
                  </div>
                </div>
              </div>

              {/* EMI Output HUD */}
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-400 uppercase font-mono tracking-wider mb-2">Estimated Monthly EMI</div>
                  <div className="text-3xl font-extrabold text-cyan-400 font-mono mb-4">
                    ${emiCalculation.monthlyEmi.toFixed(2)}/mo
                  </div>

                  <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between items-center p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                      <span className="text-slate-400">Principal Borrowed:</span>
                      <span className="text-white font-bold">${loanAmount.toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between items-center p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                      <span className="text-slate-400">Total Interest Payable:</span>
                      <span className="text-amber-400 font-bold">${emiCalculation.totalInterest.toLocaleString()}</span>
                    </div>

                    <div className="flex justify-between items-center p-2 rounded-lg bg-slate-900 border border-slate-800/80">
                      <span className="text-slate-400">Total Amount Repayable:</span>
                      <span className="text-emerald-400 font-bold">${emiCalculation.totalPayment.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">1-Minute Instant Disbursal</span>
                  <button
                    onClick={() => setFeedback({
                      type: 'success',
                      title: 'Pre-Approval Generated',
                      message: `Instant loan pre-approval for $${loanAmount.toLocaleString()} generated at ${loanRate}% p.a. Check your registered email for disbursement.`
                    })}
                    className="px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition cursor-pointer"
                  >
                    Apply Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SECURE WIRE TRANSFER & PAYMENTS (HIGH SECURITY CORE) */}
      {bankingTab === 'transfer' && (
        <div className="space-y-6">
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
                  className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                  Simulate Cadence Mismatch (OTP Trigger)
                </button>
                <button
                  onClick={() => handleSimulateAttack('fast_typist')}
                  className="px-3.5 py-1.5 bg-amber-950/60 hover:bg-amber-900/60 text-amber-300 text-xs font-medium rounded-lg border border-amber-800/80 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                  Simulate Rapid Hijacker
                </button>
                <button
                  onClick={() => handleSimulateAttack('bot_replay')}
                  className="px-3.5 py-1.5 bg-red-950/60 hover:bg-red-900/60 text-red-300 text-xs font-medium rounded-lg border border-red-800/80 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 text-red-400" />
                  Simulate Bot (Zero-Jitter Replay)
                </button>
                <button
                  onClick={() => handleSimulateAttack('synthetic_click')}
                  className="px-3.5 py-1.5 bg-purple-950/60 hover:bg-purple-900/60 text-purple-300 text-xs font-medium rounded-lg border border-purple-800/80 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 text-purple-400" />
                  Bot Click (&lt;8ms)
                </button>
                <button
                  onClick={() => handleSimulateAttack('instant_script')}
                  className="px-3.5 py-1.5 bg-rose-950/60 hover:bg-rose-900/60 text-rose-300 text-xs font-medium rounded-lg border border-rose-800/80 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-rose-400" />
                  Instant Script (&lt;20ms)
                </button>
              </div>
            </div>
          </div>

          {/* Main Action: Wire Transfer Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Send className="w-4 h-4 text-cyan-400" /> High-Security Instant Wire Transfer
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Protected by passive continuous behavioral authentication (RBI 2025 inherence compliant)
                </p>
              </div>
              <span className="text-xs text-slate-500 font-mono">End-to-End Encrypted</span>
            </div>

            {/* Quick Beneficiary Selector */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Quick Beneficiaries
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: 'Alex Rivera', acct: 'NB-9901-2244' },
                  { name: 'Campus Bookstore', acct: 'NB-4421-9988' },
                  { name: 'Elena Rostova', acct: 'NB-7789-0012' },
                  { name: 'Nexus Treasury', acct: 'NB-9900-CORP' }
                ].map((b) => (
                  <button
                    key={b.acct}
                    type="button"
                    onClick={() => setRecipient(`${b.name} (${b.acct})`)}
                    className="px-3 py-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs text-slate-300 font-mono transition cursor-pointer"
                  >
                    {b.name}
                  </button>
                ))}
              </div>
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
                    required
                    placeholder="Recipient Name (e.g. Alex Rivera)"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex justify-between">
                    <span>Transfer Amount ($ USD)</span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      Available: ${balance.toFixed(2)}
                    </span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-slate-500 font-mono">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      max={balance}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      required
                      placeholder="0.00"
                      className="w-full pl-8 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 transition"
                    />
                  </div>

                  {/* Quick Amount Chips */}
                  <div className="flex gap-1.5 mt-2">
                    {[100, 500, 1500].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAmount(String(val))}
                        className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 font-mono transition cursor-pointer"
                      >
                        ${val}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setAmount(String(Math.floor(balance)))}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300 font-mono transition cursor-pointer"
                    >
                      Max
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Payment Reference / Note
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Freelance invoice, rent, tuition fee"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Continuous Behavioral Authentication Active</span>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/20 active:scale-95 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Verifying Biometrics...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Authorize Wire Transfer
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 7: AI BEHAVIORAL LEARNING & CALIBRATION STUDIO */}
      {bankingTab === 'calibrate' && (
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
          </div>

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
        </div>
      )}

      {/* Step-Up OTP Modal */}
      {stepUpChallenge && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-800/80 rounded-2xl p-6 max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
                <KeyRound className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Two-Factor Inherence Challenge</h3>
                <span className="text-[10px] font-mono text-amber-400 uppercase">RBI 2025 / PSD3 Adaptive Compliance</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {stepUpChallenge.reason || 'Behavioral cadence deviation detected. Out-of-band verification code required to complete transfer.'}
            </p>

            {otpError && (
              <div className="mb-4 p-3 bg-red-950/60 border border-red-800 rounded-xl text-xs text-red-300">
                {otpError}
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex justify-between">
                  <span>Enter 6-Digit OTP</span>
                  <span className="text-slate-500 font-mono text-[10px]">Test Code: 123456</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  required
                  autoFocus
                  className="w-full text-center tracking-[0.4em] font-mono text-lg font-bold px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStepUpChallenge(null)}
                  className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition cursor-pointer"
                >
                  Cancel Transfer
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !otpCode}
                  className="flex-1 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-amber-500/20 transition cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? 'Verifying...' : 'Confirm & Send'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Simulated E-Statement Download Modal */}
      {isDownloadModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">Account E-Statement Generated</h3>
                <span className="text-[10px] font-mono text-slate-400">Period: Oct 1 - Oct 27, 2026</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Official digitally signed PDF statement for <strong>{user.name}</strong> ({user.accountNumber}) ready. Contains full transaction passbook, interest certificates, and inherence biometrics stamps.
            </p>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 space-y-1 mb-5">
              <div className="flex justify-between">
                <span className="text-slate-500">Document:</span>
                <span>NEOBANK_STMT_OCT2026.pdf</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Digital Signature:</span>
                <span className="text-emerald-400">SHA-256 Valid</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">File Size:</span>
                <span>248 KB</span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsDownloadModalOpen(false);
                setFeedback({
                  type: 'success',
                  title: 'E-Statement Downloaded',
                  message: `Statement for ${user.name} saved to your device with digital cryptographic proof.`
                });
              }}
              className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-cyan-500/20 transition cursor-pointer"
            >
              Download PDF Statement
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
