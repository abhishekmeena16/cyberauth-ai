"""
CyberAuth AI - Multi-Modal Risk Fusion Engine & Anti-Spoofing
Merges behavioral modalities (keystroke, mouse, naturalness jitter) into a unified risk decision.
"""

def fuse_risk_signals(
    keystroke_score: float,
    keystroke_explanations: list[dict],
    mouse_score: float,
    mouse_explanations: list[dict],
    metrics: dict
) -> dict:
    """
    Combines modality anomaly probabilities into a final risk score [0.0, 1.0],
    evaluates bot/replay anti-spoofing constraints, and assigns an enforcement tier.
    """
    bot_detected = False
    bot_reasons = []

    # 1. Anti-Spoofing Naturalness Check: Human fingers have organic micro-jitter.
    # An automated replay script or headless browser bot displays unnaturally consistent timings (<1.8ms jitter).
    raw_dwell_std = metrics.get("dwellTimeStd")
    raw_flight_std = metrics.get("flightTimeStd")
    k_count = metrics.get("keystrokeCount", 0)

    # Only evaluate bot replay when timing variance is explicitly measured across a keystroke burst (k >= 6)
    if k_count >= 6 and raw_dwell_std is not None and raw_flight_std is not None:
        dwell_std = float(raw_dwell_std)
        flight_std = float(raw_flight_std)
        if dwell_std < 1.8 or flight_std < 2.5:
            bot_detected = True
            bot_reasons.append({
                "feature": "Synthetic Replay / Bot Injection",
                "observed": f"Dwell std={dwell_std}ms, Flight std={flight_std}ms",
                "baseline": "Human jitter > 5.0ms",
                "zScore": 4.5,
                "contribution": 0.85,
                "desc": "Unnaturally zero timing jitter detected — high confidence bot/macro playback"
            })

    # 2. Dynamic weights depending on available signal volume
    mouse_vel = metrics.get("mouseAvgVelocity", 0)
    if k_count >= 5 and mouse_vel > 0:
        w_keystroke = 0.70
        w_mouse = 0.30
        raw_fusion = (w_keystroke * keystroke_score) + (w_mouse * mouse_score)
    elif k_count >= 5:
        w_keystroke = 0.90
        w_mouse = 0.10
        raw_fusion = (w_keystroke * keystroke_score) + (w_mouse * mouse_score)
    elif mouse_vel > 0:
        # Cursor dynamics only (low keystroke volume): blend with neutral prior to prevent false alarms
        w_keystroke = 0.15
        w_mouse = 0.40
        w_prior = 0.45
        raw_fusion = (w_keystroke * keystroke_score) + (w_mouse * mouse_score) + (w_prior * 0.10)
        # Mouse-only dynamics must never trigger step-up challenge in isolation
        raw_fusion = min(0.22, raw_fusion)
    else:
        # Idle / unexercised window: maintain neutral baseline
        raw_fusion = 0.10

    # 3. Override if bot detected
    if bot_detected:
        final_risk = max(0.92, raw_fusion)
        tier = "high"
        action = "block"
        reason_codes = ["BOT_REPLAY_DETECTED", "SYNTHETIC_TIMING_CADENCE"]
    elif raw_fusion >= 0.70:
        final_risk = raw_fusion
        tier = "high"
        action = "block"
        reason_codes = ["SEVERE_BEHAVIORAL_DRIFT", "IMPOSTOR_CADENCE_DETECTED"]
    elif raw_fusion >= 0.40:
        final_risk = raw_fusion
        tier = "medium"
        action = "step_up"
        reason_codes = ["MODERATE_CADENCE_DEVIATION", "ELEVATED_RISK_TIER"]
    else:
        final_risk = raw_fusion
        tier = "low"
        action = "allow"
        reason_codes = ["NATURAL_CADENCE_CONFIRMED"]

    # 4. Collate SHAP / Feature Explanations
    all_explanations = bot_reasons + keystroke_explanations + mouse_explanations
    # Sort by absolute impact contribution descending
    all_explanations.sort(key=lambda x: abs(x.get("contribution", 0)), reverse=True)

    return {
        "riskScore": round(float(final_risk), 3),
        "tier": tier,
        "action": action,
        "reasonCodes": reason_codes,
        "modalityScores": {
            "keystroke": round(float(keystroke_score), 3),
            "mouse": round(float(mouse_score), 3),
            "botRisk": 0.95 if bot_detected else 0.05
        },
        "shapFactors": all_explanations[:5],
        "botDetected": bot_detected
    }
