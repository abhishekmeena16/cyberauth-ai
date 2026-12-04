import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  Activity, 
  BarChart3, 
  Scale, 
  User, 
  Landmark, 
  Wifi, 
  WifiOff, 
  KeyRound, 
  X, 
  Smartphone, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ShieldAlert, 
  Send, 
  FileText, 
  TrendingUp, 
  Gift, 
  Calculator, 
  Brain, 
  Menu, 
  Sun, 
  Moon, 
  Sparkles, 
  ChevronRight, 
  RefreshCw,
  CreditCard,
  LogOut
} from 'lucide-react';

// Public Landing & Login Pages
import LandingPage from './components/pages/LandingPage.jsx';
import LoginPage from './components/pages/LoginPage.jsx';

// Dedicated Digital Banking & Security Pages
import OverviewPage from './components/pages/OverviewPage.jsx';
import CardsPage from './components/pages/CardsPage.jsx';
import TransferPage from './components/pages/TransferPage.jsx';
import PassbookPage from './components/pages/PassbookPage.jsx';
import SipPage from './components/pages/SipPage.jsx';
import CashbacksPage from './components/pages/CashbacksPage.jsx';
import LoansPage from './components/pages/LoansPage.jsx';
import CalibrationPage from './components/pages/CalibrationPage.jsx';
import SocDashboard from './components/SocDashboard.jsx';
import MetricsView from './components/MetricsView.jsx';
import ComplianceView from './components/ComplianceView.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';

// Services & SDK
import { CyberAuthSDK } from './sdk/cyberauth.js';
import { BEHAVIOR_EVENT_ENDPOINT, getWsRiskFeedUrl } from './config/endpoints.js';
import { 
  getUsers, 
  loginUser, 
  getSessions, 
  getAuditLogs, 
  getSmsNotifications,
  requestLoginOtp, 
  loginWithOtp,
  executeTransfer,
  verifyPin,
  verifyStepUp,
  simulateAttack,
  resetBalances,
  getBankingTransactions,
  getBankingCashbacks,
  getBankingInvestments,
  getBankingLoans
} from './services/api.js';
import { getThemeClasses } from './utils/themeStyles.js';

function getUserCadenceTag(u) {
  if (!u) return '';
  if (!u.enrolled) return 'Adaptive / Learning';
  if (u.cadenceProfile) {
    if (u.cadenceProfile.includes('Fast Typist') || u.cadenceProfile.includes('Rapid Fluent')) return 'Fast Typist (280–400 CPM)';
    if (u.cadenceProfile.includes('Slow Typist') || u.cadenceProfile.includes('Deliberate')) return 'Slow Typist (~125 CPM)';
    if (u.cadenceProfile.includes('Balanced')) return 'Balanced Typist (240–280 CPM)';
    const tag = u.cadenceProfile.split('•')[0].replace('Learned Profile:', '').trim();
    if (tag) return tag;
  }
  return 'Calibrated';
}

const STORAGE_KEYS = {
  VIEW_MODE: 'cyberauth_viewMode',
  ACTIVE_PAGE: 'cyberauth_activePage',
  USER_ID: 'cyberauth_userId',
  SESSION_ID: 'cyberauth_sessionId',
  THEME: 'cyberauth_theme'
};

const VALID_PAGES = new Set([
  'overview', 'cards', 'transfer', 'passbook', 'sip',
  'cashbacks', 'loans', 'calibration', 'soc', 'benchmark', 'compliance'
]);

