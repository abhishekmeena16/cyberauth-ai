/**
 * CyberAuth AI - Frontend API Service
 */

import { API_BASE } from '../config/endpoints.js';

export async function getUsers() {
  const res = await fetch(`${API_BASE}/users`);
  return res.json();
}

export async function loginUser(userId) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  });
  return res.json();
}

export async function requestLoginOtp(payload) {
  const res = await fetch(`${API_BASE}/auth/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function loginWithOtp({ userId, otp }) {
  const res = await fetch(`${API_BASE}/auth/login-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, otp })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Authentication failed');
  }
  return data;
}

export async function getBankingTransactions(userId) {
  const res = await fetch(`${API_BASE}/banking/transactions?userId=${encodeURIComponent(userId || '')}`);
  return res.json();
}

export async function getBankingCashbacks(userId) {
  const res = await fetch(`${API_BASE}/banking/cashbacks?userId=${encodeURIComponent(userId || '')}`);
  return res.json();
}

export async function claimScratchCard({ userId, cardId }) {
  const res = await fetch(`${API_BASE}/banking/scratch-reward`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, cardId })
  });
  return res.json();
}

export async function getBankingInvestments(userId) {
  const res = await fetch(`${API_BASE}/banking/investments?userId=${encodeURIComponent(userId || '')}`);
  return res.json();
}

export async function getBankingLoans(userId) {
  const res = await fetch(`${API_BASE}/banking/loans?userId=${encodeURIComponent(userId || '')}`);
  return res.json();
}

export async function executeTransfer(transferData) {
  const res = await fetch(`${API_BASE}/banking/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(transferData)
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.reason || data.error || 'Transfer failed');
    error.status = res.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export async function evaluatePaymentRisk(payload) {
  try {
    const res = await fetch(`${API_BASE}/banking/evaluate-payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.warn('[API] evaluatePaymentRisk error:', err.message);
    return null;
  }
}

export async function verifyPin(payload) {
  const res = await fetch(`${API_BASE}/banking/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.reason || data.error || 'PIN verification failed');
    error.status = res.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export async function verifyStepUp(payload) {
  const res = await fetch(`${API_BASE}/banking/verify-stepup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.reason || data.error || 'Verification failed');
    error.status = res.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export async function getSmsNotifications(userId = '') {
  const res = await fetch(`${API_BASE}/notifications/sms?userId=${encodeURIComponent(userId || '')}`);
  return res.json();
}

export async function getSessions() {
  const res = await fetch(`${API_BASE}/sessions`);
  return res.json();
}

export async function getAuditLogs() {
  const res = await fetch(`${API_BASE}/audit-logs`);
  return res.json();
}

export async function getBenchmarkMetrics() {
  const res = await fetch(`${API_BASE}/metrics/roc-eer`);
  return res.json();
}

export async function simulateAttack({ sessionId, impostorType }) {
  const res = await fetch(`${API_BASE}/simulate/attack`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, impostorType })
  });
  return res.json();
}

export async function resetBalances() {
  const res = await fetch(`${API_BASE}/banking/reset-balances`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  return res.json();
}

export async function enrollUser(userId, { samples, pinSamples = null, resetExisting = false }) {
  const res = await fetch(`${API_BASE}/users/${userId}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ samples, pinSamples, resetExisting })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to enroll behavioral profile');
  }
  return data;
}

export async function resetUserProfiles(userId = null) {
  const res = await fetch(`${API_BASE}/users/reset-profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to reset user profile');
  }
  return data;
}

export async function loginWithCredentials({ identifier, password }) {
  const res = await fetch(`${API_BASE}/auth/login-credentials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier, password })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Authentication failed');
  }
  return data;
}

export async function getBankingCards(userId) {
  const res = await fetch(`${API_BASE}/banking/cards?userId=${encodeURIComponent(userId || '')}`);
  return res.json();
}

export async function toggleCardStatus({ userId, cardId, action, value }) {
  const res = await fetch(`${API_BASE}/banking/cards/toggle-status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, cardId, action, value })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to update card status');
  }
  return data;
}

export async function applyForCard({ userId, cardType, cardTier, network }) {
  const res = await fetch(`${API_BASE}/banking/cards/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, cardType, cardTier, network })
  });
  return res.json();
}

export async function applyForLoan({ userId, loanType, amount, tenureMonths, goldGrams, title }) {
  const res = await fetch(`${API_BASE}/banking/loans/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, loanType, amount, tenureMonths, goldGrams, title })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to submit loan application');
  }
  return data;
}

export async function payLoanEmi({ userId, loanId, amount }) {
  const res = await fetch(`${API_BASE}/banking/loans/pay-emi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, loanId, amount })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to process EMI payment');
  }
  return data;
}

