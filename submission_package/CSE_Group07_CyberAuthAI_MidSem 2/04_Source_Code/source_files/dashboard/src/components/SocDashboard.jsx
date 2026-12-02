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
  FileText
} from 'lucide-react';

export default function SocDashboard({ sessions = [], auditLogs = [], selectedSessionId, onSelectSession }) {
  const safeSessions = (sessions || []).filter(Boolean);
  const selectedSession = safeSessions.find(s => s.sessionId === selectedSessionId) || safeSessions[0] || null;

  return (
    <div className="space-y-6">
      {/* Top SOC Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-1">
            <span>ACTIVE SESSIONS</span>
            <Activity className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">{safeSessions.length}</div>
          <div className="text-[11px] text-emerald-400 mt-1">Continuous telemetry active</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-1">
            <span>NORMAL SESSIONS</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {safeSessions.filter(s => s.tier === 'low').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Frictionless pass-through</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-1">
            <span>STEP-UP CHALLENGES</span>
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">
            {safeSessions.filter(s => s.tier === 'medium').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">OOB 2FA challenged</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs font-mono mb-1">
            <span>SUSPENDED / BLOCKED</span>
            <ShieldX className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-red-400">
            {safeSessions.filter(s => s.tier === 'high').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Adversarial cadence stopped</div>
        </div>
      </div>

      {/* Main Grid: Active Sessions Feed & Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Session List */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" /> Monitored Session Bus
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-cyan-950 text-cyan-400 border border-cyan-800">
              Live Stream
            </span>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {safeSessions.length === 0 ? (
              <div className="text-xs text-slate-500 p-4 text-center">No active sessions</div>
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
                        ? 'border-cyan-500 bg-cyan-950/20 shadow-md shadow-cyan-500/10'
                        : sess.tier === 'high'
                        ? 'border-red-900/60 bg-red-950/20 hover:border-red-700'
                        : sess.tier === 'medium'
                        ? 'border-amber-900/60 bg-amber-950/20 hover:border-amber-700'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-semibold text-xs text-white flex items-center gap-1.5">
                          {sess.userName || 'Anonymous'}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {sess.sessionId}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded font-mono font-bold uppercase border ${
                          sess.tier === 'high' ? 'bg-red-950 text-red-400 border-red-800' :
                          sess.tier === 'medium' ? 'bg-amber-950 text-amber-400 border-amber-800' :
                          'bg-emerald-950 text-emerald-400 border-emerald-800'
                        }`}
                      >
                        {sess.tier || 'low'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">Risk Score:</span>
                      <span className={`font-bold ${
                        sess.tier === 'high' ? 'text-red-400' :
                        sess.tier === 'medium' ? 'text-amber-400' :
                        'text-emerald-400'
                      }`}>
                        {riskPct}%
                      </span>
                    </div>

                    <div className="mt-2 w-full bg-slate-800 rounded-full h-1 overflow-hidden">
                      <div
                        className={`h-1 ${
                          sess.tier === 'high' ? 'bg-red-500' :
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
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
                <div>
                  <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider">
                    Session Telemetry Analysis
                  </div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {selectedSession.userName} ({selectedSession.userId})
                  </h3>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-slate-400">Enforcement Gate:</span>
                  <span className={`px-2.5 py-1 rounded font-bold uppercase ${
                    selectedSession.action === 'block' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                    selectedSession.action === 'step_up' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                    'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {selectedSession.action?.toUpperCase() || 'ALLOW'}
                  </span>
                </div>
              </div>

              {/* Modality Gauges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-5">
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                    <Fingerprint className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Keystroke Anomaly</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white">
                    {(((selectedSession.modalityScores?.keystroke || 0.10)) * 100).toFixed(1)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Dwell & Flight vs Profile</div>
                </div>

                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                    <MousePointer className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Mouse Trajectory Drift</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white">
                    {(((selectedSession.modalityScores?.mouse || 0.12)) * 100).toFixed(1)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Velocity & Curvature</div>
                </div>

                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                    <Cpu className="w-3.5 h-3.5 text-purple-400" />
                    <span>Bot / Replay Risk</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white">
                    {(((selectedSession.modalityScores?.botRisk || 0.05)) * 100).toFixed(1)}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1">Naturalness Micro-Jitter</div>
                </div>
              </div>

              {/* Explainable AI / SHAP Factors */}
              <div className="mb-6">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  SHAP Explainability Factors & Anomaly Contributions
                </h4>

                <div className="space-y-2">
                  {(selectedSession.shapFactors && selectedSession.shapFactors.length > 0 ? selectedSession.shapFactors : [
                    { feature: 'Dwell Time', desc: 'Natural typing dwell cadence matches enrolled baseline', contribution: -0.15 },
                    { feature: 'Flight Time', desc: 'Digraph transition rhythm within genuine distribution', contribution: -0.12 },
                    { feature: 'Human Jitter', desc: 'Organic timing micro-variations observed (>5ms)', contribution: -0.08 }
                  ]).map((factor, idx) => (
                    <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          <span>{factor.feature}</span>
                          {factor.zScore && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-800 text-slate-400 rounded">
                              Z = {factor.zScore}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{factor.desc}</div>
                      </div>
                      <div className={`font-mono text-xs font-bold shrink-0 ${
                        factor.contribution > 0 ? 'text-red-400' : 'text-emerald-400'
                      }`}>
                        {factor.contribution > 0 ? `+${factor.contribution}` : factor.contribution}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Triggered Reason Codes */}
              {selectedSession.reasonCodes && selectedSession.reasonCodes.length > 0 && (
                <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center gap-3">
                  <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="text-xs font-mono">
                    <span className="text-slate-400">Trigger Codes: </span>
                    <span className="text-amber-300 font-semibold">{selectedSession.reasonCodes.join(' • ')}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-500">
              Select an active session to inspect behavioral telemetry.
            </div>
          )}

          {/* Audit Trail Log */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <FileText className="w-4 h-4 text-cyan-400" /> Immutable Audit Trail (RBI & GDPR Compliance)
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto font-mono text-xs">
              {(auditLogs || []).slice(0, 10).map((log) => (
                <div key={log.id} className="p-2.5 bg-slate-950 rounded-lg border border-slate-800/80 flex items-center justify-between text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      log.type.includes('BLOCKED') || log.type.includes('LOCKED') ? 'bg-red-950 text-red-400' :
                      log.type.includes('STEP_UP') ? 'bg-amber-950 text-amber-400' :
                      log.type.includes('TRANSFER') ? 'bg-cyan-950 text-cyan-400' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {log.type}
                    </span>
                    <span className="text-slate-300 text-[11px] truncate max-w-sm">{log.details}</span>
                  </div>
                  {log.riskScore !== null && (
                    <span className="text-[10px] text-slate-400">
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
