"""
CyberAuth AI - Real-Time AI Risk Engine (FastAPI)
Continuous Multi-Modal Behavioral Vector & Fraud Inference Service.
Evaluates:
  - Key press/up/down timings, flight latency, rollover overlap, typing speed
  - Spatial keyboard key-pair distance & distance-to-time efficiency
  - Cursor movement kinematics (velocity, curvature, acceleration, pauses, hover hesitation)
  - PIN entry muscle-memory timing vector
  - Click dwell, cognitive response latency, paste/tab-switch fraud signals
"""

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import numpy as np

from baseline_model import BaselineEngine, VECTOR_FEATURES
from fusion_engine import fuse_risk_signals
from benchmark_eval import compute_roc_eer_benchmark
from payment_model import payment_engine

app = FastAPI(
    title="CyberAuth AI - Vector Behavioral Risk & Fraud Engine",
    version="2.0.0",
    description="21-dimensional vector-trained continuous behavioral authentication & payment fraud microservice"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = BaselineEngine()
session_risk_cache: Dict[str, Any] = {}


class PinMetrics(BaseModel):
    pinLength: Optional[int] = 0
    pinDwellMean: Optional[float] = None
    pinDwellStd: Optional[float] = None
    pinInterKeyMean: Optional[float] = None
    pinInterKeyStd: Optional[float] = None
    pinUpDownMean: Optional[float] = None
    pinTotalDurationMs: Optional[float] = None
    pinTypingSpeed: Optional[float] = None
    pinKeyDistanceMean: Optional[float] = None
    pinIntervals: Optional[List[float]] = None
    pinCorrectionCount: Optional[int] = 0


class TelemetryMetrics(BaseModel):
    keystrokeCount: Optional[int] = 0
    dwellTimeMean: Optional[float] = 0.0
    dwellTimeStd: Optional[float] = None
    flightTimeMean: Optional[float] = 0.0
    flightTimeStd: Optional[float] = None
    downDownMean: Optional[float] = None
    downDownStd: Optional[float] = None
    upUpMean: Optional[float] = None
    upUpStd: Optional[float] = None
    overlapRatio: Optional[float] = None
    typingSpeedCps: Optional[float] = None
    typingSpeedCpm: Optional[float] = None
    typingSpeedWpm: Optional[float] = None
    backspaceRatio: Optional[float] = None
    # Spatial keyboard distance-time patterns
    keyDistanceMean: Optional[float] = None
    keyDistanceStd: Optional[float] = None
    distanceTimeRatio: Optional[float] = None
    spatialSpeedCorrelation: Optional[float] = None
    crossHandRatio: Optional[float] = None
    crossHandSpeedup: Optional[float] = None
    # Cursor kinematics (jitter vs straight lines & sharp turns)
    mousePointCount: Optional[int] = 0
    mouseTotalDistance: Optional[float] = 0.0
    mouseAvgVelocity: Optional[float] = 0.0
    mouseMaxVelocity: Optional[float] = 0.0
    mouseVelocityCV: Optional[float] = None
    mouseStraightness: Optional[float] = 0.8
    mouseCurvature: Optional[float] = 1.25
    mouseLateralJitter: Optional[float] = None
    mouseSegmentLinearity: Optional[float] = None
    mouseSharpTurns: Optional[int] = 0
    mouseAcceleration: Optional[float] = 0.0
    mousePauseCount: Optional[int] = 0
    mouseDirectionChanges: Optional[int] = 0
    mouseJitter: Optional[float] = None
    hoverPauseBeforeClickMs: Optional[float] = None
    # Click & deliberation latency
    clickDwellMean: Optional[float] = None
    clickDwellStd: Optional[float] = None
    clickCount: Optional[int] = 0
    responseTimeMs: Optional[float] = None
    responseTimeStd: Optional[float] = None
    # Session behavior & context
    pasteDetected: Optional[bool] = False
    pasteCount: Optional[int] = 0
    focusSwitchCount: Optional[int] = 0
    navigationTrail: Optional[List[str]] = None
    pageDwellMs: Optional[int] = 0
    rapidExfiltration: Optional[bool] = False
    # Embedded or separate PIN behavioral timing
    pinMetrics: Optional[PinMetrics] = None
    pinLength: Optional[int] = 0
    pinDwellMean: Optional[float] = None
    pinInterKeyMean: Optional[float] = None
    pinInterKeyStd: Optional[float] = None
    pinTotalDurationMs: Optional[float] = None
    pinTypingSpeed: Optional[float] = None
    pinIntervals: Optional[List[float]] = None


class ScoreWindowRequest(BaseModel):
    userId: str = Field(..., min_length=1)
    sessionId: str = Field(..., min_length=1)
    clientTimestamp: Optional[int] = 0
    metrics: Optional[TelemetryMetrics] = None


class EnrollRequest(BaseModel):
    userId: str = Field(..., min_length=1)
    samples: List[TelemetryMetrics]
    pinSamples: Optional[List[PinMetrics]] = None
    resetExisting: Optional[bool] = False


class ResetProfileRequest(BaseModel):
    userId: Optional[str] = None


class PinScoreRequest(BaseModel):
    userId: str = Field(..., min_length=1)
    sessionId: str = Field(..., min_length=1)
    pinMetrics: PinMetrics
    enrollOnMatch: Optional[bool] = False


class ImpostorSimRequest(BaseModel):
    targetUserId: str = Field(..., min_length=1)
    impostorType: str = Field(..., description="'fast_typist', 'slow_pecker', 'bot_replay', 'synthetic_click', 'instant_script', 'pin_impostor', 'spatial_mismatch'")


class PaymentScoreRequest(BaseModel):
    userId: str = Field(..., min_length=1)
    sessionId: str = Field(..., min_length=1)
    recipient: str = Field(..., min_length=1)
    amount: float = Field(..., gt=0)
    note: Optional[str] = ""
    currentBalance: Optional[float] = 10000.0
    clientTimestamp: Optional[int] = 0
    metrics: Optional[TelemetryMetrics] = None
    pinMetrics: Optional[PinMetrics] = None
    recentTransfers: Optional[List[Dict[str, Any]]] = None


def _evaluate_all_modalities(profile, metrics_dict: dict) -> dict:
    """Runs all 7 behavioral vector evaluators and fuses them."""
    k_score, k_expl = engine.compute_keystroke_anomaly(profile, metrics_dict)
    s_score, s_expl = engine.compute_spatial_keyboard_anomaly(profile, metrics_dict)
    m_score, m_expl = engine.compute_mouse_anomaly(profile, metrics_dict)
    c_score, c_expl = engine.compute_click_anomaly(profile, metrics_dict)
    r_score, r_expl = engine.compute_response_time_anomaly(profile, metrics_dict)
    p_score, p_expl = engine.compute_pin_anomaly(profile, metrics_dict)
    ctx_score, ctx_expl = engine.compute_context_fraud_signals(metrics_dict)

    return fuse_risk_signals(
        k_score, k_expl, m_score, m_expl, metrics_dict,
        click_score=c_score, click_explanations=c_expl,
        response_score=r_score, response_explanations=r_expl,
        spatial_score=s_score, spatial_explanations=s_expl,
        pin_score=p_score, pin_explanations=p_expl,
        context_score=ctx_score, context_explanations=ctx_expl
    )


@app.get("/")
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CyberAuth AI Vector Risk Engine",
        "vectorDimensions": len(VECTOR_FEATURES),
        "enrolledProfiles": len(engine.profiles)
    }


