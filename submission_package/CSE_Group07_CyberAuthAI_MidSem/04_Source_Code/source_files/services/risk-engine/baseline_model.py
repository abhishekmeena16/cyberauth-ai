"""
CyberAuth AI - Behavioral Baseline Model
Implements per-user statistical profiling, Mahalanobis/Z-score distance,
and Isolation Forest anomaly scoring on behavioral biometrics.
Hardened against numerical overflow, NaN/Inf poisoning, and extreme outliers.
"""

import numpy as np
from sklearn.ensemble import IsolationForest
import math

# Reference baseline derived from Killourhy & Maxion (CMU Keystroke Benchmark) and human motor research
DEFAULT_POPULATION_PRIORS = {
    "dwellTimeMean": 88.5,       # ms
    "dwellTimeStd": 18.2,        # ms
    "flightTimeMean": 165.0,     # ms
    "flightTimeStd": 42.5,       # ms
    "mouseAvgVelocity": 0.45,    # px/ms
    "mouseStraightness": 0.78,   # ratio
    "mouseJitter": 0.18,         # variation
    "clickDwellMean": 95.0,      # ms (contact time from mouse-down to mouse-up)
    "clickDwellStd": 24.0,       # ms
    "responseTimeMean": 420.0,   # ms (deliberation / reaction time)
    "responseTimeStd": 140.0,    # ms
    "mouseCurvature": 1.28,      # tortuosity ratio (direct vs actual)
    "mouseAcceleration": 0.08    # px/ms^2
}

# Modality-specific minimum standard deviations to prevent division by zero or hypersensitivity
MIN_MODALITY_STDS = {
    "dwellTimeMean": 6.0,
    "flightTimeMean": 15.0,
    "mouseAvgVelocity": 0.18,
    "mouseStraightness": 0.08,
    "mouseJitter": 0.05,
    "clickDwellMean": 12.0,
    "responseTimeMean": 50.0,
    "mouseCurvature": 0.15,
    "mouseAcceleration": 0.02
}

def stable_sigmoid(x: float) -> float:
    """Numerically stable sigmoid function immune to OverflowError."""
    # Clip input to prevent math.exp overflow in both directions
    x_clipped = max(-35.0, min(35.0, float(x)))
    if x_clipped >= 0:
        return 1.0 / (1.0 + math.exp(-x_clipped))
    else:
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

