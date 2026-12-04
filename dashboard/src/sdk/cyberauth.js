/**
 * CyberAuth AI - Web SDK (Multi-Modal Behavioral & Spatial-Temporal Biometrics Engine)
 * Captures:
 *  - Keystroke timing vector: key press (dwell), key-up/key-down intervals (DD, UD, UU), rollover overlap
 *  - Spatial-temporal keyboard movement: physical key-pair Euclidean distance, Fitts distance-time ratio, cross-hand speedup
 *  - Cursor movement kinematics: velocity, path curvature, acceleration, transit micro-pauses, angular reversals, hover hesitation
 *  - PIN entry biometrics: inter-digit latency, press duration, normalized PIN rhythm signature, typing speed (zero PIN plaintext stored)
 *  - Contextual interaction signals: typing speed (CPS/WPM), backspace ratio, paste events, tab switches, cognitive reaction latency
 */

const SENSITIVE_KEYWORDS = [
  'password', 'passwd', 'pwd', 'pin', 'cvv', 'cvc', 'card', 'credit',
  'debit', 'pan', 'ssn', 'secret', 'token', 'otp', 'authcode', 'twofactor',
  'passcode', 'securitycode'
];

// Standard physical QWERTY layout map in key-pitch units (1 unit ~ 19mm) with stagger & hand assignment
const KEY_COORDS = {
  // Row 0: Number row
  Backquote: { x: 0.0, y: 0.0, hand: 'L' },
  Digit1: { x: 1.0, y: 0.0, hand: 'L' }, Digit2: { x: 2.0, y: 0.0, hand: 'L' },
  Digit3: { x: 3.0, y: 0.0, hand: 'L' }, Digit4: { x: 4.0, y: 0.0, hand: 'L' },
  Digit5: { x: 5.0, y: 0.0, hand: 'L' }, Digit6: { x: 6.0, y: 0.0, hand: 'R' },
  Digit7: { x: 7.0, y: 0.0, hand: 'R' }, Digit8: { x: 8.0, y: 0.0, hand: 'R' },
  Digit9: { x: 9.0, y: 0.0, hand: 'R' }, Digit0: { x: 10.0, y: 0.0, hand: 'R' },
  Minus: { x: 11.0, y: 0.0, hand: 'R' }, Equal: { x: 12.0, y: 0.0, hand: 'R' },
  Backspace: { x: 13.5, y: 0.0, hand: 'R' },
  // Row 1: Top alpha row (stagger +0.5)
  KeyQ: { x: 1.5, y: 1.0, hand: 'L' }, KeyW: { x: 2.5, y: 1.0, hand: 'L' },
  KeyE: { x: 3.5, y: 1.0, hand: 'L' }, KeyR: { x: 4.5, y: 1.0, hand: 'L' },
  KeyT: { x: 5.5, y: 1.0, hand: 'L' }, KeyY: { x: 6.5, y: 1.0, hand: 'R' },
  KeyU: { x: 7.5, y: 1.0, hand: 'R' }, KeyI: { x: 8.5, y: 1.0, hand: 'R' },
  KeyO: { x: 9.5, y: 1.0, hand: 'R' }, KeyP: { x: 10.5, y: 1.0, hand: 'R' },
  BracketLeft: { x: 11.5, y: 1.0, hand: 'R' }, BracketRight: { x: 12.5, y: 1.0, hand: 'R' },
  // Row 2: Home alpha row (stagger +0.75)
  KeyA: { x: 1.75, y: 2.0, hand: 'L' }, KeyS: { x: 2.75, y: 2.0, hand: 'L' },
  KeyD: { x: 3.75, y: 2.0, hand: 'L' }, KeyF: { x: 4.75, y: 2.0, hand: 'L' },
  KeyG: { x: 5.75, y: 2.0, hand: 'L' }, KeyH: { x: 6.75, y: 2.0, hand: 'R' },
  KeyJ: { x: 7.75, y: 2.0, hand: 'R' }, KeyK: { x: 8.75, y: 2.0, hand: 'R' },
  KeyL: { x: 9.75, y: 2.0, hand: 'R' }, Semicolon: { x: 10.75, y: 2.0, hand: 'R' },
  Quote: { x: 11.75, y: 2.0, hand: 'R' }, Enter: { x: 13.0, y: 2.0, hand: 'R' },
  // Row 3: Bottom alpha row (stagger +1.25)
  KeyZ: { x: 2.25, y: 3.0, hand: 'L' }, KeyX: { x: 3.25, y: 3.0, hand: 'L' },
  KeyC: { x: 4.25, y: 3.0, hand: 'L' }, KeyV: { x: 5.25, y: 3.0, hand: 'L' },
  KeyB: { x: 6.25, y: 3.0, hand: 'L' }, KeyN: { x: 7.25, y: 3.0, hand: 'R' },
  KeyM: { x: 8.25, y: 3.0, hand: 'R' }, Comma: { x: 9.25, y: 3.0, hand: 'R' },
  Period: { x: 10.25, y: 3.0, hand: 'R' }, Slash: { x: 11.25, y: 3.0, hand: 'R' },
  // Row 4: Spacebar
  Space: { x: 6.5, y: 4.0, hand: 'B' },
  // Numpad cluster
  Numpad7: { x: 15.5, y: 1.0, hand: 'R' }, Numpad8: { x: 16.5, y: 1.0, hand: 'R' }, Numpad9: { x: 17.5, y: 1.0, hand: 'R' },
  Numpad4: { x: 15.5, y: 2.0, hand: 'R' }, Numpad5: { x: 16.5, y: 2.0, hand: 'R' }, Numpad6: { x: 17.5, y: 2.0, hand: 'R' },
  Numpad1: { x: 15.5, y: 3.0, hand: 'R' }, Numpad2: { x: 16.5, y: 3.0, hand: 'R' }, Numpad3: { x: 17.5, y: 3.0, hand: 'R' },
  Numpad0: { x: 16.0, y: 4.0, hand: 'R' }
};

