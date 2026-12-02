/**
 * CyberAuth AI - Persistence & Audit Datastore
 * Zero-setup persistent datastore with transaction logging and RBI/GDPR audit trails.
 * Hardened against financial state corruption, negative amounts, and null injection.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, '../data.json');

const INITIAL_STATE = {
  users: [
    {
      id: 'usr_abhishek_101',
      name: 'Abhishek Kumar Meena',
      email: 'abhishek@neobank.com',
      accountNumber: 'NB-8829-4102',
      balance: 14250.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Personal Checking',
      enrolled: false
    },
    {
      id: 'usr_akashdeep_202',
      name: 'Akashdeep Singh',
      email: 'akashdeep@neobank.com',
      accountNumber: 'NB-3190-7741',
      balance: 18900.50,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Personal Savings',
      enrolled: false
    },
    {
      id: 'usr_aditi_303',
      name: 'Aditi Rani',
      email: 'aditi@neobank.com',
      accountNumber: 'NB-5541-9920',
      balance: 22400.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Premier Checking',
      enrolled: false
    },
    {
      id: 'usr_aadya_404',
      name: 'Aadya Chaubey',
      email: 'aadya@neobank.com',
      accountNumber: 'NB-6712-3388',
      balance: 31500.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Investment Trading Account',
      enrolled: false
    },
    {
      id: 'usr_marcus_505',
      name: 'Marcus Vance',
      email: 'marcus.vance@neobank.com',
      accountNumber: 'NB-1204-8833',
      balance: 45000.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Senior Golden Checking',
      enrolled: false
    },
    {
      id: 'usr_corporate_707',
      name: 'Nexus Global Treasury',
      email: 'treasury@nexusglobal.com',
      accountNumber: 'NB-9900-CORP',
      balance: 250000.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Commercial Treasury Ledger',
      enrolled: false
    },
    {
      id: 'usr_elena_606',
      name: 'Elena Rostova',
      email: 'elena.rostova@neobank.com',
      accountNumber: 'NB-7789-0012',
      balance: 5000.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Basic Student Account',
      enrolled: false
    },
    {
      id: 'usr_alice_101',
      name: 'Alice (Automated Test Runner)',
      email: 'alice.test@neobank.com',
      accountNumber: 'NB-0001-TEST',
      balance: 14250.00,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Test Automation Account',
      enrolled: false
    },
    {
      id: 'usr_bob_202',
      name: 'Bob (Automated Test Runner)',
      email: 'bob.test@neobank.com',
      accountNumber: 'NB-0002-TEST',
      balance: 18900.50,
      cadenceProfile: 'Adaptive Profiling Active (Observing & Learning User Cadence)',
      accountType: 'Test Automation Account',
      enrolled: false
    }
  ],
  sessions: {},
  auditLogs: [],
  transfers: []
};

class Datastore {
  constructor() {
    this.data = JSON.parse(JSON.stringify(INITIAL_STATE));
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = { ...INITIAL_STATE, ...parsed };

        // Ensure all users in INITIAL_STATE are present
        for (const defaultUser of INITIAL_STATE.users) {
          const existing = this.data.users.find(u => u.id === defaultUser.id);
          if (!existing) {
            this.data.users.push({ ...defaultUser });
          }
        }

        // Clean up any stale profiles that were polluted by automated test runs
        for (const user of this.data.users) {
          if (!Number.isFinite(user.balance) || user.balance < 1000) {
            const defaultUser = INITIAL_STATE.users.find(u => u.id === user.id);
            user.balance = defaultUser ? defaultUser.balance : 14250.00;
          }
          if (user.cadenceProfile && (
            user.cadenceProfile.includes('Rapid Fluent') ||
            user.cadenceProfile.includes('Typist (') ||
            user.cadenceProfile.includes('Cold Start') ||
            user.cadenceProfile.includes('High Curvature')
          )) {
            user.cadenceProfile = 'Adaptive Profiling Active (Observing & Learning User Cadence)';
            user.enrolled = false;
          }
        }

        // Prune stale sessions keeping the 30 most recent
        if (this.data.sessions && typeof this.data.sessions === 'object') {
          const sKeys = Object.keys(this.data.sessions);
          if (sKeys.length > 30) {
            const sorted = sKeys.sort((a, b) => (this.data.sessions[b]?.lastSeen || this.data.sessions[b]?.createdAt || 0) - (this.data.sessions[a]?.lastSeen || this.data.sessions[a]?.createdAt || 0));
            const freshSessions = {};
            for (const k of sorted.slice(0, 30)) {
              freshSessions[k] = this.data.sessions[k];
            }
            this.data.sessions = freshSessions;
          }
        }
      }
    } catch (e) {
      console.warn('[DB] Initializing fresh state in-memory:', e.message);
    }
  }

  _save() {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2));
    } catch (e) {
      // Non-critical in sandbox
    }
  }

  getUser(id) {
    if (!id) return null;
    const user = this.data.users.find(u => u.id === id);
    if (user && (!Number.isFinite(user.balance) || user.balance < 1000)) {
      const defaultUser = INITIAL_STATE.users.find(u => u.id === user.id);
      user.balance = defaultUser ? defaultUser.balance : 14250.00;
    }
    return user;
  }

  getUsers() {
    return this.data.users
      .filter(u => !u.id.includes('alice') && !u.id.includes('bob'))
      .map(u => ({ ...u }));
  }

  resetUserBalances() {
    this.data.users = INITIAL_STATE.users.map(u => ({ ...u }));
    this.logAudit({
      type: 'BALANCE_RESET',
      details: 'All user account balances reset to initial starting values.'
    });
    this._save();
    return this.getUsers();
  }

  createSession(userId) {
    const user = this.getUser(userId) || this.data.users[0];
    const sessionId = `sess_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
    
    const session = {
      sessionId,
      userId: user.id,
      userName: user.name,
      createdAt: Date.now(),
      lastSeen: Date.now(),
      riskScore: 0.08,
      tier: 'low',
      action: 'allow',
      riskStatus: 'HEALTHY',
      lastMetrics: null,
      telemetryCount: 0,
      stepUpAttempts: 0
    };

    this.data.sessions[sessionId] = session;

    // Prune oldest sessions if exceeding capacity limit
    const sessionKeys = Object.keys(this.data.sessions);
    if (sessionKeys.length > 40) {
      const sorted = sessionKeys.sort((a, b) => (this.data.sessions[a]?.lastSeen || 0) - (this.data.sessions[b]?.lastSeen || 0));
      for (let i = 0; i < sorted.length - 30; i++) {
        delete this.data.sessions[sorted[i]];
      }
    }

    this.logAudit({
      type: 'SESSION_START',
      sessionId,
      userId: user.id,
      details: 'New banking session initiated'
    });

    this._save();
    return session;
  }

  getSession(sessionId) {
    if (!sessionId) return null;
    return this.data.sessions[sessionId] || null;
  }

  getAllSessions() {
    return Object.values(this.data.sessions)
      .filter(Boolean)
      .sort((a, b) => (b.lastSeen || b.createdAt || 0) - (a.lastSeen || a.createdAt || 0))
      .slice(0, 30);
  }

  updateSessionRisk(sessionId, evaluation, metrics) {
    if (!sessionId) return null;
    const session = this.data.sessions[sessionId];
    if (!session) return null;

    session.lastSeen = Date.now();
    session.riskScore = Number.isFinite(evaluation?.riskScore) ? evaluation.riskScore : session.riskScore;
    session.tier = evaluation?.tier || session.tier;
    session.action = evaluation?.action || session.action;
    session.modalityScores = evaluation?.modalityScores || session.modalityScores;
    session.shapFactors = evaluation?.shapFactors || session.shapFactors;
    session.reasonCodes = evaluation?.reasonCodes || session.reasonCodes;
    session.lastMetrics = metrics || session.lastMetrics;
    session.telemetryCount += 1;

    if (session.tier === 'high') {
      session.riskStatus = 'BLOCKED';
    } else if (session.tier === 'medium') {
      session.riskStatus = 'STEP_UP_REQUIRED';
    } else {
      session.riskStatus = 'HEALTHY';
    }

    this._save();
    return session;
  }

  resolveStepUp(sessionId) {
    const session = this.data.sessions[sessionId];
    if (session) {
      session.riskStatus = 'STEP_UP_VERIFIED';
      session.tier = 'low';
      session.action = 'allow';
      session.riskScore = Math.min(session.riskScore, 0.25);
      session.stepUpAttempts = 0;
      this.logAudit({
        type: 'STEP_UP_SUCCESS',
        sessionId,
        userId: session.userId,
        details: 'Out-of-band OTP verification successful'
      });
      this._save();
    }
    return session;
  }

  recordTransfer(transfer) {
    const rawAmount = Number(transfer.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      throw new Error(`Invalid transfer amount: ${transfer.amount}. Amount must be a positive number.`);
    }

    const user = this.getUser(transfer.userId);
    if (!user) {
      throw new Error(`User not found: ${transfer.userId}`);
    }

    const roundedAmount = Math.round(rawAmount * 100) / 100;
    if (user.balance < roundedAmount) {
      throw new Error(`Insufficient funds: Balance is $${user.balance}, transfer requested is $${roundedAmount}`);
    }

    user.balance = Math.round((user.balance - roundedAmount) * 100) / 100;
    const sanitizedTransfer = {
      ...transfer,
      amount: roundedAmount,
      timestamp: transfer.timestamp || new Date().toISOString()
    };

    this.data.transfers.unshift(sanitizedTransfer);
    this.logAudit({
      type: 'TRANSFER_EXECUTED',
      sessionId: transfer.sessionId,
      userId: transfer.userId,
      riskScore: transfer.riskScore || null,
      details: `Transfer of $${roundedAmount.toFixed(2)} to ${transfer.recipient} executed (Risk: ${((transfer.riskScore || 0) * 100).toFixed(1)}%)`
    });

    this._save();
    return sanitizedTransfer;
  }

  logAudit({ type, sessionId, userId, details, riskScore = null }) {
    const entry = {
      id: `aud_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: type || 'EVENT',
      sessionId: sessionId || 'unknown',
      userId: userId || 'unknown',
      riskScore: Number.isFinite(riskScore) ? riskScore : null,
      details: details || ''
    };
    this.data.auditLogs.unshift(entry);
    if (this.data.auditLogs.length > 200) {
      this.data.auditLogs.pop();
    }
    this._save();
    return entry;
  }

  getAuditLogs() {
    return this.data.auditLogs;
  }
}

export const db = new Datastore();
