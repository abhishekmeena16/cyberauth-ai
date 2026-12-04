import React from 'react';
import { 
  Activity, 
  ShieldAlert, 
  ShieldCheck, 
  ShieldX, 
  Fingerprint, 
  MousePointer, 
  Cpu, 
  AlertOctagon, 
  Terminal,
  FileText,
  Smartphone,
  Keyboard,
  KeyRound
} from 'lucide-react';
import { getThemeClasses } from '../utils/themeStyles.js';

export default function SocDashboard({ 
  sessions = [], 
  auditLogs = [], 
  smsNotifications = [],
  selectedSessionId, 
  onSelectSession,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);
  const safeSessions = (sessions || []).filter(Boolean);
  const selectedSession = safeSessions.find(s => s.sessionId === selectedSessionId) || safeSessions[0] || null;

  return (
    <div className="space-y-6">
      {/* Top SOC Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className={`${t.card} p-4`}>
          <div className={`flex items-center justify-between ${t.subtext} text-xs font-mono mb-1`}>
            <span>ACTIVE SESSIONS</span>
            <Activity className="w-4 h-4 text-cyan-600" />
          </div>
          <div className={`text-2xl font-bold font-mono ${t.heading}`}>{safeSessions.length}</div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">Continuous telemetry active</div>
        </div>

        <div className={`${t.card} p-4`}>
          <div className={`flex items-center justify-between ${t.subtext} text-xs font-mono mb-1`}>
            <span>NORMAL SESSIONS</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-600">
            {safeSessions.filter(s => s.tier === 'low').length}
          </div>
          <div className={`text-[11px] ${t.subtext} mt-1`}>Frictionless pass-through</div>
        </div>

        <div className={`${t.card} p-4`}>
          <div className={`flex items-center justify-between ${t.subtext} text-xs font-mono mb-1`}>
            <span>STEP-UP CHALLENGES</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-600">
            {safeSessions.filter(s => s.tier === 'medium').length}
          </div>
          <div className={`text-[11px] ${t.subtext} mt-1`}>OOB 2FA challenged</div>
        </div>

        <div className={`${t.card} p-4`}>
          <div className={`flex items-center justify-between ${t.subtext} text-xs font-mono mb-1`}>
            <span>SUSPENDED / BLOCKED</span>
            <ShieldX className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-600">
            {safeSessions.filter(s => s.tier === 'high').length}
          </div>
          <div className={`text-[11px] ${t.subtext} mt-1`}>Adversarial cadence stopped</div>
        </div>
      </div>

      {/* Main Grid: Active Sessions Feed & Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Session List */}
        <div className={`${t.card} p-5`}>
          <div className={`flex items-center justify-between mb-4 border-b ${t.divider} pb-3`}>
            <h3 className={`text-sm font-bold ${t.heading} flex items-center gap-2`}>
              <Activity className="w-4 h-4 text-cyan-600" /> Monitored Session Bus
            </h3>
            <span className={`text-[10px] px-2 py-0.5 rounded font-mono font-medium ${t.badgeCyan}`}>
              Live Stream
            </span>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {safeSessions.length === 0 ? (
              <div className={`text-xs ${t.subtext} p-4 text-center`}>No active sessions</div>
            ) : (
              safeSessions.map((sess) => {
                const isSelected = selectedSession?.sessionId === sess.sessionId;
                const riskPct = ((sess.riskScore || 0) * 100).toFixed(1);
                return (
                  <div
                    key={sess.sessionId}
                    onClick={() => onSelectSession(sess.sessionId)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/10 shadow-md shadow-cyan-500/10'
                        : sess.tier === 'high'
                        ? 'border-rose-300 bg-rose-500/10 hover:border-rose-500'
                        : sess.tier === 'medium'
                        ? 'border-amber-300 bg-amber-500/10 hover:border-amber-500'
                        : `${t.innerCard} hover:border-slate-400`
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className={`font-semibold text-xs ${t.heading} flex items-center gap-1.5`}>
                          {sess.userName || 'Anonymous'}
                        </div>
                        <div className={`font-mono text-[10px] ${t.subtext}`}>
                          {sess.sessionId}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase border ${
                          sess.tier === 'high' ? 'bg-rose-500/10 text-rose-600 border-rose-300' :
                          sess.tier === 'medium' ? 'bg-amber-500/10 text-amber-600 border-amber-300' :
                          'bg-emerald-500/10 text-emerald-600 border-emerald-300'
                        }`}
                      >
                        {sess.tier || 'low'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className={t.subtext}>Risk Score:</span>
                      <span className={`font-bold ${
                        sess.tier === 'high' ? 'text-rose-600' :
                        sess.tier === 'medium' ? 'text-amber-600' :
                        'text-emerald-600'
                      }`}>
                        {riskPct}%
                      </span>
                    </div>

                    <div className={`mt-2 w-full rounded-full h-1 overflow-hidden ${t.isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                      <div
                        className={`h-1 ${
                          sess.tier === 'high' ? 'bg-rose-500' :
                          sess.tier === 'medium' ? 'bg-amber-500' :
                          'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(5, Number(riskPct)))}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 2 Columns: Deep Session Diagnostics & Explainability */}
        <div className="lg:col-span-2 space-y-6">
          {selectedSession ? (
            <div className={`${t.card} p-6`}>
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b ${t.divider} gap-2`}>
                <div>
                  <div className="text-xs font-mono text-cyan-600 uppercase tracking-wider font-semibold">
                    Session Telemetry Analysis
                  </div>
                  <h3 className={`text-lg font-bold ${t.heading} flex items-center gap-2`}>
                    {selectedSession.userName} ({selectedSession.userId})
                  </h3>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className={t.subtext}>Enforcement Gate:</span>
                  <span className={`px-2.5 py-1 rounded font-bold uppercase border ${
                    selectedSession.action === 'block' ? 'bg-rose-500/10 text-rose-600 border-rose-300' :
                    selectedSession.action === 'step_up' ? 'bg-amber-500/10 text-amber-600 border-amber-300' :
                    'bg-emerald-500/10 text-emerald-600 border-emerald-300'
                  }`}>
                    {selectedSession.action?.toUpperCase() || 'ALLOW'}
                  </span>
                </div>
              </div>

              {/* Modality Gauges (Multi-Modal Vector Telemetry) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 my-5">
                <div className={`p-3 rounded-xl ${t.innerCard}`}>
                  <div className={`flex items-center gap-1.5 text-[11px] ${t.subtext} mb-1`}>
                    <Fingerprint className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Keystroke Rhythm</span>
                  </div>
                  <div className={`text-lg font-bold font-mono ${t.heading}`}>
                    {(((selectedSession.modalityScores?.keystroke || 0.10)) * 100).toFixed(1)}%
                  </div>
                  <div className={`text-[10px] ${t.subtext} mt-0.5`}>Press/Up/Down</div>
                </div>

                <div className={`p-3 rounded-xl ${t.innerCard}`}>
                  <div className={`flex items-center gap-1.5 text-[11px] ${t.subtext} mb-1`}>
                    <Keyboard className="w-3.5 h-3.5 text-blue-500" />
                    <span>Key Distance/Time</span>
                  </div>
                  <div className={`text-lg font-bold font-mono ${t.heading}`}>
                    {(((selectedSession.modalityScores?.spatialKeyboard || 0.10)) * 100).toFixed(1)}%
                  </div>
                  <div className={`text-[10px] ${t.subtext} mt-0.5`}>QWERTY Geometry</div>
                </div>

                <div className={`p-3 rounded-xl ${t.innerCard}`}>
                  <div className={`flex items-center gap-1.5 text-[11px] ${t.subtext} mb-1`}>
                    <MousePointer className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Mouse Kinematics</span>
                  </div>
                  <div className={`text-lg font-bold font-mono ${t.heading}`}>
                    {(((selectedSession.modalityScores?.mouse || 0.12)) * 100).toFixed(1)}%
                  </div>
                  <div className={`text-[10px] ${t.subtext} mt-0.5`}>Velocity &amp; Curvature</div>
                </div>

                <div className={`p-3 rounded-xl ${t.innerCard}`}>
                  <div className={`flex items-center gap-1.5 text-[11px] ${t.subtext} mb-1`}>
                    <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                    <span>PIN Behavior</span>
                  </div>
                  <div className={`text-lg font-bold font-mono ${t.heading}`}>
                    {(((selectedSession.modalityScores?.pinBehavior || 0.08)) * 100).toFixed(1)}%
                  </div>
                  <div className={`text-[10px] ${t.subtext} mt-0.5`}>Digit Inter-Key Gap</div>
                </div>

                <div className={`p-3 rounded-xl ${t.innerCard}`}>
                  <div className={`flex items-center gap-1.5 text-[11px] ${t.subtext} mb-1`}>
                    <Cpu className="w-3.5 h-3.5 text-purple-600" />
                    <span>Bot / Spoof Risk</span>
                  </div>
                  <div className={`text-lg font-bold font-mono ${t.heading}`}>
                    {(((selectedSession.modalityScores?.botRisk || 0.05)) * 100).toFixed(1)}%
                  </div>
                  <div className={`text-[10px] ${t.subtext} mt-0.5`}>Anti-Automation</div>
                </div>
              </div>

              {/* Explainable AI / SHAP Factors */}
              <div className="mb-6">
                <h4 className={`text-xs font-semibold uppercase tracking-wider ${t.heading} mb-3 flex items-center gap-1.5`}>
                  <Terminal className="w-3.5 h-3.5 text-cyan-600" />
                  SHAP Explainability Factors & Anomaly Contributions
                </h4>

                <div className="space-y-2">
                  {(selectedSession.shapFactors && selectedSession.shapFactors.length > 0 ? selectedSession.shapFactors : [
                    { feature: 'Dwell Time', desc: 'Natural typing dwell cadence matches enrolled baseline', contribution: -0.15 },
                    { feature: 'Flight Time', desc: 'Digraph transition rhythm within genuine distribution', contribution: -0.12 },
                    { feature: 'Human Jitter', desc: 'Organic timing micro-variations observed (>5ms)', contribution: -0.08 }
                  ]).map((factor, idx) => (
                    <div key={idx} className={`p-3 rounded-xl flex items-start justify-between gap-4 ${t.innerCard}`}>
                      <div>
                        <div className={`text-xs font-bold ${t.heading} flex items-center gap-2`}>
                          <span>{factor.feature}</span>
                          {factor.zScore && (
                            <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${t.pill}`}>
                              Z = {factor.zScore}
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] ${t.subtext} mt-0.5`}>{factor.desc}</div>
                      </div>
                      <div className={`font-mono text-xs font-bold shrink-0 ${
                        factor.contribution > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}>
                        {factor.contribution > 0 ? `+${factor.contribution}` : factor.contribution}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Triggered Reason Codes */}
              {selectedSession.reasonCodes && selectedSession.reasonCodes.length > 0 && (
                <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-500/10 flex items-center gap-3">
                  <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0" />
                  <div className="text-xs font-mono">
                    <span className="text-slate-500">Trigger Codes: </span>
                    <span className="text-amber-800 font-semibold">{selectedSession.reasonCodes.join(' • ')}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className={`${t.card} p-12 text-center ${t.subtext}`}>
              Select an active session to inspect behavioral telemetry.
            </div>
          )}

          {/* Owner Text Message (SMS) Security Alerts Feed */}
          <div className={`${t.card} p-6`}>
            <h3 className={`text-sm font-bold ${t.heading} flex items-center gap-2 mb-4`}>
              <Smartphone className="w-4 h-4 text-rose-500" /> Owner SMS Security Alerts (Stage 3 High-Risk Blocks)
            </h3>
            {(!smsNotifications || smsNotifications.length === 0) ? (
              <div className={`text-xs ${t.subtext} p-4 rounded-xl ${t.innerCard} text-center`}>
                No high-risk SMS alerts dispatched yet. High-risk blocked transfers automatically notify the account owner via SMS.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto font-mono text-xs">
                {Array.from(new Map(smsNotifications.filter(Boolean).map(s => [s.id, s])).values()).slice(0, 8).map((sms) => (
                  <div key={sms.id} className={`p-3 rounded-lg border border-rose-500/30 bg-rose-500/5 space-y-1`}>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-rose-500">TO: {sms.maskedPhone} ({sms.deliveryStatus})</span>
                      <span className={t.subtext}>{new Date(sms.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className={`text-[11px] ${t.bodyText}`}>{sms.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Trail Log */}
          <div className={`${t.card} p-6`}>
            <h3 className={`text-sm font-bold ${t.heading} flex items-center gap-2 mb-4`}>
              <FileText className="w-4 h-4 text-cyan-600" /> Immutable Audit Trail (RBI & GDPR Compliance)
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto font-mono text-xs">
              {(auditLogs || []).slice(0, 10).map((log) => (
                <div key={log.id} className={`p-2.5 rounded-lg flex items-center justify-between ${t.innerCard}`}>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] ${t.subtext}`}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      log.type.includes('BLOCKED') || log.type.includes('LOCKED') ? 'bg-rose-500/10 text-rose-600 border border-rose-300' :
                      log.type.includes('STEP_UP') ? 'bg-amber-500/10 text-amber-600 border border-amber-300' :
                      log.type.includes('TRANSFER') ? 'bg-cyan-500/10 text-cyan-600 border border-cyan-300' :
                      `${t.pill}`
                    }`}>
                      {log.type}
                    </span>
                    <span className={`text-[11px] truncate max-w-sm ${t.bodyText}`}>{log.details}</span>
                  </div>
                  {log.riskScore !== null && (
                    <span className={`text-[10px] ${t.subtext}`}>
                      Risk: {((log.riskScore || 0) * 100).toFixed(1)}%
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
