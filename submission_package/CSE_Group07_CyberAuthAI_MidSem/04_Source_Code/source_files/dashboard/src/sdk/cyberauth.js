/**
 * CyberAuth AI - Web SDK (Browser Integration Edition)
 * Passive behavioral biometrics capture engine.
 * Hardened with idle pause filtering, stuck key purge, and multi-monitor jump handling.
 */

const SENSITIVE_KEYWORDS = [
  'password', 'passwd', 'pwd', 'pin', 'cvv', 'cvc', 'card', 'credit',
  'debit', 'pan', 'ssn', 'secret', 'token', 'otp', 'authcode', 'twofactor',
  'passcode', 'securitycode'
];

export function isSensitiveInput(target) {
  if (!target || !(target instanceof HTMLElement)) return false;
  if (target.hasAttribute('data-cyberauth-ignore')) return true;
  
  const type = (target.getAttribute('type') || '').toLowerCase();
  if (type === 'password' || type === 'hidden') return true;

  const name = (target.getAttribute('name') || '').toLowerCase();
  const id = (target.getAttribute('id') || '').toLowerCase();
  const autocomplete = (target.getAttribute('autocomplete') || '').toLowerCase();
  const ariaLabel = (target.getAttribute('aria-label') || '').toLowerCase();
  const placeholder = (target.getAttribute('placeholder') || '').toLowerCase();
  const className = (typeof target.className === 'string' ? target.className : '').toLowerCase();

  if (
    autocomplete.includes('password') ||
    autocomplete.includes('one-time-code') ||
    autocomplete.includes('cc-')
  ) {
    return true;
  }

  return SENSITIVE_KEYWORDS.some(term => 
    name.includes(term) || 
    id.includes(term) || 
    ariaLabel.includes(term) ||
    placeholder.includes(term) ||
    className.includes(term)
  );
}

