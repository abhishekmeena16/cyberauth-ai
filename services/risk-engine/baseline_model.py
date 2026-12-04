"""
CyberAuth AI - Recreated Multi-Modal Behavioral Vector Risk & Fraud Model
Trains an adaptive per-user ensemble (Standardized Feature Vector + Isolation Forest +
Diagonal Mahalanobis Distance + Cosine PIN Muscle-Memory Matcher) across:
  1. Key Press Time (Dwell / Down-Up), Key-Down -> Key-Down (DD), Key-Up -> Key-Up (UU)
  2. Next-Key Inter-Key Latency (Up-Down Flight) & Rollover Overlap Ratio
  3. Spatial-Temporal Keyboard Distance & Distance-Time Ratio (QWERTY key geometry & hand alternation)
  4. Typing Speed (CPS / WPM) & Backspace Correction Ratio
  5. Cursor Movement Kinematics (Velocity, Curvature, Acceleration, Transit Pauses, Direction Reversals, Hover Pause)
  6. PIN Entry Behavior & Inter-Key Rhythm Vector (PIN Dwell, PIN Inter-Key Latency, Speed, Normalized Signature)
  7. Neuromuscular Click Contact & Cognitive Response Latency
"""

import math
import threading
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

# Ordered multi-dimensional feature vector used to train the user's Isolation Forest & Vector Profile
VECTOR_FEATURES = [
    "dwellTimeMean",         # Key press hold duration (Down -> Up)
    "dwellTimeStd",          # Key hold jitter
    "flightTimeMean",        # Next-key latency (Up -> Down)
    "flightTimeStd",         # Flight jitter
    "downDownMean",          # Key-Down -> Key-Down interval
    "upUpMean",              # Key-Up -> Key-Up interval
    "overlapRatio",          # Fraction of overlapping keystrokes (rollover)
    "typingSpeedCps",        # Characters per second typing speed
    "keyDistanceMean",       # Mean QWERTY Euclidean distance between consecutive keys
    "distanceTimeRatio",     # Transition ms per unit key distance (Fitts's Law index)
    "crossHandSpeedup",      # Same-hand flight / alternating-hand flight ratio
    "backspaceRatio",        # Typing correction / error frequency
    "mouseAvgVelocity",      # Pointer speed (px/ms)
    "mouseCurvature",        # Path tortuosity (actual / direct distance)
    "mouseAcceleration",     # Peak pointer acceleration (px/ms^2)
    "mousePauseCount",       # Micro-hesitations during pointer movement
    "clickDwellMean",        # Mouse contact duration (mouse-down -> mouse-up)
    "responseTimeMean",      # Reaction / cognitive deliberation latency (ms)
    "pinDwellMean",          # PIN digit key-press duration (ms)
    "pinInterKeyMean",       # Latency between consecutive PIN digits (ms)
    "pinTotalDurationMs",    # Total PIN entry duration (ms)
]

# Population reference priors derived from Killourhy & Maxion + Human Motor Biomechanics
DEFAULT_POPULATION_PRIORS = {
    "dwellTimeMean": 88.5,
    "dwellTimeStd": 18.2,
    "flightTimeMean": 165.0,
    "flightTimeStd": 42.5,
    "downDownMean": 240.0,
    "upUpMean": 238.0,
    "overlapRatio": 0.08,
    "typingSpeedCps": 4.33,
    "keyDistanceMean": 3.4,
    "distanceTimeRatio": 55.0,
    "crossHandSpeedup": 1.15,
    "backspaceRatio": 0.05,
    "mouseAvgVelocity": 0.45,
    "mouseStraightness": 0.78,
    "mouseJitter": 0.18,
    "mouseCurvature": 1.28,
    "mouseAcceleration": 0.08,
    "mousePauseCount": 1.0,
    "mouseDirectionChanges": 2.0,
    "mouseLateralJitter": 1.6,
    "mouseVelocityCV": 0.35,
    "hoverPauseBeforeClickMs": 140.0,
    "clickDwellMean": 95.0,
    "clickDwellStd": 24.0,
    "responseTimeMean": 420.0,
    "responseTimeStd": 140.0,
    "pinDwellMean": 90.0,
    "pinInterKeyMean": 220.0,
    "pinTotalDurationMs": 950.0,
    "pinTypingSpeed": 3.8,
}

# Minimum modality stds prevent division by zero or brittle hypersensitivity
MIN_MODALITY_STDS = {
    "dwellTimeMean": 6.5,
    "dwellTimeStd": 4.0,
    "flightTimeMean": 15.0,
    "flightTimeStd": 10.0,
    "downDownMean": 22.0,
    "upUpMean": 22.0,
    "overlapRatio": 0.08,
    "typingSpeedCps": 0.85,
    "keyDistanceMean": 0.85,
    "distanceTimeRatio": 14.0,
    "crossHandSpeedup": 0.25,
    "backspaceRatio": 0.06,
    "mouseAvgVelocity": 0.55,
    "mouseStraightness": 0.10,
    "mouseJitter": 0.06,
    "mouseCurvature": 0.40,
    "mouseAcceleration": 0.03,
    "mousePauseCount": 1.2,
    "mouseLateralJitter": 0.65,
    "clickDwellMean": 48.0,
    "responseTimeMean": 280.0,
    "pinDwellMean": 15.0,
    "pinInterKeyMean": 45.0,
    "pinTotalDurationMs": 180.0,
    "pinTypingSpeed": 0.9,
}


def classify_typing_speed_band(cpm: float) -> tuple[str, str]:
    """
    Categorizes typing speed in characters per minute (5 chars/word):
      - Slow Typist: ~125 chars/min (25 WPM), < 240 CPM
      - Balanced Typist: 240 - 280 chars/min (48 - 56 WPM)
      - Fast Typist: 280 - 400 chars/min (56 - 80 WPM)
    """
    if cpm <= 0:
        return "Balanced Typist", "240-280 chars/min"
    if cpm < 240:
        return "Slow Typist", "~125 chars/min (25 WPM)"
    if cpm <= 280:
        return "Balanced Typist", "240-280 chars/min"
    if cpm <= 400:
        return "Fast Typist", "280-400 chars/min"
    return "Fast Typist (>400 CPM)", "280-400+ chars/min"


def stable_sigmoid(x: float) -> float:
    """Numerically stable sigmoid function immune to OverflowError."""
    x_clipped = max(-35.0, min(35.0, float(x)))
    if x_clipped >= 0:
        return 1.0 / (1.0 + math.exp(-x_clipped))
    z = math.exp(x_clipped)
    return z / (1.0 + z)