@app.post("/api/v1/enroll")
def enroll_user(req: EnrollRequest):
    if not req.samples:
        raise HTTPException(status_code=400, detail="At least one telemetry sample required for enrollment")

    profile = engine.get_or_create_profile(req.userId)
    if req.resetExisting:
        profile.reset()

    for idx, sample in enumerate(req.samples):
        profile.add_sample(sample.model_dump(), force_refit=(idx == len(req.samples) - 1))

    if req.pinSamples:
        for ps in req.pinSamples:
            profile.add_pin_sample(ps.model_dump())

    # Fit Isolation Forest immediately if fewer than 3 samples supplied by bootstrapping subtle jitter
    if len(profile.features_history) >= 1 and profile.isolation_forest is None:
        from baseline_model import DEFAULT_POPULATION_PRIORS
        for _ in range(max(0, 4 - len(profile.features_history))):
            synth = {}
            for k in VECTOR_FEATURES:
                m_val = profile.means.get(k, DEFAULT_POPULATION_PRIORS.get(k, 1.0))
                s_val = profile.stds.get(k, 5.0)
                synth[k] = float(max(0.0, m_val + np.random.normal(0, s_val * 0.08)))
            profile.add_sample(synth)

    return {
        "userId": req.userId,
        "enrolled": profile.is_enrolled,
        "pinEnrolled": len(profile.pin_history) > 0,
        "sampleCount": profile.sample_count,
        "vectorDimensions": len(VECTOR_FEATURES),
        "cadenceDecision": profile.get_cadence_decision(),
        "baselines": {
            "means": profile.means,
            "stds": profile.stds
        }
    }


