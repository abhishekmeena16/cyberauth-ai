/**
 * CyberAuth AI - Interaction Dynamics & Neuromuscular Behavioral Verification Suite
 * Tests click contact duration, reaction/deliberation latency, cursor tortuosity, and anti-automation defenses.
 * Uses native Node.js fetch (zero dependencies).
 */

const BASE_URL = 'http://localhost:4002/api/v1';
const ML_URL = 'http://localhost:8000/api/v1';

async function runTests() {
  console.log('\n===============================================================');
  console.log('  🎯 TESTING CLICK TIME, RESPONSE LATENCY & CURSOR DYNAMICS');
  console.log('===============================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✔ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // 1. Authenticate user
  console.log('▶ Step 1: User Authentication & Session Establishment');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'usr_alice_101', authFactor: 'password' })
  });
  const loginData = await loginRes.json();
  const sessionId = loginData?.session?.sessionId;
  assert(sessionId && sessionId.startsWith('sess_'), `Session initialized: ${sessionId}`);

  // 2. Test Natural Multi-Modal Interaction (Human typing, natural click, cognitive pause)
  console.log('\n▶ Step 2: Natural Human Multi-Modal Interaction');
  const naturalPayload = {
    userId: 'usr_alice_101',
    sessionId,
    metrics: {
      keystrokeCount: 14,
      dwellTimeMean: 86.5,
      dwellTimeStd: 11.2,
      flightTimeMean: 162.0,
      flightTimeStd: 24.5,
      mouseAvgVelocity: 0.44,
      mouseMaxVelocity: 1.15,
      mouseStraightness: 0.76,
      mouseCurvature: 1.32,
      mouseAcceleration: 0.075,
      mousePauseCount: 2,
      clickCount: 3,
      clickDwellMean: 92.4,        // Natural human finger contact (92.4ms)
      clickDwellStd: 14.2,
      responseTimeMs: 380.0,       // Natural cognitive deliberation before action (380ms)
      responseTimeStd: 45.0
    }
  };

  const naturalFetch = await fetch(`${BASE_URL}/behavior/event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(naturalPayload)
  });
  const naturalData = await naturalFetch.json();
  assert(naturalData.action === 'allow', `Natural human interaction permitted (Action: ${naturalData.action})`);
  assert(naturalData.tier === 'low', `Risk tier is LOW (${((naturalData.riskScore || 0) * 100).toFixed(1)}%)`);
  assert(naturalData.modalityScores?.click < 0.25, `Click modality score low: ${naturalData.modalityScores?.click}`);
  assert(naturalData.modalityScores?.responseTime < 0.25, `Response latency modality score low: ${naturalData.modalityScores?.responseTime}`);

  // 3. Test Synthetic Headless Click Attack (< 8ms, micro-jitter < 0.5ms)
  console.log('\n▶ Step 3: Synthetic Headless Click Attack Detection (Puppeteer / DOM Dispatcher)');
  const syntheticClickPayload = {
    userId: 'usr_alice_101',
    sessionId,
    metrics: {
      keystrokeCount: 10,
      dwellTimeMean: 88.0,
      dwellTimeStd: 12.0,
      flightTimeMean: 160.0,
      flightTimeStd: 25.0,
      mouseAvgVelocity: 0.45,
      mouseStraightness: 0.80,
      clickCount: 4,
      clickDwellMean: 2.4,         // Sub-neuromuscular click duration (2.4ms < 8ms)
      clickDwellStd: 0.1,          // Programmatic zero-jitter release
      responseTimeMs: 15.0
    }
  };

  const syntheticClickFetch = await fetch(`${BASE_URL}/behavior/event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(syntheticClickPayload)
  });
  const syntheticClickData = await syntheticClickFetch.json();
  assert(syntheticClickData.riskScore >= 0.85, `Synthetic click escalated risk: ${((syntheticClickData.riskScore || 0) * 100).toFixed(1)}%`);
  assert(syntheticClickData.tier === 'high', `Tier escalated to HIGH`);
  assert(syntheticClickData.action === 'block', `Action recommendation is BLOCK`);
  assert(syntheticClickData.reasonCodes?.includes('SYNTHETIC_CLICK_DETECTED'), `Reason code includes SYNTHETIC_CLICK_DETECTED`);

  // 4. Test Instant Script Execution with Zero Deliberation (< 40ms)
  console.log('\n▶ Step 4: Zero-Hesitation Automated Script Submission (< 40ms Latency)');
  const scriptLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: 'usr_aditi_303', authFactor: 'password' })
  });
  const scriptSessionData = await scriptLoginRes.json();
  const scriptSessionId = scriptSessionData?.session?.sessionId;

  const instantScriptPayload = {
    userId: 'usr_aditi_303',
    sessionId: scriptSessionId,
    metrics: {
      keystrokeCount: 0,
      mouseAvgVelocity: 1.85,
      mouseStraightness: 0.998,    // Perfectly straight coordinate teleportation
      mouseCurvature: 1.002,
      mouseAcceleration: 0.52,
      mousePauseCount: 0,
      clickCount: 2,
      clickDwellMean: 4.0,
      responseTimeMs: 12.0         // Instantaneous trigger without visual reaction (12ms)
    }
  };

  const instantScriptFetch = await fetch(`${BASE_URL}/behavior/event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(instantScriptPayload)
  });
  const instantScriptData = await instantScriptFetch.json();
  assert(instantScriptData.riskScore >= 0.90, `Instant script escalated risk: ${((instantScriptData.riskScore || 0) * 100).toFixed(1)}%`);
  assert(instantScriptData.tier === 'high', `Tier escalated to HIGH`);
  assert(instantScriptData.action === 'block', `Action recommendation is BLOCK`);
  assert(instantScriptData.reasonCodes?.includes('ZERO_HESITATION_SCRIPT'), `Reason code includes ZERO_HESITATION_SCRIPT`);

  // 5. Test Red-Team Simulator API for synthetic_click
  console.log('\n▶ Step 5: Red-Team Simulator Endpoint: synthetic_click');
  const simClickFetch = await fetch(`${ML_URL}/simulate/impostor`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetUserId: 'usr_alice_101',
      impostorType: 'synthetic_click'
    })
  });
  const simClickData = await simClickFetch.json();
  assert(simClickData.evaluation.tier === 'high', `Simulated click attack escalated to HIGH`);
  assert(simClickData.evaluation.action === 'block', `Simulated click attack blocked`);
  assert(simClickData.evaluation.reasonCodes.includes('SYNTHETIC_CLICK_DETECTED'), `Reason contains SYNTHETIC_CLICK_DETECTED`);

  // 6. Test Red-Team Simulator API for instant_script
  console.log('\n▶ Step 6: Red-Team Simulator Endpoint: instant_script');
  const simScriptFetch = await fetch(`${ML_URL}/simulate/impostor`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetUserId: 'usr_alice_101',
      impostorType: 'instant_script'
    })
  });
  const simScriptData = await simScriptFetch.json();
  assert(simScriptData.evaluation.tier === 'high', `Simulated script attack escalated to HIGH`);
  assert(simScriptData.evaluation.action === 'block', `Simulated script attack blocked`);
  assert(simScriptData.evaluation.reasonCodes.includes('ZERO_HESITATION_SCRIPT'), `Reason contains ZERO_HESITATION_SCRIPT`);

  console.log('\n===============================================================');
  console.log(`  VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('===============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
