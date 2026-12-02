import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Activity, 
  BarChart3, 
  Scale, 
  User, 
  Landmark, 
  Wifi, 
  WifiOff
} from 'lucide-react';
import BankingApp from './components/BankingApp.jsx';
import SocDashboard from './components/SocDashboard.jsx';
import MetricsView from './components/MetricsView.jsx';
import ComplianceView from './components/ComplianceView.jsx';
import { getUsers, loginUser, getSessions, getAuditLogs } from './services/api.js';

function getUserCadenceTag(u) {
  if (!u) return '';
  if (!u.enrolled) return 'Adaptive / Learning';
  if (u.cadenceProfile) {
    if (u.cadenceProfile.includes('Rapid Fluent')) return 'Rapid Fluent Typist';
    if (u.cadenceProfile.includes('Deliberate')) return 'Deliberate Typist';
    if (u.cadenceProfile.includes('Balanced')) return 'Balanced Typist';
    const tag = u.cadenceProfile.split('•')[0].replace('Learned Profile:', '').trim();
    if (tag) return tag;
  }
  return 'Calibrated';
}

export default function App() {
  const [activeTab, setActiveTab] = useState('banking'); // 'banking' | 'soc' | 'benchmark' | 'compliance'
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [selectedSocSessionId, setSelectedSocSessionId] = useState(null);
  const [isWsConnected, setIsWsConnected] = useState(false);

  // Load Initial Users & Start Session
  useEffect(() => {
    async function init() {
      try {
        const userList = await getUsers();
        setUsers(userList || []);
        if (userList && userList.length > 0) {
          const initialUser = userList[0]; // Alice
          setCurrentUser(initialUser);
          const authRes = await loginUser(initialUser.id);
          if (authRes?.session) {
            setCurrentSession(authRes.session);
            setSelectedSocSessionId(authRes.session.sessionId);
          }
        }
        const sList = await getSessions();
        setSessions(sList || []);
        const aLogs = await getAuditLogs();
        setAuditLogs(aLogs || []);
      } catch (err) {
        console.error('Initialization error:', err);
      }
    }
    init();
  }, []);

  // WebSocket Live Updates Connection
  useEffect(() => {
    let ws = null;
    let reconnectTimeout = null;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/risk-feed`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        setIsWsConnected(true);
      };

      ws.onclose = () => {
        setIsWsConnected(false);
        reconnectTimeout = setTimeout(connect, 3000);
      };

      ws.onerror = (err) => {
        console.warn('WebSocket connection issue:', err);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'INIT_STATE') {
            setSessions((data.sessions || []).filter(Boolean));
            setAuditLogs(data.auditLogs || []);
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

              setCurrentSession((prev) => {
                if (prev && prev.sessionId === data.sessionId) {
                  return data.session;
                }
                return prev;
              });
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

  const handleSwitchUser = async (userId) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    setCurrentUser(user);
    const authRes = await loginUser(user.id);
    if (authRes?.session) {
      setCurrentSession(authRes.session);
      setSelectedSocSessionId(authRes.session.sessionId);
    }
  };

  const refreshSessions = async () => {
    const sList = await getSessions();
    setSessions((sList || []).filter(Boolean));
    const aLogs = await getAuditLogs();
    setAuditLogs(aLogs || []);
    if (currentSession) {
      const updated = (sList || []).find(s => s.sessionId === currentSession.sessionId);
      if (updated) setCurrentSession(updated);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & System Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-2">
                CyberAuth AI
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 hidden sm:inline-block">
                  v2.4 Live
                </span>
              </div>
              <div className="text-[11px] text-slate-400 hidden sm:block">
                AI Behavioral Authentication for Digital Banking
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setActiveTab('banking')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                activeTab === 'banking'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>NeoBank App</span>
            </button>

            <button
              onClick={() => setActiveTab('soc')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                activeTab === 'soc'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>SOC Console</span>
            </button>

            <button
              onClick={() => setActiveTab('benchmark')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                activeTab === 'benchmark'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>EER Benchmark</span>
            </button>

            <button
              onClick={() => setActiveTab('compliance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                activeTab === 'compliance'
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Compliance</span>
            </button>
          </nav>

          {/* User Account Switcher & WebSocket Indicator */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-400">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <select
                value={currentUser?.id || ''}
                onChange={(e) => handleSwitchUser(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-500 cursor-pointer"
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({getUserCadenceTag(u)})
                  </option>
                ))}
              </select>
            </div>

            {/* Live WS Pill */}
            <div className="flex items-center gap-1.5" title={isWsConnected ? 'WebSocket Stream Active' : 'Connecting to Server...'}>
              {isWsConnected ? (
                <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-2 py-0.5 rounded-full">
                  <Wifi className="w-3 h-3 text-emerald-400" /> Live
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-mono text-amber-400 bg-amber-950/60 border border-amber-800/80 px-2 py-0.5 rounded-full">
                  <WifiOff className="w-3 h-3 text-amber-400" /> Syncing
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'banking' && currentUser && currentSession && (
          <BankingApp
            user={currentUser}
            session={currentSession}
            onSessionUpdate={refreshSessions}
          />
        )}

        {activeTab === 'soc' && (
          <SocDashboard
            sessions={sessions}
            auditLogs={auditLogs}
            selectedSessionId={selectedSocSessionId}
            onSelectSession={setSelectedSocSessionId}
          />
        )}

        {activeTab === 'benchmark' && (
          <MetricsView />
        )}

        {activeTab === 'compliance' && (
          <ComplianceView />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 text-slate-500 text-xs py-4 px-8 text-center font-mono">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 max-w-7xl mx-auto">
          <span>CyberAuth AI — Dual Hybrid Node.js & Python Architecture (Pure JavaScript Edition)</span>
          <span className="text-slate-400">
            Compliant with RBI Directions 2025 & EU AI Act (Dec 2027)
          </span>
        </div>
      </footer>
    </div>
  );
}
