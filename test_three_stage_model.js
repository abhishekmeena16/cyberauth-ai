/**
 * CyberAuth AI - Verification Suite for Recreated 21D Vector Risk Model & 3-Stage Authentication
 * Tests:
 *  1. 21D Multi-Modal Vector Enrollment (Key Press/Up/Down, Next-Key Flight, QWERTY Distance/Time, Speed, Cursor, PIN Rhythm)
 *  2. Stage 1 (Low Risk): No OTP required — PIN + natural PIN timing authorizes transfer
 *  3. Stage 2 (Medium Risk): Requires BOTH PIN and OTP; rejects OTP-only if PIN missing/wrong
 *  4. Stage 3 (High Risk): Immediate BLOCK + SMS Text Message Notification dispatched to account owner
 *  5. Synthetic Bot PIN & Spatial Distance-Time Hijack detection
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
  console.log('  🚀 TESTING 21D VECTOR RISK MODEL & 3-STAGE AUTHENTICATION WORKFLOW');
  console.log('=====================================================================\n');

  await postJSON(`${API_BASE}/banking/reset-balances`, {});

  // Step 1: Login & Enroll Full 21D Vector + PIN Rhythm
  console.log('▶ Step 1: Login & Train 21D Behavioral Vector + PIN Rhythm');
  const loginRes = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_abhishek_101' });
  const sessionId = loginRes.data?.session?.sessionId;
  assert(Boolean(sessionId), `Logged in Abhishek Kumar Meena (${sessionId})`);

  const enrollSamples = [0, 1, 2].map((i) => ({
    keystrokeCount: 18,
    dwellTimeMean: 84 + i * 2,
    dwellTimeStd: 11.5,
    flightTimeMean: 152 + i * 4,
    flightTimeStd: 22.0,
    downDownMean: 236 + i * 5,
    upUpMean: 234 + i * 5,
    overlapRatio: 0.08,
    typingSpeedCps: 4.25,
    backspaceRatio: 0.04,
    keyDistanceMean: 3.35,
    distanceTimeRatio: 54.0 + i * 1.5,
    crossHandSpeedup: 1.18,
    mouseAvgVelocity: 0.44,
    mouseCurvature: 1.28,
    mouseAcceleration: 0.075,
    mousePauseCount: 2,
    clickDwellMean: 92.0,
    responseTimeMs: 390.0
  }));

  const pinSamples = [
    { pinLength: 4, pinDwellMean: 88, pinInterKeyMean: 210, pinInterKeyStd: 28, pinTotalDurationMs: 880, pinTypingSpeed: 4.5, pinIntervals: [0.30, 0.36, 0.34] },
    { pinLength: 4, pinDwellMean: 92, pinInterKeyMean: 225, pinInterKeyStd: 32, pinTotalDurationMs: 920, pinTypingSpeed: 4.3, pinIntervals: [0.29, 0.37, 0.34] }
  ];

  const enrollRes = await postJSON(`${API_BASE}/users/usr_abhishek_101/enroll`, {
    samples: enrollSamples,
    pinSamples,
    resetExisting: true
  });
  assert(enrollRes.ok && enrollRes.data?.enrollResult?.enrolled, `Enrolled 21D vector (${enrollRes.data?.enrollResult?.vectorDimensions} dims)`);
  assert(enrollRes.data?.enrollResult?.pinEnrolled === true, `Dedicated PIN muscle-memory vector enrolled`);

  // Step 2: Feed matching vector interaction -> Low Risk
  console.log('\n▶ Step 2: Score Matching Multi-Modal Interaction (Low Risk)');
  const normalBehavior = await postJSON(`${API_BASE}/behavior/event`, {
    userId: 'usr_abhishek_101',
    sessionId,
    metrics: enrollSamples[1]
  });
  assert(normalBehavior.data?.tier === 'low', `Tier is LOW (${((normalBehavior.data?.riskScore || 0) * 100).toFixed(1)}%)`);
  assert(normalBehavior.data?.modalityScores?.spatialKeyboard !== undefined, `Spatial keyboard score present: ${normalBehavior.data?.modalityScores?.spatialKeyboard}`);

  // Step 3: STAGE 1 (Low Risk) -> Require PIN only, NO OTP!
  console.log('\n▶ Step 3: Stage 1 (Low Risk Transfer) -> Asks for PIN ONLY (No OTP Needed)');
  const lowTransferGate = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Alex Rivera (NB-9901-2244)',
    amount: 120.00,
    note: 'Monthly consulting retainer',
    enforceThreeStage: true
  });
  assert(lowTransferGate.status === 403 && lowTransferGate.data?.decision === 'pin_required', `Stage 1 returned pin_required gate`);
  assert(lowTransferGate.data?.authStage === 'pin_only', `authStage is pin_only`);
  assert(lowTransferGate.data?.requiresPin === true && lowTransferGate.data?.requiresOtp === false, `Requires PIN only, no OTP needed`);

  // Verify Stage 1 PIN + natural PIN timing
  const pinVerifyRes = await postJSON(`${API_BASE}/banking/verify-pin`, {
    sessionId,
    pin: '1234',
    pinMetrics: {
      pinLength: 4,
      pinDwellMean: 90,
      pinInterKeyMean: 218,
      pinInterKeyStd: 26,
      pinTotalDurationMs: 900,
      pinTypingSpeed: 4.4,
      pinIntervals: [0.30, 0.36, 0.34]
    },
    transferData: lowTransferGate.data?.pendingTransfer
  });
  assert(pinVerifyRes.ok && pinVerifyRes.data?.status === 'verified', `Stage 1 transfer completed via PIN alone (no OTP!)`);
  assert(pinVerifyRes.data?.transfer?.amount === 120, `Transferred $120.00 cleanly`);

  // Step 4: STAGE 2 (Medium Risk) -> Requires BOTH PIN & OTP!
  console.log('\n▶ Step 4: Stage 2 (Medium Risk Transfer) -> Requires BOTH PIN & OTP');
  const medGate = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'External Unverified Crypto Ledger 0x4F',
    amount: 1650.00,
    note: 'Digital asset custody',
    enforceThreeStage: true
  });
  assert(medGate.status === 403 && medGate.data?.decision === 'step_up', `Stage 2 returned step_up challenge`);
  assert(medGate.data?.authStage === 'pin_and_otp', `authStage is pin_and_otp`);
  assert(medGate.data?.requiresPin === true && medGate.data?.requiresOtp === true, `Requires BOTH PIN and OTP`);

  // Ensure OTP-only without PIN is rejected in Stage 2!
  const missingPinRes = await postJSON(`${API_BASE}/banking/verify-stepup`, {
    sessionId,
    otp: '123456',
    requirePinWithOtp: true,
    transferData: medGate.data?.pendingTransfer
  });
  assert(missingPinRes.status === 400, `Rejected OTP-only submission when PIN missing: ${missingPinRes.data?.error}`);

  // Succeed when BOTH PIN and OTP are valid
  const bothValidRes = await postJSON(`${API_BASE}/banking/verify-stepup`, {
    sessionId,
    pin: '1234',
    otp: '123456',
    requirePinWithOtp: true,
    pinMetrics: pinSamples[0],
    transferData: medGate.data?.pendingTransfer
  });
  assert(bothValidRes.ok && bothValidRes.data?.status === 'verified', `Stage 2 succeeded when both PIN & OTP verified`);
  assert(bothValidRes.data?.transfer?.amount === 1650, `Deferred $1650.00 transfer settled`);

  // Step 5: STAGE 3 (High Risk) -> Blocks Transfer & Sends Text Message (SMS) to Owner!
  console.log('\n▶ Step 5: Stage 3 (High Risk Attack) -> Blocks Transaction & Sends SMS Alert');
  const login2 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_akashdeep_202' });
  const sess2 = login2.data?.session?.sessionId;

  const highBlockRes = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sess2,
    recipient: 'Attacker Mule Extraction 0xBAD',
    amount: 4500.00,
    note: 'Bypass security drain',
    enforceThreeStage: true
  });
  assert(highBlockRes.status === 403 && highBlockRes.data?.decision === 'block', `Stage 3 blocked high-risk transfer`);
  assert(highBlockRes.data?.authStage === 'block_and_sms', `authStage is block_and_sms`);
  assert(Boolean(highBlockRes.data?.smsNotification?.id), `SMS Notification dispatched: ${highBlockRes.data?.smsNotification?.maskedPhone}`);
  assert(highBlockRes.data?.smsNotification?.deliveryStatus === 'DELIVERED', `SMS status is DELIVERED`);

  const smsInboxRes = await getJSON(`${API_BASE}/notifications/sms?userId=usr_akashdeep_202`);
  assert(Array.isArray(smsInboxRes.data) && smsInboxRes.data.length >= 1, `Owner SMS inbox recorded alert (${smsInboxRes.data?.length} messages)`);

  // Step 6: Verify New Attack Simulators (Bot PIN & Spatial Distance-Time Hijack)
  console.log('\n▶ Step 6: Synthetic PIN Injection & Spatial Distance-Time Hijack Simulators');
  const pinSim = await postJSON(`${ML_BASE}/simulate/impostor`, {
    targetUserId: 'usr_abhishek_101',
    impostorType: 'pin_impostor'
  });
  assert(pinSim.data?.evaluation?.tier === 'high' && pinSim.data?.evaluation?.reasonCodes?.includes('SYNTHETIC_PIN_INJECTION'), `Bot PIN attack detected & blocked`);

  const spatialSim = await postJSON(`${ML_BASE}/simulate/impostor`, {
    targetUserId: 'usr_abhishek_101',
    impostorType: 'spatial_mismatch'
  });
  assert(spatialSim.data?.evaluation?.tier === 'high' && spatialSim.data?.evaluation?.reasonCodes?.includes('IMPOSSIBLE_KEY_DISTANCE_TIMING'), `Spatial keyboard distance-time mismatch detected & blocked`);

  console.log('\n=====================================================================');
  console.log(`  RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('=====================================================================\n');

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Unhandled exception:', err);
  process.exit(1);
});