export function getKeyGeometry(code) {
  return KEY_COORDS[code] || null;
}

export function computeKeyPairDistance(codeA, codeB) {
  const a = getKeyGeometry(codeA);
  const b = getKeyGeometry(codeB);
  if (!a || !b) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    distance: Math.round(Math.sqrt(dx * dx + dy * dy) * 100) / 100,
    isCrossHand: a.hand !== 'B' && b.hand !== 'B' && a.hand !== b.hand
  };
}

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

export function classifyTypistSpeedBand(cpm) {
  const rate = Number(cpm) || 0;
  if (rate <= 0) return { label: 'Calibrating', range: 'Chars / min' };
  if (rate < 240) return { label: 'Slow Typist', range: '25 WPM × 5 = 125 chars/min' };
  if (rate <= 280) return { label: 'Balanced Typist', range: '240–280 chars/min' };
  if (rate <= 400) return { label: 'Fast Typist', range: '280–400 chars/min' };
  return { label: 'Ultra-Fast Burst', range: '> 400 chars/min' };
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

function calculateStats(arr, allowNegative = false) {
  if (!arr || arr.length === 0) return { mean: 0, std: 0, max: 0, min: 0, count: 0 };
  const valid = arr.filter(v => Number.isFinite(v) && (allowNegative || v >= 0));
  if (valid.length === 0) return { mean: 0, std: 0, max: 0, min: 0, count: 0 };

  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  const variance = valid.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / valid.length;
  const max = Math.max(...valid);
  const min = Math.min(...valid);
  return {
    mean: Math.round(mean * 100) / 100,
    std: Math.round(Math.sqrt(variance) * 100) / 100,
    max: Math.round(max * 100) / 100,
    min: Math.round(min * 100) / 100,
    count: valid.length
  };
}

function pearsonCorrelation(xs, ys) {
  if (!xs || !ys || xs.length < 3 || xs.length !== ys.length) return 0.0;
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  if (denom < 1e-6) return 0.0;
  return Math.round((num / denom) * 1000) / 1000;
}

/**
 * Dedicated PIN Behavioral Timing Sensor
 * Captures key press duration, key-up/key-down intervals, key-to-key distance & normalized rhythm signature
 * WITHOUT ever recording or storing the actual PIN characters.
 */
export class PinBiometricTracker {
  constructor() {
    this.reset();
  }

  reset() {
    this.activeKeys = new Map();
    this.events = [];
    this.lastDown = null;
    this.lastUp = null;
    this.lastCode = null;
    this.correctionCount = 0;
    this.startTimestamp = null;
  }

  onKeyDown(e) {
    if (!e || e.repeat) return;
    const now = performance.now();
    if (e.key === 'Backspace' || e.key === 'Delete') {
      this.correctionCount += 1;
      return;
    }
    if (!/^[0-9]$/.test(e.key)) return;

    if (this.startTimestamp === null) {
      this.startTimestamp = now;
    }

    const downDown = this.lastDown !== null ? Math.max(0, now - this.lastDown) : 0;
    const upDown = this.lastUp !== null ? (now - this.lastUp) : 0;
    const pair = this.lastCode ? computeKeyPairDistance(this.lastCode, e.code) : null;

    this.activeKeys.set(e.code, {
      downTime: now,
      downDown,
      upDown,
      distance: pair ? pair.distance : 1.0
    });
    this.lastDown = now;
    this.lastCode = e.code;
  }

  onKeyUp(e) {
    if (!e) return;
    const now = performance.now();
    const rec = this.activeKeys.get(e.code);
    if (!rec) return;

    this.activeKeys.delete(e.code);
    const dwell = Math.max(1, now - rec.downTime);
    const upUp = this.lastUp !== null ? Math.max(0, now - this.lastUp) : 0;
    this.lastUp = now;

    if (dwell < 1500) {
      this.events.push({
        dwell: Math.round(dwell * 10) / 10,
        downDown: Math.round(rec.downDown * 10) / 10,
        upDown: Math.round(rec.upDown * 10) / 10,
        upUp: Math.round(upUp * 10) / 10,
        distance: rec.distance,
        upTs: now
      });
    }
  }

  onVirtualPadTap(buttonIndex = 0) {
    const now = performance.now();
    if (this.startTimestamp === null) this.startTimestamp = now;
    const downDown = this.lastDown !== null ? Math.max(10, now - this.lastDown) : 0;
    this.lastDown = now;
    this.lastUp = now + 75;
    this.events.push({
      dwell: 75.0,
      downDown: Math.round(downDown * 10) / 10,
      upDown: Math.max(0, Math.round((downDown - 75) * 10) / 10),
      upUp: Math.round(downDown * 10) / 10,
      distance: 1.2,
      upTs: now + 75
    });
  }

  getMetrics() {
    if (this.events.length === 0) return null;

    const dwells = this.events.map(e => e.dwell).filter(v => v > 0);
    const interKeys = this.events.slice(1).map(e => e.downDown).filter(v => v > 0);
    const upDowns = this.events.slice(1).map(e => Math.max(0, e.upDown));
    const distances = this.events.slice(1).map(e => e.distance).filter(v => v >= 0);

    const dwellStats = calculateStats(dwells);
    const interStats = calculateStats(interKeys);
    const upDownStats = calculateStats(upDowns);
    const distStats = calculateStats(distances);

    const endTs = this.events[this.events.length - 1].upTs;
    const totalDurationMs = this.startTimestamp !== null
      ? Math.max(40, Math.round(endTs - this.startTimestamp))
      : Math.round(dwells.reduce((a, b) => a + b, 0) + interKeys.reduce((a, b) => a + b, 0));

    const sumInter = interKeys.reduce((a, b) => a + b, 0);
    const pinIntervals = sumInter > 0
      ? interKeys.map(v => Math.round((v / sumInter) * 1000) / 1000)
      : [0.33, 0.33, 0.34];

    const typingSpeed = totalDurationMs > 0
      ? Math.round((this.events.length / (totalDurationMs / 1000)) * 100) / 100
      : 0;

    return {
      pinLength: this.events.length,
      pinDwellMean: dwellStats.mean,
      pinDwellStd: dwellStats.std,
      pinInterKeyMean: interStats.mean,
      pinInterKeyStd: interStats.std,
      pinUpDownMean: upDownStats.mean,
      pinTotalDurationMs: totalDurationMs,
      pinTypingSpeed: typingSpeed,
      pinKeyDistanceMean: distStats.mean,
      pinIntervals,
      pinCorrectionCount: this.correctionCount
    };
  }
}

export class CyberAuthSDK {
  constructor({ endpoint, userId, sessionId, flushInterval = 2500, onTelemetry = null, onMouseLive = null, getContextMetadata = null }) {
    this.endpoint = endpoint;
    this.userId = userId;
    this.sessionId = sessionId;
    this.flushInterval = flushInterval;
    this.onTelemetry = onTelemetry;
    this.onMouseLive = onMouseLive;
    this.getContextMetadata = getContextMetadata;

    this.keystrokes = [];
    this.mousePoints = [];
    this._lastMouseLiveTs = 0;
    this.clicks = [];
    this.responseTimes = [];
    this.activeKeyDowns = new Map();
    this.lastKeyUpTimestamp = null;
    this.lastKeyDownTimestamp = null;
    this.lastKeyCode = null;
    this.lastKeyHand = null;
    this.lastInteractionTimestamp = performance.now();
    this.lastTargetFocusTimestamp = null;
    this.lastMouseMoveTs = null;
    this._lastMouseDown = null;
    this.backspaceCount = 0;
    this.pasteCount = 0;
    this.focusSwitchCount = 0;
    this.isFlushing = false;
    this.isPaused = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onFocusIn = this._onFocusIn.bind(this);
    this._onPaste = this._onPaste.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);

    window.addEventListener('keydown', this._onKeyDown, { passive: true });
    window.addEventListener('keyup', this._onKeyUp, { passive: true });
    window.addEventListener('mousemove', this._onMouseMove, { passive: true });
    window.addEventListener('mousedown', this._onMouseDown, { passive: true });
    window.addEventListener('mouseup', this._onMouseUp, { passive: true });
    window.addEventListener('focusin', this._onFocusIn, { passive: true });
    window.addEventListener('paste', this._onPaste, { passive: true });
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
    this.lastKeyCode = null;
    this.lastKeyHand = null;
    this.lastInteractionTimestamp = performance.now();
    this.lastTargetFocusTimestamp = null;
    this.clicks = [];
    this.responseTimes = [];
    this.backspaceCount = 0;
    this.pasteCount = 0;
    this.focusSwitchCount = 0;
    this.isPaused = false;
  }

  _onBlur() {
    this.activeKeyDowns.clear();
    this.lastKeyUpTimestamp = null;
    this.lastKeyDownTimestamp = null;
    this._lastMouseDown = null;
    if (!this.isPaused) {
      this.focusSwitchCount += 1;
    }
  }

  _onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      this.activeKeyDowns.clear();
      this.lastKeyUpTimestamp = null;
      this.lastKeyDownTimestamp = null;
      this._lastMouseDown = null;
      if (!this.isPaused) this.focusSwitchCount += 1;
      this.flush();
    }
  }

  _onPaste() {
    if (this.isPaused) return;
    this.pasteCount += 1;
  }

  _onMouseDown(e) {
    if (this.isPaused) return;
    const now = performance.now();
    const hoverPause = this.lastMouseMoveTs ? Math.max(0, Math.round(now - this.lastMouseMoveTs)) : 0;
    this._lastMouseDown = {
      t: now,
      x: e.clientX,
      y: e.clientY,
      button: e.button,
      hoverPause: hoverPause < 3000 ? hoverPause : 0
    };
  }

  _onMouseUp() {
    if (this.isPaused) return;
    const now = performance.now();
    if (this._lastMouseDown) {
      const clickDwell = now - this._lastMouseDown.t;
      const hoverPause = this._lastMouseDown.hoverPause || 0;
      this._lastMouseDown = null;
      if (clickDwell >= 0 && clickDwell < 2000) {
        this.clicks.push({
          dwell: Math.round(clickDwell * 10) / 10,
          hoverPause
        });
      }
    }

    if (this.lastInteractionTimestamp) {
      const delta = now - this.lastInteractionTimestamp;
      if (delta > 80 && delta < 5000) {
        this.responseTimes.push(Math.round(delta));
      }
    }
    this.lastInteractionTimestamp = now;
  }

  _onFocusIn() {
    if (this.isPaused) return;
    this.lastTargetFocusTimestamp = performance.now();
  }

  _onKeyDown(e) {
    if (this.isPaused) return;
    if (isSensitiveInput(e.target)) return;
    if (e.repeat) return;

    const now = performance.now();
    const keyClass = classifyKey(e);
    if (keyClass === 'backspace') {
      this.backspaceCount += 1;
    }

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

    // Inter-key Up-Down flight time (can be negative during fast rollover!)
    let flightTime = 0;
    let isOverlap = false;
    if (this.lastKeyUpTimestamp) {
      const rawFlight = now - this.lastKeyUpTimestamp;
      if (rawFlight > -250 && rawFlight < 800) {
        if (rawFlight < 0) {
          isOverlap = true;
          flightTime = 8; // Record minimal positive effective flight while tagging rollover
        } else {
          flightTime = rawFlight;
        }
      }
    } else if (this.lastKeyDownTimestamp) {
      const rawDownDown = now - this.lastKeyDownTimestamp;
      if (rawDownDown > 0 && rawDownDown < 600) {
        flightTime = Math.max(18, rawDownDown - 55);
      }
    }

    // Exact Down-Down interval
    let downDownTime = 0;
    if (this.lastKeyDownTimestamp) {
      const rawDD = now - this.lastKeyDownTimestamp;
      if (rawDD > 0 && rawDD < 1000) {
        downDownTime = rawDD;
      }
    }

    // Spatial distance & hand-switching between consecutive keys (zero plaintext leaked)
    let keyDistance = null;
    let isCrossHand = null;
    if (this.lastKeyCode && e.code !== this.lastKeyCode) {
      const pair = computeKeyPairDistance(this.lastKeyCode, e.code);
      if (pair) {
        keyDistance = pair.distance;
        isCrossHand = pair.isCrossHand;
      }
    }

    this.lastKeyDownTimestamp = now;
    this.lastKeyCode = e.code;

    this.activeKeyDowns.set(e.code, {
      pressTime: now,
      flightTime,
      downDownTime,
      isOverlap,
      keyDistance,
      isCrossHand,
      keyClass
    });
  }

  _onKeyUp(e) {
    if (isSensitiveInput(e.target)) return;
    const now = performance.now();
    const keyData = this.activeKeyDowns.get(e.code);

    if (keyData) {
      const rawDwell = now - keyData.pressTime;
      let upUpTime = 0;
      if (this.lastKeyUpTimestamp) {
        const rawUU = now - this.lastKeyUpTimestamp;
        if (rawUU > 0 && rawUU < 1000) {
          upUpTime = rawUU;
        }
      }

      this.lastKeyUpTimestamp = now;
      this.activeKeyDowns.delete(e.code);

      if (rawDwell > 0 && rawDwell < 1500) {
        this.keystrokes.push({
          keyClass: keyData.keyClass,
          downTime: Math.round(keyData.pressTime * 10) / 10,
          upTime: Math.round(now * 10) / 10,
          dwellTime: Math.round(rawDwell * 10) / 10,
          flightTime: Math.round(keyData.flightTime * 10) / 10,
          downDownTime: Math.round(keyData.downDownTime * 10) / 10,
          upUpTime: Math.round(upUpTime * 10) / 10,
          isOverlap: keyData.isOverlap,
          keyDistance: keyData.keyDistance,
          isCrossHand: keyData.isCrossHand,
          t: Date.now()
        });
      }
    }
  }

  _onMouseMove(e) {
    if (this.isPaused) return;
    const now = performance.now();
    this.lastMouseMoveTs = now;
    // High-resolution (~80Hz) sampling so subtle human hand tremor is preserved
    if (this._lastMouseSample && now - this._lastMouseSample < 12) return;
    this._lastMouseSample = now;

    this.mousePoints.push({ x: e.clientX, y: e.clientY, t: now });
    if (this.mousePoints.length > 140) this.mousePoints.shift();

    if (typeof this.onMouseLive === 'function' && this.mousePoints.length >= 2 && (now - this._lastMouseLiveTs >= 150)) {
      this._lastMouseLiveTs = now;
      this.onMouseLive(this._computeMouseKinematics(this.mousePoints));
    }
  }

  /** Computes multi-scale cursor kinematics shared by real-time HUD updates and periodic risk flushes. */
  _computeMouseKinematics(capturedMouse) {
    let totalDist = 0;
    const velocities = [];
    const accelerations = [];
    const spatialPts = [];
    let pauseCount = 0;
    let directionChanges = 0;
    let sharpTurnCount = 0;
    let prevAngle = null;

    for (let i = 0; i < capturedMouse.length; i++) {
      const pt = capturedMouse[i];
      if (spatialPts.length === 0) {
        spatialPts.push(pt);
        continue;
      }
      const prev = spatialPts[spatialPts.length - 1];
      const dt = Math.max(1, pt.t - prev.t);
      const dx = pt.x - prev.x;
      const dy = pt.y - prev.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist >= 2.0 && dist < 2500) {
        spatialPts.push(pt);
        totalDist += dist;
        const v = dist / dt;
        velocities.push(v);

        if (v < 0.05 && dt > 100) {
          pauseCount++;
        }

        const angle = Math.atan2(dy, dx);
        if (prevAngle !== null) {
          let diff = Math.abs(angle - prevAngle);
          if (diff > Math.PI) diff = 2 * Math.PI - diff;
          if (diff > 0.75) {
            directionChanges += 1;
          }
        }
        prevAngle = angle;

        if (velocities.length >= 2) {
          const prevV = velocities[velocities.length - 2];
          const accel = Math.abs(v - prevV) / dt;
          if (accel < 5.0) {
            accelerations.push(accel);
          }
        }
      }
    }

    // Build macro trajectory anchors (~28px spacing) to ignore integer-pixel staircases
    // and detect true bot sharp corners (rapid straight-in / straight-out without deceleration)
    const macroPts = [];
    if (spatialPts.length > 0) {
      macroPts.push(spatialPts[0]);
      for (let i = 1; i < spatialPts.length; i++) {
        const last = macroPts[macroPts.length - 1];
        const cur = spatialPts[i];
        const mDist = Math.hypot(cur.x - last.x, cur.y - last.y);
        if (mDist >= 28.0) {
          macroPts.push(cur);
        }
      }
    }

    for (let i = 1; i < macroPts.length - 1; i++) {
      const a = macroPts[i - 1];
      const b = macroPts[i];
      const c = macroPts[i + 1];
      const vx1 = b.x - a.x;
      const vy1 = b.y - a.y;
      const vx2 = c.x - b.x;
      const vy2 = c.y - b.y;
      const len1 = Math.hypot(vx1, vy1);
      const len2 = Math.hypot(vx2, vy2);
      const dt1 = Math.max(1, b.t - a.t);
      const dt2 = Math.max(1, c.t - b.t);
      const v1 = len1 / dt1;
      const v2 = len2 / dt2;
      if (len1 >= 26.0 && len2 >= 26.0 && v1 >= 0.22 && v2 >= 0.22) {
        const cosCorner = Math.max(-1, Math.min(1, (vx1 * vx2 + vy1 * vy2) / (len1 * len2)));
        const turnAngle = Math.acos(cosCorner);
        const speedRatio = Math.max(v1, v2) / Math.max(0.05, Math.min(v1, v2));
        if (turnAngle >= 0.68 && dt2 < 260 && speedRatio < 2.2) {
          sharpTurnCount += 1;
        }
      }
    }

    const nonCornerPerpDists = [];
    const segmentCosines = [];
    for (let i = 1; i < spatialPts.length - 1; i++) {
      let leftIdx = i - 1;
      while (leftIdx > 0 && Math.hypot(spatialPts[i].x - spatialPts[leftIdx].x, spatialPts[i].y - spatialPts[leftIdx].y) < 14.0) {
        leftIdx--;
      }
      let rightIdx = i + 1;
      while (rightIdx < spatialPts.length - 1 && Math.hypot(spatialPts[rightIdx].x - spatialPts[i].x, spatialPts[rightIdx].y - spatialPts[i].y) < 14.0) {
        rightIdx++;
      }

      const a = spatialPts[leftIdx];
      const b = spatialPts[i];
      const c = spatialPts[rightIdx];
      const vx1 = b.x - a.x;
      const vy1 = b.y - a.y;
      const vx2 = c.x - b.x;
      const vy2 = c.y - b.y;
      const len1 = Math.hypot(vx1, vy1);
      const len2 = Math.hypot(vx2, vy2);
      const chordDx = c.x - a.x;
      const chordDy = c.y - a.y;
      const chordLen = Math.hypot(chordDx, chordDy);

      if (len1 > 0 && len2 > 0 && chordLen >= 22.0) {
        const cosTheta = Math.max(-1, Math.min(1, (vx1 * vx2 + vy1 * vy2) / (len1 * len2)));
        const angleRad = Math.acos(cosTheta);
        if (angleRad < 0.44) {
          segmentCosines.push(cosTheta);
          const perpDist = Math.abs(chordDx * (a.y - b.y) - (a.x - b.x) * chordDy) / chordLen;
          nonCornerPerpDists.push(perpDist);
        }
      }
    }

    let mouseLateralJitter = 1.1;
    if (nonCornerPerpDists.length > 0 && totalDist >= 65.0) {
      const sorted = [...nonCornerPerpDists].sort((x, y) => x - y);
      mouseLateralJitter = Math.round(sorted[Math.floor(sorted.length / 2)] * 1000) / 1000;
    }

    const mouseSegmentLinearity = (segmentCosines.length > 0 && totalDist >= 65.0)
      ? Math.round((segmentCosines.reduce((a, b) => a + b, 0) / segmentCosines.length) * 10000) / 10000
      : 0.90;

    const velStats = calculateStats(velocities);
    const accelStats = calculateStats(accelerations);
    const mouseVelocityCV = velStats.mean > 0.02
      ? Math.round((velStats.std / velStats.mean) * 1000) / 1000
      : 0.0;

    let straightness = 1.0;
    if (spatialPts.length >= 2 && totalDist > 0) {
      const pStart = spatialPts[0];
      const pEnd = spatialPts[spatialPts.length - 1];
      const direct = Math.sqrt(Math.pow(pEnd.x - pStart.x, 2) + Math.pow(pEnd.y - pStart.y, 2));
      straightness = Math.min(1.0, direct / totalDist);
    }
    const curvature = straightness > 0.05 ? Math.round((1.0 / straightness) * 100) / 100 : 1.0;

    return {
      mousePointCount: spatialPts.length,
      mouseTotalDistance: Math.round(totalDist),
      mouseAvgVelocity: velStats.mean,
      mouseMaxVelocity: velStats.max || 0,
      mouseVelocityCV,
      mouseStraightness: Math.round(straightness * 100) / 100,
      mouseCurvature: curvature,
      mouseLateralJitter,
      mouseSegmentLinearity,
      mouseSharpTurns: sharpTurnCount,
      mouseAcceleration: accelStats.max || 0,
      mousePauseCount: pauseCount,
      mouseDirectionChanges: directionChanges,
      mouseJitter: velStats.std
    };
  }

  async flush() {
    if (this.isFlushing || this.isPaused) return;
    if (this.keystrokes.length === 0 && this.mousePoints.length < 2 && this.clicks.length === 0) return;

    this.isFlushing = true;
    const capturedKeys = [...this.keystrokes];
    const capturedMouse = [...this.mousePoints];
    const capturedClicks = [...this.clicks];
    const capturedResponseTimes = [...this.responseTimes];
    const capturedBackspaces = this.backspaceCount;
    const capturedPastes = this.pasteCount;
    const capturedFocusSwitches = this.focusSwitchCount;

    this.keystrokes = [];
    this.mousePoints = [];
    this.clicks = [];
    this.responseTimes = [];
    this.backspaceCount = 0;
    this.pasteCount = 0;

    // 1. Keystroke Timing Vector (DU, UD, DD, UU, Rollover, Speed)
    const dwellTimes = capturedKeys.map(k => k.dwellTime).filter(d => d > 0);
    const flightTimes = capturedKeys.map(k => k.flightTime).filter(f => f > 0);
    const downDownTimes = capturedKeys.map(k => k.downDownTime).filter(d => d > 0);
    const upUpTimes = capturedKeys.map(k => k.upUpTime).filter(u => u > 0);

    const dwellStats = calculateStats(dwellTimes);
    const flightStats = calculateStats(flightTimes);
    const downDownStats = calculateStats(downDownTimes);
    const upUpStats = calculateStats(upUpTimes);

    const overlapCount = capturedKeys.filter(k => k.isOverlap).length;
    const overlapRatio = capturedKeys.length > 0 ? Math.round((overlapCount / capturedKeys.length) * 1000) / 1000 : 0;

    // Active typing speed (characters per second, chars/min, and WPM at 5 chars/word)
    // Filter out long reading gaps (>850ms) so both slow (~480ms DD) and fast typists are measured accurately
    let typingSpeedCps = 0;
    const activeIntervals = capturedKeys
      .map(k => (k.downDownTime > 0 && k.downDownTime <= 850 ? k.downDownTime : (k.dwellTime + (k.flightTime > 0 && k.flightTime <= 850 ? k.flightTime : 0))))
      .filter(v => v >= 20 && v <= 950);
    if (activeIntervals.length >= 2) {
      const meanIntervalMs = activeIntervals.reduce((a, b) => a + b, 0) / activeIntervals.length;
      typingSpeedCps = Math.round((1000.0 / Math.max(35, meanIntervalMs)) * 100) / 100;
    } else if (capturedKeys.length >= 2) {
      const spanMs = Math.max(80, capturedKeys[capturedKeys.length - 1].upTime - capturedKeys[0].downTime);
      if (spanMs < 15000) {
        typingSpeedCps = Math.round((capturedKeys.length / (spanMs / 1000)) * 100) / 100;
      }
    }
    const typingSpeedCpm = Math.round(typingSpeedCps * 60);
    const typingSpeedWpm = Math.round(typingSpeedCpm / 5); // 25 WPM * 5 = 125 chars/min
    const backspaceRatio = capturedKeys.length > 0
      ? Math.round((capturedBackspaces / capturedKeys.length) * 1000) / 1000
      : 0;

    // 2. Spatial-Temporal Keyboard Distance & Hand Alternation Vector
    const spatialPairs = capturedKeys.filter(k => k.keyDistance !== null && k.downDownTime > 0);
    const distArr = spatialPairs.map(k => k.keyDistance);
    const ddSpatialArr = spatialPairs.map(k => k.downDownTime);
    const distStats = calculateStats(distArr);

    const distanceTimeRatios = spatialPairs.map(k => k.downDownTime / (1.0 + k.keyDistance));
    const distTimeStats = calculateStats(distanceTimeRatios);
    const spatialSpeedCorrelation = pearsonCorrelation(distArr, ddSpatialArr);

    const crossHandPairs = spatialPairs.filter(k => k.isCrossHand === true);
    const sameHandPairs = spatialPairs.filter(k => k.isCrossHand === false);
    const crossHandRatio = spatialPairs.length > 0
      ? Math.round((crossHandPairs.length / spatialPairs.length) * 1000) / 1000
      : 0.5;

    const meanCrossFlight = crossHandPairs.length > 0
      ? crossHandPairs.reduce((a, b) => a + b.downDownTime, 0) / crossHandPairs.length
      : 0;
    const meanSameFlight = sameHandPairs.length > 0
      ? sameHandPairs.reduce((a, b) => a + b.downDownTime, 0) / sameHandPairs.length
      : 0;
    const crossHandSpeedup = (meanCrossFlight > 10 && meanSameFlight > 10)
      ? Math.round((meanSameFlight / meanCrossFlight) * 100) / 100
      : 1.0;

    // 3. Click & Response Stats
    const clickDwells = capturedClicks.map(c => c.dwell);
    const hoverPauses = capturedClicks.map(c => c.hoverPause).filter(h => h > 0);
    const clickStats = calculateStats(clickDwells);
    const hoverStats = calculateStats(hoverPauses);
    const responseStats = calculateStats(capturedResponseTimes);

    // 4. Cursor Movement Kinematics: Human Hand Micro-Jitter vs. Bot Straight Segments & Sharp Turns
    const mouseStats = this._computeMouseKinematics(capturedMouse);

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
        downDownMean: downDownStats.mean,
        downDownStd: downDownStats.std,
        upUpMean: upUpStats.mean,
        upUpStd: upUpStats.std,
        overlapRatio,
        typingSpeedCps,
        typingSpeedCpm,
        typingSpeedWpm,
        backspaceRatio,
        // Spatial-temporal keyboard movement vector
        keyDistanceMean: distStats.mean,
        keyDistanceStd: distStats.std,
        distanceTimeRatio: distTimeStats.mean,
        spatialSpeedCorrelation,
        crossHandRatio,
        crossHandSpeedup,
        // Click dynamics & hover hesitation
        clickDwellMean: clickStats.mean,
        clickDwellStd: clickStats.std,
        clickCount: clickStats.count,
        hoverPauseBeforeClickMs: hoverStats.mean,
        // Response / deliberation latency
        responseTimeMs: responseStats.mean > 0 ? Math.round(responseStats.mean) : (capturedClicks.length > 0 || capturedKeys.length > 0 ? 320 : 0),
        responseTimeStd: responseStats.std,
        // Cursor movement kinematics (human micro-jitter vs straight bot segments & sharp turns)
        ...mouseStats,
        // Fraud & session posture context signals
        pasteDetected: capturedPastes > 0,
        pasteCount: capturedPastes,
        focusSwitchCount: capturedFocusSwitches,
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
    window.removeEventListener('paste', this._onPaste);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
  }
}