function readSavedStorage(key, fallback) {
  try {
    const val = window.localStorage.getItem(key);
    return val || fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Top-Level Application Flow Mode: 'landing' | 'login' | 'app' (persisted across refresh)
  const [viewMode, setViewMode] = useState(() => {
    const saved = readSavedStorage(STORAGE_KEYS.VIEW_MODE, 'landing');
    return (saved === 'app' || saved === 'login' || saved === 'landing') ? saved : 'landing';
  });

  // Navigation & Theme (persisted across refresh)
  const [activePage, setActivePage] = useState(() => {
    const saved = readSavedStorage(STORAGE_KEYS.ACTIVE_PAGE, 'overview');
    return VALID_PAGES.has(saved) ? saved : 'overview';
  });
  const [theme, setTheme] = useState(() => {
    const saved = readSavedStorage(STORAGE_KEYS.THEME, 'combo');
    return (saved === 'combo' || saved === 'dark' || saved === 'light') ? saved : 'combo';
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Core User & Session State
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [smsNotifications, setSmsNotifications] = useState([]);
  const [selectedSocSessionId, setSelectedSocSessionId] = useState(null);
  const [isWsConnected, setIsWsConnected] = useState(false);

  // Digital Banking State
  const [transactions, setTransactions] = useState([]);
  const [cashbackData, setCashbackData] = useState(null);
  const [investmentsData, setInvestmentsData] = useState(null);
  const [loansData, setLoansData] = useState(null);

  // Wire Transfer Execution State
  const [isTransferLoading, setIsTransferLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [transferFeedback, setTransferFeedback] = useState(null);
  const [stepUpChallenge, setStepUpChallenge] = useState(null);

  // Continuous Telemetry State
  const [liveTelemetry, setLiveTelemetry] = useState({
    keystrokeCount: 0,
    dwellTimeMean: 0,
    flightTimeMean: 0,
    downDownMean: 0,
    upUpMean: 0,
    overlapRatio: 0,
    typingSpeedCps: 0,
    typingSpeedCpm: 0,
    typingSpeedWpm: 0,
    backspaceRatio: 0,
    keyDistanceMean: 0,
    distanceTimeRatio: 0,
    crossHandSpeedup: 1.0,
    mouseVelocity: 0,
    clickCount: 0,
    clickDwellMean: 0,
    clickDwellStd: 0,
    responseTimeMs: 0,
    responseTimeStd: 0,
    mouseCurvature: 1.0,
    mouseAcceleration: 0,
    mousePauseCount: 0,
    mouseDirectionChanges: 0,
    hoverPauseBeforeClickMs: 0,
    pasteCount: 0,
    focusSwitchCount: 0,
    lastFlushTime: null
  });

  const sdkRef = useRef(null);
  const currentSessionIdRef = useRef(null);
  const [navTrail, setNavTrail] = useState(() => {
    const savedPage = readSavedStorage(STORAGE_KEYS.ACTIVE_PAGE, 'overview');
    const validPage = VALID_PAGES.has(savedPage) ? savedPage : 'overview';
    return validPage === 'transfer' ? ['overview', 'transfer'] : [validPage];
  });
  const tabEnterTimeRef = useRef(Date.now());

  // 2FA OTP Login Modal State
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginSelectedUserId, setLoginSelectedUserId] = useState('');
  const [loginOtpInput, setLoginOtpInput] = useState('');
  const [loginStep, setLoginStep] = useState('select'); // 'select' | 'otp'
  const [loginError, setLoginError] = useState('');
  const [loginSuccessMsg, setLoginSuccessMsg] = useState('');
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [isSubmittingOtp, setIsSubmittingOtp] = useState(false);
  const [otpDispatchedInfo, setOtpDispatchedInfo] = useState(null);

  const t = getThemeClasses(theme);

  // Page Navigation Handler
  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    setNavTrail(prev => prev.includes(pageId) ? prev : [...prev, pageId]);
    tabEnterTimeRef.current = Date.now();
    setIsMobileSidebarOpen(false);
  };

  // Refresh all banking features for the active user
  const loadBankingData = async (userId) => {
    if (!userId) return;
    try {
      const [txs, cb, inv, ln] = await Promise.all([
        getBankingTransactions(userId).catch(() => []),
        getBankingCashbacks(userId).catch(() => null),
        getBankingInvestments(userId).catch(() => null),
        getBankingLoans(userId).catch(() => null)
      ]);
      setTransactions(txs || []);
      setCashbackData(cb || null);
      setInvestmentsData(inv || null);
      setLoansData(ln || null);
    } catch (err) {
      console.warn('Error loading banking data:', err);
    }
  };

  // Persist active view, tab, theme, and session identity across browser refreshes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.VIEW_MODE, viewMode);
      window.localStorage.setItem(STORAGE_KEYS.ACTIVE_PAGE, activePage);
      window.localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }, [viewMode, activePage, theme]);

  useEffect(() => {
    currentSessionIdRef.current = currentSession?.sessionId || null;
    try {
      if (currentUser?.id) window.localStorage.setItem(STORAGE_KEYS.USER_ID, currentUser.id);
      if (currentSession?.sessionId) window.localStorage.setItem(STORAGE_KEYS.SESSION_ID, currentSession.sessionId);
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }, [currentUser?.id, currentSession?.sessionId]);

  const dedupeSmsList = (list) => {
    const seen = new Set();
    return (list || []).filter((s) => {
      if (!s || !s.id || seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    }).slice(0, 30);
  };

  const prependSmsAlert = (prev, alert) => {
    if (!alert || !alert.id) return prev || [];
    return [alert, ...(prev || []).filter(s => s && s.id !== alert.id)].slice(0, 30);
  };

  // Initialize System & Restore Active User / Session
  useEffect(() => {
    async function init() {
      try {
        const [userList, sList, aLogs, smsList] = await Promise.all([
          getUsers(),
          getSessions().catch(() => []),
          getAuditLogs().catch(() => []),
          getSmsNotifications().catch(() => [])
        ]);

        setUsers(userList || []);
        setSessions((sList || []).filter(Boolean));
        setAuditLogs(aLogs || []);
        if (Array.isArray(smsList)) {
          setSmsNotifications(dedupeSmsList(smsList));
        }

        if (userList && userList.length > 0) {
          const savedUserId = readSavedStorage(STORAGE_KEYS.USER_ID, '');
          const savedSessionId = readSavedStorage(STORAGE_KEYS.SESSION_ID, '');
          const targetUser = userList.find(u => u.id === savedUserId) || userList[0];

          setCurrentUser(targetUser);
          loadBankingData(targetUser.id);

          const restoredSession = (sList || []).find(
            s => s && s.sessionId === savedSessionId && s.userId === targetUser.id && s.riskStatus !== 'BLOCKED' && s.tier !== 'high'
          );

          if (restoredSession) {
            currentSessionIdRef.current = restoredSession.sessionId;
            setCurrentSession(restoredSession);
            setSelectedSocSessionId(restoredSession.sessionId);
          } else {
            const authRes = await loginUser(targetUser.id);
            if (authRes?.session) {
              currentSessionIdRef.current = authRes.session.sessionId;
              setCurrentSession(authRes.session);
              setSelectedSocSessionId(authRes.session.sessionId);
            }
          }
        }
      } catch (err) {
        console.error('Initialization error:', err);
      }
    }
    init();
  }, []);

  // Sync Banking Data when user changes
  useEffect(() => {
    if (currentUser?.id) {
      loadBankingData(currentUser.id);
      setTransferFeedback(null);
      setStepUpChallenge(null);
    }
  }, [currentUser?.id]);

  // WebSocket Live Updates Connection
  useEffect(() => {
    let ws = null;
    let reconnectTimeout = null;

    function connect() {
      const wsUrl = getWsRiskFeedUrl();
      ws = new WebSocket(wsUrl);

      ws.onopen = () => setIsWsConnected(true);
      ws.onclose = () => {
        setIsWsConnected(false);
        reconnectTimeout = setTimeout(connect, 3000);
      };
      ws.onerror = (err) => console.warn('WS error:', err);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'INIT_STATE') {
            setSessions((data.sessions || []).filter(Boolean));
            setAuditLogs(data.auditLogs || []);
            if (Array.isArray(data.smsNotifications)) {
              setSmsNotifications(dedupeSmsList(data.smsNotifications));
            }
          } else if (data.type === 'SMS_ALERT_SENT' && data.smsAlert) {
            setSmsNotifications((prev) => prependSmsAlert(prev, data.smsAlert));
          } else if (data.type === 'TELEMETRY_UPDATE' || data.type === 'ATTACK_SIMULATED') {
            if (data.session) {
              setSessions((prev) => {
                const safe = (prev || []).filter(Boolean);
                const idx = safe.findIndex(s => s.sessionId === data.sessionId);
                if (idx >= 0) {
                  const next = [...safe];
                  next[idx] = data.session;
                  return next;
                }
                return [data.session, ...safe];
              });

              setCurrentSession((prev) => (prev && prev.sessionId === data.sessionId ? data.session : prev));
            }

            if (data.user) {
              setUsers((prev) => (prev || []).map(u => u.id === data.user.id ? data.user : u));
              setCurrentUser((prev) => prev?.id === data.user.id ? data.user : prev);
            }
          } else if (data.type === 'BALANCES_RESET') {
            if (data.users) {
              setUsers(data.users);
              setCurrentUser(prev => data.users.find(u => u.id === prev?.id) || prev);
            }
          } else if (data.type === 'PROFILE_ENROLLED') {
            if (data.user) {
              setUsers((prev) => (prev || []).map(u => u.id === data.user.id ? data.user : u));
              setCurrentUser((prev) => prev?.id === data.user.id ? data.user : prev);
            }
            getAuditLogs().then(logs => setAuditLogs(logs || []));
          } else if (data.type === 'SESSION_CREATED') {
            if (data.session) {
              setSessions((prev) => [data.session, ...(prev || []).filter(s => s?.sessionId !== data.session.sessionId)]);
            }
          } else if (data.type === 'TRANSACTION_COMPLETED' || data.type === 'STEP_UP_RESOLVED' || data.type === 'SESSION_LOCKED') {
            if (data.session) {
              setSessions((prev) => (prev || []).filter(Boolean).map(s => s.sessionId === data.session.sessionId ? data.session : s));
              setCurrentSession((prev) => prev?.sessionId === data.session.sessionId ? data.session : prev);
            }
            if (Array.isArray(data.users)) {
              setUsers(data.users);
              setCurrentUser(prev => data.users.find(u => u.id === prev?.id) || prev);
            }
            getAuditLogs().then(logs => setAuditLogs(logs || []));
          }
        } catch (e) {
          console.warn('WS message parse error:', e);
        }
      };
    }

    connect();

    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  // CyberAuth SDK Lifecycle
  useEffect(() => {
    if (!currentSession || !currentUser || viewMode !== 'app') return;

    const sdk = new CyberAuthSDK({
      endpoint: BEHAVIOR_EVENT_ENDPOINT,
      userId: currentUser.id,
      sessionId: currentSession.sessionId,
      flushInterval: 2500,
      getContextMetadata: () => {
        const dwellMs = Date.now() - tabEnterTimeRef.current;
        const isDirectTransferJump = (activePage === 'transfer' && navTrail.length === 1 && dwellMs < 1500);
        return {
          activeTab: activePage,
          navigationTrail: navTrail,
          pageDwellMs: dwellMs,
          rapidExfiltration: isDirectTransferJump
        };
      },
      onMouseLive: (mouseMetrics) => {
        if (!mouseMetrics) return;
        setLiveTelemetry((prev) => ({
          ...prev,
          mouseVelocity: mouseMetrics.mouseAvgVelocity || prev.mouseVelocity || 0,
          mouseLateralJitter: mouseMetrics.mouseLateralJitter ?? prev.mouseLateralJitter ?? 0,
          mouseSharpTurns: mouseMetrics.mouseSharpTurns ?? 0,
          mouseSegmentLinearity: mouseMetrics.mouseSegmentLinearity ?? prev.mouseSegmentLinearity ?? 0.9,
          mouseVelocityCV: mouseMetrics.mouseVelocityCV ?? prev.mouseVelocityCV ?? 0,
          mouseCurvature: mouseMetrics.mouseCurvature || prev.mouseCurvature || 1.0,
          mouseAcceleration: mouseMetrics.mouseAcceleration || prev.mouseAcceleration || 0,
          mousePauseCount: mouseMetrics.mousePauseCount ?? prev.mousePauseCount ?? 0,
          mouseDirectionChanges: mouseMetrics.mouseDirectionChanges ?? prev.mouseDirectionChanges ?? 0,
          mousePointCount: mouseMetrics.mousePointCount || prev.mousePointCount || 0,
          mouseTotalDistance: mouseMetrics.mouseTotalDistance || prev.mouseTotalDistance || 0
        }));
      },
      onTelemetry: (payload) => {
        const m = payload.metrics || {};
        const hasKeys = (m.keystrokeCount || 0) > 0;
        const hasMouse = (m.mousePointCount || 0) >= 2 || (m.mouseAvgVelocity || 0) > 0;
        const hasClicks = (m.clickCount || 0) > 0;
        setLiveTelemetry((prev) => ({
          ...prev,
          keystrokeCount: hasKeys ? m.keystrokeCount : prev.keystrokeCount,
          dwellTimeMean: hasKeys ? (m.dwellTimeMean || 0) : prev.dwellTimeMean,
          flightTimeMean: hasKeys ? (m.flightTimeMean || 0) : prev.flightTimeMean,
          downDownMean: hasKeys ? (m.downDownMean || 0) : prev.downDownMean,
          upUpMean: hasKeys ? (m.upUpMean || 0) : prev.upUpMean,
          overlapRatio: hasKeys ? (m.overlapRatio || 0) : prev.overlapRatio,
          typingSpeedCps: hasKeys ? (m.typingSpeedCps || 0) : prev.typingSpeedCps,
          typingSpeedCpm: hasKeys ? (m.typingSpeedCpm || Math.round((m.typingSpeedCps || 0) * 60)) : (prev.typingSpeedCpm || 0),
          typingSpeedWpm: hasKeys ? (m.typingSpeedWpm || 0) : prev.typingSpeedWpm,
          backspaceRatio: hasKeys ? (m.backspaceRatio || 0) : prev.backspaceRatio,
          keyDistanceMean: hasKeys ? (m.keyDistanceMean || 0) : prev.keyDistanceMean,
          distanceTimeRatio: hasKeys ? (m.distanceTimeRatio || 0) : prev.distanceTimeRatio,
          crossHandSpeedup: hasKeys ? (m.crossHandSpeedup || 1.0) : prev.crossHandSpeedup,
          mouseVelocity: hasMouse ? (m.mouseAvgVelocity || 0) : prev.mouseVelocity,
          mouseLateralJitter: hasMouse ? (m.mouseLateralJitter ?? 0) : prev.mouseLateralJitter,
          mouseSharpTurns: hasMouse ? (m.mouseSharpTurns || 0) : prev.mouseSharpTurns,
          mouseSegmentLinearity: hasMouse ? (m.mouseSegmentLinearity ?? 0.9) : prev.mouseSegmentLinearity,
          mouseVelocityCV: hasMouse ? (m.mouseVelocityCV ?? 0) : prev.mouseVelocityCV,
          mousePointCount: hasMouse ? (m.mousePointCount || 0) : (prev.mousePointCount || 0),
          mouseTotalDistance: hasMouse ? (m.mouseTotalDistance || 0) : (prev.mouseTotalDistance || 0),
          clickCount: hasClicks ? m.clickCount : prev.clickCount,
          clickDwellMean: hasClicks ? (m.clickDwellMean || 0) : prev.clickDwellMean,
          clickDwellStd: hasClicks ? (m.clickDwellStd || 0) : prev.clickDwellStd,
          responseTimeMs: (m.responseTimeMs || 0) > 0 ? m.responseTimeMs : prev.responseTimeMs,
          responseTimeStd: (m.responseTimeStd || 0) > 0 ? m.responseTimeStd : prev.responseTimeStd,
          mouseCurvature: hasMouse ? (m.mouseCurvature || 1.0) : prev.mouseCurvature,
          mouseAcceleration: hasMouse ? (m.mouseAcceleration || 0) : prev.mouseAcceleration,
          mousePauseCount: hasMouse ? (m.mousePauseCount || 0) : prev.mousePauseCount,
          mouseDirectionChanges: hasMouse ? (m.mouseDirectionChanges || 0) : prev.mouseDirectionChanges,
          hoverPauseBeforeClickMs: hasClicks ? (m.hoverPauseBeforeClickMs || 0) : prev.hoverPauseBeforeClickMs,
          pasteCount: m.pasteCount || 0,
          focusSwitchCount: m.focusSwitchCount || 0,
          lastFlushTime: new Date().toLocaleTimeString()
        }));
      }
    });

    sdkRef.current = sdk;

    return () => {
      sdk.destroy();
    };
  }, [currentSession?.sessionId, currentUser?.id, activePage, navTrail, viewMode]);

  // Login handler from LoginPage
  const handleLoginSuccess = (user, session) => {
    currentSessionIdRef.current = session.sessionId;
    setCurrentUser(user);
    setCurrentSession(session);
    setSelectedSocSessionId(session.sessionId);
    loadBankingData(user.id);
    setViewMode('app');
    setActivePage('overview');
  };

  // Logout handler clears persisted session view
  const handleLogout = () => {
    currentSessionIdRef.current = null;
    try {
      window.localStorage.setItem(STORAGE_KEYS.VIEW_MODE, 'landing');
      window.localStorage.removeItem(STORAGE_KEYS.USER_ID);
      window.localStorage.removeItem(STORAGE_KEYS.SESSION_ID);
      window.localStorage.removeItem(STORAGE_KEYS.ACTIVE_PAGE);
    } catch {
      // Ignore storage access errors
    }
    setStepUpChallenge(null);
    setTransferFeedback(null);
    setViewMode('landing');
  };

  // Recover / Reset healthy session after an attack simulation or security block
  const handleResetSession = async () => {
    if (!currentUser?.id) return;
    try {
      const authRes = await loginUser(currentUser.id);
      const nextSess = authRes?.session;
      if (nextSess) {
        currentSessionIdRef.current = nextSess.sessionId;
        try {
          window.localStorage.setItem(STORAGE_KEYS.SESSION_ID, nextSess.sessionId);
        } catch {
          // Ignore storage access errors
        }
        setCurrentSession(nextSess);
        setSelectedSocSessionId(nextSess.sessionId);
        setSessions((prev) => [nextSess, ...(prev || []).filter(s => s && s.sessionId !== nextSess.sessionId)]);
      }
      setStepUpChallenge(null);
      setTransferFeedback({
        type: 'success',
        title: 'Fresh Healthy Session Initialized',
        message: 'Session risk restored to LOW (Stage 1: PIN Only). Continuous behavioral monitoring is active.'
      });
      refreshSessions(nextSess?.sessionId || null);
    } catch (err) {
      console.warn('Session reset failed:', err);
    }
  };

  // User switching helper
  const handleSwitchUser = async (userId) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    setCurrentUser(user);
    loadBankingData(user.id);
    const authRes = await loginUser(user.id);
    if (authRes?.user) {
      setCurrentUser(authRes.user);
      setUsers(prev => (prev || []).map(u => u.id === authRes.user.id ? authRes.user : u));
    }
    if (authRes?.session) {
      currentSessionIdRef.current = authRes.session.sessionId;
      setCurrentSession(authRes.session);
      setSelectedSocSessionId(authRes.session.sessionId);
    }
  };

  const refreshSessions = async (explicitSessionId = null) => {
    const sList = await getSessions();
    setSessions((sList || []).filter(Boolean));
    const aLogs = await getAuditLogs();
    setAuditLogs(aLogs || []);
    const activeSid = explicitSessionId || currentSessionIdRef.current;
    if (activeSid) {
      const updated = (sList || []).find(s => s.sessionId === activeSid);
      if (updated) {
        setCurrentSession(prev => (prev?.sessionId === activeSid ? updated : prev));
      }
    }
  };

  // Wire Transfer Execution
  const handleExecuteTransfer = async ({ recipient, amount, note }) => {
    setTransferFeedback(null);
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setTransferFeedback({
        type: 'danger',
        title: 'Invalid Amount',
        message: 'Please enter a positive numeric transfer amount greater than $0.00.'
      });
      return;
    }

    if (numAmount > currentUser.balance) {
      setTransferFeedback({
        type: 'danger',
        title: 'Insufficient Balance',
        message: `Requested $${numAmount.toFixed(2)}, but your current balance is $${Number(currentUser.balance).toFixed(2)}.`
      });
      return;
    }

    if (!recipient.trim() || recipient.trim().length < 3) {
      setTransferFeedback({
        type: 'danger',
        title: 'Invalid Recipient',
        message: 'Recipient account or name must be at least 3 characters.'
      });
      return;
    }

    if (sdkRef.current) {
      await sdkRef.current.flush();
    }

    setIsTransferLoading(true);

    try {
      const res = await executeTransfer({
        sessionId: currentSession.sessionId,
        recipient: recipient.trim(),
        amount: numAmount,
        note: note.trim(),
        enforceThreeStage: true
      });

      if (Array.isArray(res.updatedUsers)) {
        setUsers(res.updatedUsers);
        const me = res.updatedUsers.find(u => u.id === currentUser.id);
        if (me) setCurrentUser(me);
      } else {
        setCurrentUser(prev => ({ ...prev, balance: res.newBalance }));
      }
      setTransferFeedback({
        type: 'success',
        title: 'Transfer Authorized & Completed',
        message: res.message || `$${numAmount.toFixed(2)} sent to ${recipient}.`
      });
      getBankingTransactions(currentUser.id).then(setTransactions).catch(console.warn);
      refreshSessions();
    } catch (err) {
      if (err.payload?.decision === 'pin_required') {
        // STAGE 1 (LOW RISK): Ask ONLY for PIN, no OTP required
        setStepUpChallenge({
          authStage: 'pin_only',
          requiresPin: true,
          requiresOtp: false,
          reason: err.payload.reason,
          riskScore: err.payload.riskScore,
          pendingTransfer: err.payload.pendingTransfer || { recipient, amount: numAmount, note }
        });
        if (sdkRef.current) sdkRef.current.pause();
      } else if (err.payload?.decision === 'step_up') {
        // STAGE 2 (MEDIUM RISK): Ask for BOTH PIN + OTP
        setStepUpChallenge({
          authStage: 'pin_and_otp',
          requiresPin: true,
          requiresOtp: true,
          reason: err.payload.reason,
          riskScore: err.payload.riskScore,
          pendingTransfer: err.payload.pendingTransfer || { recipient, amount: numAmount, note }
        });
        if (sdkRef.current) sdkRef.current.pause();
      } else if (err.payload?.decision === 'block') {
        // STAGE 3 (HIGH RISK): Block transaction & show SMS owner alert
        if (err.payload.smsNotification) {
          setSmsNotifications(prev => prependSmsAlert(prev, err.payload.smsNotification));
        }
        setTransferFeedback({
          type: 'danger',
          title: 'Stage 3 Block: Transaction Stopped & Owner Alerted via SMS',
          message: `${err.payload.reason} (Risk: ${((err.payload.riskScore || 0) * 100).toFixed(1)}%). Reason: ${(err.payload.reasonCodes || []).join(', ')}`,
          smsNotification: err.payload.smsNotification || null
        });
        refreshSessions();
      } else {
        setTransferFeedback({
          type: 'danger',
          title: 'Transfer Denied',
          message: err.message || 'Transaction could not be processed.'
        });
      }
    } finally {
      setIsTransferLoading(false);
    }
  };

  // Stage 1 (Low Risk) PIN Verification + Stage 2 (Medium Risk) PIN + OTP Verification
  const handleVerifyStepUp = async ({ pin, otp, pinMetrics, authStage }, setErrorMsg) => {
    setIsTransferLoading(true);
    try {
      let res;
      if (authStage === 'pin_only') {
        res = await verifyPin({
          sessionId: currentSession.sessionId,
          pin: (pin || '').trim(),
          pinMetrics: pinMetrics || null,
          transferData: stepUpChallenge.pendingTransfer
        });
      } else {
        res = await verifyStepUp({
          sessionId: currentSession.sessionId,
          pin: (pin || '').trim(),
          otp: (otp || '').trim(),
          pinMetrics: pinMetrics || null,
          requirePinWithOtp: true,
          transferData: stepUpChallenge.pendingTransfer
        });
      }

      if (res.status === 'verified') {
        if (Array.isArray(res.updatedUsers)) {
          setUsers(res.updatedUsers);
          const me = res.updatedUsers.find(u => u.id === currentUser.id);
          if (me) setCurrentUser(me);
        } else if (res.newBalance !== null && res.newBalance !== undefined) {
          setCurrentUser(prev => ({ ...prev, balance: res.newBalance }));
        }
        setStepUpChallenge(null);
        setTransferFeedback({
          type: 'success',
          title: authStage === 'pin_only'
            ? 'Stage 1 Verified (PIN + Timing Rhythm) • No OTP Needed'
            : 'Stage 2 Verified (PIN + OTP Dual Authentication)',
          message: res.message || 'Transaction executed and behavioral baseline updated safely.'
        });
        getBankingTransactions(currentUser.id).then(setTransactions).catch(console.warn);
        if (sdkRef.current) sdkRef.current.resume();
        refreshSessions();
      } else {
        setErrorMsg(res.error || 'Verification failed. Please check your credentials.');
      }
    } catch (err) {
      if (err.payload?.decision === 'step_up') {
        // PIN rhythm anomaly escalated Stage 1 -> Stage 2 (PIN + OTP)
        setStepUpChallenge({
          authStage: 'pin_and_otp',
          requiresPin: true,
          requiresOtp: true,
          reason: err.payload.reason,
          riskScore: err.payload.riskScore,
          pendingTransfer: stepUpChallenge.pendingTransfer
        });
        setErrorMsg(err.payload.reason);
      } else if (err.payload?.decision === 'block') {
        setStepUpChallenge(null);
        if (err.payload.smsNotification) {
          setSmsNotifications(prev => prependSmsAlert(prev, err.payload.smsNotification));
        }
        setTransferFeedback({
          type: 'danger',
          title: 'Stage 3 Security Block & SMS Alert Dispatched',
          message: err.payload.error || err.payload.reason || err.message,
          smsNotification: err.payload.smsNotification || null
        });
        if (sdkRef.current) sdkRef.current.resume();
        refreshSessions();
      } else {
        const serverMsg = err.payload?.error || err.message || 'Incorrect verification details.';
        setErrorMsg(serverMsg);
      }
    } finally {
      setIsTransferLoading(false);
    }
  };

  // Threat Simulation
  const handleSimulateAttack = async (impostorType) => {
    setIsTransferLoading(true);
    setTransferFeedback(null);
    try {
      const res = await simulateAttack({
        sessionId: currentSession.sessionId,
        impostorType
      });
      refreshSessions();
      if (res.smsNotification) {
        setSmsNotifications(prev => prependSmsAlert(prev, res.smsNotification));
      }
      setTransferFeedback({
        type: res.evaluation.tier === 'high' ? 'danger' : 'warning',
        title: `Simulated Attack Injected: ${impostorType.toUpperCase()}`,
        message: `Evaluation: Risk Score ${((res.evaluation.riskScore || 0) * 100).toFixed(1)}% (${(res.evaluation.tier || '').toUpperCase()}). Stage: ${res.evaluation.tier === 'high' ? 'BLOCK + SMS ALERT' : res.evaluation.tier === 'medium' ? 'PIN + OTP STEP-UP' : 'PIN ONLY'}`,
        smsNotification: res.smsNotification || null
      });
    } catch (err) {
      setTransferFeedback({ type: 'danger', title: 'Simulation Error', message: err.message });
    } finally {
      setIsTransferLoading(false);
    }
  };

  // Reset Balances
  const handleResetBalance = async () => {
    setIsResetting(true);
    try {
      const res = await resetBalances();
      if (res?.users) {
        setUsers(res.users);
        const updated = res.users.find(u => u.id === currentUser?.id);
        if (updated) setCurrentUser(updated);
      }
      setTransferFeedback({
        type: 'success',
        title: 'Balance Restored',
        message: 'Account balances successfully reset to initial starting funds ($14,250.00).'
      });
      refreshSessions();
    } catch (err) {
      console.warn('Failed to reset balances:', err);
    } finally {
      setIsResetting(false);
    }
  };

  // 2FA OTP Modal Handlers
  const handleOpenLoginModal = (targetUserId) => {
    setLoginSelectedUserId(targetUserId || currentUser?.id || users[0]?.id || '');
    setLoginStep('select');
    setLoginOtpInput('');
    setLoginError('');
    setLoginSuccessMsg('');
    setOtpDispatchedInfo(null);
    setIsLoginModalOpen(true);
  };

  const handleRequestOtp = async (targetId) => {
    const idToUse = targetId || loginSelectedUserId;
    if (!idToUse) return;
    setIsRequestingOtp(true);
    setLoginError('');
    try {
      const res = await requestLoginOtp({ userId: idToUse });
      setOtpDispatchedInfo(res);
      setLoginSelectedUserId(idToUse);
      setLoginStep('otp');
      setLoginOtpInput('');
    } catch (err) {
      setLoginError(err.message || 'Failed to dispatch OTP');
    } finally {
      setIsRequestingOtp(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    if (!loginOtpInput.trim()) {
      setLoginError('Please enter the 6-digit OTP code');
      return;
    }
    setIsSubmittingOtp(true);
    setLoginError('');
    try {
      const data = await loginWithOtp({ userId: loginSelectedUserId, otp: loginOtpInput });
      if (data?.session && data?.user) {
        currentSessionIdRef.current = data.session.sessionId;
        setCurrentUser(data.user);
        setCurrentSession(data.session);
        setSelectedSocSessionId(data.session.sessionId);
        setLoginSuccessMsg(`Welcome, ${data.user.name}! Authenticated securely.`);
        await refreshSessions(data.session.sessionId);
        setTimeout(() => {
          setIsLoginModalOpen(false);
          setLoginSuccessMsg('');
          setLoginStep('select');
          setViewMode('app');
        }, 600);
      }
    } catch (err) {
      setLoginError(err.message || 'Invalid or expired OTP code');
    } finally {
      setIsSubmittingOtp(false);
    }
  };

  // VIEW 1: Public Landing Page
  if (viewMode === 'landing') {
    return (
      <LandingPage
        onLoginClick={() => setViewMode('login')}
        onExploreDemo={async () => {
          let activeUser = currentUser;
          if (users.length > 0 && !activeUser) {
            activeUser = users[0];
            setCurrentUser(activeUser);
            loadBankingData(activeUser.id);
          }
          if (activeUser && (!currentSession || currentSession.riskStatus === 'BLOCKED')) {
            try {
              const authRes = await loginUser(activeUser.id);
              if (authRes?.session) {
                currentSessionIdRef.current = authRes.session.sessionId;
                setCurrentSession(authRes.session);
                setSelectedSocSessionId(authRes.session.sessionId);
              }
            } catch (e) {
              console.warn('Demo session init warning:', e);
            }
          }
          setViewMode('app');
        }}
        theme={theme}
        setTheme={setTheme}
      />
    );
  }

  // VIEW 2: Secure User ID & Password Login Page
  if (viewMode === 'login') {
    return (
      <>
        <LoginPage
          users={users}
          onLoginSuccess={handleLoginSuccess}
          onOpenOtpLogin={() => {
            setIsLoginModalOpen(true);
          }}
          onBackToLanding={() => setViewMode('landing')}
          theme={theme}
          setTheme={setTheme}
        />

        {/* 2FA OTP Modal can also be opened from Login Page */}
        {isLoginModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                <div className="flex items-center gap-2.5">
                  <KeyRound className="w-5 h-5 text-amber-400" />
                  <h3 className="text-base font-bold text-white">Out-of-Band OTP Authentication</h3>
                </div>
                <button
                  onClick={() => setIsLoginModalOpen(false)}
                  className="text-slate-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {loginError && (
                <div className="p-3 rounded-lg bg-red-950/50 border border-red-800 text-red-300 text-xs mb-4">
                  {loginError}
                </div>
              )}

              {loginStep === 'select' ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300">Select an account to request an Out-of-band OTP:</p>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {users.map(u => (
                      <div
                        key={u.id}
                        onClick={() => handleRequestOtp(u.id)}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500 cursor-pointer flex items-center justify-between transition"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{u.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                        </div>
                        <span className="text-xs text-cyan-400 font-bold">Send OTP →</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200">
                    6-digit code dispatched to registered mobile. Demo test code: <strong className="font-mono text-amber-400">123456</strong>
                    <button
                      type="button"
                      onClick={() => setLoginOtpInput('123456')}
                      className="block text-cyan-400 underline mt-1 cursor-pointer"
                    >
                      Autofill 123456
                    </button>
                  </div>

                  <input
                    type="text"
                    maxLength={6}
                    value={loginOtpInput}
                    onChange={(e) => setLoginOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest text-white focus:outline-none focus:border-cyan-500"
                  />

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setLoginStep('select')}
                      className="px-3 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingOtp || loginOtpInput.length < 6}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950"
                    >
                      Verify & Sign In
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </>
    );
  }

  // VIEW 3: Logged-in Digital Banking Application
  const NAV_ITEMS_BANKING = [
    { id: 'overview', label: 'Accounts Overview', icon: Landmark, badge: null },
    { id: 'cards', label: 'Credit & Debit Cards', icon: CreditCard, badge: 'Manage' },
    { id: 'transfer', label: 'Wire Transfer', icon: Send, badge: 'Protected' },
    { id: 'passbook', label: 'Passbook & History', icon: FileText, badge: null },
    { id: 'sip', label: 'SIP & Investments', icon: TrendingUp, badge: 'Wealth' },
    { id: 'cashbacks', label: 'Cashbacks & Rewards', icon: Gift, badge: 'Scratch' },
    { id: 'loans', label: 'Loans & Mortgages', icon: Calculator, badge: 'Gold/Home' },
    { id: 'calibration', label: 'AI Rhythm Trainer', icon: Brain, badge: currentUser?.enrolled ? 'Calibrated' : 'Learn' }
  ];

  const NAV_ITEMS_SECURITY = [
    { id: 'soc', label: 'SOC Threat Console', icon: Activity, badge: 'Live Feed' },
    { id: 'benchmark', label: 'EER Benchmark', icon: BarChart3, badge: '5.1% EER' },
    { id: 'compliance', label: 'Regulatory Compliance', icon: Scale, badge: 'RBI/EU' }
  ];

  const getPageTitle = (page) => {
    switch (page) {
      case 'overview': return 'Accounts Overview';
      case 'cards': return 'Credit & Debit Cards Management';
      case 'transfer': return 'High-Security Wire Transfer';
      case 'passbook': return 'Passbook & Statements';
      case 'sip': return 'SIP & Wealth Calculator';
      case 'cashbacks': return 'Cashbacks & Scratch Rewards';
      case 'loans': return 'Loans, Mortgages & Gold Financing';
      case 'calibration': return 'AI Behavioral Calibration';
      case 'soc': return 'Security Operations Center (SOC)';
      case 'benchmark': return 'Biometric Accuracy & EER Benchmark';
      case 'compliance': return 'Regulatory Compliance & Standards';
      default: return 'Digital Banking';
    }
  };

  return (
    <div className={`min-h-screen flex font-sans ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : theme === 'light' ? 'bg-slate-50 text-slate-900' : 'bg-slate-100/90 text-slate-900'}`}>
      {/* Sidebar Navigation */}
      <aside className={`w-64 shrink-0 ${
        theme === 'light' ? 'bg-white border-r border-slate-200 text-slate-900 shadow-sm' : 'bg-slate-900 border-r border-slate-800 text-slate-100'
      } flex flex-col justify-between fixed lg:static inset-y-0 left-0 z-50 transform ${
        isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      } transition-all duration-200 ease-in-out`}>
        <div className="p-4 space-y-6">
          {/* Logo & Brand Header */}
          <div className={`flex items-center justify-between pb-4 border-b ${theme === 'light' ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className={`font-extrabold text-sm tracking-tight flex items-center gap-1.5 ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                  <span>CyberAuth Bank</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                    v2.5
                  </span>
                </div>
                <div className={`text-[11px] font-mono ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                  Adaptive Biometrics
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Group 1: Digital Banking Pages */}
          <div>
            <div className={`text-[10px] font-mono font-bold uppercase tracking-wider px-3 mb-2 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
              Digital Banking
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS_BANKING.map(item => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                      isActive
                        ? theme === 'light'
                          ? 'bg-cyan-50 text-cyan-700 border border-cyan-200 shadow-sm'
                          : 'bg-gradient-to-r from-cyan-600/20 to-blue-600/20 text-cyan-400 border border-cyan-500/40 shadow-sm'
                        : theme === 'light'
                        ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? (theme === 'light' ? 'text-cyan-600' : 'text-cyan-400') : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium ${
                        isActive
                          ? theme === 'light' ? 'bg-cyan-100 text-cyan-800' : 'bg-cyan-500/20 text-cyan-300'
                          : theme === 'light' ? 'bg-slate-100 text-slate-600' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Group 2: Cyber Defense & SOC Pages */}
          <div>
            <div className={`text-[10px] font-mono font-bold uppercase tracking-wider px-3 mb-2 ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
              Cyber Security & SOC
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS_SECURITY.map(item => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                      isActive
                        ? theme === 'light'
                          ? 'bg-cyan-50 text-cyan-700 border border-cyan-200 shadow-sm'
                          : 'bg-gradient-to-r from-cyan-600/20 to-blue-600/20 text-cyan-400 border border-cyan-500/40 shadow-sm'
                        : theme === 'light'
                        ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? (theme === 'light' ? 'text-cyan-600' : 'text-cyan-400') : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium ${
                        isActive
                          ? theme === 'light' ? 'bg-cyan-100 text-cyan-800' : 'bg-cyan-500/20 text-cyan-300'
                          : theme === 'light' ? 'bg-slate-100 text-slate-600' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Sidebar Bottom: Current Authenticated User Card */}
        {currentUser && (
          <div className={`p-4 border-t ${theme === 'light' ? 'border-slate-200 bg-slate-50/80' : 'border-slate-800 bg-slate-950/60'}`}>
            <div className="flex items-center gap-3 mb-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-500 font-bold text-xs flex items-center justify-center">
                {currentUser.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="overflow-hidden">
                <div className={`text-xs font-bold truncate ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>{currentUser.name}</div>
                <div className={`text-[10px] font-mono truncate ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                  ${Number(currentUser.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleOpenLoginModal()}
                className="py-1.5 rounded-lg text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 border border-amber-500/30 transition flex items-center justify-center gap-1 cursor-pointer"
                title="Switch User via OTP"
              >
                <KeyRound className="w-3 h-3 text-amber-500" />
                <span>Switch</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className={`py-1.5 rounded-lg text-xs font-semibold ${
                  theme === 'light'
                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-700 border border-slate-300'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700'
                } transition flex items-center justify-center gap-1 cursor-pointer`}
                title="Log Out"
              >
                <LogOut className="w-3 h-3 text-slate-400" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <header className={`h-16 shrink-0 border-b backdrop-blur sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between transition-colors duration-200 ${
          theme === 'light' ? 'border-slate-200 bg-white/95 text-slate-900 shadow-sm' : 'border-slate-800 bg-slate-900/90 text-white'
        }`}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className={`lg:hidden p-1.5 rounded-lg transition ${theme === 'light' ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <div className={`text-sm font-extrabold flex items-center gap-2 ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                <span>{getPageTitle(activePage)}</span>
              </div>
              <div className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'} hidden sm:block`}>
                Protected by Continuous Inherence Biometrics & Intent Profiling
              </div>
            </div>
          </div>

          {/* Right Header Controls: Account Switcher, Theme Switcher, WS Pill, Log Out */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick User Dropdown */}
            <div className={`hidden md:flex items-center gap-1.5 text-xs ${theme === 'light' ? 'text-slate-600' : 'text-slate-400'}`}>
              <User className="w-3.5 h-3.5 text-cyan-600" />
              <select
                value={currentUser?.id || ''}
                onChange={(e) => handleSwitchUser(e.target.value)}
                className={`rounded-lg px-2.5 py-1 text-xs focus:outline-none transition cursor-pointer ${
                  theme === 'light'
                    ? 'bg-slate-100 border border-slate-300 text-slate-900 focus:border-cyan-600'
                    : 'bg-slate-950 border border-slate-800 text-white focus:border-cyan-500'
                }`}
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({getUserCadenceTag(u)})
                  </option>
                ))}
              </select>
            </div>

            {/* Reusable 3-Mode Theme Switcher */}
            <ThemeToggle theme={theme} setTheme={setTheme} />

            {/* Live WS Pill */}
            <div className="flex items-center gap-1.5" title={isWsConnected ? 'WebSocket Stream Active' : 'Connecting to Server...'}>
              {isWsConnected ? (
                <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium">
                  <Wifi className="w-3 h-3 text-emerald-600" /> Live
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-mono text-amber-600 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full font-medium">
                  <WifiOff className="w-3 h-3 text-amber-600" /> Syncing
                </span>
              )}
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={handleLogout}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                theme === 'light'
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700'
              }`}
              title="Log Out to Landing Page"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 ${t.canvasBg}`}>
          <div className="max-w-6xl mx-auto">
            {/* Page 1: Accounts Overview */}
            {activePage === 'overview' && currentUser && (
              <OverviewPage
                user={currentUser}
                session={currentSession}
                transactions={transactions}
                onNavigate={handleNavigate}
                onResetBalance={handleResetBalance}
                isResetting={isResetting}
                theme={theme}
              />
            )}

            {/* Page 2: Credit & Debit Cards Management */}
            {activePage === 'cards' && currentUser && (
              <CardsPage
                user={currentUser}
                theme={theme}
              />
            )}

            {/* Page 3: Wire Transfer */}
            {activePage === 'transfer' && currentUser && (
              <TransferPage
                user={currentUser}
                users={users}
                session={currentSession}
                liveTelemetry={liveTelemetry}
                onExecuteTransfer={handleExecuteTransfer}
                onVerifyStepUp={handleVerifyStepUp}
                onSimulateAttack={handleSimulateAttack}
                onResetBalance={handleResetBalance}
                onResetSession={handleResetSession}
                stepUpChallenge={stepUpChallenge}
                onCloseStepUp={() => setStepUpChallenge(null)}
                isLoading={isTransferLoading}
                feedback={transferFeedback}
                theme={theme}
              />
            )}

            {/* Page 4: Passbook & Statements */}
            {activePage === 'passbook' && currentUser && (
              <PassbookPage
                user={currentUser}
                transactions={transactions}
                theme={theme}
              />
            )}

            {/* Page 5: SIP & Wealth Investments */}
            {activePage === 'sip' && currentUser && (
              <SipPage
                user={currentUser}
                investmentsData={investmentsData}
                theme={theme}
              />
            )}

            {/* Page 6: Cashbacks & Rewards */}
            {activePage === 'cashbacks' && currentUser && (
              <CashbacksPage
                user={currentUser}
                cashbackData={cashbackData}
                onBalanceUpdate={(newBal) => {
                  setCurrentUser(prev => ({ ...prev, balance: newBal }));
                  loadBankingData(currentUser.id);
                }}
                theme={theme}
              />
            )}

            {/* Page 7: Loans, Mortgages & Gold Loans */}
            {activePage === 'loans' && currentUser && (
              <LoansPage
                user={currentUser}
                loansData={loansData}
                onBalanceUpdate={(newBal) => {
                  setCurrentUser(prev => ({ ...prev, balance: newBal }));
                }}
                onRefreshLoans={() => loadBankingData(currentUser.id)}
                theme={theme}
              />
            )}

            {/* Page 8: AI Rhythm Trainer */}
            {activePage === 'calibration' && currentUser && (
              <CalibrationPage
                user={currentUser}
                session={currentSession}
                onUserUpdate={(updatedUser) => {
                  setCurrentUser(updatedUser);
                  setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
                }}
                theme={theme}
              />
            )}

            {/* Page 9: SOC Console */}
            {activePage === 'soc' && (
              <SocDashboard
                sessions={sessions}
                auditLogs={auditLogs}
                smsNotifications={smsNotifications}
                selectedSessionId={selectedSocSessionId}
                onSelectSession={setSelectedSocSessionId}
                theme={theme}
              />
            )}

            {/* Page 10: EER Benchmark */}
            {activePage === 'benchmark' && (
              <MetricsView theme={theme} />
            )}

            {/* Page 11: Regulatory Compliance */}
            {activePage === 'compliance' && (
              <ComplianceView theme={theme} />
            )}
          </div>
        </main>
      </div>

      {/* 2FA OTP Authentication & Account Switcher Modal */}
      {isLoginModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${t.card} w-full max-w-lg p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150`}>
            {/* Modal Header */}
            <div className={`flex items-center justify-between pb-4 border-b ${t.divider}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
                  <KeyRound className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${t.heading} flex items-center gap-2`}>
                    Two-Factor Authentication (2FA)
                  </h3>
                  <p className={`text-xs ${t.subtext}`}>
                    Out-of-Band OTP Login & Behavioral Verification
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsLoginModalOpen(false)}
                className={`p-1 rounded-lg transition cursor-pointer ${
                  theme === 'light' ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error & Success Alerts */}
            {loginError && (
              <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-300 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}
            {loginSuccessMsg && (
              <div className="mt-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-300 text-emerald-700 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{loginSuccessMsg}</span>
              </div>
            )}

            {/* Step 1: Select User Account */}
            {loginStep === 'select' && (
              <div className="mt-4 space-y-4">
                <p className={`text-xs ${t.subtext}`}>
                  Select a registered customer account to simulate genuine 2FA Out-of-band login:
                </p>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {users.map((u) => {
                    const isSelected = loginSelectedUserId === u.id;
                    return (
                      <div
                        key={u.id}
                        onClick={() => setLoginSelectedUserId(u.id)}
                        className={`p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-cyan-500/10 border-cyan-500 shadow-sm'
                            : `${t.innerCard} hover:border-slate-400`
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                            isSelected ? 'bg-cyan-500 text-slate-950' : 'bg-slate-200 text-slate-800'
                          }`}>
                            {u.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <div className={`font-semibold text-xs ${t.heading} flex items-center gap-1.5`}>
                              {u.name}
                              <span className={`text-[10px] ${t.subtext} font-normal`}>
                                ({u.accountType || 'Personal'})
                              </span>
                            </div>
                            <div className={`text-[11px] ${t.subtext} font-mono`}>
                              {u.accountNumber} • ${Number(u.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRequestOtp(u.id);
                          }}
                          disabled={isRequestingOtp}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Smartphone className="w-3 h-3" />
                          <span>Send OTP</span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className={`pt-3 border-t ${t.divider} flex justify-end gap-2`}>
                  <button
                    type="button"
                    onClick={() => setIsLoginModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRequestOtp(loginSelectedUserId)}
                    disabled={!loginSelectedUserId || isRequestingOtp}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <span>Request OTP for Selected Account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Enter & Verify OTP */}
            {loginStep === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="mt-4 space-y-4">
                {(() => {
                  const targetUser = users.find(u => u.id === loginSelectedUserId);
                  return (
                    <div className={`p-3 rounded-xl flex items-center justify-between ${t.innerCard}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center font-bold text-xs text-cyan-600">
                          {targetUser?.name?.split(' ').map(n => n[0]).join('') || 'U'}
                        </div>
                        <div>
                          <div className={`text-xs font-semibold ${t.heading}`}>
                            {targetUser?.name || 'Customer'}
                          </div>
                          <div className={`text-[11px] ${t.subtext} font-mono`}>
                            {otpDispatchedInfo?.maskedContact || targetUser?.email || 'Registered Contact'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setLoginStep('select'); setLoginError(''); }}
                        className="text-xs text-cyan-600 hover:underline cursor-pointer font-medium"
                      >
                        Change
                      </button>
                    </div>
                  );
                })()}

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 flex items-start gap-2.5">
                  <Smartphone className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold text-amber-800">
                      OTP Dispatched to Registered Mobile
                    </div>
                    <div className={t.bodyText}>
                      Standard banking demonstration code: <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono font-bold text-amber-900 border border-amber-300">123456</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLoginOtpInput('123456')}
                      className="text-[11px] text-cyan-600 underline hover:text-cyan-700 pt-0.5 inline-block cursor-pointer font-medium"
                    >
                      Click here to autofill test OTP (123456)
                    </button>
                  </div>
                </div>

                <div>
                  <label className={`block text-xs font-medium ${t.subtext} mb-1.5`}>
                    Enter 6-Digit OTP Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    autoFocus
                    value={loginOtpInput}
                    onChange={(e) => setLoginOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className={`w-full ${t.input} rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest focus:outline-none`}
                  />
                </div>

                <div className={`pt-3 border-t ${t.divider} flex justify-between items-center`}>
                  <button
                    type="button"
                    onClick={() => { setLoginStep('select'); setLoginError(''); }}
                    className={`px-3 py-2 rounded-xl text-xs font-medium ${t.subtext} hover:${t.heading} transition cursor-pointer`}
                  >
                    ← Back
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsLoginModalOpen(false)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium ${t.subtext} hover:${t.heading} transition cursor-pointer`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loginOtpInput.length < 6 || isSubmittingOtp}
                      className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-lg shadow-cyan-500/20"
                    >
                      {isSubmittingOtp ? (
                        <span>Verifying...</span>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verify & Log In</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
