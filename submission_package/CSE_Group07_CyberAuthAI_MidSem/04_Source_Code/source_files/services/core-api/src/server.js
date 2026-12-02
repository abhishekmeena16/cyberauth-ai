/**
 * CyberAuth AI - Core API & BFF Gateway (Node.js ESM)
 * Coordinates user sessions, behavioral telemetry ingestion, risk orchestration, and real-time SOC updates.
 * Hardened with strict financial input validation, OTP verification, resilient WebSockets, and defensive error containment.
 */

import express from 'express';
import http from 'http';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import { db } from './db.js';
import { scoreSessionWindow, fetchBenchmarkMetrics, simulateImpostorAttack, enrollUserProfile, scorePaymentTransaction } from './riskClient.js';

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/risk-feed' });

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Resilient broadcast helper for SOC consoles
function broadcastRiskEvent(eventData) {
  try {
    const payload = JSON.stringify(eventData);
    wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(payload, (err) => {
            if (err) {
              console.warn('[WS] Send error on client socket:', err.message);
            }
          });
        } catch (e) {
          console.warn('[WS] Failed to send to client:', e.message);
        }
      }
    });
  } catch (err) {
    console.error('[WS Broadcast] Serialization error:', err.message);
  }
}

wss.on('connection', (ws) => {
  ws.on('error', (err) => {
    console.warn('[WS] Client connection error:', err.message);
  });

  try {
    ws.send(JSON.stringify({
      type: 'INIT_STATE',
      sessions: db.getAllSessions(),
      auditLogs: db.getAuditLogs().slice(0, 20)
    }));
  } catch (err) {
    console.warn('[WS] Initial sync error:', err.message);
  }
});

// 1. Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'CyberAuth Core API',
    activeSessions: Object.keys(db.data.sessions).length
  });
});

// 2. Mock Users
app.get('/api/v1/users', (req, res) => {
  res.json(db.getUsers());
});

// 3. User Authentication / Session Init
app.post('/api/v1/auth/login', (req, res) => {
  const { userId } = req.body || {};
  const user = db.getUser(userId || 'usr_alice_101');
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const session = db.createSession(user.id);
  broadcastRiskEvent({ type: 'SESSION_CREATED', session });

  res.json({
    message: 'Authentication successful',
    user,
    session
  });
});

// 3a. Request Login OTP
app.post('/api/v1/auth/request-otp', (req, res) => {
  const { userId, identifier } = req.body || {};
  const user = db.getUser(userId) || db.getUsers().find(u => u.email === identifier || u.accountNumber === identifier) || db.getUsers()[0];
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  res.json({
    message: `6-digit authentication OTP dispatched to ${user.email} and registered phone.`,
    userId: user.id,
    maskedContact: `${user.email.substring(0, 3)}***@${user.email.split('@')[1]}`,
    testOtp: '123456'
  });
});

// 3b. Login with OTP
app.post('/api/v1/auth/login-otp', (req, res) => {
  const { userId, otp } = req.body || {};
  const user = db.getUser(userId);
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  const cleanOtp = String(otp || '').trim();
  if (cleanOtp !== '123456') {
    return res.status(400).json({ error: 'Invalid authentication code. Please enter 123456.' });
  }

  const session = db.createSession(user.id);
  db.logAudit({
    type: 'OTP_LOGIN_SUCCESS',
    sessionId: session.sessionId,
    userId: user.id,
    details: `User ${user.name} logged in via 2FA Out-of-band OTP`
  });

  broadcastRiskEvent({ type: 'SESSION_CREATED', session });

  res.json({
    message: 'Authentication successful',
    user,
    session
  });
});

// 3c. Login with User ID / Email & Password
app.post('/api/v1/auth/login-credentials', (req, res) => {
  const { identifier, password } = req.body || {};
  if (!identifier) {
    return res.status(400).json({ error: 'Please enter your User ID or Email.' });
  }

  const user = db.validateCredentials(identifier, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid User ID or Password. Demo hint: any password with 4+ characters is accepted.' });
  }

  const session = db.createSession(user.id);
  db.logAudit({
    type: 'CREDENTIAL_LOGIN_SUCCESS',
    sessionId: session.sessionId,
    userId: user.id,
    details: `User ${user.name} authenticated via User ID & Password`
  });

  broadcastRiskEvent({ type: 'SESSION_CREATED', session });

  res.json({
    message: 'Authentication successful',
    user,
    session
  });
});