export function classifyKey(event) {
  const key = event.key;
  if (!key) return 'special';
  if (key === 'Backspace' || key === 'Delete') return 'backspace';
  if (key === ' ' || key === 'Spacebar') return 'space';
  if (key === 'Enter' || key === 'Tab' || key.startsWith('Arrow')) return 'navigation';
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(key)) return 'modifier';
  if (/^[a-zA-Z]$/.test(key)) return 'alpha';
  if (/^[0-9]$/.test(key)) return 'digit';
  if (/^[.,!?;:'"()\-/@#%&*+=]$/.test(key)) return 'punctuation';
  return 'special';
}

function calculateStats(arr) {
  if (!arr || arr.length === 0) return { mean: 0, std: 0, max: 0, min: 0, count: 0 };
  const valid = arr.filter(v => Number.isFinite(v) && v >= 0);
  if (valid.length === 0) return { mean: 0, std: 0, max: 0, min: 0, count: 0 };
  
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const variance = valid.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / valid.length;
  const max = Math.max(...valid);
  const min = Math.min(...valid);
  return {
    mean: Math.round(mean * 10) / 10,
    std: Math.round(Math.sqrt(variance) * 10) / 10,
    max: Math.round(max * 100) / 100,
    min: Math.round(min * 100) / 100,
    count: valid.length
  };
}

export class CyberAuthSDK {
  constructor({ endpoint, userId, sessionId, flushInterval = 2500, onTelemetry = null, getContextMetadata = null }) {
    this.endpoint = endpoint;
    this.userId = userId;
    this.sessionId = sessionId;
    this.flushInterval = flushInterval;
    this.onTelemetry = onTelemetry;
    this.getContextMetadata = getContextMetadata;

    this.keystrokes = [];
    this.mousePoints = [];
    this.clicks = [];
    this.responseTimes = [];
    this.activeKeyDowns = new Map();
    this.lastKeyUpTimestamp = null;
    this.lastKeyDownTimestamp = null;
    this.lastInteractionTimestamp = performance.now();
    this.lastTargetFocusTimestamp = null;
    this._lastMouseDown = null;
    this.isFlushing = false;
    this.isPaused = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onFocusIn = this._onFocusIn.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);

    window.addEventListener('keydown', this._onKeyDown, { passive: true });
    window.addEventListener('keyup', this._onKeyUp, { passive: true });
    window.addEventListener('mousemove', this._onMouseMove, { passive: true });
    window.addEventListener('mousedown', this._onMouseDown, { passive: true });
    window.addEventListener('mouseup', this._onMouseUp, { passive: true });
    window.addEventListener('focusin', this._onFocusIn, { passive: true });
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);

    this.timer = setInterval(() => this.flush(), this.flushInterval);
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
  }

  setSession(sessionId, userId = null) {
    this.sessionId = sessionId;
    if (userId) this.userId = userId;
    this.activeKeyDowns.clear();
    this.lastKeyUpTimestamp = null;
    this.lastKeyDownTimestamp = null;
    this.lastInteractionTimestamp = performance.now();
    this.lastTargetFocusTimestamp = null;
    this.clicks = [];
    this.responseTimes = [];
    this.isPaused = false;
  }

  _onBlur() {
    // Purge any stuck keys when user switches away from the window
    this.activeKeyDowns.clear();
    this.lastKeyUpTimestamp = null;
    this.lastKeyDownTimestamp = null;
    this._lastMouseDown = null;
  }

  _onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      this.activeKeyDowns.clear();
      this.lastKeyUpTimestamp = null;
      this.lastKeyDownTimestamp = null;
      this._lastMouseDown = null;
      this.flush();
    }
  }

  _onMouseDown(e) {
    if (this.isPaused) return;
    this._lastMouseDown = {
      t: performance.now(),
      x: e.clientX,
      y: e.clientY,
      button: e.button
    };
  }

  _onMouseUp(e) {
    if (this.isPaused) return;
    const now = performance.now();
    if (this._lastMouseDown) {
      const clickDwell = now - this._lastMouseDown.t;
      this._lastMouseDown = null;
      // Filter out stuck holding clicks > 2000ms
      if (clickDwell >= 0 && clickDwell < 2000) {
        this.clicks.push(Math.round(clickDwell * 10) / 10);
      }
    }

    // Reaction & deliberation latency between interactions
    if (this.lastInteractionTimestamp) {
      const delta = now - this.lastInteractionTimestamp;
      if (delta > 80 && delta < 5000) {
        this.responseTimes.push(Math.round(delta));
      }
    }
    this.lastInteractionTimestamp = now;
  }

  _onFocusIn(e) {
    if (this.isPaused) return;
    this.lastTargetFocusTimestamp = performance.now();
  }

  _onKeyDown(e) {
    if (this.isPaused) return;
    if (isSensitiveInput(e.target)) return;
    if (e.repeat) return;

    const now = performance.now();
    let flightTime = 0;

    // Response time: deliberation latency from focusing an input to typing first key
    if (this.lastTargetFocusTimestamp) {
      const focusToKeyLatency = now - this.lastTargetFocusTimestamp;
      this.lastTargetFocusTimestamp = null;
      if (focusToKeyLatency > 60 && focusToKeyLatency < 6000) {
        this.responseTimes.push(Math.round(focusToKeyLatency));
      }
    } else if (this.lastInteractionTimestamp) {
      const delta = now - this.lastInteractionTimestamp;
      if (delta > 100 && delta < 5000) {
        this.responseTimes.push(Math.round(delta));
      }
    }
    this.lastInteractionTimestamp = now;

    if (this.lastKeyUpTimestamp) {
      const rawFlight = now - this.lastKeyUpTimestamp;
      // Filter out long pauses: active digraph transitions are under 600ms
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

      // Ignore stuck keys held over 1500ms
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
    if (this._lastMouseSample && now - this._lastMouseSample < 45) return;
    this._lastMouseSample = now;

    this.mousePoints.push({ x: e.clientX, y: e.clientY, t: now });
    if (this.mousePoints.length > 50) this.mousePoints.shift();
  }

  async flush() {
    if (this.isFlushing || this.isPaused) return;
    if (this.keystrokes.length === 0 && this.mousePoints.length < 2 && this.clicks.length === 0) return;

    this.isFlushing = true;
    const capturedKeys = [...this.keystrokes];
    const capturedMouse = [...this.mousePoints];
    const capturedClicks = [...this.clicks];
    const capturedResponseTimes = [...this.responseTimes];

    this.keystrokes = [];
    this.mousePoints = [];
    this.clicks = [];
    this.responseTimes = [];

    const dwellTimes = capturedKeys.map(k => k.dwellTime).filter(d => d > 0);
    // Only include flight times from active continuous digraphs
    const flightTimes = capturedKeys.map(k => k.flightTime).filter(f => f > 0);

    const dwellStats = calculateStats(dwellTimes);
    const flightStats = calculateStats(flightTimes);
    const clickStats = calculateStats(capturedClicks);
    const responseStats = calculateStats(capturedResponseTimes);

    // Mouse velocity, acceleration & straightness with jump filtering
    let totalDist = 0;
    const velocities = [];
    const accelerations = [];
    let pauseCount = 0;

    for (let i = 1; i < capturedMouse.length; i++) {
      const p1 = capturedMouse[i - 1];
      const p2 = capturedMouse[i];
      const dt = Math.max(1, p2.t - p1.t);
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Filter multi-monitor screen jump teleports
      if (dist < 2500) {
        totalDist += dist;
        const v = dist / dt;
        velocities.push(v);

        // Detect micro-pauses during motion
        if (v < 0.05 && dt > 100) {
          pauseCount++;
        }

        if (velocities.length >= 2) {
          const prevV = velocities[velocities.length - 2];
          const accel = Math.abs(v - prevV) / dt;
          if (accel < 5.0) {
            accelerations.push(accel);
          }
        }
      }
    }
    const velStats = calculateStats(velocities);
    const accelStats = calculateStats(accelerations);

    let straightness = 1.0;
    if (capturedMouse.length >= 2 && totalDist > 0) {
      const pStart = capturedMouse[0];
      const pEnd = capturedMouse[capturedMouse.length - 1];
      const direct = Math.sqrt(Math.pow(pEnd.x - pStart.x, 2) + Math.pow(pEnd.y - pStart.y, 2));
      straightness = Math.min(1.0, direct / totalDist);
    }
    const curvature = straightness > 0.05 ? Math.round((1.0 / straightness) * 100) / 100 : 1.0;

    const contextMeta = (typeof this.getContextMetadata === 'function') ? (this.getContextMetadata() || {}) : {};

    const payload = {
      userId: this.userId,
      sessionId: this.sessionId,
      clientTimestamp: Date.now(),
      metrics: {
        keystrokeCount: capturedKeys.length,
        dwellTimeMean: dwellStats.mean,
        dwellTimeStd: dwellStats.std,
        flightTimeMean: flightStats.mean,
        flightTimeStd: flightStats.std,
        // Click dynamics (contact dwell time)
        clickDwellMean: clickStats.mean,
        clickDwellStd: clickStats.std,
        clickCount: clickStats.count,
        // Response / deliberation latency
        responseTimeMs: responseStats.mean > 0 ? Math.round(responseStats.mean) : (capturedClicks.length > 0 || capturedKeys.length > 0 ? 320 : 0),
        responseTimeStd: responseStats.std,
        // Enhanced cursor movement dynamics
        mouseAvgVelocity: velStats.mean,
        mouseMaxVelocity: velStats.max || 0,
        mouseStraightness: Math.round(straightness * 100) / 100,
        mouseCurvature: curvature,
        mouseAcceleration: accelStats.max || 0,
        mousePauseCount: pauseCount,
        mouseJitter: velStats.std,
        ...contextMeta
      }
    };

    if (this.onTelemetry) {
      this.onTelemetry(payload);
    }

    try {
      if (this.endpoint) {
        await fetch(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
    } catch (e) {
      console.warn('[SDK] sync issue:', e.message);
    } finally {
      this.isFlushing = false;
    }
  }

  destroy() {
    if (this.timer) clearInterval(this.timer);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('focusin', this._onFocusIn);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }
}
