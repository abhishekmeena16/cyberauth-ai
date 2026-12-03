/**
 * CyberAuth AI - Verification Suite for Tuned Cursor Bot/Human Detection,
 * Balanced Typist High-Speed Surge Detection, and Peer-to-Peer Debit/Credit Transfers.
 * Zero external dependencies (native Node.js fetch).
 */

const API_BASE = 'http://127.0.0.1:4002/api/v1';
const ML_BASE = 'http://127.0.0.1:8000/api/v1';

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    console.log(`  ✔ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failed++;
  }
}

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function getJSON(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('\n=====================================================================');
  console.log('  🎯 TESTING TUNED CURSOR BOT DETECTION, SPEED SURGE & P2P TRANSFERS');
  console.log('=====================================================================\n');

  await postJSON(`${API_BASE}/banking/reset-balances`, {});

  // Step 1: Cursor Test A — Organic Human Jittered Curved Cursor -> LOW Risk
  console.log('▶ Step 1: Cursor Kinematics — Human Jittered Curve vs. Bot Straight/Sharp Turns');
  const login1 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_marcus_505' });
  const sessMarcus = login1.data?.session?.sessionId;

  const humanCursorRes = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_marcus_505',
    sessionId: sessMarcus,
    metrics: {
      keystrokeCount: 10,
      dwellTimeMean: 88.0,
      dwellTimeStd: 11.5,
      flightTimeMean: 162.0,
      flightTimeStd: 24.0,
      typingSpeedCps: 4.1,
      mousePointCount: 18,
      mouseTotalDistance: 320,
      mouseAvgVelocity: 0.42,
      mouseVelocityCV: 0.44,
      mouseStraightness: 0.78,
      mouseCurvature: 1.28,
      mouseLateralJitter: 1.85,
      mouseSegmentLinearity: 0.91,
      mouseSharpTurns: 0,
      mousePauseCount: 2,
      clickCount: 2,
      clickDwellMean: 95.0,
      responseTimeMs: 360.0
    }
  });
  assert(humanCursorRes.data?.tier === 'low', `Human jittered cursor permitted (Tier: ${humanCursorRes.data?.tier}, Risk: ${((humanCursorRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);

  // Cursor Test B — Piecewise-straight bot path with sharp corners & zero lateral jitter
  const botTurnsRes = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_marcus_505',
    sessionId: sessMarcus,
    metrics: {
      keystrokeCount: 0,
      mousePointCount: 14,
      mouseTotalDistance: 520,
      mouseAvgVelocity: 0.75,
      mouseVelocityCV: 0.04,
      mouseStraightness: 0.71,     // Overall end-to-end isn't 1.0 because it took a sharp corner!
      mouseCurvature: 1.41,
      mouseLateralJitter: 0.04,    // Zero human hand tremor along legs
      mouseSegmentLinearity: 0.996,
      mouseSharpTurns: 2,          // Sharp geometric turns between straight segments
      mousePauseCount: 0,
      clickCount: 1,
      clickDwellMean: 85.0,
      responseTimeMs: 250.0
    }
  });
  assert(botTurnsRes.data?.tier === 'high' && botTurnsRes.data?.action === 'block', `Bot straight-segment + sharp turns blocked (${((botTurnsRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);
  assert(botTurnsRes.data?.reasonCodes?.includes('BOT_CURSOR_DETECTED'), `Reason flagged BOT_CURSOR_DETECTED: ${botTurnsRes.data?.reasonCodes?.join(', ')}`);

  // Cursor Test C — Dead-straight zero-tremor cursor line on fresh session
  const login2 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_aditi_303' });
  const sessAditi = login2.data?.session?.sessionId;
  const botStraightRes = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_aditi_303',
    sessionId: sessAditi,
    metrics: {
      keystrokeCount: 0,
      mousePointCount: 12,
      mouseTotalDistance: 410,
      mouseAvgVelocity: 1.15,
      mouseVelocityCV: 0.05,
      mouseStraightness: 0.996,
      mouseLateralJitter: 0.02,
      mouseSharpTurns: 0,
      mousePauseCount: 0
    }
  });
  assert(botStraightRes.data?.tier === 'high' && botStraightRes.data?.reasonCodes?.includes('BOT_CURSOR_DETECTED'), `Dead-straight zero-jitter bot cursor blocked (${((botStraightRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);

  // Step 2: Balanced Typist + High Typing Speed Detection
  console.log('\n▶ Step 2: Balanced Typist High-Speed Surge Escalation');
  const login3 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_aadya_404' });
  const sessAadya = login3.data?.session?.sessionId;

  // Enroll Aadya as a Balanced Typist (~4.2 cps, dwell ~88ms, flight ~165ms)
  await postJSON(`${API_BASE}/users/usr_aadya_404/enroll`, {
    samples: [0, 1, 2].map((i) => ({
      keystrokeCount: 18,
      dwellTimeMean: 86 + i * 2,
      dwellTimeStd: 11.0,
      flightTimeMean: 162 + i * 3,
      flightTimeStd: 22.0,
      downDownMean: 248 + i * 4,
      typingSpeedCps: 4.1,
      keyDistanceMean: 3.3,
      distanceTimeRatio: 55.0,
      mouseAvgVelocity: 0.44,
      mouseLateralJitter: 1.5
    })),
    resetExisting: true
  });

  // 2a. Normal balanced typing matches cleanly
  const normalBalRes = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_aadya_404',
    sessionId: sessAadya,
    metrics: {
      keystrokeCount: 14,
      dwellTimeMean: 87.0,
      dwellTimeStd: 10.5,
      flightTimeMean: 164.0,
      flightTimeStd: 21.0,
      downDownMean: 251.0,
      typingSpeedCps: 4.15,
      mousePointCount: 10,
      mouseTotalDistance: 210,
      mouseAvgVelocity: 0.43,
      mouseStraightness: 0.80,
      mouseLateralJitter: 1.45,
      clickCount: 2,
      clickDwellMean: 92.0,
      responseTimeMs: 350.0
    }
  });
  assert(normalBalRes.data?.tier === 'low', `Balanced baseline typing stays LOW (${((normalBalRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);

  // 2b. Sudden very high typing speed (even while keeping normal human mouse & click!) -> HIGH RISK
  const highSpeedRes = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_aadya_404',
    sessionId: sessAadya,
    metrics: {
      keystrokeCount: 14,
      dwellTimeMean: 42.0,
      dwellTimeStd: 7.5,
      flightTimeMean: 55.0,
      flightTimeStd: 12.0,
      downDownMean: 97.0,
      typingSpeedCps: 10.3,        // 124 WPM vs 4.1 cps baseline
      keyDistanceMean: 3.4,
      distanceTimeRatio: 23.0,
      mousePointCount: 10,
      mouseTotalDistance: 200,
      mouseAvgVelocity: 0.44,
      mouseStraightness: 0.81,
      mouseLateralJitter: 1.4,
      clickCount: 2,
      clickDwellMean: 92.0,
      responseTimeMs: 340.0
    }
  });
  assert(highSpeedRes.data?.tier === 'high' && highSpeedRes.data?.action === 'block', `Balanced typist typing at 10.3 cps escalated to HIGH RISK (${((highSpeedRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);

  // 2c. Also verify un-enrolled balanced user immediately typing super fast still triggers HIGH risk (never self-poisoned!)
  const login4 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_corporate_707' });
  const sessCorp = login4.data?.session?.sessionId;
  const freshHighSpeedRes = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_corporate_707',
    sessionId: sessCorp,
    metrics: {
      keystrokeCount: 8,
      dwellTimeMean: 40.0,
      dwellTimeStd: 7.0,
      flightTimeMean: 50.0,
      flightTimeStd: 11.0,
      downDownMean: 90.0,
      typingSpeedCps: 11.1,
      mouseAvgVelocity: 0.45,
      mouseStraightness: 0.80,
      mouseLateralJitter: 1.5,
      clickCount: 1,
      clickDwellMean: 90.0,
      responseTimeMs: 310.0
    }
  });
  assert(freshHighSpeedRes.data?.tier === 'high', `Un-enrolled user immediate extreme typing speed also caught as HIGH RISK (${((freshHighSpeedRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);

  // Step 3: Peer-to-Peer Sender Debit & Receiver Credit Verification
  console.log('\n▶ Step 3: Peer-to-Peer Transfer — Deduct Sender & Credit Receiver Account');
  const usersBefore = await getJSON(`${API_BASE}/users`);
  const senderBefore = usersBefore.data.find(u => u.id === 'usr_abhishek_101');
  const receiverBefore = usersBefore.data.find(u => u.id === 'usr_akashdeep_202');

  const senderLogin = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_abhishek_101' });
  const sessAbhi = senderLogin.data?.session?.sessionId;
  const transferAmt = 350.00;

  // Trigger Stage 1 Low-Risk Gate -> Verify via PIN
  const gate = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sessAbhi,
    recipient: `${receiverBefore.name} (${receiverBefore.accountNumber})`,
    amount: transferAmt,
    note: 'Shared dinner split',
    enforceThreeStage: true
  });
  assert(gate.data?.decision === 'pin_required', `P2P transfer to trusted peer prompted Stage 1 PIN only (no OTP)`);

  const settle = await postJSON(`${API_BASE}/banking/verify-pin`, {
    sessionId: sessAbhi,
    pin: '1234',
    pinMetrics: { pinLength: 4, pinDwellMean: 88, pinInterKeyMean: 215, pinInterKeyStd: 22, pinTotalDurationMs: 890, pinTypingSpeed: 4.5, pinIntervals: [0.32, 0.35, 0.33] },
    transferData: gate.data?.pendingTransfer
  });

  const expectedSenderBal = Math.round((senderBefore.balance - transferAmt) * 100) / 100;
  const expectedReceiverBal = Math.round((receiverBefore.balance + transferAmt) * 100) / 100;

  assert(settle.ok && settle.data?.newBalance === expectedSenderBal, `Sender balance deducted: $${senderBefore.balance} -> $${settle.data?.newBalance}`);
  assert(settle.data?.recipientUserId === 'usr_akashdeep_202' && settle.data?.recipientNewBalance === expectedReceiverBal, `Receiver balance credited: $${receiverBefore.balance} -> $${settle.data?.recipientNewBalance}`);

  const usersAfter = await getJSON(`${API_BASE}/users`);
  const receiverPersisted = usersAfter.data.find(u => u.id === 'usr_akashdeep_202');
  assert(receiverPersisted.balance === expectedReceiverBal, `Persisted receiver balance confirmed in /users: $${receiverPersisted.balance}`);

  const receiverTxRes = await getJSON(`${API_BASE}/banking/transactions?userId=usr_akashdeep_202`);
  const incomingCredit = (receiverTxRes.data || []).find(t => t.type === 'credit' && t.amount === transferAmt && t.title.includes('Abhishek'));
  assert(Boolean(incomingCredit), `Receiver passbook shows incoming credit transaction: "${incomingCredit?.title}" (+$${incomingCredit?.amount})`);

  // Step 4: Verify New Simulator Presets
  console.log('\n▶ Step 4: Simulator Endpoints (bot_cursor_turns & high_speed_surge)');
  const simCursor = await postJSON(`${ML_BASE}/simulate/impostor`, { targetUserId: 'usr_abhishek_101', impostorType: 'bot_cursor_turns' });
  assert(simCursor.data?.evaluation?.tier === 'high' && simCursor.data?.evaluation?.reasonCodes?.includes('BOT_CURSOR_DETECTED'), `bot_cursor_turns simulator returns HIGH BLOCK`);

  const simSpeed = await postJSON(`${ML_BASE}/simulate/impostor`, { targetUserId: 'usr_abhishek_101', impostorType: 'high_speed_surge' });
  assert(simSpeed.data?.evaluation?.tier === 'high' && simSpeed.data?.evaluation?.reasonCodes?.includes('HIGH_SPEED_TYPING_ANOMALY'), `high_speed_surge simulator returns HIGH BLOCK`);

  console.log('\n=====================================================================');
  console.log(`  VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('=====================================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  console.error('Unhandled test error:', err);
  process.exit(1);
});