def sanitize_float(val, default_val=0.0, min_val=None, max_val=None) -> float:
    """Sanitizes floats, handling None, NaN, Inf, and range limits."""
    if val is None:
        return default_val
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return default_val
        if min_val is not None:
            f = max(min_val, f)
        if max_val is not None:
            f = min(max_val, f)
        return f
    except (ValueError, TypeError):
        return default_val


def cosine_similarity(vec_a: list, vec_b: list) -> float:
    """Computes cosine similarity in [0.0, 1.0] for positive rhythm signature vectors."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 1.0
    a = np.array([sanitize_float(x, 0.0, 0.0) for x in vec_a], dtype=float)
    b = np.array([sanitize_float(x, 0.0, 0.0) for x in vec_b], dtype=float)
    na = float(np.linalg.norm(a))
    nb = float(np.linalg.norm(b))
    if na < 1e-8 or nb < 1e-8:
        return 1.0
    return float(np.clip(np.dot(a, b) / (na * nb), 0.0, 1.0))


def detect_bot_cursor(metrics: dict) -> tuple[bool, str, str]:
    """
    Distinguishes organic human cursor tremor/curvature from automated bot paths:
      1. Dead-straight linear interpolation with zero lateral jitter
      2. Piecewise-straight segments joined by sharp geometric turns (>32 deg corners, no tremor)
      3. Uniform constant-velocity sweeps without micro-jitter or minimum-jerk bell curves
    Returns (is_bot, reason_code, explanation_desc).
    """
    vel = sanitize_float(metrics.get("mouseAvgVelocity"), 0.0)
    straightness = sanitize_float(metrics.get("mouseStraightness"), 0.78, 0.0, 1.0)
    pause_count = int(metrics.get("mousePauseCount", 0) or 0)
    pts = int(metrics.get("mousePointCount", 0) or 0)
    total_dist = sanitize_float(metrics.get("mouseTotalDistance"), 0.0)
    lat_jitter = metrics.get("mouseLateralJitter")
    seg_lin = metrics.get("mouseSegmentLinearity")
    sharp_turns = int(metrics.get("mouseSharpTurns", 0) or 0)
    vel_cv = metrics.get("mouseVelocityCV")

    lat_val = sanitize_float(lat_jitter, -1.0) if lat_jitter is not None else -1.0
    lin_val = sanitize_float(seg_lin, 0.0) if seg_lin is not None else 0.0
    cv_val = sanitize_float(vel_cv, -1.0) if vel_cv is not None else -1.0

    # Pattern A: Piecewise straight segments connected by sharp turns without human micro-jitter
    if sharp_turns >= 1 and (pts == 0 or (pts >= 8 and total_dist >= 160.0)):
        if (0.0 <= lat_val < 0.16 and (lin_val >= 0.985 or lin_val == 0.0) and (cv_val < 0.0 or cv_val < 0.14)) or (
            sharp_turns >= 2 and 0.0 <= lat_val < 0.12
        ):
            return (
                True,
                "BOT_CURSOR_SHARP_TURNS",
                f"Bot piecewise-straight cursor path with {sharp_turns} sharp turn(s) and zero micro-jitter ({lat_val:.2f}px)"
            )

    # Pattern B: Single straight-line synthetic interpolation (no organic tremor)
    if straightness >= 0.993 and pause_count == 0 and (pts == 0 or (pts >= 8 and total_dist >= 160.0)):
        if (0.0 <= lat_val < 0.14 and (cv_val < 0.0 or cv_val < 0.12)) or (lat_val < 0.0 and vel >= 1.5):
            if pts == 0 or total_dist >= 160.0 or total_dist == 0.0:
                return (
                    True,
                    "BOT_CURSOR_STRAIGHT_LINE",
                    f"Robotic straight-line cursor path (straightness={straightness:.2f}, lateral jitter={max(0.0, lat_val):.2f}px)"
                )

    # Pattern C: Zero-tremor constant-velocity cursor sweep
    if pts >= 10 and total_dist >= 200.0 and vel > 0.25 and 0.0 <= lat_val < 0.12 and 0.0 <= cv_val < 0.06:
        return (
            True,
            "BOT_CURSOR_CONSTANT_VELOCITY",
            f"Automated constant-velocity cursor sweep (jitter={lat_val:.2f}px, velocity CV={cv_val:.2f})"
        )

    return False, "", ""


def _extract_raw_field(feature_dict: dict, key: str):
    """Resolves alternate field aliases cleanly."""
    val = feature_dict.get(key)
    if val is None and key == "responseTimeMean":
        val = feature_dict.get("responseTimeMs")
    # Support nested pinMetrics if provided
    pin_m = feature_dict.get("pinMetrics")
    if val is None and isinstance(pin_m, dict):
        val = pin_m.get(key)
    return val


class UserProfile:
    """
    Stores a user's full multi-dimensional behavioral feature vector history,
    per-dimension statistical moments, StandardScaler + full-vector IsolationForest,
    and dedicated PIN muscle-memory rhythm vector.
    """

    def __init__(self, user_id: str):
        self.user_id = user_id
        self.sample_count = 0
        self.features_history = []
        self.means = {}
        self.stds = {}
        self.scaler = None
        self.isolation_forest = None
        self._model_pair = None
        self.is_enrolled = False

        # Dedicated PIN muscle-memory signature history
        self.pin_history = []
        self.pin_signature_mean = None

    def reset(self):
        """Wipes historical priors to allow clean re-training from live user interaction."""
        self.sample_count = 0
        self.features_history = []
        self.means = {}
        self.stds = {}
        self.scaler = None
        self.isolation_forest = None
        self._model_pair = None
        self.is_enrolled = False
        self.pin_history = []
        self.pin_signature_mean = None

    def add_pin_sample(self, pin_metrics: dict):
        """Learns the user's genuine PIN timing vector & normalized rhythm ratios."""
        if not pin_metrics or not isinstance(pin_metrics, dict):
            return
        inter = sanitize_float(pin_metrics.get("pinInterKeyMean"), 0.0, 0.0)
        dwell = sanitize_float(pin_metrics.get("pinDwellMean"), 0.0, 0.0)
        total_ms = sanitize_float(pin_metrics.get("pinTotalDurationMs"), 0.0, 0.0)
        speed = sanitize_float(pin_metrics.get("pinTypingSpeed"), 0.0, 0.0)
        intervals = pin_metrics.get("pinIntervals")

        if inter <= 0 and dwell <= 0 and total_ms <= 0:
            return

        record = {
            "pinDwellMean": dwell if dwell > 0 else self.means.get("pinDwellMean", 90.0),
            "pinInterKeyMean": inter if inter > 0 else self.means.get("pinInterKeyMean", 220.0),
            "pinTotalDurationMs": total_ms if total_ms > 0 else self.means.get("pinTotalDurationMs", 950.0),
            "pinTypingSpeed": speed if speed > 0 else self.means.get("pinTypingSpeed", 3.8),
        }
        self.pin_history.append(record)
        if len(self.pin_history) > 20:
            self.pin_history.pop(0)

        for k in ["pinDwellMean", "pinInterKeyMean", "pinTotalDurationMs", "pinTypingSpeed"]:
            vals = [r[k] for r in self.pin_history if r[k] > 0]
            if vals:
                self.means[k] = float(np.mean(vals))
                c_std = float(np.std(vals)) if len(vals) > 1 else float(self.means[k] * 0.20)
                self.stds[k] = max(MIN_MODALITY_STDS.get(k, 10.0), c_std)

        if isinstance(intervals, list) and len(intervals) >= 2:
            norm_vec = [sanitize_float(x, 0.33, 0.0, 1.0) for x in intervals[:4]]
            if self.pin_signature_mean is None or len(self.pin_signature_mean) != len(norm_vec):
                self.pin_signature_mean = norm_vec
            else:
                # Exponential moving average of normalized muscle-memory interval signature
                self.pin_signature_mean = [
                    round(0.7 * old + 0.3 * new, 4)
                    for old, new in zip(self.pin_signature_mean, norm_vec)
                ]

    def _fit_isolation_forest(self, history_snapshot: list[dict]):
        """Fits StandardScaler + 60-tree Isolation Forest over a snapshot of behavioral vectors."""
        X = np.array([[s[k] for k in VECTOR_FEATURES] for s in history_snapshot], dtype=float)
        # Subtle regularization noise prevents singular scaling on stationary dimensions
        rng = np.random.default_rng(42)
        X_reg = X + rng.normal(0.0, 1e-3, X.shape)
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X_reg)
        iso = IsolationForest(n_estimators=60, contamination=0.08, random_state=42)
        iso.fit(X_scaled)
        self._model_pair = (scaler, iso)
        self.scaler = scaler
        self.isolation_forest = iso
        self.is_enrolled = True

    def add_sample(self, feature_dict: dict, force_refit: bool = False, background_refit: bool = False):
        """
        Adds an interaction sample across all observed behavioral vector dimensions
        and updates statistical moments / Isolation Forest without blocking hot scoring paths.
        """
        all_keys = list(dict.fromkeys(VECTOR_FEATURES + ["mouseStraightness", "mouseJitter"]))
        clean_features = {}

        # Derive missing DD/UU/typingSpeed intelligently if only basic fields were passed
        dwell = sanitize_float(_extract_raw_field(feature_dict, "dwellTimeMean"), 0.0, 0.0)
        flight = sanitize_float(_extract_raw_field(feature_dict, "flightTimeMean"), 0.0, 0.0)

        for k in all_keys:
            raw = _extract_raw_field(feature_dict, k)
            if raw is None and k == "downDownMean" and dwell > 0 and flight > 0:
                raw = dwell + flight
            elif raw is None and k == "upUpMean" and dwell > 0 and flight > 0:
                raw = dwell + flight
            elif raw is None and k == "typingSpeedCps" and dwell > 0 and flight > 0:
                raw = round(1000.0 / max(80.0, dwell + flight), 2)

            fallback = self.means.get(k, DEFAULT_POPULATION_PRIORS.get(k, 0.0))
            clean_features[k] = sanitize_float(raw, default_val=fallback, min_val=0.0)

        # Avoid training PIN features with zeros if PIN wasn't entered in this window
        if _extract_raw_field(feature_dict, "pinInterKeyMean") is not None:
            self.add_pin_sample(feature_dict.get("pinMetrics") or feature_dict)

        self.features_history.append(clean_features)
        if len(self.features_history) > 35:
            self.features_history.pop(0)

        self.sample_count += 1

        # Recompute per-dimension means and minimum-clamped stds
        for k in all_keys:
            vals = [s[k] for s in self.features_history if s[k] > 0 or k in ("overlapRatio", "backspaceRatio", "mousePauseCount")]
            if len(vals) >= 1:
                self.means[k] = float(np.mean(vals))
                calc_std = float(np.std(vals)) if len(vals) > 1 else float(max(1e-3, self.means[k]) * 0.18)
                self.stds[k] = max(MIN_MODALITY_STDS.get(k, 5.0), calc_std)

        # Fit StandardScaler + Full-Vector Isolation Forest at initial enrollment, explicit enroll, or periodic online updates
        if len(self.features_history) >= 3 and (not self.is_enrolled or self.isolation_forest is None or force_refit or (self.sample_count % 8 == 0)):
            snapshot = list(self.features_history)
            if background_refit and self.is_enrolled and self.isolation_forest is not None and not force_refit:
                threading.Thread(target=self._fit_isolation_forest, args=(snapshot,), daemon=True).start()
            else:
                self._fit_isolation_forest(snapshot)

    def project_vector(self, metrics: dict) -> np.ndarray:
        """Projects an incoming telemetry payload into the 21-dim trained vector space."""
        dwell = sanitize_float(_extract_raw_field(metrics, "dwellTimeMean"), 0.0, 0.0)
        flight = sanitize_float(_extract_raw_field(metrics, "flightTimeMean"), 0.0, 0.0)
        vec = []
        for k in VECTOR_FEATURES:
            raw = _extract_raw_field(metrics, k)
            if raw is None and k == "downDownMean" and dwell > 0 and flight > 0:
                raw = dwell + flight
            elif raw is None and k == "upUpMean" and dwell > 0 and flight > 0:
                raw = dwell + flight
            elif raw is None and k == "typingSpeedCps" and dwell > 0 and flight > 0:
                raw = round(1000.0 / max(80.0, dwell + flight), 2)

            if raw is None or (k.startswith("pin") and sanitize_float(raw, 0.0) <= 0):
                # Impute unobserved dimensions to user's own baseline to isolate anomaly to active signals
                val = self.means.get(k, DEFAULT_POPULATION_PRIORS.get(k, 0.0))
            else:
                val = sanitize_float(raw, self.means.get(k, DEFAULT_POPULATION_PRIORS.get(k, 0.0)), 0.0)
            vec.append(val)
        return np.array(vec, dtype=float)

    def get_vector_isolation_score(self, metrics: dict) -> float | None:
        """Scores an incoming interaction vector using the trained StandardScaler + IsolationForest."""
        pair = getattr(self, "_model_pair", None)
        scaler, iso = pair if pair else (self.scaler, self.isolation_forest)
        if iso is None or scaler is None:
            return None
        try:
            vec = self.project_vector(metrics)
            X_scaled = scaler.transform([vec])
            df_val = float(iso.decision_function(X_scaled)[0])
            return float(np.clip(stable_sigmoid(-12.0 * df_val), 0.02, 0.98))
        except Exception:
            return None

    def get_cadence_decision(self) -> str:
        """
        Autonomously summarizes the learned multi-modal behavioral vector:
        typing cadence, spatial distance-time ratio, cursor kinematics, click/deliberation & PIN rhythm.
        """
        if not self.features_history or not self.means:
            return "Adaptive Profiling Active (Observing & Learning Multi-Modal Vector)"

        dwell = self.means.get("dwellTimeMean", 0)
        flight = self.means.get("flightTimeMean", 0)
        vel = self.means.get("mouseAvgVelocity", 0)
        click = self.means.get("clickDwellMean", 0)
        resp = self.means.get("responseTimeMean", 0)
        cps = self.means.get("typingSpeedCps", 0)
        dist_ratio = self.means.get("distanceTimeRatio", 0)
        pin_inter = self.means.get("pinInterKeyMean", 0)

        if dwell <= 0 and click <= 0 and pin_inter <= 0:
            return "Calibrating Keyboard Vector, Spatial Distance & Interaction Dynamics"

        dd = self.means.get("downDownMean", 0)
        eff_cps = cps if cps > 0 else (1000.0 / max(40.0, dd if dd > 0 else (dwell + flight)) if (dd > 0 or (dwell + flight) > 0) else 0.0)
        cpm = round(eff_cps * 60)

        if cpm > 0:
            band_label, _ = classify_typing_speed_band(cpm)
            cadence = f"{band_label} ({cpm} chars/min)"
        elif dwell > 0 and dwell < 75 and flight < 130:
            cadence = "Fast Typist (280-400 chars/min)"
        elif dwell > 125 or flight > 230:
            cadence = "Slow Typist (125 chars/min)"
        else:
            cadence = "Balanced Typist (240-280 chars/min)"

        if vel > 0.60:
            nav = "High-Velocity Pointer"
        elif 0 < vel < 0.30:
            nav = "Precise Controlled Pointer"
        elif vel > 0:
            nav = "Fluid Gesture Navigation"
        else:
            nav = "Keyboard Primary"

        extras = []
        if eff_cps > 0:
            extras.append(f"Speed ~{cpm} chars/min ({round(cpm / 5)} WPM)")
        if dist_ratio > 0:
            extras.append(f"Dist/Time ~{round(dist_ratio)}ms/u")
        if click > 0:
            extras.append(f"Click ~{round(click)}ms")
        if resp > 0:
            extras.append(f"Deliberation ~{round(resp)}ms")
        if pin_inter > 0:
            extras.append(f"PIN Gap ~{round(pin_inter)}ms")

        extras_str = f" • {', '.join(extras)}" if extras else ""
        status_prefix = "Learned Vector Profile" if self.is_enrolled else f"Learning ({self.sample_count}/3 batches observed)"
        return f"{status_prefix}: {cadence} • {nav} (Dwell ~{round(dwell)}ms, Flight ~{round(flight)}ms{extras_str})"


