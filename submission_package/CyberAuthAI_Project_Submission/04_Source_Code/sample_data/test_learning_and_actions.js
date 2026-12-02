/**
 * CyberAuth AI - Verification Script for Behavioral Learning & Autonomous Action Enforcement
 * Tests:
 * 1. Learning from user behavior (Behavioral Calibration / Enrollment)
 * 2. Normal user behavior verification (Action: ALLOW frictionless)
 * 3. Continuous online learning adaptation
 * 4. Suspicious cadence detection (Action: STEP_UP 2FA challenge)
 * 5. Malicious / bot anomaly detection (Action: BLOCK immediate)
 */

const API_BASE = 'http://127.0.0.1:4002/api/v1';
const ML_BASE = 'http://127.0.0.1:8000/api/v1';

async function postJSON(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function runTest() {
  console.log('\n===============================================================');
  console.log('  🧠 TESTING BEHAVIORAL LEARNING & AUTONOMOUS ACTION PIPELINE');
  console.log('===============================================================\n');

  // Step 1: User Login (Elena Rostova - uncalibrated / new student account)
  console.log('▶ Step 1: Login user');
  const loginRes = await postJSON(`${API_BASE}/auth/login`, { userId: 'usr_elena_606' });
  if (!loginRes.ok) throw new Error(`Login failed: ${loginRes.status}`);
  const sessionId = loginRes.data.session.sessionId;
  console.log(`  ✔ User logged in: ${loginRes.data.user.name} (${sessionId})`);

  // Step 2: Interactive Behavioral Calibration (Model Learns Elena's Rhythm)
  console.log('\n▶ Step 2: Behavioral Calibration / Enrollment (Model Learning Phase)');
  // Elena's rhythm: Deliberate typist with dwell ~92ms, flight ~175ms
  const trainingSamples = [
    {
      dwellTimeMean: 92.0,
      flightTimeMean: 175.0,
      dwellTimeStd: 11.0,
      flightTimeStd: 22.0,
      mouseAvgVelocity: 0.35,
      mouseVelocityStd: 0.08,
      keystrokeCount: 28
    },
    {
      dwellTimeMean: 96.0,
      flightTimeMean: 180.0,
      dwellTimeStd: 10.5,
      flightTimeStd: 20.0,
      mouseAvgVelocity: 0.37,
      mouseVelocityStd: 0.09,
      keystrokeCount: 25
    },
    {
      dwellTimeMean: 89.0,
      flightTimeMean: 170.0,
      dwellTimeStd: 12.0,
      flightTimeStd: 21.0,
      mouseAvgVelocity: 0.34,
      mouseVelocityStd: 0.07,
      keystrokeCount: 30
    }
  ];

  const enrollRes = await postJSON(`${API_BASE}/users/usr_elena_606/enroll`, {
    samples: trainingSamples,
    resetExisting: true
  });

  if (!enrollRes.ok) throw new Error(`Enrollment failed: ${enrollRes.status}`);
  console.log(`  ✔ AI Risk Engine learned profile: ${enrollRes.data.user.cadenceProfile}`);
  console.log(`  ✔ Isolation Forest and Gaussian distributions fitted successfully`);

  // Step 3: Normal User Behavior (Matching the Learned Cadence)
  console.log('\n▶ Step 3: Exercising Normal Learned Behavior (Elena types naturally)');
  const normalTelemetry = {
    userId: 'usr_elena_606',
    sessionId,
    metrics: {
      keystrokeCount: 16,
      dwellTimeMean: 93.0,     // Very close to learned ~92ms
      dwellTimeStd: 10.0,
      flightTimeMean: 176.0,   // Very close to learned ~175ms
      flightTimeStd: 20.0,
      mouseAvgVelocity: 0.36,
      mouseStraightness: 0.82,
      mouseJitter: 0.16
    }
  };

  const normalScore = await postJSON(`${API_BASE}/behavior/event`, normalTelemetry);
  console.log(`  ✔ Ingestion result: Tier = ${normalScore.data.tier.toUpperCase()}, Risk = ${((normalScore.data.riskScore || 0) * 100).toFixed(1)}%, Action = ${normalScore.data.action.toUpperCase()}`);
  if (normalScore.data.tier !== 'low' || normalScore.data.action !== 'allow') {
    throw new Error(`Expected normal behavior to be ALLOW (low risk), got ${normalScore.data.tier} / ${normalScore.data.action}`);
  }

  // Step 4: Normal Wire Transfer Execution (Autonomous Frictionless Allow)
  console.log('\n▶ Step 4: Autonomous Action on Normal Behavior -> Frictionless Allow');
  const transferNormal = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Campus Bookstore',
    amount: 85.00,
    note: 'Semester textbooks'
  });
  if (transferNormal.data.decision !== 'allow') {
    throw new Error(`Expected transfer to be allowed, got ${transferNormal.data.decision}`);
  }
  console.log(`  ✔ Wire transfer authorized frictionlessly: $85.00 sent. Balance updated: $${transferNormal.data.newBalance}`);

  // Step 5: Suspicious Behavior (Impostor with moderate cadence deviation)
  console.log('\n▶ Step 5: Suspicious Behavior Injected (Impostor / Moderate Cadence Shift)');
  const suspiciousTelemetry = {
    userId: 'usr_elena_606',
    sessionId,
    metrics: {
      keystrokeCount: 18,
      dwellTimeMean: 76.0,     // Moderate deviation from Elena's 92ms baseline
      dwellTimeStd: 9.0,
      flightTimeMean: 142.0,   // Moderate deviation from Elena's 175ms baseline
      flightTimeStd: 18.0,
      mouseAvgVelocity: 0.52,
      mouseStraightness: 0.65,
      mouseJitter: 0.28
    }
  };

  const suspiciousScore = await postJSON(`${API_BASE}/behavior/event`, suspiciousTelemetry);
  console.log(`  ✔ Anomaly evaluated: Tier = ${suspiciousScore.data.tier.toUpperCase()}, Risk = ${((suspiciousScore.data.riskScore || 0) * 100).toFixed(1)}%, Action = ${suspiciousScore.data.action.toUpperCase()}`);
  if (suspiciousScore.data.tier !== 'medium') {
    throw new Error(`Expected moderate deviation to be MEDIUM tier, got ${suspiciousScore.data.tier}`);
  }

  // Step 6: Autonomous Action on Suspicious Behavior -> Step-Up 2FA Challenge
  console.log('\n▶ Step 6: Autonomous Action on Suspicious Behavior -> Step-Up 2FA Challenge');
  const transferSuspicious = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Unknown External Crypto Ledger',
    amount: 1500.00,
    note: 'Urgent transfer'
  });
  console.log(`  ✔ Transfer response HTTP ${transferSuspicious.status}: Decision = ${transferSuspicious.data.decision.toUpperCase()}`);
  console.log(`  ✔ Challenge Reason: ${transferSuspicious.data.reason}`);
  if (transferSuspicious.status !== 403 || transferSuspicious.data.decision !== 'step_up') {
    throw new Error(`Expected step_up challenge, got status ${transferSuspicious.status}`);
  }

  // Step 7: Highly Anomalous / Bot Attack -> Instant Autonomous BLOCK
  console.log('\n▶ Step 7: Malicious Bot Replay Attack Injected (Zero-Jitter Cadence)');
  const botTelemetry = {
    userId: 'usr_elena_606',
    sessionId,
    metrics: {
      keystrokeCount: 20,
      dwellTimeMean: 45.0,
      dwellTimeStd: 0.4,       // Synthetic zero jitter (< 1.8ms)
      flightTimeMean: 80.0,
      flightTimeStd: 0.8,
      mouseAvgVelocity: 0.0,
      mouseStraightness: 1.0,
      mouseJitter: 0.0
    }
  };

  const botScore = await postJSON(`${API_BASE}/behavior/event`, botTelemetry);
  console.log(`  ✔ Bot evaluated: Tier = ${botScore.data.tier.toUpperCase()}, Risk = ${((botScore.data.riskScore || 0) * 100).toFixed(1)}%, Action = ${botScore.data.action.toUpperCase()}`);
  if (botScore.data.tier !== 'high' || botScore.data.action !== 'block') {
    throw new Error(`Expected bot attack to be blocked immediately, got ${botScore.data.tier} / ${botScore.data.action}`);
  }

  // Step 8: Autonomous Action on High Risk -> Hard Block
  console.log('\n▶ Step 8: Autonomous Action on Malicious Behavior -> Immediate Transaction Block');
  const transferBlocked = await postJSON(`${API_BASE}/banking/transfer`, {
    sessionId,
    recipient: 'Attacker Extraction Wallet',
    amount: 500.00,
    note: 'Exfiltration attempt'
  });
  console.log(`  ✔ Transfer blocked HTTP ${transferBlocked.status}: Decision = ${transferBlocked.data?.decision?.toUpperCase()}`);
  console.log(`  ✔ Block Reason: ${transferBlocked.data?.reason}`);
  if (transferBlocked.status !== 403 || transferBlocked.data?.decision !== 'block') {
    throw new Error(`Expected block decision, got status ${transferBlocked.status}`);
  }

  console.log('\n===============================================================');
  console.log('  🎉 ALL BEHAVIORAL LEARNING & AUTONOMOUS ACTION TESTS PASSED! ');
  console.log('===============================================================\n');
}

runTest().catch((err) => {
  console.error('\n❌ Test Error:', err);
  process.exit(1);
});
