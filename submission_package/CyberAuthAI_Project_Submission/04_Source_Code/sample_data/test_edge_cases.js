/**
 * CyberAuth AI - Automated Comprehensive Edge-Case & Regression Test Suite
 * Executes 15 rigorous test scenarios covering ML stability, financial integrity,
 * bot anti-spoofing, privacy filters, and step-up locking.
 * Uses native Node.js fetch (zero dependencies).
 */

const API_BASE = 'http://127.0.0.1:4002/api/v1';
const ML_BASE = 'http://127.0.0.1:8000/api/v1';

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✔ PASS: ${message}`);
    testsPassed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    testsFailed++;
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

async function runRegressionSuite() {
  console.log('\n===============================================================');
  console.log('       🛡️  RUNNING CYBERAUTH AI REGRESSION TEST SUITE          ');
  console.log('===============================================================\n');

  // Scenario 1: Initial Genuine Login & Session Creation
  console.log('▶ Scenario 1: Genuine User Authentication (Alice)');
  const loginRes = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_alice_101' });
  assert(loginRes.ok, `Login request succeeded with HTTP ${loginRes.status}`);
  const sessionId = loginRes.data?.session?.sessionId;
  assert(sessionId && sessionId.startsWith('sess_'), `Session created: ${sessionId}`);
  assert(loginRes.data?.user?.balance > 0, `User balance positive: $${loginRes.data?.user?.balance}`);

  // Scenario 2: Normal Cadence Behavioral Ingestion
  console.log('\n▶ Scenario 2: Genuine Keystroke & Mouse Ingestion (Normal Cadence)');
  const normalTelemetry = {
    userId: 'usr_alice_101',
    sessionId,
    metrics: {
      keystrokeCount: 15,
      dwellTimeMean: 68.5,
      dwellTimeStd: 5.1,
      flightTimeMean: 124.0,
      flightTimeStd: 12.0,
      mouseAvgVelocity: 0.62,
      mouseMaxVelocity: 0.95,
      mouseStraightness: 0.85,
      mouseJitter: 0.22
    }
  };
  const normalScoreRes = await postJSON(`${API_BASE}/behavior/event`, normalTelemetry);
  assert(normalScoreRes.ok, `Behavior ingestion accepted`);
  assert(normalScoreRes.data?.tier === 'low', `Tier is LOW (${((normalScoreRes.data?.riskScore || 0) * 100).toFixed(1)}%)`);
  assert(normalScoreRes.data?.action === 'allow', `Action is ALLOW`);

  // Scenario 3: Genuine Frictionless Wire Transfer
  console.log('\n▶ Scenario 3: Frictionless Wire Transfer Execution');
  const prevBalance = loginRes.data.user.balance;
  const transferRes = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Vendor Payment Ltd',
    amount: 250.00,
    note: 'Cloud Hosting Monthly'
  });
  assert(transferRes.ok && transferRes.data?.decision === 'allow', `Transfer decision is ALLOW`);
  assert(transferRes.data?.newBalance === prevBalance - 250, `Balance deducted accurately: $${transferRes.data?.newBalance}`);

  // Scenario 4: Financial Exploit Defense: Negative Amount
  console.log('\n▶ Scenario 4: Financial Exploit Prevention (Negative Transfer Amount)');
  const negRes = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Eve Malicious',
    amount: -1000,
    note: 'Theft attempt'
  });
  assert(negRes.status === 400, `Rejected negative amount with HTTP 400: ${negRes.data?.error}`);

  // Scenario 5: Financial Exploit Defense: NaN / Non-Numeric Amount
  console.log('\n▶ Scenario 5: Financial Exploit Prevention (NaN / String Amount)');
  const nanRes = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Eve Malicious',
    amount: 'one_million_dollars',
    note: 'NaN test'
  });
  assert(nanRes.status === 400, `Rejected NaN amount with HTTP 400: ${nanRes.data?.error}`);

  // Scenario 6: Financial Exploit Defense: Exceeding Available Balance
  console.log('\n▶ Scenario 6: Financial Exploit Prevention (Exceeding Balance)');
  const overRes = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Large Purchases Inc',
    amount: 9999999.00,
    note: 'Overdraft attempt'
  });
  assert(overRes.status === 400, `Rejected overdraft with HTTP 400: ${overRes.data?.error}`);

  // Scenario 7: Financial Exploit Defense: Empty / Too Short Recipient
  console.log('\n▶ Scenario 7: Recipient Validation (Empty / Whitespace)');
  const emptyRecipRes = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: '  ',
    amount: 50.00,
    note: 'Empty recipient'
  });
  assert(emptyRecipRes.status === 400, `Rejected empty recipient with HTTP 400: ${emptyRecipRes.data?.error}`);

  // Scenario 8: Behavioral Anomaly - Cadence Mismatch (Triggers Step-Up)
  console.log('\n▶ Scenario 8: Behavioral Cadence Mismatch (Step-Up Challenge)');
  const mismatchSim = await postJSON(`${API_BASE}/simulate/attack`, {
    sessionId,
    impostorType: 'slow_pecker'
  });
  assert(mismatchSim.data?.evaluation?.tier === 'medium', `Mismatched cadence escalated to MEDIUM tier (${((mismatchSim.data?.evaluation?.riskScore || 0) * 100).toFixed(1)}%)`);
  assert(mismatchSim.data?.evaluation?.action === 'step_up', `Action required is STEP_UP`);

  // Attempt transfer while in Medium risk -> expect step-up challenge
  const challengedTx = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'External Payee',
    amount: 400.00,
    note: 'Attempted transfer under medium risk'
  });
  assert(challengedTx.status === 403, `Transfer challenged with HTTP 403 Step-Up`);
  assert(challengedTx.data?.decision === 'step_up', `Decision is STEP_UP`);

  // Scenario 9: Step-Up OTP Verification - Failed Attempts & Lockout Defense
  console.log('\n▶ Scenario 9: Step-Up Challenge (Wrong OTP Attempt)');
  const wrongOtpRes = await postJSON(`${API_BASE}/banking/verify-stepup`, {
    sessionId,
    otp: '999999', // Wrong OTP
    transferData: null
  });
  assert(wrongOtpRes.status === 400, `Wrong OTP rejected with HTTP 400: ${wrongOtpRes.data?.error}`);

  // Scenario 10: Step-Up OTP Verification - Successful Authorization
  console.log('\n▶ Scenario 10: Step-Up Challenge Verification (Valid Code 123456)');
  const verifyRes = await postJSON(`${API_BASE}/banking/verify-stepup`, {
    sessionId,
    otp: '123456',
    transferData: {
      recipient: 'External Payee',
      amount: 400.00,
      note: 'Deferred payment after step-up'
    }
  });
  assert(verifyRes.data?.status === 'verified', `Step-up verified successfully`);
  assert(verifyRes.data?.transfer !== null, `Deferred transfer completed after 2FA`);

  // Scenario 11: Anti-Spoofing - Zero-Jitter Bot Injection (Instant High-Risk Block)
  console.log('\n▶ Scenario 11: Anti-Spoofing Naturalness Check (Zero-Jitter Bot Replay)');
  const botSim = await postJSON(`${API_BASE}/simulate/attack`, {
    sessionId,
    impostorType: 'bot_replay'
  });
  assert(botSim.data?.evaluation?.tier === 'high', `Bot attack escalated to HIGH risk tier (${((botSim.data?.evaluation?.riskScore || 0) * 100).toFixed(1)}%)`);
  assert(botSim.data?.evaluation?.action === 'block', `Action is BLOCK`);
  assert(botSim.data?.evaluation?.reasonCodes?.includes('BOT_REPLAY_DETECTED'), `Reason code includes BOT_REPLAY_DETECTED`);

  // Attempt transfer while session is High Risk -> Expect immediate hard block
  const blockedTx = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Bot Extraction Wallet',
    amount: 100.00,
    note: 'Bot theft'
  });
  assert(blockedTx.status === 403, `Transfer blocked with HTTP 403 Forbidden`);
  assert(blockedTx.data?.decision === 'block', `Decision is BLOCK`);

  // Scenario 12: ML Engine Numerical Stability & Extreme Value Resilience
  console.log('\n▶ Scenario 12: ML Engine Stability on Extreme Values & Poisoned Metrics');
  const extremePayloads = [
    { dwellTimeMean: 1e12, flightTimeMean: 1e12 },
    { dwellTimeMean: -99999, flightTimeMean: -99999 },
    { dwellTimeMean: 0, flightTimeMean: 0 },
    { mouseAvgVelocity: 1e9, mouseStraightness: -1.0 }
  ];

  for (const p of extremePayloads) {
    const res = await postJSON(`${ML_BASE}/score`, {
      userId: 'usr_alice_101',
      sessionId: 'sess_stability_test',
      clientTimestamp: Date.now(),
      metrics: p
    });
    assert(Number.isFinite(res.data?.riskScore), `Score is finite (${res.data?.riskScore}) on extreme input: ${JSON.stringify(p)}`);
    assert(res.data?.riskScore >= 0.0 && res.data?.riskScore <= 1.0, `Score is properly bounded in [0.0, 1.0]`);
  }

  // Scenario 13: Empty / Null Telemetry Ingestion Shielding
  console.log('\n▶ Scenario 13: Empty / Null Telemetry Shielding');
  const emptyRes = await postJSON(`${API_BASE}/behavior/event`, {});
  assert(emptyRes.status === 400, `Rejected missing sessionId with HTTP 400`);

  // Scenario 14: Biometric Benchmark API (ROC, EER, AUC)
  console.log('\n▶ Scenario 14: Biometric Benchmark Evaluation Metrics (FAR / FRR / EER)');
  const benchmarkRes = await getJSON(`${API_BASE}/metrics/roc-eer`);
  assert(Number.isFinite(benchmarkRes.data?.eer), `EER value computed: ${benchmarkRes.data?.eer}%`);
  assert(benchmarkRes.data?.auc >= 0.85 && benchmarkRes.data?.auc <= 1.0, `AUC discrimination index high: ${benchmarkRes.data?.auc}`);
  assert(benchmarkRes.data?.curve && benchmarkRes.data?.curve?.length > 10, `ROC curve points returned: ${benchmarkRes.data?.curve?.length} points`);

  // Scenario 15: Privacy Sanitizer Logic
  console.log('\n▶ Scenario 15: Privacy Filter Unit Check');
  const { classifyKey } = await import('./clients/web-sdk/src/privacy.js');
  assert(classifyKey({ key: 'a' }) === 'alpha', `Key 'a' classified as alpha`);
  assert(classifyKey({ key: '8' }) === 'digit', `Key '8' classified as digit`);
  assert(classifyKey({ key: 'Backspace' }) === 'backspace', `Backspace classified as backspace`);
  assert(classifyKey({ key: ' ' }) === 'space', `Space classified as space`);
  assert(classifyKey({ key: 'Shift' }) === 'modifier', `Shift classified as modifier`);

  console.log('\n===============================================================');
  console.log(`  TEST RESULTS: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log('===============================================================\n');

  process.exit(testsFailed > 0 ? 1 : 0);
}

runRegressionSuite().catch((err) => {
  console.error('Test Suite Unhandled Exception:', err);
  process.exit(1);
});