class BaselineEngine:
    def __init__(self):
        self.profiles = {}

    def get_or_create_profile(self, user_id: str) -> UserProfile:
        if not user_id:
            user_id = "usr_anonymous"
        if user_id not in self.profiles:
            self.profiles[user_id] = UserProfile(user_id)
        return self.profiles[user_id]

    def _target(self, profile: UserProfile, key: str, observed: float | None = None, first_sample_std_factor: float = 0.20) -> tuple[float, float]:
        """Returns (mean, std) anchoring to natural first observation while protecting against extreme initial speed anomalies."""
        if profile.sample_count == 0 and observed is not None and observed > 0:
            # Do not blindly anchor a fresh un-enrolled account to extreme bursts exceeding the 400 chars/min (6.67 cps) Fast Typist ceiling
            is_extreme_initial_key = (
                (key == "typingSpeedCps" and observed >= 6.85) or
                (key == "dwellTimeMean" and observed < 48.0) or
                (key == "flightTimeMean" and observed < 85.0) or
                (key == "downDownMean" and observed < 142.0)
            )
            if not is_extreme_initial_key:
                t_mean = observed
                t_std = max(MIN_MODALITY_STDS.get(key, 5.0), observed * first_sample_std_factor)
                return t_mean, t_std

        t_mean = profile.means.get(key, DEFAULT_POPULATION_PRIORS.get(key, 0.0))
        base_min = MIN_MODALITY_STDS.get(key, 5.0)
        if profile.is_enrolled:
            rel_map = {
                "dwellTimeMean": 0.08,
                "flightTimeMean": 0.085,
                "downDownMean": 0.09,
                "upUpMean": 0.09,
                "typingSpeedCps": 0.12,
            }
        else:
            rel_map = {
                "dwellTimeMean": 0.18,
                "flightTimeMean": 0.18,
                "downDownMean": 0.18,
                "upUpMean": 0.18,
                "typingSpeedCps": 0.18,
            }
        rel_floor = abs(t_mean) * rel_map[key] if key in rel_map and t_mean > 0 else 0.0
        t_std = max(base_min, rel_floor, profile.stds.get(key, base_min * 1.4))
        if not profile.is_enrolled:
            t_std = max(t_std, base_min * 1.45, rel_floor * 1.15)
        return t_mean, t_std

    def compute_keystroke_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Evaluates full keystroke timing vector:
        key press duration (DU), next-key latency (UD), key-down interval (DD),
        key-up interval (UU), rollover overlap, typing speed, and vector Isolation Forest.
        Tuned so a balanced typist suddenly typing at very high speed triggers strong risk escalation.
        """
        dwell = sanitize_float(metrics.get("dwellTimeMean"), 0.0)
        flight = sanitize_float(metrics.get("flightTimeMean"), 0.0)
        dd_mean = sanitize_float(metrics.get("downDownMean"), 0.0)
        uu_mean = sanitize_float(metrics.get("upUpMean"), 0.0)
        overlap = sanitize_float(metrics.get("overlapRatio"), -1.0)
        cps = sanitize_float(metrics.get("typingSpeedCps"), 0.0)

        # Derive effective typing speed & DD cadence when omitted in compact payloads
        if dd_mean <= 0 and dwell > 0 and flight > 0:
            dd_mean = dwell + flight
        if cps <= 0 and dd_mean > 0:
            cps = round(1000.0 / max(40.0, dd_mean), 2)

        raw_dwell = metrics.get("dwellTimeMean")
        raw_flight = metrics.get("flightTimeMean")
        is_suspicious_negative = (raw_dwell is not None and raw_dwell < 0) or (raw_flight is not None and raw_flight < 0)

        t_dwell_mean, t_dwell_std = self._target(profile, "dwellTimeMean", dwell, 0.22)
        t_flight_mean, t_flight_std = self._target(profile, "flightTimeMean", flight, 0.24)
        baseline_cps = profile.means.get("typingSpeedCps", DEFAULT_POPULATION_PRIORS["typingSpeedCps"])
        if profile.sample_count == 0 and 0 < cps < 6.85:
            baseline_cps = cps
        rel_cps_floor = max(0.50, baseline_cps * (0.12 if profile.is_enrolled else 0.18))
        t_cps_s = max(rel_cps_floor, min(1.40, profile.stds.get("typingSpeedCps", MIN_MODALITY_STDS["typingSpeedCps"])))

        is_familiar_chunk = False
        is_deliberation_pause = False
        is_fast_gentle_band = False
        speed_surge_z = 0.0
        speed_ratio = (cps / max(1.8, baseline_cps)) if cps > 0 else 1.0
        raw_dwell_std = metrics.get("dwellTimeStd")
        backspace_r = sanitize_float(metrics.get("backspaceRatio"), 0.0)
        k_cnt = int(metrics.get("keystrokeCount", 0) or 0)

        if is_suspicious_negative:
            z_dwell = 10.0
            z_flight = 10.0
            z_dd = 5.0
            z_speed = 4.0
        else:
            has_human_jitter = (raw_dwell_std is not None and float(raw_dwell_std) >= 2.5)

            raw_z_dwell = abs(dwell - t_dwell_mean) / t_dwell_std if dwell > 0 else 0.4
            raw_z_flight = abs(flight - t_flight_mean) / t_flight_std if flight > 0 else 0.4

            # Familiar word speedup only excuses mild speedups (<=1.35x) where flight latency remains anchored
            is_familiar_chunk = (
                dwell > 0 and dwell < t_dwell_mean and has_human_jitter and
                raw_z_flight <= 0.9 and dwell >= 52.0 and speed_ratio <= 1.35
            )
            z_dwell = raw_z_dwell * 0.45 if is_familiar_chunk else raw_z_dwell

            # Cognitive thought pause compensation (flight pauses <= 550ms, dwell anchored)
            is_deliberation_pause = (
                flight > 0 and flight > t_flight_mean and flight <= 550.0 and
                has_human_jitter and raw_z_dwell <= 1.2
            )
            z_flight = min(2.4, raw_z_flight * 0.35) if is_deliberation_pause else raw_z_flight

            # Down-Down cadence consistency
            if dd_mean > 0:
                t_dd_m, t_dd_s = self._target(profile, "downDownMean", dd_mean if dd_mean >= 142.0 else None, 0.22)
                z_dd = abs(dd_mean - t_dd_m) / max(18.0, min(t_dd_s, max(38.0, t_dd_m * 0.24)))
                if is_deliberation_pause:
                    z_dd = min(2.4, z_dd * 0.40)
            else:
                z_dd = 0.5 * (z_dwell + z_flight)

            # Typing speed (CPS) deviation & refined CPM cross-band transition rules:
            # Slow (~125 chars/min / <240 CPM), Balanced (240-280 chars/min), Fast (280-400 chars/min)
            is_field_editing = (backspace_r >= 0.35 or k_cnt < 6)
            if cps > 0:
                z_speed = abs(cps - baseline_cps) / t_cps_s
                baseline_cpm = baseline_cps * 60.0
                obs_cpm = cps * 60.0
                is_slow_base = (baseline_cpm < 240.0)
                is_balanced_base = (240.0 <= baseline_cpm <= 285.0)
                is_fast_base = (baseline_cpm > 285.0)

                if is_field_editing:
                    z_speed = min(z_speed, 1.5)
                elif is_fast_base and 215.0 <= obs_cpm <= 410.0 and speed_ratio >= 0.65:
                    # Genuine Fast Typist slowing briefly within Balanced/Fast bounds shouldn't look like a bot attack
                    is_fast_gentle_band = (raw_dwell_std is None or float(raw_dwell_std) >= 2.5)
                    z_dwell = min(z_dwell, 1.45)
                    z_flight = min(z_flight, 1.45)
                    z_dd = min(z_dd, 1.45)
                    z_speed = min(z_speed, 1.35)
                elif not is_field_editing:
                    if is_slow_base:
                        if obs_cpm >= 280.0 or speed_ratio >= 1.75:
                            speed_surge_z = 2.75 + max(0.0, speed_ratio - 1.75) * 2.5 + max(0.0, (obs_cpm - 280.0) / 110.0)
                        elif obs_cpm >= 205.0 and speed_ratio >= 1.45:
                            speed_surge_z = 1.85 + max(0.0, speed_ratio - 1.45) * 2.0
                    elif is_balanced_base:
                        if obs_cpm >= 360.0 or speed_ratio >= 1.52 or (cps >= 6.85 and dd_mean <= 142.0):
                            speed_surge_z = 2.70 + max(0.0, speed_ratio - 1.52) * 2.6 + max(0.0, (obs_cpm - 360.0) / 90.0)
                        elif obs_cpm > 295.0 and speed_ratio >= 1.25:
                            speed_surge_z = 1.85 + max(0.0, speed_ratio - 1.25) * 2.0
                    else:  # is_fast_base (280-400 chars/min)
                        if obs_cpm >= 460.0 or speed_ratio >= 1.55 or (0 < obs_cpm <= 155.0):
                            speed_surge_z = 3.20 + max(0.0, (obs_cpm - 460.0) / 110.0)
                        elif obs_cpm >= 415.0 or (0 < obs_cpm < 215.0):
                            speed_surge_z = 1.95
            else:
                z_speed = 0.3

        base_dist = 0.32 * z_dwell + 0.36 * z_flight + 0.12 * z_dd + 0.20 * z_speed
        dist = max(base_dist, speed_surge_z)
        raw_score = stable_sigmoid(1.4 * (dist - 1.8))
        score = float(np.clip(raw_score, 0.02, 0.98))

        # Blend with 21-dimensional trained Vector Isolation Forest (preserve high-speed surges)
        iso_prob = profile.get_vector_isolation_score(metrics)
        if iso_prob is not None and dwell > 0 and flight > 0:
            blended = 0.62 * score + 0.38 * iso_prob
            score = float(np.clip(max(blended, score * 0.90) if speed_surge_z >= 2.2 else blended, 0.02, 0.98))

        if is_fast_gentle_band and not is_suspicious_negative:
            score = min(score, 0.44)

        # Backspace-heavy field deletion/editing (e.g. clearing pre-filled receiver field) is not prose impostor typing
        if backspace_r >= 0.35 and not is_suspicious_negative and (raw_dwell_std is None or float(raw_dwell_std) >= 2.5):
            score = min(score, 0.22)

        explanations = []
        if dwell > 0 or is_suspicious_negative:
            diff_dwell = dwell - t_dwell_mean
            desc_dwell = (
                f"Familiar word speedup ({dwell:.1f}ms vs {t_dwell_mean:.1f}ms baseline) — organic human chunking confirmed"
                if is_familiar_chunk
                else f"Key press hold {diff_dwell:+.1f}ms vs enrolled baseline ({t_dwell_mean:.1f}ms)"
            )
            explanations.append({
                "feature": "Key Press Dwell Time (DU)",
                "observed": round(dwell, 1),
                "baseline": round(t_dwell_mean, 1),
                "zScore": round(float(z_dwell), 2),
                "contribution": round(float((z_dwell - 1.0) * 0.25), 3),
                "desc": desc_dwell
            })
        if flight > 0 or is_suspicious_negative:
            diff_flight = flight - t_flight_mean
            desc_flight = (
                f"Cognitive deliberation pause ({flight:.1f}ms vs {t_flight_mean:.1f}ms) — natural thought rhythm"
                if is_deliberation_pause
                else f"Next-key flight latency {diff_flight:+.1f}ms vs baseline ({t_flight_mean:.1f}ms)"
            )
            explanations.append({
                "feature": "Next-Key Flight Time (UD)",
                "observed": round(flight, 1),
                "baseline": round(t_flight_mean, 1),
                "zScore": round(float(z_flight), 2),
                "contribution": round(float((z_flight - 1.0) * 0.32), 3),
                "desc": desc_flight
            })
        if dd_mean > 0 or uu_mean > 0:
            obs_dd = dd_mean if dd_mean > 0 else uu_mean
            base_dd = profile.means.get("downDownMean", obs_dd)
            explanations.append({
                "feature": "Key-Down/Key-Up Cadence (DD/UU)",
                "observed": f"DD={obs_dd:.1f}ms" + (f", Rollover={overlap*100:.0f}%" if overlap >= 0 else ""),
                "baseline": f"{base_dd:.1f}ms",
                "zScore": round(float(z_dd), 2),
                "contribution": round(float((z_dd - 1.0) * 0.14), 3),
                "desc": f"Inter-press DD={obs_dd:.1f}ms vs user baseline {base_dd:.1f}ms"
            })
        if cps > 0:
            base_cps = profile.means.get("typingSpeedCps", cps)
            obs_cpm = round(cps * 60)
            base_cpm = round(base_cps * 60)
            band_name, _ = classify_typing_speed_band(obs_cpm)
            explanations.append({
                "feature": "Typing Speed (Chars/Min & WPM)",
                "observed": f"{obs_cpm} chars/min ({round(obs_cpm / 5)} WPM • {cps:.2f} cps — {band_name})",
                "baseline": f"{base_cpm} chars/min ({base_cps:.2f} cps)",
                "zScore": round(float(z_speed), 2),
                "contribution": round(float((z_speed - 1.0) * 0.12), 3),
                "desc": f"Active typing rate {obs_cpm} chars/min ({round(obs_cpm / 5)} WPM) vs {base_cpm} chars/min baseline"
            })

        return score, explanations

    def compute_spatial_keyboard_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Evaluates keyboard spatial-temporal transition dynamics:
        distance between keys on QWERTY layout, distance-to-time efficiency ratio,
        cross-hand alternating speedup, and correction (backspace) rate.
        """
        dist_time_ratio = sanitize_float(metrics.get("distanceTimeRatio"), 0.0)
        key_dist_mean = sanitize_float(metrics.get("keyDistanceMean"), 0.0)
        cross_speedup = sanitize_float(metrics.get("crossHandSpeedup"), 0.0)
        spatial_corr = metrics.get("spatialSpeedCorrelation")
        backspace_ratio = sanitize_float(metrics.get("backspaceRatio"), -1.0)

        if dist_time_ratio <= 0 and key_dist_mean <= 0:
            return 0.10, []

        t_dtr_m, t_dtr_s = self._target(profile, "distanceTimeRatio", dist_time_ratio, 0.25)
        t_chs_m, t_chs_s = self._target(profile, "crossHandSpeedup", cross_speedup if cross_speedup > 0 else None, 0.25)
        t_bs_m, t_bs_s = self._target(profile, "backspaceRatio", backspace_ratio if backspace_ratio >= 0 else None, 0.50)

        z_dtr = abs(dist_time_ratio - t_dtr_m) / t_dtr_s if dist_time_ratio > 0 else 0.3
        z_chs = abs(cross_speedup - t_chs_m) / t_chs_s if cross_speedup > 0 and "crossHandSpeedup" in profile.means else 0.3
        z_bs = min(1.2, abs(backspace_ratio - t_bs_m) / max(0.30, t_bs_s)) if backspace_ratio >= 0 and "backspaceRatio" in profile.means else 0.2

        # Impossible spatial physics: large key reach (>2.5 units) traversed in < 12ms/unit with near-zero overlap
        is_impossible_physics = (key_dist_mean > 2.5 and 0 < dist_time_ratio < 10.0)

        if is_impossible_physics:
            dist = 4.6
        else:
            dist = 0.55 * z_dtr + 0.25 * z_chs + 0.20 * z_bs

        score = float(np.clip(stable_sigmoid(1.35 * (dist - 1.85)), 0.02, 0.98))

        explanations = []
        if dist_time_ratio > 0:
            explanations.append({
                "feature": "Keyboard Spatial Distance-Time Pattern",
                "observed": f"{dist_time_ratio:.1f} ms/unit (reach {key_dist_mean:.2f}u, corr={spatial_corr if spatial_corr is not None else 0:.2f})",
                "baseline": f"{t_dtr_m:.1f} ms/unit",
                "zScore": round(float(z_dtr), 2),
                "contribution": round(float((z_dtr - 1.0) * 0.22), 3),
                "desc": (
                    "Impossible physical finger-travel velocity across QWERTY layout"
                    if is_impossible_physics
                    else f"Inter-key travel efficiency {dist_time_ratio:.1f}ms/key-unit (Hand speedup: {cross_speedup:.2f}x)"
                )
            })
        return score, explanations

    def compute_pin_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Evaluates PIN entry biometrics:
        PIN key dwell, inter-digit interval, total PIN speed/duration, and cosine rhythm signature.
        Never inspects actual PIN digits — operates strictly on timing geometry.
        """
        pin_m = metrics.get("pinMetrics") if isinstance(metrics.get("pinMetrics"), dict) else metrics
        pin_len = int(pin_m.get("pinLength", 0) or 0)
        pin_inter = sanitize_float(pin_m.get("pinInterKeyMean"), 0.0)
        pin_dwell = sanitize_float(pin_m.get("pinDwellMean"), 0.0)
        pin_total = sanitize_float(pin_m.get("pinTotalDurationMs"), 0.0)
        pin_std = pin_m.get("pinInterKeyStd")
        pin_intervals = pin_m.get("pinIntervals")

        if pin_len == 0 and pin_inter <= 0 and pin_total <= 0:
            return 0.08, []

        # Anti-automation PIN checks: entire 4-digit PIN typed in < 85ms OR zero inter-key variance
        is_bot_pin = (
            (pin_total > 0 and pin_total < 85.0 and pin_len >= 4) or
            (pin_std is not None and float(pin_std) < 1.2 and pin_len >= 4) or
            (pin_dwell > 0 and pin_dwell < 8.0 and pin_len >= 2)
        )

        if is_bot_pin:
            return 0.96, [{
                "feature": "PIN Keystroke Anti-Spoofing",
                "observed": f"Total={pin_total:.0f}ms, Dwell={pin_dwell:.1f}ms, Std={pin_std}",
                "baseline": "Organic human PIN cadence (>250ms, jitter >6ms)",
                "zScore": 5.4,
                "contribution": 0.78,
                "desc": "Synthetic / scripted PIN entry detected — inhuman key-down/up timing"
            }]

        # If user hasn't enrolled a PIN rhythm yet, anchor gently within human bounds
        if not profile.pin_history:
            return 0.12, [{
                "feature": "PIN Entry Rhythm",
                "observed": f"Inter-key={pin_inter:.0f}ms, Total={pin_total:.0f}ms",
                "baseline": "Initial PIN timing baseline captured",
                "zScore": 0.3,
                "contribution": -0.05,
                "desc": f"Natural human PIN entry recorded ({pin_total:.0f}ms total, {pin_inter:.0f}ms/digit)"
            }]

        t_inter_m, t_inter_s = self._target(profile, "pinInterKeyMean", pin_inter, 0.28)
        t_dwell_m, t_dwell_s = self._target(profile, "pinDwellMean", pin_dwell, 0.28)
        t_tot_m, t_tot_s = self._target(profile, "pinTotalDurationMs", pin_total, 0.28)

        z_inter = abs(pin_inter - t_inter_m) / t_inter_s if pin_inter > 0 else 0.3
        z_dwell = abs(pin_dwell - t_dwell_m) / t_dwell_s if pin_dwell > 0 else 0.3
        z_tot = abs(pin_total - t_tot_m) / t_tot_s if pin_total > 0 else 0.3

        rhythm_sim = 1.0
        if profile.pin_signature_mean and isinstance(pin_intervals, list) and len(pin_intervals) == len(profile.pin_signature_mean):
            rhythm_sim = cosine_similarity(profile.pin_signature_mean, pin_intervals)
        z_rhythm = max(0.0, (1.0 - rhythm_sim) * 14.0)

        dist = 0.40 * z_inter + 0.25 * z_dwell + 0.20 * z_tot + 0.15 * z_rhythm
        score = float(np.clip(stable_sigmoid(1.35 * (dist - 1.85)), 0.03, 0.97))

        diff_inter = pin_inter - t_inter_m
        return score, [{
            "feature": "PIN Inter-Key Rhythm & Speed",
            "observed": f"{pin_inter:.0f}ms/key ({pin_total:.0f}ms total, sim={rhythm_sim:.2f})",
            "baseline": f"{t_inter_m:.0f}ms/key ({t_tot_m:.0f}ms total)",
            "zScore": round(float(dist), 2),
            "contribution": round(float((dist - 1.0) * 0.28), 3),
            "desc": f"PIN inter-digit cadence {diff_inter:+.0f}ms vs owner muscle-memory pattern (cos={rhythm_sim:.2f})"
        }]

    def compute_mouse_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Evaluates cursor movement kinematics:
        distinguishes organic human jittered/curved paths from bot trajectories
        characterized by straight segments, sharp turns, zero lateral tremor, or uniform velocity.
        """
        vel = sanitize_float(metrics.get("mouseAvgVelocity"), 0.0)
        straightness = sanitize_float(metrics.get("mouseStraightness"), 0.78, 0.0, 1.0)
        curvature = sanitize_float(metrics.get("mouseCurvature"), 1.28, 0.5, 20.0)
        pause_count = int(metrics.get("mousePauseCount", 0) or 0)
        dir_changes = int(metrics.get("mouseDirectionChanges", 0) or 0)
        hover_pause = sanitize_float(metrics.get("hoverPauseBeforeClickMs"), -1.0)
        pts = int(metrics.get("mousePointCount", 0) or 0)
        lat_jitter = metrics.get("mouseLateralJitter")
        sharp_turns = int(metrics.get("mouseSharpTurns", 0) or 0)

        is_bot_cursor, _, bot_cursor_desc = detect_bot_cursor(metrics)

        t_vel_m, t_vel_s = self._target(profile, "mouseAvgVelocity", vel if vel > 0 else None, 0.65)
        z_vel = abs(vel - t_vel_m) / max(0.55, t_vel_s) if vel > 0 else 0.2

        t_curv, t_curv_s = self._target(profile, "mouseCurvature", curvature if curvature != 1.28 else None, 0.45)
        z_curv = abs(curvature - t_curv) / max(0.40, t_curv_s) if curvature > 0 else 0.2

        # Continuous human micro-jitter deficiency score (when sufficient travel recorded)
        jitter_penalty = 0.0
        if lat_jitter is not None and (pts == 0 or pts >= 8):
            lj = sanitize_float(lat_jitter, 1.2)
            if lj < 0.22:
                jitter_penalty += (0.22 - lj) * 3.0
            if sharp_turns >= 2 and lj < 0.28:
                jitter_penalty += 0.35 * sharp_turns
            jitter_penalty = min(0.85, jitter_penalty)

        hover_penalty = 0.0
        if hover_pause == 0 and (metrics.get("clickCount", 0) or 0) >= 2 and vel > 1.0:
            hover_penalty = 0.35

        if is_bot_cursor:
            dist = 4.6
        else:
            dist = min(1.85, min(z_vel, 3.0) * 0.22 + (1.0 - straightness) * 0.10 + min(z_curv, 2.5) * 0.15 + jitter_penalty + hover_penalty)

        score = float(np.clip(stable_sigmoid(1.4 * (dist - 1.8)), 0.03, 0.98))

        explanations = []
        if is_bot_cursor:
            explanations.append({
                "feature": "Cursor Bot Geometry (Linearity & Sharp Turns)",
                "observed": f"Straightness={straightness:.2f}, Sharp Turns={sharp_turns}, Jitter={lat_jitter if lat_jitter is not None else 0:.2f}px",
                "baseline": "Organic curved trajectory with lateral tremor (>0.45px)",
                "zScore": 4.9,
                "contribution": 0.78,
                "desc": bot_cursor_desc
            })
        elif jitter_penalty >= 0.8:
            explanations.append({
                "feature": "Low Cursor Micro-Jitter / Sharp Turns",
                "observed": f"Lateral jitter={lat_jitter:.2f}px, Sharp turns={sharp_turns}",
                "baseline": "Human hand micro-tremor > 0.5px",
                "zScore": round(float(jitter_penalty), 2),
                "contribution": 0.35,
                "desc": f"Low lateral cursor jitter ({lat_jitter:.2f}px) with {sharp_turns} sharp geometric turn(s)"
            })

        if vel > 0 or is_bot_cursor:
            diff_vel = vel - t_vel_m
            explanations.append({
                "feature": "Cursor Movement Velocity",
                "observed": round(vel, 3),
                "baseline": round(t_vel_m, 3),
                "zScore": round(float(z_vel), 2),
                "contribution": round(float((z_vel - 1.0) * 0.20), 3),
                "desc": f"Pointer velocity delta: {diff_vel:+.3f} px/ms vs baseline (reversals: {dir_changes})"
            })
        if curvature > 0 and curvature != 1.28:
            explanations.append({
                "feature": "Cursor Path Tortuosity",
                "observed": round(curvature, 2),
                "baseline": round(t_curv, 2),
                "zScore": round(float(z_curv), 2),
                "contribution": round(float((z_curv - 1.0) * 0.15), 3),
                "desc": f"Trajectory curvature ratio {curvature:.2f} (Straightness: {straightness:.2f})"
            })

        return score, explanations

    def compute_click_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """Computes anomaly score [0.0, 1.0] for click contact duration & jitter."""
        click_count = int(metrics.get("clickCount", 0) or 0)
        click_dwell = sanitize_float(metrics.get("clickDwellMean"), 0.0)
        click_std = metrics.get("clickDwellStd")

        if click_count == 0 or click_dwell <= 0:
            return 0.10, []

        t_dwell, t_std = self._target(profile, "clickDwellMean", click_dwell, 0.45)
        is_synthetic_click = (click_dwell < 8.0 and click_count >= 1)
        is_zero_jitter_clicks = (click_std is not None and float(click_std) < 1.0 and click_count >= 3)

        if is_synthetic_click or is_zero_jitter_clicks:
            z_click = 5.2
            dist = 4.5
        else:
            # Real human clicks vary naturally from 12ms trackpad taps to 300ms click-and-hold selections
            eff_std = max(48.0, t_std)
            z_click = min(1.75, abs(click_dwell - t_dwell) / eff_std)
            dist = z_click

        score = float(np.clip(stable_sigmoid(1.3 * (dist - 1.8)), 0.02, 0.98))

        if is_synthetic_click:
            desc = f"Synthetic instantaneous click ({click_dwell:.1f}ms) — below human neuromuscular threshold (>20ms)"
        elif is_zero_jitter_clicks:
            desc = f"Zero click timing jitter (std={float(click_std):.1f}ms across {click_count} clicks) — automated macro click"
        else:
            desc = f"Click contact duration: {click_dwell - t_dwell:+.1f}ms vs baseline ({t_dwell:.1f}ms)"

        return score, [{
            "feature": "Click Dwell Time",
            "observed": round(click_dwell, 1),
            "baseline": round(t_dwell, 1),
            "zScore": round(float(z_click), 2),
            "contribution": round(float((z_click - 1.0) * 0.25), 3),
            "desc": desc
        }]

    def compute_response_time_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """Computes anomaly score [0.0, 1.0] for cognitive reaction latency & deliberation time."""
        raw_resp = metrics.get("responseTimeMs") or metrics.get("responseTimeMean")
        resp_time = sanitize_float(raw_resp, 0.0)

        if resp_time <= 0:
            return 0.10, []

        t_resp, t_std = self._target(profile, "responseTimeMean", resp_time, 0.50)
        is_zero_hesitation = (resp_time < 40.0)

        if is_zero_hesitation:
            z_resp = 4.8
            dist = 4.2
        elif resp_time >= t_resp:
            # Pausing longer (e.g. 1.5s-5s to read/edit beneficiary details) is natural human deliberation
            z_resp = min(0.45, (resp_time - t_resp) / max(1500.0, t_resp * 2.5))
            dist = z_resp
        else:
            z_resp = min(1.60, abs(resp_time - t_resp) / max(180.0, t_std))
            dist = z_resp

        score = float(np.clip(stable_sigmoid(1.3 * (dist - 1.8)), 0.02, 0.98))

        desc = (
            f"Sub-perceptual response time ({resp_time:.0f}ms) — inhuman zero-hesitation automated trigger"
            if is_zero_hesitation
            else f"Interaction reaction/deliberation latency: {resp_time - t_resp:+.0f}ms vs baseline ({t_resp:.0f}ms)"
        )
        return score, [{
            "feature": "Response & Deliberation Time",
            "observed": round(resp_time, 1),
            "baseline": round(t_resp, 1),
            "zScore": round(float(z_resp), 2),
            "contribution": round(float((z_resp - 1.0) * 0.22), 3),
            "desc": desc
        }]

    def compute_context_fraud_signals(self, metrics: dict) -> tuple[float, list[dict]]:
        """
        Evaluates behavioral security posture signals:
        clipboard paste injection during sensitive form entry & rapid window switching (social engineering).
        """
        paste_detected = bool(metrics.get("pasteDetected", False))
        paste_count = int(metrics.get("pasteCount", 0) or 0)
        focus_switches = int(metrics.get("focusSwitchCount", 0) or 0)

        risk = 0.05
        explanations = []

        if paste_detected or paste_count >= 1:
            risk = max(risk, 0.42 if paste_count == 1 else 0.58)
            explanations.append({
                "feature": "Clipboard Paste Injection",
                "observed": f"{max(1, paste_count)} paste action(s)",
                "baseline": "Organic manual field entry",
                "zScore": 2.4,
                "contribution": 0.24,
                "desc": "Account/payment details pasted directly — potential scam coaching or automated script fill"
            })

        if focus_switches >= 3:
            risk = max(risk, 0.52)
            explanations.append({
                "feature": "Off-Tab Focus Switching",
                "observed": f"{focus_switches} window switches",
                "baseline": "< 2 switches during payment",
                "zScore": 2.6,
                "contribution": 0.22,
                "desc": "Frequent tab/window switching mid-transaction — indicator of external instruction or OTP relay"
            })

        return risk, explanations