// 3d. Banking Features - Transactions / Passbook
app.get('/api/v1/banking/transactions', (req, res) => {
  const { userId } = req.query;
  const txs = db.getTransactions(userId);
  res.json(txs);
});

// 3e. Banking Features - Cashbacks & Rewards
app.get('/api/v1/banking/cashbacks', (req, res) => {
  const { userId } = req.query;
  const cb = db.getCashbacks(userId || 'usr_abhishek_101');
  res.json(cb);
});

// 3f. Banking Features - Claim Scratchcard Reward
app.post('/api/v1/banking/scratch-reward', (req, res) => {
  const { userId, cardId } = req.body || {};
  if (!userId || !cardId) {
    return res.status(400).json({ error: 'Missing userId or cardId' });
  }
  const result = db.claimScratchCard(userId, cardId);
  if (!result.success) {
    return res.status(400).json({ error: result.message });
  }
  broadcastRiskEvent({
    type: 'BALANCES_RESET',
    users: db.getUsers()
  });
  res.json(result);
});

// 3g. Banking Features - Credit & Debit Cards Management
app.get('/api/v1/banking/cards', (req, res) => {
  const { userId } = req.query;
  const cards = db.getCards(userId || 'usr_abhishek_101');
  res.json(cards);
});

app.post('/api/v1/banking/cards/toggle-status', (req, res) => {
  const { userId, cardId, action, value } = req.body || {};
  if (!userId || !cardId || !action) {
    return res.status(400).json({ error: 'Missing userId, cardId or action' });
  }
  const result = db.toggleCardStatus(userId, cardId, action, value);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  res.json(result);
});

app.post('/api/v1/banking/cards/apply', (req, res) => {
  const { userId, cardType, cardTier, network } = req.body || {};
  if (!userId) {
    return res.status(400).json({ error: 'Missing userId' });
  }
  const result = db.applyCard(userId, { cardType, cardTier, network });
  res.json(result);
});

// 3h. Banking Features - Investments & SIP Schemes
app.get('/api/v1/banking/investments', (req, res) => {
  const { userId } = req.query;
  const inv = db.getInvestments(userId);
  res.json(inv);
});

// 3i. Banking Features - Loans & Mortgages (Personal, Home, Gold)
app.get('/api/v1/banking/loans', (req, res) => {
  const { userId } = req.query;
  const loans = db.getLoans(userId || 'usr_abhishek_101');
  res.json(loans);
});

app.post('/api/v1/banking/loans/apply', (req, res) => {
  const { userId, loanType, amount, tenureMonths, goldGrams, title } = req.body || {};
  if (!userId || !amount) {
    return res.status(400).json({ error: 'Missing required loan parameters' });
  }
  const result = db.applyLoan(userId, { loanType, amount, tenureMonths, goldGrams, title });
  broadcastRiskEvent({
    type: 'BALANCES_RESET',
    users: db.getUsers()
  });
  res.json(result);
});

app.post('/api/v1/banking/loans/pay-emi', (req, res) => {
  const { userId, loanId, amount } = req.body || {};
  if (!userId || !loanId) {
    return res.status(400).json({ error: 'Missing userId or loanId' });
  }
  const result = db.payLoanEmi(userId, { loanId, amount });
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  broadcastRiskEvent({
    type: 'BALANCES_RESET',
    users: db.getUsers()
  });
  res.json(result);
});

