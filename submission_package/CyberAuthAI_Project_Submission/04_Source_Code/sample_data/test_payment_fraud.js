/**
 * CyberAuth AI - Multi-Layered Payment Risk & Fraud Detection Verification Suite
 * Rigorously verifies detection and mitigation of:
 *  1. Account Drain Attacks (high drain ratio)
 *  2. Known Mule / Attacker Beneficiaries
 *  3. Coercion / Ransomware Threat Memo NLP
 *  4. High-Velocity Smurfing / Burst Attacks
 *  5. Legitimate Low-Risk Frictionless Transfers
 *  6. Pre-Flight Real-Time Risk Evaluation API
 */

const API_BASE = 'http://127.0.0.1:4002/api/v1';

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`  ✔ PASS: ${message}`);
}

async function runPaymentFraudTests() {
  console.log('===============================================================');
  console.log('  🛡️  CYBERAUTH AI - PAYMENT RISK & FRAUD DETECTION TEST SUITE ');
  console.log('===============================================================\n');

  // Reset balances and transfer history for clean test environment
  await postJSON(`${API_BASE}/banking/reset-balances`, {});

  // Step 1: Login clean test user (usr_abhishek_101)
  console.log('▶ Step 1: Authenticate user');
  const loginRes = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_abhishek_101' });
  assert(loginRes.ok, 'User logged in successfully');
  const sessionId = loginRes.data?.session?.sessionId;
  const initialBalance = loginRes.data?.user?.balance;
  console.log(`  Session ID: ${sessionId}, Balance: $${initialBalance}`);

  // Step 2: Test Pre-Flight Payment Evaluation Endpoint
  console.log('\n▶ Step 2: Live Pre-Flight Payment Risk Evaluation (Safe Transfer)');
  const preFlightSafe = await postJSON(`${API_BASE}/banking/evaluate-payment`, {
    sessionId,
    recipient: 'Alex Rivera (NB-9901-2244)',
    amount: 150.00,
    note: 'Consulting monthly invoice'
  });
  assert(preFlightSafe.ok, 'Pre-flight evaluation succeeded HTTP 200');
  assert(preFlightSafe.data?.tier === 'low', `Safe transfer evaluated as LOW tier (Risk: ${((preFlightSafe.data?.paymentRiskScore || 0) * 100).toFixed(1)}%)`);
  assert(preFlightSafe.data?.action === 'allow', 'Action recommendation is ALLOW');
  assert(preFlightSafe.data?.componentScores?.drainRatio < 0.05, `Drain ratio calculated correctly: ${(preFlightSafe.data?.componentScores?.drainRatio * 100).toFixed(1)}%`);

  // Step 3: Test Legitimate Frictionless Payment Execution
  console.log('\n▶ Step 3: Execute Genuine Payment (Frictionless Allow)');
  const normalTx = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Alex Rivera (NB-9901-2244)',
    amount: 150.00,
    note: 'Consulting monthly invoice'
  });
  assert(normalTx.ok, 'Genuine transfer succeeded HTTP 200');
  assert(normalTx.data?.decision === 'allow', 'Decision is ALLOW');
  assert(normalTx.data?.newBalance === initialBalance - 150, `Balance deducted correctly: $${normalTx.data?.newBalance}`);

  // Step 4: Test Account Drain Attack Prevention
  console.log('\n▶ Step 4: Account Drainage Attack Prevention (95% Balance Exfiltration)');
  const currentBal = normalTx.data.newBalance;
  const drainAmount = Math.floor(currentBal * 0.95);
  const drainTx = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Offshore Account #88912',
    amount: drainAmount,
    note: 'Exfiltrate liquid reserves'
  });
  assert(drainTx.status === 403, `Drain attack blocked with HTTP 403 Forbidden`);
  assert(drainTx.data?.decision === 'block', 'Decision is BLOCK');
  assert(drainTx.data?.reasonCodes?.includes('ACCOUNT_DRAIN_RISK'), 'Reason codes include ACCOUNT_DRAIN_RISK');
  console.log(`  ✔ Block Reason: ${drainTx.data?.reason}`);

  // Step 5: Test Malicious Mule / Hacker Beneficiary Detection on fresh session
  console.log('\n▶ Step 5: Malicious Beneficiary / Mule Account Detection');
  const login2 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_akashdeep_202' });
  const sess2 = login2.data?.session?.sessionId;
  const muleTx = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sess2,
    recipient: 'Mule Hacker Extraction Wallet 0x99A',
    amount: 250.00, // Even a small amount must be blocked if destination is known mule!
    note: 'Transfer funds'
  });
  assert(muleTx.status === 403, 'Mule beneficiary transfer rejected with HTTP 403');
  assert(muleTx.data?.decision === 'block', 'Decision is BLOCK');
  assert(muleTx.data?.reasonCodes?.includes('MALICIOUS_BENEFICIARY_FLAGGED'), 'Flagged MALICIOUS_BENEFICIARY_FLAGGED');
  console.log(`  ✔ Block Reason: ${muleTx.data?.reason}`);

  // Step 6: Test Ransomware Threat Memo NLP Detection
  console.log('\n▶ Step 6: Coercion / Ransomware Threat Memo NLP Scanner');
  const login3 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_aditi_303' });
  const sess3 = login3.data?.session?.sessionId;
  const ransomTx = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sess3,
    recipient: 'Neutral Third Party Inc',
    amount: 400.00,
    note: 'Ransom payment for encrypted database key recovery'
  });
  assert(ransomTx.status === 403, 'Ransomware memo rejected with HTTP 403');
  assert(ransomTx.data?.decision === 'block', 'Decision is BLOCK');
  assert(ransomTx.data?.reasonCodes?.includes('SUSPICIOUS_MEMO_DETECTED'), 'Flagged SUSPICIOUS_MEMO_DETECTED');
  console.log(`  ✔ Block Reason: ${ransomTx.data?.reason}`);

  // Step 7: Test Velocity & Smurfing Defense
  console.log('\n▶ Step 7: High-Velocity Rapid Smurfing Defense');
  const login4 = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_aadya_404' });
  const sess4 = login4.data?.session?.sessionId;
  
  // Rapid burst transfer 1
  const b1 = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sess4,
    recipient: 'Quick Pay Services',
    amount: 100.00,
    note: 'Burst 1'
  });
  assert(b1.ok, 'Burst 1 allowed');

  // Rapid burst transfer 2
  const b2 = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sess4,
    recipient: 'Quick Pay Services',
    amount: 100.00,
    note: 'Burst 2'
  });

  // Rapid burst transfer 3 within seconds -> triggers velocity limit / smurfing
  const b3 = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId: sess4,
    recipient: 'Quick Pay Services',
    amount: 100.00,
    note: 'Burst 3'
  });
  assert(b3.status === 403, 'Burst 3 intercepted with HTTP 403');
  assert(b3.data?.decision === 'step_up' || b3.data?.decision === 'block', `Velocity defense triggered: ${b3.data?.decision?.toUpperCase()}`);
  console.log(`  ✔ Velocity Defense Decision: ${b3.data?.decision?.toUpperCase()} (${b3.data?.reason})`);

  console.log('\n===============================================================');
  console.log('  🎉 ALL PAYMENT RISK & FRAUD DETECTION TESTS PASSED (100%)!   ');
  console.log('===============================================================\n');
}

runPaymentFraudTests().catch(err => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
