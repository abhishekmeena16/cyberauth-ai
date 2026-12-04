/**
 * CyberAuth AI — End-Semester Quantitative Model & Multi-Modal Evaluation Benchmark
 * Runs against live FastAPI Risk Engine (:8000) and Node.js Core API Gateway (:4002).
 * Evaluates latency percentiles (NFR-01), 3-band typist FAR/FRR & confusion matrix,
 * bot/cursor/PIN/spatial/payment fraud detection rates, and profile reset integrity.
 */

import assert from 'node:assert/strict';

const ML_BASE = process.env.RISK_ENGINE_URL || 'http://127.0.0.1:8000';
const API_BASE = process.env.CORE_API_URL || 'http://127.0.0.1:4002/api/v1';

async function postJson(url, payload) {
  const t0 = performance.now();
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const elapsedMs = performance.now() - t0;
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  return { status: res.status, ok: res.ok, elapsedMs, data };
}

function percentile(sortedArr, p) {
  if (!sortedArr.length) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.max(0, Math.ceil((p / 100) * sortedArr.length) - 1));
  return Number(sortedArr[idx].toFixed(2));
}

function makeBaselineSamples(dwell, flight, dwellStd, flightStd) {
  const dd = dwell + flight;
  const cps = Number((1000 / dd).toFixed(2));
  const cpm = Math.round(cps * 60);
  return [-5, 0, 5, -3, 3].map((delta, i) => ({
    keystrokeCount: 30,
    dwellTimeMean: Number((dwell + delta * 0.4).toFixed(2)),
    dwellTimeStd: Number((dwellStd + (i % 3) * 1.1).toFixed(2)),
    flightTimeMean: Number((flight + delta * 0.8).toFixed(2)),
    flightTimeStd: Number((flightStd + (i % 3) * 1.5).toFixed(2)),
    downDownMean: Number((dd + delta * 1.2).toFixed(2)),
    upUpMean: Number((dd + delta * 1.2).toFixed(2)),
    overlapRatio: dwell < 75 ? 0.14 : 0.05,
    typingSpeedCps: cps,
    typingSpeedCpm: cpm,
    backspaceRatio: 0.04,
    distanceTimeRatio: 52 + (i % 3) * 2,
    keyDistanceMean: 3.35,
    crossHandSpeedup: 1.15,
    mouseAvgVelocity: 0.44 + (i % 3) * 0.02,
    mouseCurvature: 1.26,
    mouseStraightness: 0.80,
    mouseLateralJitter: 1.45,
    mouseSharpTurns: 0,
    mousePointCount: 28,
    clickCount: 2,
    clickDwellMean: 94,
    clickDwellStd: 16,
    responseTimeMs: 420 + (i % 3) * 25,
    pinLength: 4,
    pinInterKeyMean: 215,
    pinDwellMean: 88,
    pinTotalDurationMs: 860,
    pinIntervals: [0.33, 0.34, 0.33],
  }));
}

function makeTelemetry(userId, dwell, flight, overrides = {}) {
  const dd = dwell + flight;
  const cps = overrides.typingSpeedCps ?? Number((1000 / dd).toFixed(2));
  const cpm = overrides.typingSpeedCpm ?? Math.round(cps * 60);
  return {
    userId,
    sessionId: `sess_eval_${userId}`,
    metrics: {
      keystrokeCount: 24,
      dwellTimeMean: dwell,
      dwellTimeStd: 10.2,
      flightTimeMean: flight,
      flightTimeStd: 17.5,
      downDownMean: dd,
      upUpMean: dd,
      overlapRatio: dwell < 75 ? 0.13 : 0.05,
      typingSpeedCps: cps,
      typingSpeedCpm: cpm,
      backspaceRatio: 0.04,
      distanceTimeRatio: 53,
      keyDistanceMean: 3.35,
      crossHandSpeedup: 1.15,
      mouseAvgVelocity: 0.44,
      mouseCurvature: 1.25,
      mouseStraightness: 0.81,
      mouseLateralJitter: 1.4,
      mouseSharpTurns: 0,
      mousePointCount: 26,
      clickCount: 2,
      clickDwellMean: 95,
      clickDwellStd: 15,
      responseTimeMs: 430,
      ...overrides,
    },
  };
}