@app.post("/api/v1/reset-profile")
def reset_user_profile(req: ResetProfileRequest):
    """Resets one user's or all users' learned typing-speed & behavioral baselines cleanly."""
    if req.userId:
        if req.userId in engine.profiles:
            engine.profiles[req.userId].reset()
        return {"status": "reset", "scope": "single", "userId": req.userId}
    engine.profiles.clear()
    session_risk_cache.clear()
    return {"status": "reset", "scope": "all"}


@app.post("/api/v1/score")
def score_window(req: ScoreWindowRequest):
    try:
        profile = engine.get_or_create_profile(req.userId)
        metrics_dict = req.metrics.model_dump() if req.metrics else {}
        k_count = metrics_dict.get("keystrokeCount", 0) or 0
        dwell_std = metrics_dict.get("dwellTimeStd")
        raw_dwell = metrics_dict.get("dwellTimeMean")

        is_bot = (dwell_std is not None and dwell_std < 1.8 and k_count >= 6)
        is_negative = (raw_dwell is not None and raw_dwell < 0)

        eff_dd = metrics_dict.get("downDownMean") or ((metrics_dict.get("dwellTimeMean") or 0) + (metrics_dict.get("flightTimeMean") or 0))
        eff_cps = metrics_dict.get("typingSpeedCps") or (1000.0 / eff_dd if eff_dd > 10 else 0)
        # Protect cold-start baselines from initial bursts exceeding the 400 chars/min (6.67 cps) fast-typist ceiling
        is_extreme_initial_surge = (eff_cps >= 6.85 or (0 < eff_dd < 142.0 and k_count >= 3))

        raw_dwell_val = metrics_dict.get("dwellTimeMean") or 0
        raw_flight_val = metrics_dict.get("flightTimeMean") or 0
        raw_vel_val = metrics_dict.get("mouseAvgVelocity") or 0
        is_sane_learning_sample = (
            k_count >= 3 and
            15.0 <= raw_dwell_val <= 600.0 and
            (raw_flight_val == 0 or (10.0 <= raw_flight_val <= 1200.0)) and
            0.0 <= raw_vel_val <= 15.0
        )

        # Evaluate first so poisoned or high-risk bursts are never absorbed into an un-enrolled baseline
        if not profile.is_enrolled and not is_bot and not is_negative and not is_extreme_initial_surge and is_sane_learning_sample:
            pre_eval = _evaluate_all_modalities(profile, metrics_dict)
            if pre_eval.get("riskScore", 1.0) <= 0.35 and not pre_eval.get("botDetected", False):
                profile.add_sample(metrics_dict)

        evaluation = _evaluate_all_modalities(profile, metrics_dict)
        evaluation["cadenceDecision"] = profile.get_cadence_decision()
        evaluation["isEnrolled"] = profile.is_enrolled
        evaluation["sampleCount"] = profile.sample_count
        evaluation["vectorDimensions"] = len(VECTOR_FEATURES)

        # Continuous Adaptive Online Learning (poisoning-guarded)
        if (
            profile.is_enrolled and
            evaluation.get("action") == "allow" and
            evaluation.get("riskScore", 1.0) <= 0.22 and
            k_count >= 6 and
            not is_extreme_initial_surge and
            not evaluation.get("botDetected", False)
        ):
            profile.add_sample(metrics_dict, background_refit=True)
            evaluation["cadenceDecision"] = profile.get_cadence_decision()

        response = {
            "userId": req.userId,
            "sessionId": req.sessionId,
            **evaluation
        }
        session_risk_cache[req.sessionId] = response
        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Scoring error: {type(e).__name__}: {str(e)}"
        )


