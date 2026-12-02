import React, { useState, useRef } from 'react';
import { 
  Brain, 
  Sparkles, 
  ShieldCheck, 
  RotateCcw, 
  CheckCircle2, 
  RefreshCw, 
  AlertTriangle,
  Fingerprint,
  Activity,
  Cpu
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { enrollUser } from '../../services/api.js';

export default function CalibrationPage({
  user,
  session,
  onUserUpdate,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  const TARGET_PHRASE = "Continuous behavioral biometrics protects financial accounts from takeover.";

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
  const [feedback, setFeedback] = useState(null);

  const keydownTimesRef = useRef(new Map());
  const lastKeyUpRef = useRef(null);

  const handleKeyDown = (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    if (e.repeat) return;
    const now = performance.now();
    let flightTime = null;
    if (lastKeyUpRef.current !== null) {
      const rawFlight = now - lastKeyUpRef.current;
      if (rawFlight > 0 && rawFlight < 700) {
        flightTime = rawFlight;
      }
    }
    if (!keydownTimesRef.current.has(e.code)) {
      keydownTimesRef.current.set(e.code, { downTime: now, flightTime });
    }
  };

  const handleKeyUp = (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    const now = performance.now();
    const keyData = keydownTimesRef.current.get(e.code);
    lastKeyUpRef.current = now;
    if (keyData) {
      const downTime = typeof keyData === 'object' ? keyData.downTime : keyData;
      const flight = typeof keyData === 'object' ? keyData.flightTime : null;
      const dwell = Math.round(now - downTime);
      keydownTimesRef.current.delete(e.code);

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

  const handleReset = () => {
    setTrainingInput('');
    setTrainingMetrics({
      dwells: [],
      flights: [],
      avgDwell: 0,
      avgFlight: 0,
      sampleCount: 0
    });
    setEnrollmentSuccess(null);
    setFeedback(null);
    keydownTimesRef.current.clear();
    lastKeyUpRef.current = null;
  };

  const handleEnroll = async () => {
    if (trainingMetrics.sampleCount < 6) {
      setFeedback({
        type: 'warning',
        message: 'Please type at least 6 to 10 characters so the AI can measure your keystroke cadence and variance.'
      });
      return;
    }

    setIsEnrolling(true);
    setFeedback(null);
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
        message: `AI Model calibrated to ${user.name}'s rhythm (Mean Dwell: ${dMean}ms, Flight: ${fMean}ms). Legitimate typing will now be granted frictionless authorization, while foreign or bot cadences will trigger step-up challenge or block.`
      });

      setTrainingInput('');
      keydownTimesRef.current.clear();
      lastKeyUpRef.current = null;

      if (onUserUpdate && res?.user) {
        onUserUpdate(res.user);
      }
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: err.message || 'Failed to calibrate behavioral baseline.'
      });
    } finally {
      setIsEnrolling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-2xl font-extrabold tracking-tight ${t.heading} flex items-center gap-2`}>
            <span>AI Behavioral Calibration Studio</span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-medium ${
              user.enrolled
                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
            }`}>
              {user.enrolled ? 'Profile Calibrated' : 'Learning Phase'}
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Type naturally below to allow the system to learn your individual rhythm, motor chunking, and cognitive pauses.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${t.card} hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer`}
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
          <span>Reset Studio</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 transition-all ${
          feedback.type === 'success' ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200' :
          feedback.type === 'warning' ? 'bg-amber-950/60 border-amber-800 text-amber-200' :
          'bg-red-950/60 border-red-800 text-red-200'
        }`}>
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          )}
          <div className="text-xs font-medium">{feedback.message}</div>
        </div>
      )}

      {/* Current User Learned Profile Status Card */}
      <div className={`${t.card} p-5 border-l-4 border-l-cyan-600`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className={`text-xs font-mono uppercase tracking-wider ${t.subtext}`}>Current Active Cadence</div>
              <div className={`text-sm font-bold ${t.heading}`}>
                {user.cadenceProfile || 'Adaptive Profiling Active (Observing & Learning User Cadence)'}
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-400">
            Account: {user.name} ({user.accountNumber})
          </div>
        </div>
      </div>

      {/* Interactive Calibration Studio Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Typing Input Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className={`${t.card} p-6`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-4">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-cyan-600" />
                <h2 className={`text-base font-bold ${t.heading}`}>Interactive Keystroke Recorder</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Continuous Timing Sensor</span>
            </div>

            {/* Target Training Phrase Prompt */}
            <div className={`p-3.5 rounded-xl mb-4 ${t.innerCard}`}>
              <span className="text-[10px] font-mono text-slate-400 block mb-1">SAMPLE TARGET PHRASE:</span>
              <p className={`text-xs font-medium font-sans italic ${t.bodyText}`}>
                "{TARGET_PHRASE}"
              </p>
            </div>

            {/* Recording Textarea */}
            <div>
              <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                Type the phrase or any sentence in your natural rhythm:
              </label>
              <textarea
                rows={3}
                value={trainingInput}
                onChange={(e) => setTrainingInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                placeholder="Start typing naturally here to record key dwell and flight times..."
                className={`w-full p-4 rounded-xl text-sm font-sans ${t.input} transition`}
              />
            </div>

            {/* Live Keypress Chips */}
            {trainingMetrics.dwells.length > 0 && (
              <div className="mt-4">
                <span className="text-[10px] font-mono text-slate-400 block mb-1.5">
                  RECENT MEASURED DWELL TIMES (LAST 10 KEYS):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {trainingMetrics.dwells.slice(-10).map((d, idx) => (
                    <span 
                      key={idx}
                      className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold ${t.badgeCyan}`}
                    >
                      {d}ms
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Complete Calibration Action */}
            <div className="pt-5 border-t border-slate-150 mt-5">
              <button
                type="button"
                onClick={handleEnroll}
                disabled={isEnrolling || trainingMetrics.sampleCount < 6}
                className="w-full py-3 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-600/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isEnrolling ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Fitting Isolation Forest & Gaussian Ensembles...
                  </span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Fit AI Model to My Typing Rhythm ({trainingMetrics.sampleCount} keys collected)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Biometric Metrics Terminal */}
        <div className="lg:col-span-5 space-y-6">
          <div className={`${t.cyberCard} p-6 relative overflow-hidden`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold font-mono tracking-wider text-slate-200 uppercase">
                  Telemetry Statistics
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800">
                AI Engine
              </span>
            </div>

            <div className="space-y-4 font-mono">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">KEYSTROKE SAMPLES</span>
                  <span className="text-lg font-bold text-white">{trainingMetrics.sampleCount}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded font-sans font-bold ${
                  trainingMetrics.sampleCount >= 6 ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'
                }`}>
                  {trainingMetrics.sampleCount >= 6 ? 'Ready to Fit' : 'Need >= 6'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">MEAN KEY DWELL</span>
                  <span className="text-lg font-bold text-cyan-400">
                    {trainingMetrics.avgDwell ? `${trainingMetrics.avgDwell} ms` : '—'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-sans">Finger down duration</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">MEAN DIGRAPH FLIGHT</span>
                  <span className="text-lg font-bold text-cyan-400">
                    {trainingMetrics.avgFlight ? `${trainingMetrics.avgFlight} ms` : '—'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-sans">Inter-key transition</span>
              </div>
            </div>

            {/* Calibration Details Callout */}
            <div className="mt-5 pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
              <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Multi-Modal Calibration Pipeline:</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                When you click "Fit AI Model", the system creates personalized Gaussian distributions for both dwell and flight digraphs and fits an unsupervised Isolation Forest ($n=100$ trees) for anomaly detection.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
