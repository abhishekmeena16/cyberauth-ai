/**
 * CyberAuth AI - Web SDK
 * Real-time passive behavioral biometrics telemetry collector for digital banking.
 * Hardened with idle pause filtering, stuck key purge, and multi-monitor jump handling.
 */

import { isSensitiveInput, classifyKey } from './privacy.js';
import { calculateStats, analyzeMouseTrajectory } from './features.js';

export class CyberAuthSDK {
  /**
   * @param {Object} options
   * @param {string} options.endpoint - Ingestion API URL
   * @param {string} options.userId - Unique user identifier
   * @param {string} options.sessionId - Active banking session ID
   * @param {number} [options.flushInterval=2500] - Flush period in ms
   * @param {Function} [options.onTelemetry] - Optional callback whenever a batch flushes
   */
  constructor({ endpoint, userId, sessionId, flushInterval = 2500, onTelemetry = null }) {
    this.endpoint = endpoint;
    this.userId = userId;
    this.sessionId = sessionId;
    this.flushInterval = flushInterval;
    this.onTelemetry = onTelemetry;

    this.keystrokes = [];
    this.mousePoints = [];
    this.activeKeyDowns = new Map();
    this.lastKeyUpTimestamp = null;
    this.isFlushing = false;
    this.timer = null;

    this._bindEvents();
    this._startTimer();
  }

  setSession(sessionId, userId = null) {
    this.flush();
    this.sessionId = sessionId;
    if (userId) this.userId = userId;
    this.activeKeyDowns.clear();
    this.lastKeyUpTimestamp = null;
  }

  _bindEvents() {
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);

    window.addEventListener('keydown', this._onKeyDown, { passive: true });
    window.addEventListener('keyup', this._onKeyUp, { passive: true });
    window.addEventListener('mousemove', this._onMouseMove, { passive: true });
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
  }

  _onBlur() {
    this.activeKeyDowns.clear();
    this.lastKeyUpTimestamp = null;
  }

  _onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      this.activeKeyDowns.clear();
      this.lastKeyUpTimestamp = null;
      this.flush();
    }
  }

  _onKeyDown(e) {
    if (isSensitiveInput(e.target)) return;
    if (e.repeat) return;

    const now = performance.now();
    let flightTime = 0;

    if (this.lastKeyUpTimestamp) {
      const rawFlight = now - this.lastKeyUpTimestamp;
      // Filter out long idle reading pauses (>600ms) from active typing rhythm
      if (rawFlight > 0 && rawFlight < 600) {
        flightTime = rawFlight;
      }
    } else if (this.lastKeyDownTimestamp) {
      const rawDownDown = now - this.lastKeyDownTimestamp;
      if (rawDownDown > 0 && rawDownDown < 400) {
        flightTime = Math.max(20, rawDownDown - 60);
      }
    }

    this.lastKeyDownTimestamp = now;

    this.activeKeyDowns.set(e.code, {
      pressTime: now,
      flightTime,
      keyClass: classifyKey(e)
    });
  }

  _onKeyUp(e) {
    if (isSensitiveInput(e.target)) return;
    const now = performance.now();
    const keyData = this.activeKeyDowns.get(e.code);

    if (keyData) {
      const rawDwell = now - keyData.pressTime;
      this.lastKeyUpTimestamp = now;
      this.activeKeyDowns.delete(e.code);

      // Filter stuck keys held over 1500ms
      if (rawDwell > 0 && rawDwell < 1500) {
        this.keystrokes.push({
          keyClass: keyData.keyClass,
          dwellTime: Math.round(rawDwell * 10) / 10,
          flightTime: Math.round(keyData.flightTime * 10) / 10,
          t: Date.now()
        });
      }
    }
  }

  _onMouseMove(e) {
    const now = performance.now();
    if (this._lastMouseSample && now - this._lastMouseSample < 40) {
      return;
    }
    this._lastMouseSample = now;

    this.mousePoints.push({
      x: e.clientX,
      y: e.clientY,
      t: now
    });

    if (this.mousePoints.length > 80) {
      this.mousePoints.shift();
    }
  }

  _startTimer() {
    this.timer = setInterval(() => this.flush(), this.flushInterval);
  }

  async flush() {
    if (this.isFlushing) return;
    if (this.keystrokes.length === 0 && this.mousePoints.length < 2) return;

    this.isFlushing = true;
    const currentKeystrokes = [...this.keystrokes];
    const currentMousePoints = [...this.mousePoints];

    this.keystrokes = [];
    this.mousePoints = [];

    const dwellTimes = currentKeystrokes.map(k => k.dwellTime).filter(d => d > 0);
    const flightTimes = currentKeystrokes.map(k => k.flightTime).filter(f => f > 0);
    const dwellStats = calculateStats(dwellTimes);
    const flightStats = calculateStats(flightTimes);
    const mouseFeatures = analyzeMouseTrajectory(currentMousePoints);

    const payload = {
      userId: this.userId,
      sessionId: this.sessionId,
      clientTimestamp: Date.now(),
      metrics: {
        keystrokeCount: currentKeystrokes.length,
        dwellTimeMean: dwellStats.mean,
        dwellTimeStd: dwellStats.std,
        flightTimeMean: flightStats.mean,
        flightTimeStd: flightStats.std,
        mouseAvgVelocity: mouseFeatures.avgVelocity,
        mouseMaxVelocity: mouseFeatures.maxVelocity,
        mouseStraightness: mouseFeatures.straightness,
        mouseJitter: mouseFeatures.jitter
      },
      rawSamples: {
        keystrokes: currentKeystrokes.slice(0, 30),
        mouseCount: currentMousePoints.length
      }
    };

    if (this.onTelemetry) {
      try {
        this.onTelemetry(payload);
      } catch (err) {
        console.error('[CyberAuth SDK] onTelemetry error:', err);
      }
    }

    try {
      if (this.endpoint) {
        const body = JSON.stringify(payload);
        if (navigator.sendBeacon && body.length < 60000) {
          navigator.sendBeacon(this.endpoint, new Blob([body], { type: 'application/json' }));
        } else {
          await fetch(this.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true
          });
        }
      }
    } catch (err) {
      console.warn('[CyberAuth SDK] Ingestion sync warning:', err.message);
    } finally {
      this.isFlushing = false;
    }
  }

  destroy() {
    if (this.timer) clearInterval(this.timer);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }
}