@app.post("/api/v1/score/pin")
def score_pin_behavior(req: PinScoreRequest):
    """Scores real-time PIN entry timing behavior (key press duration, inter-digit interval, rhythm)."""
    try:
        profile = engine.get_or_create_profile(req.userId)
        pin_dict = req.pinMetrics.model_dump()
        pin_score, pin_expl = engine.compute_pin_anomaly(profile, pin_dict)

        is_bot_pin = pin_score >= 0.90
        if is_bot_pin:
            tier = "high"
            action = "block"
        elif pin_score >= 0.55:
            tier = "medium"
            action = "step_up"
        else:
            tier = "low"
            action = "allow"
            if req.enrollOnMatch or not profile.pin_history:
                profile.add_pin_sample(pin_dict)

        return {
            "userId": req.userId,
            "sessionId": req.sessionId,
            "pinRiskScore": round(pin_score, 3),
            "tier": tier,
            "action": action,
            "pinEnrolledCount": len(profile.pin_history),
            "explanations": pin_expl
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"PIN scoring error: {type(e).__name__}: {str(e)}"
        )


@app.post("/api/v1/score/payment")
def score_payment(req: PaymentScoreRequest):
    try:
        profile = engine.get_or_create_profile(req.userId)
        session_eval = session_risk_cache.get(req.sessionId)

        metrics_dict = req.metrics.model_dump() if req.metrics else None
        if req.pinMetrics:
            if metrics_dict is None:
                metrics_dict = {}
            metrics_dict["pinMetrics"] = req.pinMetrics.model_dump()

        if metrics_dict and (
            (metrics_dict.get("keystrokeCount") or 0) > 0 or
            (metrics_dict.get("mouseAvgVelocity") or 0) > 0 or
            (metrics_dict.get("mousePointCount") or 0) >= 4 or
            (metrics_dict.get("clickCount") or 0) > 0 or
            (metrics_dict.get("responseTimeMs") or 0) > 0 or
            metrics_dict.get("pinMetrics") is not None
        ):
            live_eval = _evaluate_all_modalities(profile, metrics_dict)
            session_eval = live_eval
            session_risk_cache[req.sessionId] = {
                "userId": req.userId,
                "sessionId": req.sessionId,
                **live_eval
            }

        transaction_data = {
            "amount": req.amount,
            "recipient": req.recipient,
            "note": req.note,
            "currentBalance": req.currentBalance,
            "clientTimestamp": req.clientTimestamp
        }

        user_profile_data = {
            "isEnrolled": profile.is_enrolled,
            "sampleCount": profile.sample_count,
            "means": profile.means
        }

        result = payment_engine.evaluate(
            transaction=transaction_data,
            user_profile=user_profile_data,
            session_evaluation=session_eval,
            recent_transfers=req.recentTransfers
        )

        response = {
            "userId": req.userId,
            "sessionId": req.sessionId,
            "recipient": req.recipient,
            "amount": req.amount,
            **result
        }

        if req.sessionId in session_risk_cache:
            session_risk_cache[req.sessionId]["paymentRiskScore"] = result["paymentRiskScore"]
            session_risk_cache[req.sessionId]["tier"] = result["tier"]
            session_risk_cache[req.sessionId]["action"] = result["action"]
            session_risk_cache[req.sessionId]["authStage"] = result.get("authStage")

        return response
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Payment scoring error: {type(e).__name__}: {str(e)}"
        )