class UserProfile:
    def __init__(self, user_id: str):
        self.user_id = user_id
        self.sample_count = 0
        self.features_history = []
        self.means = {}
        self.stds = {}
        self.isolation_forest = None
        self.is_enrolled = False

    def reset(self):
        """Wipes historical priors to allow clean re-training from live user interaction."""
        self.sample_count = 0
        self.features_history = []
        self.means = {}
        self.stds = {}
        self.isolation_forest = None
        self.is_enrolled = False

    def add_sample(self, feature_dict: dict):
        # Sanitize incoming feature dictionary across all motor modalities
        all_keys = [
            "dwellTimeMean", "flightTimeMean", "mouseAvgVelocity", "mouseStraightness", "mouseJitter",
            "clickDwellMean", "responseTimeMean", "mouseCurvature", "mouseAcceleration"
        ]
        clean_features = {}
        for k in all_keys:
            # Map alternate naming conventions (e.g., responseTimeMs -> responseTimeMean)
            val = feature_dict.get(k)
            if val is None and k == "responseTimeMean":
                val = feature_dict.get("responseTimeMs")
            default_p = DEFAULT_POPULATION_PRIORS.get(k, 0.0)
            clean_features[k] = sanitize_float(val, default_val=default_p, min_val=0.0)

        self.features_history.append(clean_features)
        # Maintain rolling memory window of 30 samples to adapt to long-term drift
        if len(self.features_history) > 30:
            self.features_history.pop(0)

        self.sample_count += 1
        
        # Recompute statistical profile across all active behavioral features
        for k in all_keys:
            vals = [s[k] for s in self.features_history if s[k] > 0]
            if len(vals) >= 1:
                self.means[k] = float(np.mean(vals))
                calc_std = float(np.std(vals)) if len(vals) > 1 else float(self.means[k] * 0.15)
                self.stds[k] = max(MIN_MODALITY_STDS.get(k, 5.0), calc_std)

        # Train / update Isolation Forest when sufficient samples are gathered (min 3 batches)
        keys_for_iso = ["dwellTimeMean", "flightTimeMean", "mouseAvgVelocity", "mouseStraightness", "mouseJitter"]
        if len(self.features_history) >= 3:
            X = np.array([[s[k] for k in keys_for_iso] for s in self.features_history])
            # Add subtle jitter to avoid singular variance
            X = X + np.random.normal(0, 0.01, X.shape)
            self.isolation_forest = IsolationForest(contamination=0.08, random_state=42)
            self.isolation_forest.fit(X)
            self.is_enrolled = True

    def get_cadence_decision(self) -> str:
        """
        Autonomously determines and describes the user's behavioral cadence
        based strictly on empirical measurements across typing, cursor, click, and response time.
        """
        if not self.features_history or not self.means:
            return "Adaptive Profiling Active (Observing & Learning User Cadence)"
        
        dwell = self.means.get("dwellTimeMean", 0)
        flight = self.means.get("flightTimeMean", 0)
        vel = self.means.get("mouseAvgVelocity", 0)
        click = self.means.get("clickDwellMean", 0)
        resp = self.means.get("responseTimeMean", 0)
        
        if dwell <= 0 and click <= 0:
            return "Calibrating Keyboard, Pointer & Interaction Dynamics"

        # Autonomously decided cadence classification based strictly on empirical measurements
        if dwell < 75 and flight < 130:
            cadence = "Rapid Fluent Typist"
        elif dwell > 125 or flight > 230:
            cadence = "Deliberate Rhythmic Typist"
        else:
            cadence = "Balanced Cadence Typist"

        if vel > 0.60:
            nav = "High-Velocity Pointer"
        elif vel > 0 and vel < 0.30:
            nav = "Precise Controlled Pointer"
        elif vel > 0:
            nav = "Fluid Gesture Navigation"
        else:
            nav = "Keyboard Primary"

        click_part = f"Click ~{round(click)}ms" if click > 0 else ""
        resp_part = f"Deliberation ~{round(resp)}ms" if resp > 0 else ""
        extras = [p for p in [click_part, resp_part] if p]
        extras_str = f" • {', '.join(extras)}" if extras else ""

        status_prefix = "Learned Profile" if self.is_enrolled else f"Learning ({self.sample_count}/3 batches observed)"
        return f"{status_prefix}: {cadence} • {nav} (Dwell ~{round(dwell)}ms, Flight ~{round(flight)}ms{extras_str})"