async function runEvaluation() {
  console.log('=========================================================================');
  console.log('  CYBERAUTH AI — END-SEMESTER QUANTITATIVE MODEL & SYSTEM EVALUATION');
  console.log('=========================================================================\n');

  const mlLatencies = [];
  const gwLatencies = [];

  // 1. Setup 3 isolated typist cohort profiles directly on ML Engine
  const cohorts = [
    { id: 'usr_eval_slow', band: 'Slow Typist (~125 CPM)', dwell: 145, flight: 335, dStd: 11, fStd: 22 },
    { id: 'usr_eval_bal', band: 'Balanced Typist (~260 CPM)', dwell: 85, flight: 146, dStd: 8, fStd: 14 },
    { id: 'usr_eval_fast', band: 'Fast Typist (~340 CPM)', dwell: 64, flight: 112, dStd: 7, fStd: 12 },
  ];

  for (const c of cohorts) {
    await postJson(`${ML_BASE}/api/v1/reset-profile`, { userId: c.id });
    const enr = await postJson(`${ML_BASE}/api/v1/enroll`, {
      userId: c.id,
      samples: makeBaselineSamples(c.dwell, c.flight, c.dStd, c.fStd),
      resetExisting: true,
    });
    assert.equal(enr.ok, true, `Failed cohort enrollment for ${c.id}`);
    console.log(`Enrolled ${c.band}: ${enr.data.cadenceDecision}`);
  }

  // 2. Genuine Samples (90 total: 30 Slow, 30 Balanced, 30 Fast)
  let tp = 0, tn = 0, fp = 0, fn = 0;
  const bandMetrics = {
    slow: { total: 0, allow: 0, stepUp: 0, block: 0 },
    balanced: { total: 0, allow: 0, stepUp: 0, block: 0 },
    fast: { total: 0, allow: 0, stepUp: 0, block: 0 },
  };

  for (let i = 0; i < 30; i++) {
    // Genuine Slow Typist variations (~118 - 145 CPM) + 5 receiver field edits
    const slowShift = ((i % 7) - 3) * 3.5;
    const isFieldEdit = i % 6 === 0;
    const slowPayload = makeTelemetry(
      'usr_eval_slow',
      145 + slowShift * 0.4,
      335 + slowShift * 1.2,
      isFieldEdit ? { backspaceRatio: 0.42, keystrokeCount: 4 } : {}
    );
    const resSlow = await postJson(`${ML_BASE}/api/v1/score`, slowPayload);
    mlLatencies.push(resSlow.elapsedMs);
    bandMetrics.slow.total++;
    if (resSlow.data.tier === 'low') { tn++; bandMetrics.slow.allow++; }
    else if (resSlow.data.tier === 'medium') { fp++; bandMetrics.slow.stepUp++; }
    else { fp++; bandMetrics.slow.block++; }

    // Genuine Balanced Typist variations (~240 - 278 CPM)
    const balShift = ((i % 7) - 3) * 2.5;
    const resBal = await postJson(
      `${ML_BASE}/api/v1/score`,
      makeTelemetry('usr_eval_bal', 85 + balShift * 0.35, 146 + balShift * 0.7)
    );
    mlLatencies.push(resBal.elapsedMs);
    bandMetrics.balanced.total++;
    if (resBal.data.tier === 'low') { tn++; bandMetrics.balanced.allow++; }
    else if (resBal.data.tier === 'medium') { fp++; bandMetrics.balanced.stepUp++; }
    else { fp++; bandMetrics.balanced.block++; }

    // Genuine Fast Typist variations (~290 - 385 CPM + 5 gentle thoughtful pauses at ~240 CPM)
    const isPause = i % 6 === 0;
    const fastDwell = isPause ? 88 : 64 + ((i % 5) - 2) * 1.5;
    const fastFlight = isPause ? 162 : 112 + ((i % 5) - 2) * 3.0;
    const resFast = await postJson(
      `${ML_BASE}/api/v1/score`,
      makeTelemetry('usr_eval_fast', fastDwell, fastFlight, isPause ? { dwellTimeStd: 12 } : {})
    );
    mlLatencies.push(resFast.elapsedMs);
    bandMetrics.fast.total++;
    if (resFast.data.tier === 'low') { tn++; bandMetrics.fast.allow++; }
    else if (resFast.data.tier === 'medium') { fp++; bandMetrics.fast.stepUp++; }
    else { fp++; bandMetrics.fast.block++; }
  }

  // 3. Adversarial / Impostor Samples (90 total across all attack classes)
  const attackStats = {
    botMacroAndClick: { total: 20, detected: 0, blocked: 0 },
    cursorBots: { total: 20, detected: 0, blocked: 0 },
    pinAndSpatial: { total: 20, detected: 0, blocked: 0 },
    speedAndCadenceShift: { total: 30, detected: 0, blocked: 0 },
  };

  for (let i = 0; i < 20; i++) {
    // 3a. Bot Keystroke Macro / Synthetic Click / Zero-Hesitation
    const botVariant = i % 3;
    const botPayload =
      botVariant === 0
        ? makeTelemetry('usr_eval_bal', 50, 80, { dwellTimeStd: 0.4, flightTimeStd: 0.7, keystrokeCount: 14 })
        : botVariant === 1
          ? makeTelemetry('usr_eval_bal', 85, 146, { clickCount: 3, clickDwellMean: 3.5, clickDwellStd: 0.2 })
          : makeTelemetry('usr_eval_bal', 85, 146, { clickCount: 2, clickDwellMean: 80, responseTimeMs: 12 });
    const r = await postJson(`${ML_BASE}/api/v1/score`, botPayload);
    mlLatencies.push(r.elapsedMs);
    if (r.data.tier !== 'low') { tp++; attackStats.botMacroAndClick.detected++; } else { fn++; }
    if (r.data.tier === 'high') attackStats.botMacroAndClick.blocked++;
  }

  for (let i = 0; i < 20; i++) {
    // 3b. Cursor Bots: Sharp Turns + Zero Tremor OR Constant Velocity
    const cursorPayload =
      i % 2 === 0
        ? makeTelemetry('usr_eval_bal', 85, 146, {
            keystrokeCount: 0, mousePointCount: 16, mouseTotalDistance: 520,
            mouseAvgVelocity: 0.72, mouseLateralJitter: 0.03, mouseSegmentLinearity: 0.996,
            mouseSharpTurns: 3, mouseVelocityCV: 0.05,
          })
        : makeTelemetry('usr_eval_bal', 85, 146, {
            keystrokeCount: 0, mousePointCount: 18, mouseTotalDistance: 460,
            mouseAvgVelocity: 0.85, mouseLateralJitter: 0.04, mouseSegmentLinearity: 0.995,
            mouseSharpTurns: 0, mouseVelocityCV: 0.03,
          });
    const r = await postJson(`${ML_BASE}/api/v1/score`, cursorPayload);
    mlLatencies.push(r.elapsedMs);
    if (r.data.tier !== 'low') { tp++; attackStats.cursorBots.detected++; } else { fn++; }
    if (r.data.tier === 'high') attackStats.cursorBots.blocked++;
  }

  for (let i = 0; i < 20; i++) {
    // 3c. Synthetic PIN Bots & Impossible QWERTY Spatial Travel
    const p =
      i % 2 === 0
        ? makeTelemetry('usr_eval_bal', 85, 146, {
            pinMetrics: { pinLength: 4, pinInterKeyMean: 14, pinDwellMean: 5, pinTotalDurationMs: 48, pinInterKeyStd: 0.4, pinIntervals: [0.33, 0.33, 0.34] },
          })
        : makeTelemetry('usr_eval_bal', 52, 84, { keyDistanceMean: 4.5, distanceTimeRatio: 6.5 });
    const r = await postJson(`${ML_BASE}/api/v1/score`, p);
    mlLatencies.push(r.elapsedMs);
    if (r.data.tier !== 'low') { tp++; attackStats.pinAndSpatial.detected++; } else { fn++; }
    if (r.data.tier === 'high') attackStats.pinAndSpatial.blocked++;
  }

  for (let i = 0; i < 30; i++) {
    // 3d. Cross-band Speed Surge & Cadence Impostors across all 3 bands
    let p;
    if (i % 3 === 0) {
      // Slow -> Fast burst (340+ CPM)
      p = makeTelemetry('usr_eval_slow', 60, 108);
    } else if (i % 3 === 1) {
      // Balanced -> High-Speed burst (~440 CPM) or severe slow pecker
      p = i % 2 === 0 ? makeTelemetry('usr_eval_bal', 48, 86) : makeTelemetry('usr_eval_bal', 135, 290);
    } else {
      // Fast -> superhuman 500 CPM or slow 125 CPM pecker
      p = i % 2 === 0 ? makeTelemetry('usr_eval_fast', 40, 80) : makeTelemetry('usr_eval_fast', 148, 332);
    }
    const r = await postJson(`${ML_BASE}/api/v1/score`, p);
    mlLatencies.push(r.elapsedMs);
    if (r.data.tier !== 'low') { tp++; attackStats.speedAndCadenceShift.detected++; } else { fn++; }
    if (r.data.tier === 'high') attackStats.speedAndCadenceShift.blocked++;
  }

  // 4. End-to-End Core API Gateway + Payment Model Evaluation
  const loginRes = await postJson(`${API_BASE}/auth/login`, { userId: 'usr_aadya_404' });
  assert.equal(loginRes.ok, true, 'Gateway login failed');
  const sessionId = loginRes.data?.session?.sessionId || loginRes.data?.sessionId;

  for (let i = 0; i < 30; i++) {
    const gwRes = await postJson(`${API_BASE}/behavior/event`, {
      userId: 'usr_aadya_404',
      sessionId,
      metrics: makeTelemetry('usr_aadya_404', 86, 148).metrics,
    });
    assert.equal(gwRes.ok, true);
    gwLatencies.push(gwRes.elapsedMs);
  }

  const paymentCases = [
    { name: 'Safe P2P Transfer', body: { userId: 'usr_aadya_404', sessionId, recipient: 'Aditi Rani', amount: 150, note: 'Book reimbursement' }, expectSafe: true },
    { name: 'Safe Vendor Payment', body: { userId: 'usr_aadya_404', sessionId, recipient: 'Campus Bookstore', amount: 85, note: 'Tuition supplies' }, expectSafe: true },
    { name: 'Safe Utility Bill', body: { userId: 'usr_aadya_404', sessionId, recipient: 'Acme Utilities', amount: 120, note: 'Monthly electricity bill' }, expectSafe: true },
    { name: '95% Account Drain', body: { userId: 'usr_aadya_404', sessionId, recipient: 'Unknown Offshore Account', amount: 30000, note: 'Urgent transfer' }, expectSafe: false },
    { name: 'Malicious Mule Entity', body: { userId: 'usr_aadya_404', sessionId, recipient: 'Darknet Mule Shadow Wallet', amount: 2500, note: 'Invoice' }, expectSafe: false },
    { name: 'Ransomware Threat Memo', body: { userId: 'usr_aadya_404', sessionId, recipient: 'External Recipient', amount: 900, note: 'Pay ransomware extortion immediately' }, expectSafe: false },
    { name: 'External Crypto Ledger', body: { userId: 'usr_aadya_404', sessionId, recipient: 'External Crypto Ledger', amount: 1800, note: 'Wallet funding' }, expectSafe: false },
  ];

  let payCorrect = 0;
  for (const tc of paymentCases) {
    const pr = await postJson(`${API_BASE}/banking/evaluate-payment`, tc.body);
    assert.equal(pr.ok, true, `Payment eval failed for ${tc.name}`);
    const isFlagged = pr.data.tier !== 'low';
    const matched = tc.expectSafe ? !isFlagged : isFlagged;
    if (matched) payCorrect++;
    console.log(`Payment Check [${tc.name}]: tier=${pr.data.tier}, action=${pr.data.action}, score=${(pr.data.paymentRiskScore * 100).toFixed(1)}% -> ${matched ? 'PASS' : 'MISMATCH'}`);
    assert.equal(matched, true, `Unexpected payment tier for ${tc.name}: ${pr.data.tier}`);
  }

  // 5. Reset temporary evaluation cohorts + all banking profiles
  for (const c of cohorts) {
    await postJson(`${ML_BASE}/api/v1/reset-profile`, { userId: c.id });
  }
  await postJson(`${API_BASE}/users/reset-profiles`, {});
  await postJson(`${API_BASE}/banking/reset-balances`, {});

  mlLatencies.sort((a, b) => a - b);
  gwLatencies.sort((a, b) => a - b);

  const totalGenuine = tn + fp;
  const totalAttack = tp + fn;
  const far = Number(((fn / totalAttack) * 100).toFixed(2));
  const frr = Number(((fp / totalGenuine) * 100).toFixed(2));
  const tpr = Number(((tp / totalAttack) * 100).toFixed(2));
  const accuracy = Number((((tp + tn) / (totalGenuine + totalAttack)) * 100).toFixed(2));
  const precision = Number(((tp / (tp + fp)) * 100).toFixed(2));
  const f1 = Number(((2 * tp / (2 * tp + fp + fn)) * 100).toFixed(2));

  const summary = {
    evaluatedAt: new Date().toISOString(),
    sampleCounts: {
      totalBiometricProbes: totalGenuine + totalAttack,
      genuineProbes: totalGenuine,
      attackProbes: totalAttack,
      paymentCases: paymentCases.length,
    },
    confusionMatrix: { tp, tn, fp, fn },
    classificationMetrics: { farPercent: far, frrPercent: frr, tprPercent: tpr, precisionPercent: precision, accuracyPercent: accuracy, f1Percent: f1 },
    cohortAcceptRates: bandMetrics,
    attackDetectionBreakdown: attackStats,
    paymentFraudAccuracyPercent: Number(((payCorrect / paymentCases.length) * 100).toFixed(1)),
    latencyMs: {
      mlEngineDirect: {
        samples: mlLatencies.length,
        min: Number(mlLatencies[0].toFixed(2)),
        mean: Number((mlLatencies.reduce((a, b) => a + b, 0) / mlLatencies.length).toFixed(2)),
        p50: percentile(mlLatencies, 50),
        p95: percentile(mlLatencies, 95),
        p99: percentile(mlLatencies, 99),
        max: Number(mlLatencies[mlLatencies.length - 1].toFixed(2)),
      },
      gatewayEndToEnd: {
        samples: gwLatencies.length,
        min: Number(gwLatencies[0].toFixed(2)),
        mean: Number((gwLatencies.reduce((a, b) => a + b, 0) / gwLatencies.length).toFixed(2)),
        p50: percentile(gwLatencies, 50),
        p95: percentile(gwLatencies, 95),
        p99: percentile(gwLatencies, 99),
        max: Number(gwLatencies[gwLatencies.length - 1].toFixed(2)),
      },
    },
  };

  console.log('\n--- QUANTITATIVE SUMMARY JSON ---');
  console.log(JSON.stringify(summary, null, 2));

  assert.equal(fp, 0, `Expected 0 false rejections across 90 genuine probes, got ${fp}`);
  assert.equal(fn, 0, `Expected 0 false acceptances across 90 attack probes, got ${fn}`);
  assert.ok(summary.latencyMs.mlEngineDirect.p95 <= 30, `NFR-01 p95 latency exceeded 30ms: ${summary.latencyMs.mlEngineDirect.p95}ms`);
  console.log('\n✔ ALL END-SEMESTER MODEL BENCHMARK CHECKS PASSED!');
}

runEvaluation().catch((err) => {
  console.error('❌ Evaluation Failed:', err);
  process.exit(1);
});