// 4. Behavioral Telemetry Ingestion (Called passively by CyberAuth Web SDK)
app.post('/api/v1/behavior/event', async (req, res) => {
  try {
    const { userId, sessionId, metrics } = req.body || {};
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid sessionId' });
    }

    const session = db.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found or expired' });
    }

    // Security Gate: If session was BLOCKED by attack detection or lockout,
    // do not allow passive background telemetry to casually overwrite the security block
    if (session.riskStatus === 'BLOCKED' || session.tier === 'high') {
      return res.status(200).json({
        status: 'blocked',
        riskScore: session.riskScore,
        tier: session.tier,
        action: session.action,
        reasonCodes: session.reasonCodes || ['PREVIOUSLY_BLOCKED'],
        modalityScores: session.modalityScores || {},
        shapFactors: session.shapFactors || []
      });
    }

    // 1. Score against ML Risk Engine
    const evaluation = await scoreSessionWindow({
      userId: userId || session.userId,
      sessionId,
      metrics: metrics || {}
    });

    // 2. Update session in datastore
    const updatedSession = db.updateSessionRisk(sessionId, evaluation, metrics);

    // Dynamic Cadence Decision: update user profile based on empirical observation
    let updatedUser = null;
    if (evaluation.cadenceDecision) {
      const u = db.getUser(session.userId);
      if (u) {
        u.cadenceProfile = evaluation.cadenceDecision;
        if (evaluation.isEnrolled) {
          u.enrolled = true;
        }
        db._save();
        updatedUser = u;
      }
    }

    // 3. Log audit on elevated risk
    if (evaluation.tier === 'high' || evaluation.tier === 'medium') {
      db.logAudit({
        type: evaluation.tier === 'high' ? 'RISK_TIER_HIGH' : 'RISK_TIER_MEDIUM',
        sessionId,
        userId: session.userId,
        riskScore: evaluation.riskScore,
        details: `Behavioral cadence deviation detected (${(evaluation.reasonCodes || []).join(', ')})`
      });
    }

    // 4. Real-time broadcast to SOC Security Consoles
    if (updatedSession) {
      broadcastRiskEvent({
        type: 'TELEMETRY_UPDATE',
        sessionId,
        session: updatedSession,
        evaluation,
        user: updatedUser,
        metrics: metrics || {}
      });
    }

    res.status(200).json({
      status: 'accepted',
      riskScore: evaluation.riskScore,
      tier: evaluation.tier,
      action: evaluation.action,
      reasonCodes: evaluation.reasonCodes || [],
      modalityScores: evaluation.modalityScores || {},
      botDetected: evaluation.botDetected || false,
      shapFactors: evaluation.shapFactors || []
    });
  } catch (err) {
    console.error('[CoreAPI] Ingestion error:', err.message);
    res.status(500).json({ error: 'Failed to process behavioral telemetry' });
  }
});