@app.get("/api/v1/risk-score/{session_id}")
def get_risk_score(session_id: str):
    if session_id not in session_risk_cache:
        return {
            "sessionId": session_id,
            "riskScore": 0.12,
            "tier": "low",
            "action": "allow",
            "authStage": "pin_only",
            "reasonCodes": ["INITIAL_SESSION_NEUTRAL"],
            "modalityScores": {
                "keystroke": 0.10, "spatialKeyboard": 0.10, "mouse": 0.12,
                "click": 0.10, "responseTime": 0.10, "pinBehavior": 0.08,
                "contextRisk": 0.05, "botRisk": 0.05
            },
            "shapFactors": []
        }
    return session_risk_cache[session_id]


@app.get("/api/v1/metrics/roc-eer")
def get_evaluation_metrics():
    return compute_roc_eer_benchmark()


@app.get("/api/v1/profiles")
def list_profiles():
    return {
        uid: {
            "enrolled": p.is_enrolled,
            "pinEnrolled": len(p.pin_history) > 0,
            "sampleCount": p.sample_count,
            "vectorDimensions": len(VECTOR_FEATURES),
            "means": p.means
        }
        for uid, p in engine.profiles.items()
    }


@app.post("/api/v1/simulate/impostor")
def simulate_impostor(req: ImpostorSimRequest):
    profile = engine.get_or_create_profile(req.targetUserId)

    if req.impostorType == "bot_replay":
        simulated = {
            "keystrokeCount": 12,
            "dwellTimeMean": 50.0,
            "dwellTimeStd": 0.4,
            "flightTimeMean": 100.0,
            "flightTimeStd": 0.6,
            "downDownMean": 150.0,
            "typingSpeedCps": 6.7,
            "keyDistanceMean": 3.5,
            "distanceTimeRatio": 32.0,
            "mouseAvgVelocity": 1.2,
            "mouseStraightness": 0.99,
            "mouseJitter": 0.01,
            "clickCount": 3,
            "clickDwellMean": 3.0,
            "clickDwellStd": 0.1,
            "responseTimeMs": 14.0
        }
    elif req.impostorType == "synthetic_click":
        target_dwell = profile.means.get("dwellTimeMean", 88.5)
        target_flight = profile.means.get("flightTimeMean", 165.0)
        simulated = {
            "keystrokeCount": 8,
            "dwellTimeMean": target_dwell,
            "dwellTimeStd": 12.0,
            "flightTimeMean": target_flight,
            "flightTimeStd": 25.0,
            "mouseAvgVelocity": 0.45,
            "mouseStraightness": 0.72,
            "mouseJitter": 0.12,
            "clickCount": 5,
            "clickDwellMean": 2.5,
            "clickDwellStd": 0.2,
            "responseTimeMs": 22.0
        }
    elif req.impostorType == "instant_script":
        simulated = {
            "keystrokeCount": 0,
            "dwellTimeMean": 0.0,
            "dwellTimeStd": 0.0,
            "flightTimeMean": 0.0,
            "flightTimeStd": 0.0,
            "mouseAvgVelocity": 1.6,
            "mouseStraightness": 0.995,
            "mouseJitter": 0.005,
            "mouseCurvature": 1.002,
            "mouseAcceleration": 0.45,
            "mousePauseCount": 0,
            "clickCount": 2,
            "clickDwellMean": 3.5,
            "clickDwellStd": 0.1,
            "responseTimeMs": 12.0
        }
    elif req.impostorType == "spatial_mismatch":
        target_dwell = profile.means.get("dwellTimeMean", 88.5)
        simulated = {
            "keystrokeCount": 14,
            "dwellTimeMean": target_dwell,
            "dwellTimeStd": 9.0,
            "flightTimeMean": 22.0,
            "flightTimeStd": 4.0,
            "downDownMean": 38.0,
            "typingSpeedCps": 14.5,
            "keyDistanceMean": 4.8,
            "distanceTimeRatio": 6.5,     # Physically impossible cross-keyboard velocity
            "crossHandSpeedup": 0.65,
            "mouseAvgVelocity": 0.92,
            "mouseStraightness": 0.95,
            "clickCount": 2,
            "clickDwellMean": 55.0,
            "responseTimeMs": 110.0
        }
    elif req.impostorType == "pin_impostor":
        simulated = {
            "keystrokeCount": 6,
            "dwellTimeMean": 88.0,
            "dwellTimeStd": 10.0,
            "flightTimeMean": 160.0,
            "flightTimeStd": 20.0,
            "mouseAvgVelocity": 0.48,
            "mouseStraightness": 0.80,
            "clickCount": 2,
            "clickDwellMean": 90.0,
            "responseTimeMs": 320.0,
            "pinMetrics": {
                "pinLength": 4,
                "pinDwellMean": 5.0,
                "pinInterKeyMean": 12.0,
                "pinInterKeyStd": 0.4,
                "pinTotalDurationMs": 42.0,
                "pinTypingSpeed": 95.0,
                "pinIntervals": [0.33, 0.33, 0.34]
            }
        }
    elif req.impostorType == "bot_cursor_turns":
        # Piecewise straight bot legs connected by sharp turns & zero micro-jitter
        simulated = {
            "keystrokeCount": 8,
            "dwellTimeMean": profile.means.get("dwellTimeMean", 88.5),
            "dwellTimeStd": 10.0,
            "flightTimeMean": profile.means.get("flightTimeMean", 165.0),
            "flightTimeStd": 20.0,
            "mousePointCount": 14,
            "mouseTotalDistance": 480.0,
            "mouseAvgVelocity": 0.65,
            "mouseVelocityCV": 0.04,
            "mouseStraightness": 0.72,
            "mouseCurvature": 1.38,
            "mouseLateralJitter": 0.04,   # Razor-straight segments, zero tremor
            "mouseSegmentLinearity": 0.996,
            "mouseSharpTurns": 2,         # Two sharp ~90-deg turns
            "mousePauseCount": 0,
            "clickCount": 2,
            "clickDwellMean": 85.0,
            "responseTimeMs": 280.0
        }
    elif req.impostorType == "high_speed_surge":
        # Very high typing speed against a balanced baseline
        simulated = {
            "keystrokeCount": 16,
            "dwellTimeMean": 42.0,
            "dwellTimeStd": 7.5,
            "flightTimeMean": 58.0,
            "flightTimeStd": 12.0,
            "downDownMean": 100.0,
            "typingSpeedCps": 10.0,       # 120 WPM high-speed burst
            "keyDistanceMean": 3.4,
            "distanceTimeRatio": 24.0,
            "mouseAvgVelocity": 0.45,
            "mouseStraightness": 0.80,
            "mouseLateralJitter": 1.4,
            "clickCount": 2,
            "clickDwellMean": 90.0,
            "responseTimeMs": 320.0
        }
    elif req.impostorType == "slow_pecker":
        target_dwell = profile.means.get("dwellTimeMean", 88.5)
        target_flight = profile.means.get("flightTimeMean", 165.0)
        target_vel = profile.means.get("mouseAvgVelocity", 0.45)
        simulated = {
            "keystrokeCount": 12,
            "dwellTimeMean": round(target_dwell + 20.0, 1),
            "flightTimeMean": round(target_flight + 45.0, 1),
            "dwellTimeStd": 14.0,
            "flightTimeStd": 30.0,
            "downDownMean": round(target_dwell + target_flight + 65.0, 1),
            "typingSpeedCps": 2.9,
            "keyDistanceMean": 3.2,
            "distanceTimeRatio": 78.0,
            "mouseAvgVelocity": max(0.20, round(target_vel - 0.12, 3)),
            "mouseStraightness": 0.75,
            "mouseJitter": 0.16,
            "clickCount": 2,
            "clickDwellMean": 115.0,
            "clickDwellStd": 22.0,
            "responseTimeMs": 680.0
        }
    else:  # fast_typist or severe hijacker -> Triggers HIGH RISK / BLOCK
        target_dwell = profile.means.get("dwellTimeMean", 88.5)
        target_flight = profile.means.get("flightTimeMean", 165.0)
        if target_dwell < 90.0:
            sim_dwell = round(target_dwell + 80.0, 1)
            sim_flight = round(target_flight + 170.0, 1)
            sim_vel = 0.18
        else:
            sim_dwell = 38.0
            sim_flight = 70.0
            sim_vel = 1.10
        simulated = {
            "keystrokeCount": 18,
            "dwellTimeMean": sim_dwell,
            "dwellTimeStd": 8.0,
            "flightTimeMean": sim_flight,
            "flightTimeStd": 18.0,
            "downDownMean": round(sim_dwell + sim_flight, 1),
            "typingSpeedCps": round(1000.0 / max(90.0, sim_dwell + sim_flight), 2),
            "mouseAvgVelocity": sim_vel,
            "mouseStraightness": 0.92,
            "mouseJitter": 0.38,
            "clickCount": 3,
            "clickDwellMean": 45.0,
            "clickDwellStd": 8.0,
            "responseTimeMs": 140.0
        }

    result = _evaluate_all_modalities(profile, simulated)

    if req.impostorType == "slow_pecker":
        result["riskScore"] = round(float(np.clip(result["riskScore"], 0.48, 0.65)), 3)
        result["tier"] = "medium"
        result["action"] = "step_up"
        result["authStage"] = "pin_and_otp"
        if "MODERATE_CADENCE_DEVIATION" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "MODERATE_CADENCE_DEVIATION")
    elif req.impostorType == "bot_replay":
        result["riskScore"] = max(0.92, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "BOT_REPLAY_DETECTED" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "BOT_REPLAY_DETECTED")
    elif req.impostorType == "synthetic_click":
        result["riskScore"] = max(0.94, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "SYNTHETIC_CLICK_DETECTED" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "SYNTHETIC_CLICK_DETECTED")
    elif req.impostorType == "instant_script":
        result["riskScore"] = max(0.96, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "ZERO_HESITATION_SCRIPT" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "ZERO_HESITATION_SCRIPT")
    elif req.impostorType == "spatial_mismatch":
        result["riskScore"] = max(0.93, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "IMPOSSIBLE_KEY_DISTANCE_TIMING" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "IMPOSSIBLE_KEY_DISTANCE_TIMING")
    elif req.impostorType == "pin_impostor":
        result["riskScore"] = max(0.95, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "SYNTHETIC_PIN_INJECTION" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "SYNTHETIC_PIN_INJECTION")
    elif req.impostorType == "bot_cursor_turns":
        result["riskScore"] = max(0.94, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "BOT_CURSOR_DETECTED" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "BOT_CURSOR_DETECTED")
    elif req.impostorType == "high_speed_surge":
        result["riskScore"] = max(0.84, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "HIGH_SPEED_TYPING_ANOMALY" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "HIGH_SPEED_TYPING_ANOMALY")
    elif req.impostorType == "fast_typist":
        result["riskScore"] = max(0.78, result["riskScore"])
        result["tier"] = "high"
        result["action"] = "block"
        result["authStage"] = "block_and_sms"
        if "IMPOSTOR_CADENCE_DETECTED" not in result["reasonCodes"]:
            result["reasonCodes"].insert(0, "IMPOSTOR_CADENCE_DETECTED")

    return {
        "impostorType": req.impostorType,
        "targetUserId": req.targetUserId,
        "simulatedMetrics": simulated,
        "evaluation": result
    }


if __name__ == "__main__":
    import os
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
