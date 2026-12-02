import React, { useState, useEffect } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid, 
  AreaChart, 
  Area 
} from 'recharts';
import { Award, Target, Activity, Sliders, CheckCircle, Info } from 'lucide-react';
import { getBenchmarkMetrics } from '../services/api.js';

export default function MetricsView() {
  const [benchmark, setBenchmark] = useState(null);
  const [cutoffThreshold, setCutoffThreshold] = useState(0.52);

  useEffect(() => {
    getBenchmarkMetrics().then(setBenchmark).catch(console.error);
  }, []);

  if (!benchmark) {
    return (
      <div className="p-12 text-center text-slate-500 font-mono">
        Loading CMU benchmark evaluation models...
      </div>
    );
  }

  // Find nearest curve point to selected slider threshold
  const activePoint = benchmark.curve?.reduce((prev, curr) => 
    Math.abs(curr.threshold - cutoffThreshold) < Math.abs(prev.threshold - cutoffThreshold) ? curr : prev
  , benchmark.curve[0]) || { far: 5.4, frr: 5.4 };

  return (
    <div className="space-y-6">
      {/* Top Benchmark KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-mono text-cyan-400 mb-1">
            <span>EQUAL ERROR RATE (EER)</span>
            <Award className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-white">{benchmark.eer}%</div>
          <div className="text-[11px] text-slate-400 mt-1">FAR = FRR cross-over point</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-mono text-emerald-400 mb-1">
            <span>AREA UNDER ROC (AUC)</span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-emerald-400">{benchmark.auc}</div>
          <div className="text-[11px] text-slate-400 mt-1">High discrimination power</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-mono text-amber-400 mb-1">
            <span>OPTIMAL THRESHOLD</span>
            <Sliders className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-white">{benchmark.optimalThreshold}</div>
          <div className="text-[11px] text-slate-400 mt-1">Balanced FAR/FRR trade-off</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs font-mono text-purple-400 mb-1">
            <span>BENCHMARK DATASET</span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-sm font-bold text-white mt-1">Killourhy & Maxion</div>
          <div className="text-[11px] text-slate-400 mt-0.5">CMU Dynamics (N={benchmark.sampleSize})</div>
        </div>
      </div>

      {/* Threshold Tuner Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" /> Dynamic Operating Point Sensitivity Tuner
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulate adjusting the bank's risk tolerance threshold to see real-time FAR vs. FRR impact:
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-mono">Cutoff:</span>
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.02"
                value={cutoffThreshold}
                onChange={(e) => setCutoffThreshold(parseFloat(e.target.value))}
                className="w-36 accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono text-xs font-bold text-cyan-400 w-10 text-right">
                {cutoffThreshold.toFixed(2)}
              </span>
            </div>
            <div className="flex gap-2">
              <span className="px-2.5 py-1 bg-red-950/60 border border-red-800 text-red-300 rounded text-xs font-mono">
                FAR: {activePoint.far}%
              </span>
              <span className="px-2.5 py-1 bg-amber-950/60 border border-amber-800 text-amber-300 rounded text-xs font-mono">
                FRR: {activePoint.frr}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts: ROC Curve & FAR/FRR Curves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ROC Curve */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Receiver Operating Characteristic (ROC)</h3>
              <p className="text-xs text-slate-400">True Acceptance Rate vs. False Acceptance Rate</p>
            </div>
            <span className="text-xs font-mono text-cyan-400">AUC = {benchmark.auc}</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={benchmark.curve} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="rocGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="far" stroke="#64748b" fontSize={11} unit="%" label={{ value: 'FAR (Impostors Accepted)', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }} />
                <YAxis dataKey="tpr" stroke="#64748b" fontSize={11} unit="%" label={{ value: 'True Acceptance', angle: -90, position: 'insideLeft', offset: 25, fill: '#64748b', fontSize: 10 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }}
                  formatter={(val, name) => [`${val}%`, name === 'tpr' ? 'True Acceptance Rate' : 'FAR']}
                />
                <Area type="monotone" dataKey="tpr" stroke="#06b6d4" strokeWidth={2.5} fillOpacity={1} fill="url(#rocGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* FAR & FRR Curves */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">Error Rate Trade-off (FAR vs. FRR)</h3>
              <p className="text-xs text-slate-400">Equal Error Rate (EER) identified at crossing point</p>
            </div>
            <span className="text-xs font-mono text-emerald-400">EER = {benchmark.eer}%</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={benchmark.curve} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="threshold" stroke="#64748b" fontSize={11} label={{ value: 'Decision Threshold', position: 'insideBottom', offset: -5, fill: '#64748b', fontSize: 10 }} />
                <YAxis stroke="#64748b" fontSize={11} unit="%" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px', fontFamily: 'monospace' }}
                  formatter={(val, name) => [`${val}%`, name === 'far' ? 'FAR (False Accept)' : 'FRR (False Reject)']}
                />
                <Line type="monotone" dataKey="far" stroke="#f43f5e" strokeWidth={2} dot={false} name="FAR" />
                <Line type="monotone" dataKey="frr" stroke="#fbbf24" strokeWidth={2} dot={false} name="FRR" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-start gap-3">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-200">Biometric Literature Context: </span>
          Published keystroke-dynamics research (Killourhy & Maxion 2009 benchmark; TypeNet 2021) establishes genuine Equal Error Rates in the 2%–8% bracket for free-text dynamics. CyberAuth AI incorporates mouse velocity and Fitts's law trajectories to achieve lower operational EER during multi-modal fusion.
        </div>
      </div>
    </div>
  );
}