// 5. Digital Banking - Wire Transfer (Enforces Continuous Behavioral Biometrics & Multi-Layered Payment Fraud Model)
app.post('/api/v1/banking/transfer', async (req, res) => {
  const { sessionId, recipient, amount, note, metrics } = req.body || {};
  
  if (!sessionId) {
    return res.status(401).json({ error: 'Missing session ID' });
  }

  const session = db.getSession(sessionId);
  if (!session) {
    return res.status(401).json({ error: 'Session expired or not found' });
  }

  const user = db.getUser(session.userId);
  if (!user) {
    return res.status(404).json({ error: 'User account not found' });
  }

  // Strict Financial Validation: Prevent negative, NaN, zero, or exorbitant amounts
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Transfer amount must be a positive number greater than 0.' });
  }
  if (numAmount > 100000) {
    return res.status(400).json({ error: 'Transfer exceeds single transaction limit ($100,000).' });
  }

  if (!recipient || typeof recipient !== 'string' || recipient.trim().length < 3) {
    return res.status(400).json({ error: 'Recipient name/account must be at least 3 characters.' });
  }

  if (user.balance < numAmount) {
    return res.status(400).json({
      error: `Insufficient funds. Available balance: $${user.balance.toFixed(2)}, requested: $${numAmount.toFixed(2)}`
    });
  }

  // If session was already locked or hard-blocked:
  if (session.riskStatus === 'BLOCKED') {
    return res.status(403).json({
      decision: 'block',
      riskScore: session.riskScore || 0.95,
      tier: 'high',
      reason: 'Transaction blocked: Session has been locked due to high-risk malicious activity.',
      reasonCodes: session.reasonCodes || ['SESSION_LOCKED']
    });
  }

  // 1. Evaluate Multi-Layered Payment Fraud Model
  const recentTransfers = db.getRecentTransfers(session.userId, 45000, sessionId);
  const paymentEval = await scorePaymentTransaction({
    userId: session.userId,
    sessionId,
    recipient: recipient.trim(),
    amount: numAmount,
    note: note || '',
    currentBalance: user.balance,
    metrics: metrics || null,
    recentTransfers
  });

  // Calculate composite risk combining session telemetry state and payment evaluation
  const effectiveRisk = Math.max(session.riskScore || 0, paymentEval.paymentRiskScore || 0);
  
  // Combine reason codes
  const combinedReasonCodes = Array.from(new Set([
    ...(paymentEval.reasonCodes || []),
    ...(session.reasonCodes || [])
  ]));

  // Risk Decision Enforcement Gate:
  // HIGH RISK -> BLOCK (Account drain, mule beneficiary, zero-jitter bot, severe impostor cadence)
  if (paymentEval.action === 'block' || session.tier === 'high' || effectiveRisk >= 0.70) {
    session.tier = 'high';
    session.action = 'block';
    session.riskStatus = 'BLOCKED';
    session.riskScore = effectiveRisk;
    session.reasonCodes = combinedReasonCodes;
    db._save();

    const blockReason = paymentEval.shapFactors?.[0]?.desc ||
      (combinedReasonCodes.includes('ACCOUNT_DRAIN_RISK') ? 'Transaction blocked: Critical account drainage pattern detected.' :
       combinedReasonCodes.includes('MALICIOUS_BENEFICIARY_FLAGGED') ? 'Transaction blocked: Known mule or malicious beneficiary flagged.' :
       combinedReasonCodes.includes('BOT_REPLAY_DETECTED') ? 'Transaction blocked: Synthetic bot automation / zero-jitter injection detected.' :
       'Transaction blocked due to severe behavioral cadence mismatch or malicious activity.');

    db.logAudit({
      type: 'TRANSACTION_BLOCKED',
      sessionId,
      userId: session.userId,
      riskScore: effectiveRisk,
      details: `High risk transaction of $${numAmount.toFixed(2)} to ${recipient} blocked. Reason: ${combinedReasonCodes.join(', ')}`
    });

    broadcastRiskEvent({
      type: 'TRANSACTION_BLOCKED',
      sessionId,
      session,
      paymentEval
    });

    return res.status(403).json({
      decision: 'block',
      riskScore: effectiveRisk,
      tier: 'high',
      reason: blockReason,
      reasonCodes: combinedReasonCodes,
      shapFactors: paymentEval.shapFactors || [],
      componentScores: paymentEval.componentScores || {}
    });
  }

  // MEDIUM RISK -> STEP-UP (Moderate cadence deviation, elevated drain ratio, or unfamiliar external recipient)
  if (paymentEval.action === 'step_up' || session.tier === 'medium' || effectiveRisk >= 0.40) {
    session.tier = 'medium';
    session.action = 'step_up';
    session.riskScore = effectiveRisk;
    session.reasonCodes = combinedReasonCodes;
    db._save();

    const challengeReason = paymentEval.shapFactors?.[0]?.desc ||
      'Behavioral drift or elevated transaction risk detected. Two-factor inherence verification required (RBI 2025 / PSD3 compliance).';

    db.logAudit({
      type: 'STEP_UP_CHALLENGE',
      sessionId,
      userId: session.userId,
      riskScore: effectiveRisk,
      details: `Step-up authentication required for $${numAmount.toFixed(2)} transfer to ${recipient} (Risk: ${(effectiveRisk * 100).toFixed(1)}%)`
    });

    broadcastRiskEvent({
      type: 'STEP_UP_CHALLENGE',
      sessionId,
      session,
      paymentEval
    });

    return res.status(403).json({
      decision: 'step_up',
      riskScore: effectiveRisk,
      tier: 'medium',
      reason: challengeReason,
      reasonCodes: combinedReasonCodes,
      pendingTransfer: { recipient: recipient.trim(), amount: numAmount, note: note || '' },
      shapFactors: paymentEval.shapFactors || [],
      componentScores: paymentEval.componentScores || {}
    });
  }

  // LOW RISK -> ALLOW (Frictionless low-risk execution)
  try {
    const transfer = db.recordTransfer({
      id: `tx_${Date.now()}`,
      sessionId,
      userId: session.userId,
      recipient: recipient.trim(),
      amount: numAmount,
      note: note || '',
      timestamp: new Date().toISOString(),
      riskScore: effectiveRisk
    });

    session.riskScore = effectiveRisk;
    session.tier = 'low';
    session.action = 'allow';
    db._save();

    broadcastRiskEvent({
      type: 'TRANSACTION_COMPLETED',
      transfer,
      session,
      paymentEval
    });

    res.json({
      decision: 'allow',
      transfer,
      newBalance: user.balance,
      riskScore: effectiveRisk,
      message: 'Transfer completed successfully',
      shapFactors: paymentEval.shapFactors || [],
      componentScores: paymentEval.componentScores || {}
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5b. Live Payment Risk Pre-Evaluation (Pre-Flight Assessment)
app.post('/api/v1/banking/evaluate-payment', async (req, res) => {
  try {
    const { sessionId, recipient, amount, note, metrics } = req.body || {};
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing session ID' });
    }
    const session = db.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    const user = db.getUser(session.userId);
    const numAmount = Number(amount) || 0;

    const recentTransfers = db.getRecentTransfers(session.userId, 45000, sessionId);
    const paymentEval = await scorePaymentTransaction({
      userId: session.userId,
      sessionId,
      recipient: String(recipient || '').trim(),
      amount: numAmount,
      note: String(note || ''),
      currentBalance: user ? user.balance : 10000,
      metrics: metrics || null,
      recentTransfers
    });

    const effectiveRisk = Math.max(session.riskScore || 0, paymentEval.paymentRiskScore || 0);

    res.json({
      ...paymentEval,
      effectiveRisk,
      sessionTier: session.tier
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Step-Up OTP Verification with Attack Attempt Limiting
app.post('/api/v1/banking/verify-stepup', (req, res) => {
  const { sessionId, otp, transferData } = req.body || {};
  const session = db.getSession(sessionId);

  if (!session) {
    return res.status(401).json({ error: 'Session expired or not found' });
  }

  session.stepUpAttempts = (session.stepUpAttempts || 0) + 1;

  // Lock out session after 3 consecutive wrong OTP attempts
  if (session.stepUpAttempts > 3) {
    session.tier = 'high';
    session.action = 'block';
    session.riskStatus = 'BLOCKED';
    session.riskScore = 0.95;
    db._save();

    db.logAudit({
      type: 'STEP_UP_LOCKED',
      sessionId,
      userId: session.userId,
      riskScore: 0.95,
      details: 'Session locked after exceeding maximum failed OTP attempts'
    });

    broadcastRiskEvent({ type: 'SESSION_LOCKED', sessionId, session });
    return res.status(403).json({ error: 'Session locked due to multiple failed verification attempts. Contact support.' });
  }

  // Valid standard OTP is 123456
  const cleanOtp = String(otp || '').trim();
  if (cleanOtp !== '123456') {
    const remaining = 3 - session.stepUpAttempts;
    return res.status(400).json({
      error: `Invalid verification code. ${remaining > 0 ? `${remaining} attempts remaining.` : 'Account locked.'}`
    });
  }

  // OTP verified successfully: Gated baseline update (prevents model poisoning, §6.4)
  db.resolveStepUp(sessionId);

  let executedTransfer = null;
  const user = db.getUser(session.userId);

  if (transferData && typeof transferData === 'object') {
    const tAmount = Number(transferData.amount);
    if (Number.isFinite(tAmount) && tAmount > 0 && user && user.balance >= tAmount) {
      executedTransfer = db.recordTransfer({
        id: `tx_${Date.now()}`,
        sessionId,
        userId: session.userId,
        recipient: String(transferData.recipient || 'Transfer Recipient').trim(),
        amount: tAmount,
        note: String(transferData.note || ''),
        timestamp: new Date().toISOString(),
        riskScore: session.riskScore
      });
    }
  }

  broadcastRiskEvent({
    type: 'STEP_UP_RESOLVED',
    sessionId,
    session,
    transfer: executedTransfer
  });

  res.json({
    status: 'verified',
    message: 'Step-up authentication verified. Baseline protected from poisoning.',
    transfer: executedTransfer,
    newBalance: user ? user.balance : null
  });
});

// 6b. Enroll / Learn User Behavioral Profile from live interaction
app.post('/api/v1/users/:userId/enroll', async (req, res) => {
  try {
    const { userId } = req.params;
    const { samples, resetExisting } = req.body || {};

    if (!samples || !Array.isArray(samples) || samples.length === 0) {
      return res.status(400).json({ error: 'At least one behavioral telemetry batch required for enrollment' });
    }

    const user = db.getUser(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const enrollResult = await enrollUserProfile({
      userId: user.id,
      samples,
      resetExisting: Boolean(resetExisting)
    });

    user.enrolled = true;
    if (enrollResult.cadenceDecision) {
      user.cadenceProfile = enrollResult.cadenceDecision;
    } else if (enrollResult.baselines?.means) {
      const m = enrollResult.baselines.means;
      const d = Math.round(m.dwellTimeMean || 75);
      const f = Math.round(m.flightTimeMean || 140);
      user.cadenceProfile = `Learned Profile: (Dwell ~${d}ms, Flight ~${f}ms)`;
    }
    db._save();

    db.logAudit({
      type: 'PROFILE_ENROLLED',
      userId: user.id,
      details: `User behavioral rhythm learned & enrolled (${enrollResult.sampleCount} batches calibrated)`
    });

    broadcastRiskEvent({
      type: 'PROFILE_ENROLLED',
      userId: user.id,
      user,
      enrollResult
    });

    res.json({
      status: 'enrolled',
      message: `Behavioral profile for ${user.name} successfully learned and active in AI Risk Engine.`,
      user,
      enrollResult
    });
  } catch (err) {
    console.error('[CoreAPI] Enrollment error:', err.message);
    res.status(500).json({ error: 'Failed to enroll behavioral profile' });
  }
});

// 7. Reset User Account Balances
app.post('/api/v1/banking/reset-balances', (req, res) => {
  try {
    const updatedUsers = db.resetUserBalances();
    broadcastRiskEvent({
      type: 'BALANCES_RESET',
      users: updatedUsers
    });
    res.json({
      status: 'ok',
      message: 'User account balances reset successfully.',
      users: updatedUsers
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Get All Active Sessions
app.get('/api/v1/sessions', (req, res) => {
  res.json(db.getAllSessions());
});

// 8. Audit Logs Endpoint
app.get('/api/v1/audit-logs', (req, res) => {
  res.json(db.getAuditLogs());
});

// 9. Biometric Evaluation Benchmark (FAR / FRR / EER)
app.get('/api/v1/metrics/roc-eer', async (req, res) => {
  const data = await fetchBenchmarkMetrics();
  res.json(data);
});

// 10. Simulate Impostor / Red-Team Attack (For Live Demonstration)
app.post('/api/v1/simulate/attack', async (req, res) => {
  try {
    const { sessionId, impostorType } = req.body || {};
    if (!sessionId) {
      return res.status(400).json({ error: 'Missing sessionId' });
    }

    const session = db.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const attackSim = await simulateImpostorAttack({
      targetUserId: session.userId,
      impostorType: impostorType || 'fast_typist'
    });

    // Apply attack evaluation to current session
    const updated = db.updateSessionRisk(sessionId, attackSim.evaluation, attackSim.simulatedMetrics);

    db.logAudit({
      type: 'SIMULATED_ATTACK',
      sessionId,
      userId: session.userId,
      riskScore: attackSim.evaluation.riskScore,
      details: `Simulated attack [${impostorType}]: ${attackSim.evaluation.action.toUpperCase()} triggered`
    });

    if (updated) {
      broadcastRiskEvent({
        type: 'ATTACK_SIMULATED',
        sessionId,
        session: updated,
        impostorType,
        evaluation: attackSim.evaluation
      });
    }

    res.json({ status: 'attack_simulated', ...attackSim });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4002;
server.listen(PORT, () => {
  console.log(`[CyberAuth Core API] Listening on http://localhost:${PORT}`);
  console.log(`[CyberAuth WebSocket] Streaming on ws://localhost:${PORT}/ws/risk-feed`);
});