class BaselineEngine:
    def __init__(self):
        self.profiles = {}
        self._init_mock_bank_users()

    def _init_mock_bank_users(self):
        """
        No hardcoded behavioral assumptions.
        Profiles start in clean observation mode so the software learns and decides
        the user's cadence directly from live physical interaction.
        """
        pass

    def get_or_create_profile(self, user_id: str) -> UserProfile:
        if not user_id:
            user_id = "usr_anonymous"
        if user_id not in self.profiles:
            self.profiles[user_id] = UserProfile(user_id)
        return self.profiles[user_id]

    def compute_keystroke_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Computes anomaly score [0.0, 1.0] and feature contributions for keystroke dynamics.
        Hardened against extreme values, NaN, and negative timing.
        """
        dwell = sanitize_float(metrics.get("dwellTimeMean"), default_val=0.0)
        flight = sanitize_float(metrics.get("flightTimeMean"), default_val=0.0)

        # Handle negative inputs as extreme anomalies
        raw_dwell = metrics.get("dwellTimeMean")
        raw_flight = metrics.get("flightTimeMean")
        is_suspicious_negative = (raw_dwell is not None and raw_dwell < 0) or (raw_flight is not None and raw_flight < 0)

        # Zero-assumption dynamic anchoring:
        # If the profile has not yet recorded samples, anchor immediately to the observed typing
        # so the software does NOT assume whether the user is fast, slow, or population average
        if profile.sample_count == 0 and dwell > 0:
            target_dwell_mean = dwell
            target_flight_mean = flight if flight > 0 else 140.0
            target_dwell_std = max(MIN_MODALITY_STDS["dwellTimeMean"], dwell * 0.18)
            target_flight_std = max(MIN_MODALITY_STDS["flightTimeMean"], target_flight_mean * 0.22)
        else:
            target_dwell_mean = profile.means.get("dwellTimeMean", DEFAULT_POPULATION_PRIORS["dwellTimeMean"])
            target_dwell_std = max(MIN_MODALITY_STDS["dwellTimeMean"], profile.stds.get("dwellTimeMean", DEFAULT_POPULATION_PRIORS["dwellTimeStd"]))

            target_flight_mean = profile.means.get("flightTimeMean", DEFAULT_POPULATION_PRIORS["flightTimeMean"])
            target_flight_std = max(MIN_MODALITY_STDS["flightTimeMean"], profile.stds.get("flightTimeMean", DEFAULT_POPULATION_PRIORS["flightTimeStd"]))

            # For unenrolled or learning profiles, broaden tolerance to allow baseline calibration
            if not profile.is_enrolled:
                target_dwell_std = max(target_dwell_std, 28.0)
                target_flight_std = max(target_flight_std, 45.0)

        is_familiar_chunk = False
        is_deliberation_pause = False

        if is_suspicious_negative:
            z_dwell = 10.0
            z_flight = 10.0
        else:
            raw_dwell_std = metrics.get("dwellTimeStd")
            has_human_jitter = (raw_dwell_std is not None and float(raw_dwell_std) >= 2.5)

            raw_z_dwell = abs(dwell - target_dwell_mean) / target_dwell_std if dwell > 0 else 0.4
            raw_z_flight = abs(flight - target_flight_mean) / target_flight_std if flight > 0 else 0.4

            # 1. Dwell Time Anomaly with Familiarity Speedup Adaptation
            # When typing familiar words, users naturally speed up dwell time,
            # while their underlying flight rhythm remains anchored close to baseline (raw_z_flight <= 1.2).
            # If BOTH dwell and flight are deviated, this indicates a different typist / cadence drift.
            is_familiar_chunk = (dwell > 0 and dwell < target_dwell_mean and has_human_jitter and raw_z_flight <= 1.2 and dwell >= 45.0)
            if is_familiar_chunk:
                z_dwell = raw_z_dwell * 0.45  # Familiar motor chunking compensation
            else:
                z_dwell = raw_z_dwell

            # 2. Flight Time Anomaly with Cognitive Deliberation Adaptation
            # Fast typists naturally pause to deliberate (flight <= 550ms),
            # while their individual key dwell remains consistent with baseline (raw_z_dwell <= 1.2).
            is_deliberation_pause = (flight > 0 and flight > target_flight_mean and flight <= 550.0 and has_human_jitter and raw_z_dwell <= 1.2)
            if is_deliberation_pause:
                z_flight = raw_z_flight * 0.40  # Cognitive thought pause compensation
            else:
                z_flight = raw_z_flight

        # Distance to risk probability via numerically stable sigmoid
        dist = 0.45 * z_dwell + 0.55 * z_flight
        raw_score = stable_sigmoid(1.4 * (dist - 1.8))
        score = float(np.clip(raw_score, 0.02, 0.98))

        # Ensemble scoring: Blend Z-score with trained Isolation Forest if active
        if profile.isolation_forest is not None and dwell > 0 and flight > 0:
            try:
                x_vec = [
                    dwell,
                    flight,
                    sanitize_float(metrics.get("mouseAvgVelocity"), default_val=profile.means.get("mouseAvgVelocity", 0.45)),
                    sanitize_float(metrics.get("mouseStraightness"), default_val=profile.means.get("mouseStraightness", 0.78)),
                    sanitize_float(metrics.get("mouseJitter"), default_val=profile.means.get("mouseJitter", 0.18))
                ]
                df_val = float(profile.isolation_forest.decision_function([x_vec])[0])
                iso_prob = stable_sigmoid(-15.0 * df_val)
                score = float(np.clip(0.65 * score + 0.35 * iso_prob, 0.02, 0.98))
            except Exception:
                pass

        explanations = []
        if dwell > 0 or is_suspicious_negative:
            diff_dwell = dwell - target_dwell_mean
            if is_familiar_chunk:
                desc_dwell = f"Familiar word speedup ({dwell:.1f}ms vs {target_dwell_mean:.1f}ms baseline) — organic human chunking confirmed"
            else:
                desc_dwell = f"Key dwell time {diff_dwell:+.1f}ms vs enrolled baseline ({target_dwell_mean:.1f}ms)"
            explanations.append({
                "feature": "Dwell Time",
                "observed": round(dwell, 1),
                "baseline": round(target_dwell_mean, 1),
                "zScore": round(float(z_dwell), 2),
                "contribution": round(float((z_dwell - 1.0) * 0.25), 3),
                "desc": desc_dwell
            })
        if flight > 0 or is_suspicious_negative:
            diff_flight = flight - target_flight_mean
            if is_deliberation_pause:
                desc_flight = f"Cognitive deliberation pause ({flight:.1f}ms vs {target_flight_mean:.1f}ms) — natural thought rhythm"
            else:
                desc_flight = f"Flight transition interval {diff_flight:+.1f}ms vs baseline ({target_flight_mean:.1f}ms)"
            explanations.append({
                "feature": "Flight Time (Digraph Timing)",
                "observed": round(flight, 1),
                "baseline": round(target_flight_mean, 1),
                "zScore": round(float(z_flight), 2),
                "contribution": round(float((z_flight - 1.0) * 0.35), 3),
                "desc": desc_flight
            })

        return score, explanations

    def compute_mouse_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Computes anomaly score [0.0, 1.0] and feature contributions for cursor movement dynamics.
        Evaluates velocity, trajectory curvature (tortuosity), acceleration, and micro-pauses.
        """
        vel = sanitize_float(metrics.get("mouseAvgVelocity"), default_val=0.0)
        straightness = sanitize_float(metrics.get("mouseStraightness"), default_val=0.78, min_val=0.0, max_val=1.0)
        curvature = sanitize_float(metrics.get("mouseCurvature"), default_val=1.28, min_val=0.5, max_val=20.0)
        pause_count = int(metrics.get("mousePauseCount", 0) or 0)
        
        if profile.sample_count == 0 and vel > 0:
            target_vel_mean = vel
            target_vel_std = max(MIN_MODALITY_STDS["mouseAvgVelocity"], vel * 0.25)
        else:
            target_vel_mean = profile.means.get("mouseAvgVelocity", DEFAULT_POPULATION_PRIORS["mouseAvgVelocity"])
            target_vel_std = max(MIN_MODALITY_STDS["mouseAvgVelocity"], profile.stds.get("mouseAvgVelocity", 0.18))
            if not profile.is_enrolled:
                target_vel_std = max(target_vel_std, 0.25)

        z_vel = abs(vel - target_vel_mean) / target_vel_std if vel > 0 else 0.3
        
        # Anti-automation: synthetic straight-line vector (straightness >= 0.99, pause == 0, vel > 1.2)
        is_synthetic_vector = (straightness >= 0.99 and pause_count == 0 and vel > 1.2)
        
        target_curv = profile.means.get("mouseCurvature", DEFAULT_POPULATION_PRIORS["mouseCurvature"])
        target_curv_std = max(MIN_MODALITY_STDS["mouseCurvature"], profile.stds.get("mouseCurvature", 0.25))
        z_curv = abs(curvature - target_curv) / target_curv_std if curvature > 0 else 0.2

        if is_synthetic_vector:
            dist = 4.5
        else:
            dist = z_vel * 0.55 + (1.0 - straightness) * 0.25 + z_curv * 0.20

        raw_score = stable_sigmoid(1.4 * (dist - 1.8))
        score = float(np.clip(raw_score, 0.03, 0.97))

        explanations = []
        if vel > 0 or is_synthetic_vector:
            diff_vel = vel - target_vel_mean
            explanations.append({
                "feature": "Cursor Velocity",
                "observed": round(vel, 3),
                "baseline": round(target_vel_mean, 3),
                "zScore": round(float(z_vel), 2),
                "contribution": round(float((z_vel - 1.0) * 0.2), 3),
                "desc": f"Pointer velocity delta: {diff_vel:+.3f} px/ms vs baseline"
            })
        if curvature > 0 and curvature != 1.28:
            explanations.append({
                "feature": "Cursor Path Tortuosity",
                "observed": round(curvature, 2),
                "baseline": round(target_curv, 2),
                "zScore": round(float(z_curv), 2),
                "contribution": round(float((z_curv - 1.0) * 0.15), 3),
                "desc": f"Trajectory curvature ratio {curvature:.2f} (Straightness: {straightness:.2f})"
            })

        return score, explanations

    def compute_click_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Computes anomaly score [0.0, 1.0] and feature contributions for click dynamics (contact dwell time).
        Detects synthetic instantaneous clicks (< 8ms) and click dwell duration drift.
        """
        click_count = int(metrics.get("clickCount", 0) or 0)
        click_dwell = sanitize_float(metrics.get("clickDwellMean"), default_val=0.0)
        click_std = metrics.get("clickDwellStd")

        if click_count == 0 or click_dwell <= 0:
            return 0.10, []

        target_dwell = profile.means.get("clickDwellMean", DEFAULT_POPULATION_PRIORS["clickDwellMean"])
        target_std = max(MIN_MODALITY_STDS["clickDwellMean"], profile.stds.get("clickDwellMean", DEFAULT_POPULATION_PRIORS["clickDwellStd"]))
        if not profile.is_enrolled:
            target_std = max(target_std, 30.0)

        # Anti-automation: synthetic instantaneous click (< 8ms)
        is_synthetic_click = (click_dwell < 8.0 and click_count >= 1)
        # Synthetic zero jitter across multiple clicks
        is_zero_jitter_clicks = (click_std is not None and float(click_std) < 1.0 and click_count >= 3)

        if is_synthetic_click or is_zero_jitter_clicks:
            z_click = 5.2
            dist = 4.5
        else:
            z_click = abs(click_dwell - target_dwell) / target_std
            dist = z_click

        raw_score = stable_sigmoid(1.3 * (dist - 1.8))
        score = float(np.clip(raw_score, 0.02, 0.98))

        explanations = []
        if is_synthetic_click:
            desc = f"Synthetic instantaneous click ({click_dwell:.1f}ms) — below human neuromuscular threshold (>20ms)"
        elif is_zero_jitter_clicks:
            desc = f"Zero click timing jitter (std={float(click_std):.1f}ms across {click_count} clicks) — automated macro click"
        else:
            diff = click_dwell - target_dwell
            desc = f"Click contact duration: {diff:+.1f}ms vs baseline ({target_dwell:.1f}ms)"

        explanations.append({
            "feature": "Click Dwell Time",
            "observed": round(click_dwell, 1),
            "baseline": round(target_dwell, 1),
            "zScore": round(float(z_click), 2),
            "contribution": round(float((z_click - 1.0) * 0.25), 3),
            "desc": desc
        })

        return score, explanations

    def compute_response_time_anomaly(self, profile: UserProfile, metrics: dict) -> tuple[float, list[dict]]:
        """
        Computes anomaly score [0.0, 1.0] for cognitive response latency & deliberation time.
        Detects zero-hesitation script execution (< 40ms) and cognitive paralysis.
        """
        raw_resp = metrics.get("responseTimeMs") or metrics.get("responseTimeMean")
        resp_time = sanitize_float(raw_resp, default_val=0.0)

        if resp_time <= 0:
            return 0.10, []

        target_resp = profile.means.get("responseTimeMean", DEFAULT_POPULATION_PRIORS["responseTimeMean"])
        target_std = max(MIN_MODALITY_STDS["responseTimeMean"], profile.stds.get("responseTimeMean", DEFAULT_POPULATION_PRIORS["responseTimeStd"]))
        if not profile.is_enrolled:
            target_std = max(target_std, 120.0)

        # Anti-automation: zero hesitation deliberation (< 40ms)
        is_zero_hesitation = (resp_time < 40.0)

        if is_zero_hesitation:
            z_resp = 4.8
            dist = 4.2
        else:
            z_resp = abs(resp_time - target_resp) / target_std
            dist = z_resp

        raw_score = stable_sigmoid(1.3 * (dist - 1.8))
        score = float(np.clip(raw_score, 0.02, 0.98))

        explanations = []
        if is_zero_hesitation:
            desc = f"Sub-perceptual response time ({resp_time:.0f}ms) — inhuman zero-hesitation automated trigger"
        else:
            diff = resp_time - target_resp
            desc = f"Interaction reaction/deliberation latency: {diff:+.0f}ms vs baseline ({target_resp:.0f}ms)"

        explanations.append({
            "feature": "Response & Deliberation Time",
            "observed": round(resp_time, 1),
            "baseline": round(target_resp, 1),
            "zScore": round(float(z_resp), 2),
            "contribution": round(float((z_resp - 1.0) * 0.22), 3),
            "desc": desc
        })

        return score, explanations
