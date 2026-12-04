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
  Cpu,
  KeyRound
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import { enrollUser, resetUserProfiles } from '../../services/api.js';
import { computeKeyPairDistance, PinBiometricTracker, classifyTypistSpeedBand } from '../../sdk/cyberauth.js';

export default function CalibrationPage({
  user,
  session,
  onUserUpdate,
  theme = 'combo'
}) {
  const t = getThemeClasses(theme);

  const TARGET_PHRASE = "Continuous behavioral biometrics protects financial accounts from takeover.";

  const [trainingInput, setTrainingInput] = useState('');
  const [pinCalibInput, setPinCalibInput] = useState('');
  const [pinCalibSamples, setPinCalibSamples] = useState([]);
  const [trainingMetrics, setTrainingMetrics] = useState({
    dwells: [],
    flights: [],
    downDowns: [],
    distances: [],
    distTimeRatios: [],
    avgDwell: 0,
    avgFlight: 0,
    avgDistRatio: 0,
    typingSpeedCps: 0,
    sampleCount: 0
  });
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const keydownTimesRef = useRef(new Map());
  const lastKeyUpRef = useRef(null);
  const lastKeyDownRef = useRef(null);
  const lastKeyCodeRef = useRef(null);
  const firstKeyDownRef = useRef(null);
  const pinTrackerRef = useRef(new PinBiometricTracker());

  const handleKeyDown = (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    if (e.repeat) return;
    const now = performance.now();
    if (firstKeyDownRef.current === null) firstKeyDownRef.current = now;

    let flightTime = null;
    if (lastKeyUpRef.current !== null) {
      const rawFlight = now - lastKeyUpRef.current;
      if (rawFlight > 0 && rawFlight < 750) {
        flightTime = rawFlight;
      }
    }

    let downDown = null;
    if (lastKeyDownRef.current !== null) {
      const rawDD = now - lastKeyDownRef.current;
      if (rawDD > 0 && rawDD < 1000) {
        downDown = rawDD;
      }
    }

    let pairDist = null;
    if (lastKeyCodeRef.current && e.code !== lastKeyCodeRef.current) {
      const pair = computeKeyPairDistance(lastKeyCodeRef.current, e.code);
      if (pair) pairDist = pair.distance;
    }

    lastKeyDownRef.current = now;
    lastKeyCodeRef.current = e.code;

    if (!keydownTimesRef.current.has(e.code)) {
      keydownTimesRef.current.set(e.code, { downTime: now, flightTime, downDown, pairDist });
    }
  };

  const handleKeyUp = (e) => {
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return;
    const now = performance.now();
    const keyData = keydownTimesRef.current.get(e.code);
    lastKeyUpRef.current = now;
    if (keyData) {
      const downTime = keyData.downTime;
      const flight = keyData.flightTime;
      const dd = keyData.downDown;
      const pairDist = keyData.pairDist;
      const dwell = Math.round(now - downTime);
      keydownTimesRef.current.delete(e.code);

      if (dwell >= 15 && dwell <= 700) {
        setTrainingMetrics((prev) => {
          const newDwells = [...prev.dwells, dwell].slice(-60);
          const newFlights = (flight && flight >= 10 && flight <= 750)
            ? [...prev.flights, Math.round(flight)].slice(-60)
            : prev.flights;
          const newDDs = (dd && dd >= 20 && dd <= 1000)
            ? [...prev.downDowns, Math.round(dd)].slice(-60)
            : prev.downDowns;
          const newDists = (pairDist !== null)
            ? [...prev.distances, pairDist].slice(-60)
            : prev.distances;
          const newRatios = (pairDist !== null && dd && dd > 0)
            ? [...prev.distTimeRatios, Math.round((dd / (1 + pairDist)) * 10) / 10].slice(-60)
            : prev.distTimeRatios;

          const avgD = Math.round(newDwells.reduce((a, b) => a + b, 0) / newDwells.length);
          const avgF = newFlights.length > 0
            ? Math.round(newFlights.reduce((a, b) => a + b, 0) / newFlights.length)
            : 0;
          const avgDR = newRatios.length > 0
            ? Math.round(newRatios.reduce((a, b) => a + b, 0) / newRatios.length)
            : 0;
          const activeDDs = newDDs.filter(v => v >= 20 && v <= 850);
          let cps = 0;
          if (activeDDs.length >= 2) {
            const meanDD = activeDDs.reduce((a, b) => a + b, 0) / activeDDs.length;
            cps = Math.round((1000.0 / Math.max(35, meanDD)) * 100) / 100;
          } else {
            const spanSec = firstKeyDownRef.current ? Math.max(0.2, (now - firstKeyDownRef.current) / 1000) : 1;
            cps = Math.round((newDwells.length / spanSec) * 100) / 100;
          }

          return {
            dwells: newDwells,
            flights: newFlights,
            downDowns: newDDs,
            distances: newDists,
            distTimeRatios: newRatios,
            avgDwell: avgD,
            avgFlight: avgF,
            avgDistRatio: avgDR,
            typingSpeedCps: cps,
            sampleCount: newDwells.length
          };
        });
      }
    }
  };

  const handleCapturePinPractice = () => {
    const metrics = pinTrackerRef.current.getMetrics();
    if (!metrics || metrics.pinLength < 4) return;
    setPinCalibSamples((prev) => [...prev, metrics].slice(-5));
    setPinCalibInput('');
    pinTrackerRef.current.reset();
  };

  const handleReset = () => {
    setTrainingInput('');
    setPinCalibInput('');
    setPinCalibSamples([]);
    setTrainingMetrics({
      dwells: [],
      flights: [],
      downDowns: [],
      distances: [],
      distTimeRatios: [],
      avgDwell: 0,
      avgFlight: 0,
      avgDistRatio: 0,
      typingSpeedCps: 0,
      sampleCount: 0
    });
    setFeedback(null);
    keydownTimesRef.current.clear();
    lastKeyUpRef.current = null;
    lastKeyDownRef.current = null;
    lastKeyCodeRef.current = null;
    firstKeyDownRef.current = null;
    pinTrackerRef.current.reset();
  };

  const handleEnroll = async () => {
    if (trainingMetrics.sampleCount < 6) {
      setFeedback({
        type: 'warning',
        message: 'Please type at least 6 to 10 characters so the AI can measure your key press/up/down timings and spatial distance pattern.'
      });
      return;
    }

    setIsEnrolling(true);
    setFeedback(null);
    try {
      const dMean = trainingMetrics.avgDwell || 80;
      const fMean = trainingMetrics.avgFlight || 120;
      const ddMean = trainingMetrics.downDowns.length > 0
        ? Math.round(trainingMetrics.downDowns.reduce((a, b) => a + b, 0) / trainingMetrics.downDowns.length)
        : dMean + fMean;
      const distMean = trainingMetrics.distances.length > 0
        ? Math.round((trainingMetrics.distances.reduce((a, b) => a + b, 0) / trainingMetrics.distances.length) * 100) / 100
        : 3.2;
      const dtrMean = trainingMetrics.avgDistRatio || Math.round(ddMean / (1 + distMean));
      const cps = trainingMetrics.typingSpeedCps || Math.round((1000 / Math.max(90, ddMean)) * 10) / 10;

      const dStd = trainingMetrics.dwells.length > 2
        ? Math.round(Math.sqrt(trainingMetrics.dwells.reduce((sum, d) => sum + Math.pow(d - dMean, 2), 0) / (trainingMetrics.dwells.length - 1)))
        : Math.max(10, Math.round(dMean * 0.16));
      const fStd = trainingMetrics.flights.length > 2
        ? Math.round(Math.sqrt(trainingMetrics.flights.reduce((sum, f) => sum + Math.pow(f - fMean, 2), 0) / (trainingMetrics.flights.length - 1)))
        : Math.max(16, Math.round(fMean * 0.20));

      const samples = [0, 0.4, -0.4].map((offsetFactor) => ({
        dwellTimeMean: Math.max(25, Math.round(dMean + dStd * offsetFactor)),
        flightTimeMean: Math.max(30, Math.round(fMean + fStd * offsetFactor)),
        downDownMean: Math.max(55, Math.round(ddMean + (dStd + fStd) * 0.3 * offsetFactor)),
        upUpMean: Math.max(55, Math.round(ddMean + (dStd + fStd) * 0.3 * offsetFactor)),
        dwellTimeStd: Math.max(8, dStd),
        flightTimeStd: Math.max(12, fStd),
        typingSpeedCps: cps,
        keyDistanceMean: distMean,
        distanceTimeRatio: dtrMean,
        mouseAvgVelocity: 0.32 + offsetFactor * 0.08,
        mouseCurvature: 1.25,
        keystrokeCount: trainingMetrics.sampleCount
      }));

      // Include any current or recorded PIN samples
      const finalPinSamples = [...pinCalibSamples];
      const activePin = pinTrackerRef.current.getMetrics();
      if (activePin && activePin.pinLength >= 4) {
        finalPinSamples.push(activePin);
      }

      const res = await enrollUser(user.id, {
        samples,
        pinSamples: finalPinSamples.length > 0 ? finalPinSamples : null,
        resetExisting: true
      });

      const enrolledCpm = Math.round(cps * 60);
      const enrolledBand = classifyTypistSpeedBand(enrolledCpm);
      setFeedback({
        type: 'success',
        message: `21D Vector AI Model trained for ${user.name} (${enrolledBand.label}: ${enrolledCpm} chars/min / ${Math.round(enrolledCpm / 5)} WPM, Dwell: ${dMean}ms, Flight: ${fMean}ms, Dist: ${dtrMean}ms/u${finalPinSamples.length > 0 ? `, + ${finalPinSamples.length} PIN rhythm sample(s)` : ''}).`
      });

      handleReset();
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

  const handleResetProfile = async () => {
    setIsEnrolling(true);
    setFeedback(null);
    try {
      const res = await resetUserProfiles(user.id);
      handleReset();
      setFeedback({
        type: 'success',
        message: `Typist profile for ${user.name} reset cleanly to Adaptive / Learning (Slow ~125 CPM · Balanced 240–280 CPM · Fast 280–400 CPM).`
      });
      if (onUserUpdate && res?.user) {
        onUserUpdate(res.user);
      }
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: err.message || 'Failed to reset profile.'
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
            <span>AI Vector Calibration Studio</span>
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-medium ${
              user.enrolled
                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
            }`}>
              {user.enrolled ? 'Vector Trained' : 'Learning Phase'}
            </span>
          </h1>
          <p className={`text-xs ${t.subtext} mt-0.5`}>
            Train the 21-dimensional behavioral vector on your key-down/up dwell, next-key delay, QWERTY key distance patterns, typing speed, and PIN rhythm.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetProfile}
            disabled={isEnrolling}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 border border-amber-500/30 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Profile</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${t.card} hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Studio</span>
          </button>
        </div>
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
              <div className={`text-xs font-mono uppercase tracking-wider ${t.subtext}`}>Active Behavioral Vector</div>
              <div className={`text-sm font-bold ${t.heading}`}>
                {user.cadenceProfile || 'Adaptive Profiling Active (Observing & Learning Multi-Modal Vector)'}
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
        {/* Left: Typing & PIN Calibration Inputs */}
        <div className="lg:col-span-7 space-y-6">
          <div className={`${t.card} p-6`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-150 mb-4">
              <div className="flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-cyan-600" />
                <h2 className={`text-base font-bold ${t.heading}`}>1. Keystroke &amp; Spatial Distance Recorder</h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">DU / UD / DD / QWERTY Distance</span>
            </div>

            <div className={`p-3.5 rounded-xl mb-4 ${t.innerCard} space-y-2`}>
              <span className="text-[10px] font-mono text-slate-400 block">SAMPLE TARGET PHRASE:</span>
              <p className={`text-xs font-medium font-sans italic ${t.bodyText}`}>
                "{TARGET_PHRASE}"
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">Slow: 25 WPM × 5 = 125 chars/min</span>
                <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-500 border border-cyan-500/20">Balanced: 240–280 chars/min</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">Fast: 280–400 chars/min</span>
              </div>
            </div>

            <div>
              <label className={`block text-xs font-semibold ${t.heading} mb-1.5`}>
                Type naturally to record press time, key-up/down rhythm, and inter-key reach:
              </label>
              <textarea
                rows={3}
                value={trainingInput}
                onChange={(e) => setTrainingInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                placeholder="Start typing naturally here..."
                className={`w-full p-4 rounded-xl text-sm font-sans ${t.input} transition`}
              />
            </div>

            {/* Optional 2. PIN Rhythm Calibration */}
            <div className={`mt-5 p-4 rounded-xl ${t.innerCard} space-y-2.5`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-emerald-500" />
                  <span className={`text-xs font-bold ${t.heading}`}>2. PIN Muscle-Memory Rhythm Trainer (Optional)</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-500 font-semibold">
                  {pinCalibSamples.length} PIN sample(s) recorded
                </span>
              </div>
              <p className={`text-[11px] ${t.subtext}`}>
                Type your 4-digit PIN (demo: 1234) and click "Add PIN Sample" so the model learns your exact inter-digit PIN speed and cadence.
              </p>
              <div className="flex gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinCalibInput}
                  onKeyDown={(e) => pinTrackerRef.current.onKeyDown(e)}
                  onKeyUp={(e) => pinTrackerRef.current.onKeyUp(e)}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '');
                    if (!v) pinTrackerRef.current.reset();
                    setPinCalibInput(v);
                  }}
                  placeholder="Enter 4 digits (e.g. 1234)"
                  className={`flex-1 px-3 py-2 rounded-lg text-sm font-mono tracking-widest ${t.input}`}
                />
                <button
                  type="button"
                  onClick={handleCapturePinPractice}
                  disabled={pinCalibInput.length < 4}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition disabled:opacity-40 cursor-pointer"
                >
                  Add PIN Sample
                </button>
              </div>
            </div>

            {/* Live Keypress Chips */}
            {trainingMetrics.dwells.length > 0 && (
              <div className="mt-4">
                <span className="text-[10px] font-mono text-slate-400 block mb-1.5">
                  RECENT KEY PRESS DURATIONS (LAST 10 KEYS):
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
                    Training 21D Vector Isolation Forest...
                  </span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Train AI Vector Model ({trainingMetrics.sampleCount} keys, {pinCalibSamples.length} PIN samples)</span>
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
                  Vector Feature Telemetry
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800">
                21D Vector
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">KEY SAMPLES</span>
                <span className="text-base font-bold text-white">{trainingMetrics.sampleCount}</span>
                <span className="text-[9px] text-emerald-400 block mt-0.5">
                  {trainingMetrics.sampleCount >= 6 ? 'Ready to Train' : 'Need >= 6 keys'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">TYPING SPEED</span>
                {(() => {
                  const cpm = trainingMetrics.typingSpeedCps ? Math.round(trainingMetrics.typingSpeedCps * 60) : 0;
                  const wpm = Math.round(cpm / 5);
                  const band = classifyTypistSpeedBand(cpm);
                  return (
                    <>
                      <span className="text-base font-bold text-cyan-400">
                        {cpm ? `${cpm} chars/min` : '—'}
                      </span>
                      <span className="text-[9px] text-slate-500 block mt-0.5 truncate">
                        {cpm ? `${band.label} (${wpm} WPM • ${trainingMetrics.typingSpeedCps} cps)` : 'Slow ~125 · Bal 240–280 · Fast 280–400'}
                      </span>
                    </>
                  );
                })()}
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">KEY PRESS DWELL</span>
                <span className="text-base font-bold text-cyan-400">
                  {trainingMetrics.avgDwell ? `${trainingMetrics.avgDwell} ms` : '—'}
                </span>
                <span className="text-[9px] text-slate-500 block mt-0.5">Down → Up hold</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">NEXT-KEY FLIGHT</span>
                <span className="text-base font-bold text-cyan-400">
                  {trainingMetrics.avgFlight ? `${trainingMetrics.avgFlight} ms` : '—'}
                </span>
                <span className="text-[9px] text-slate-500 block mt-0.5">Up → Next Down</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 col-span-2 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">KEY DISTANCE / TIME EFFICIENCY</span>
                  <span className="text-base font-bold text-cyan-400">
                    {trainingMetrics.avgDistRatio ? `${trainingMetrics.avgDistRatio} ms/unit` : '—'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-sans text-right">
                  QWERTY physical<br />travel geometry
                </span>
              </div>
            </div>

            {/* Calibration Details Callout */}
            <div className="mt-5 pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
              <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                <span>Multi-Modal Vector Pipeline:</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Fitting trains a StandardScaler + 100-tree Isolation Forest over key-press/up/down timings, spatial distance-time ratios, cursor kinematics, and your normalized PIN muscle-memory vector.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
