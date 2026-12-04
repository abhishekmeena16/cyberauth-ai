"""
CyberAuth AI - Multi-Modal Fusion & 3-Stage Decision Engine
Dynamically fuses:
  - Keystroke Timing Vector (Dwell DU, Flight UD, DD, UU, Rollover, Speed)
  - Spatial-Temporal Keyboard Distance-Time Biomechanics
  - Cursor Movement Kinematics (Velocity, Curvature, Accel, Pauses, Hover)
  - PIN Muscle-Memory Rhythm & Speed
  - Click Contact Dwell & Cognitive Response Latency
  - Contextual Security Signals (Paste Injection, Tab Switching, Exfiltration Rush)
"""

from baseline_model import detect_bot_cursor


def fuse_risk_signals(
    keystroke_score: float,
    keystroke_explanations: list[dict],
    mouse_score: float,
    mouse_explanations: list[dict],
    metrics: dict,
    click_score: float = 0.10,
    click_explanations: list[dict] = None,
    response_score: float = 0.10,
    response_explanations: list[dict] = None,
    spatial_score: float = 0.10,
    spatial_explanations: list[dict] = None,
    pin_score: float = 0.08,
    pin_explanations: list[dict] = None,
    context_score: float = 0.05,
    context_explanations: list[dict] = None,
) -> dict:
    """
    Combines independent biometric modality scores into a 0.0-1.0 composite risk score,
    evaluates multi-modal anti-spoofing constraints, and assigns one of 3 enforcement tiers.
    """
    is_bot_replay = False
    is_synthetic_click = False
    is_zero_hesitation = False
    is_bot_pin = False
    is_impossible_spatial = False
    is_bot_cursor = False
    cursor_bot_code = ""
    bot_reasons = []

    k_count = metrics.get("keystrokeCount", 0) or 0
    click_count = metrics.get("clickCount", 0) or 0
    raw_dwell_std = metrics.get("dwellTimeStd")
    raw_flight_std = metrics.get("flightTimeStd")
    raw_click_dwell = metrics.get("clickDwellMean")
    raw_click_std = metrics.get("clickDwellStd")
    raw_response = metrics.get("responseTimeMs") or metrics.get("responseTimeMean")
    key_dist = metrics.get("keyDistanceMean") or 0
    dist_time_ratio = metrics.get("distanceTimeRatio") or 0

    pin_m = metrics.get("pinMetrics") if isinstance(metrics.get("pinMetrics"), dict) else metrics
    pin_len = int(pin_m.get("pinLength", 0) or 0)
    pin_total = pin_m.get("pinTotalDurationMs")
    pin_dwell = pin_m.get("pinDwellMean")
    pin_std = pin_m.get("pinInterKeyStd")

    # 1a. Anti-Spoofing Naturalness Check: Keystroke Micro-Jitter
    if k_count >= 6 and raw_dwell_std is not None and raw_flight_std is not None:
        dwell_std = float(raw_dwell_std)
        flight_std = float(raw_flight_std)
        if dwell_std < 1.8 or flight_std < 2.5:
            is_bot_replay = True
            bot_reasons.append({
                "feature": "Synthetic Replay / Bot Injection",
                "observed": f"Dwell std={dwell_std}ms, Flight std={flight_std}ms",
                "baseline": "Human jitter > 5.0ms",
                "zScore": 4.5,
                "contribution": 0.85,
                "desc": "Unnaturally zero timing jitter detected — high confidence bot/macro playback"
            })

    # 1b. Anti-Spoofing Naturalness Check: Click Contact Dwell & Jitter
    if raw_click_dwell is not None and click_count >= 1:
        cdwell = float(raw_click_dwell)
        if cdwell < 8.0:
            is_synthetic_click = True
            bot_reasons.append({
                "feature": "Synthetic Instantaneous Click",
                "observed": f"Click dwell={cdwell:.1f}ms",
                "baseline": "Human click > 25ms",
                "zScore": 5.0,
                "contribution": 0.80,
                "desc": "Inhuman sub-neuromuscular click duration detected (<8ms) — automated headless script trigger"
            })
        elif raw_click_std is not None and float(raw_click_std) < 1.0 and click_count >= 3:
            is_synthetic_click = True
            bot_reasons.append({
                "feature": "Synthetic Click Macro Replay",
                "observed": f"Click std={float(raw_click_std):.1f}ms across {click_count} clicks",
                "baseline": "Human click variance > 4ms",
                "zScore": 4.8,
                "contribution": 0.75,
                "desc": "Robotic click timing repeatability without organic muscle variance"
            })

    # 1c. Anti-Spoofing Naturalness Check: Zero-Deliberation Script Execution
    if raw_response is not None and (k_count >= 1 or click_count >= 1 or (metrics.get("mouseStraightness") or 0) > 0.95):
        resp_ms = float(raw_response)
        if 0 < resp_ms < 40.0:
            is_zero_hesitation = True
            bot_reasons.append({
                "feature": "Zero-Hesitation Script Automation",
                "observed": f"Reaction latency={resp_ms:.0f}ms",
                "baseline": "Human visual cognitive reaction > 150ms",
                "zScore": 4.8,
                "contribution": 0.75,
                "desc": "Instantaneous automated script execution without human sensory deliberation"
            })

    # 1d. Anti-Spoofing Naturalness Check: Synthetic PIN Entry
    if pin_len >= 4 and (
        (pin_total is not None and 0 < float(pin_total) < 85.0) or
        (pin_std is not None and float(pin_std) < 1.2) or
        (pin_dwell is not None and 0 < float(pin_dwell) < 8.0)
    ):
        is_bot_pin = True
        bot_reasons.append({
            "feature": "Synthetic PIN Automation",
            "observed": f"PIN Total={pin_total}ms, Std={pin_std}ms",
            "baseline": "Human PIN entry > 250ms, std > 6ms",
            "zScore": 5.2,
            "contribution": 0.82,
            "desc": "Automated PIN injection detected via sub-human inter-digit velocity or zero variance"
        })

    # 1e. Impossible Spatial Keyboard Kinematics
    if key_dist > 2.5 and 0 < dist_time_ratio < 10.0 and k_count >= 5:
        is_impossible_spatial = True
        bot_reasons.append({
            "feature": "Impossible Spatial Keyboard Travel",
            "observed": f"{dist_time_ratio:.1f}ms/unit across {key_dist:.2f} key reach",
            "baseline": "Human finger reach > 25ms/unit",
            "zScore": 4.9,
            "contribution": 0.76,
            "desc": "Automated multi-key synthesis violating physical hand distance-time limits"
        })

    # 1f. Anti-Spoofing Naturalness Check: Bot Straight Cursor / Sharp Corners / Zero Tremor
    bot_cursor, cursor_bot_code, cursor_bot_desc = detect_bot_cursor(metrics)
    if bot_cursor:
        is_bot_cursor = True
        bot_reasons.append({
            "feature": "Synthetic Bot Cursor Trajectory",
            "observed": f"Straightness={metrics.get('mouseStraightness', 0)}, Sharp Turns={metrics.get('mouseSharpTurns', 0)}, Jitter={metrics.get('mouseLateralJitter', 0)}px",
            "baseline": "Organic jittered human cursor path (>0.45px)",
            "zScore": 4.9,
            "contribution": 0.84,
            "desc": cursor_bot_desc
        })

    bot_detected = is_bot_replay or is_synthetic_click or is_zero_hesitation or is_bot_pin or is_impossible_spatial or is_bot_cursor

    # 2. Multi-Modal Vector Fusion
    mouse_vel = metrics.get("mouseAvgVelocity", 0) or 0
    has_clicks = click_count >= 1 and raw_click_dwell is not None
    has_resp = raw_response is not None and float(raw_response) > 0
    has_spatial = (dist_time_ratio or 0) > 0
    has_pin = pin_len >= 2
    has_mouse = mouse_vel > 0 or (metrics.get("mousePointCount", 0) or 0) >= 4
    has_keys = k_count >= 5 or (k_count >= 3 and (keystroke_score >= 0.45 or (metrics.get("typingSpeedCps") or 0) >= 6.8))

    if has_keys and has_mouse:
        w_k = 0.42
        w_s = 0.18 if has_spatial else 0.0
        w_m = 0.22
        w_c = 0.07 if has_clicks else 0.0
        w_r = 0.06 if has_resp else 0.0
        w_p = 0.25 if has_pin else 0.0
        total_w = w_k + w_s + w_m + w_c + w_r + w_p
        raw_fusion = (
            w_k * keystroke_score +
            w_s * spatial_score +
            w_m * mouse_score +
            w_c * click_score +
            w_r * response_score +
            w_p * pin_score
        ) / total_w
    elif has_keys:
        w_k = 0.58
        w_s = 0.20 if has_spatial else 0.0
        w_m = 0.08
        w_c = 0.06 if has_clicks else 0.0
        w_r = 0.08 if has_resp else 0.0
        w_p = 0.25 if has_pin else 0.0
        total_w = w_k + w_s + w_m + w_c + w_r + w_p
        raw_fusion = (
            w_k * keystroke_score +
            w_s * spatial_score +
            w_m * mouse_score +
            w_c * click_score +
            w_r * response_score +
            w_p * pin_score
        ) / total_w
    elif has_pin:
        raw_fusion = 0.65 * pin_score + 0.20 * mouse_score + 0.15 * click_score
    elif has_clicks and has_mouse:
        raw_fusion = 0.50 * mouse_score + 0.30 * click_score + (0.20 * response_score if has_resp else 0.02)
        if not bot_detected and click_score < 0.70 and response_score < 0.70:
            raw_fusion = min(0.32, raw_fusion)
    elif has_clicks:
        raw_fusion = 0.65 * click_score + (0.35 * response_score if has_resp else 0.05)
        if not bot_detected and click_score < 0.70 and response_score < 0.70:
            raw_fusion = min(0.30, raw_fusion)
    elif has_mouse:
        raw_fusion = (0.15 * keystroke_score) + (0.70 * mouse_score) + (0.15 * 0.10)
        if not bot_detected:
            raw_fusion = min(0.28, raw_fusion)
    else:
        raw_fusion = 0.10

    # Dominant Modality Peak Preservation:
    # A severe high-risk anomaly on typing speed, spatial reach, cursor geometry, or PIN must not be diluted below threshold.
    # Normal human click duration / reading pauses / cursor speed without bot indicators never lock passive browsing.
    active_peaks = []
    if has_keys:
        active_peaks.append(keystroke_score)
    if has_spatial and k_count >= 4:
        active_peaks.append(spatial_score)
    if has_mouse and (is_bot_cursor or mouse_score >= 0.78):
        active_peaks.append(mouse_score)
    if has_pin:
        active_peaks.append(pin_score)
    if has_clicks and (is_synthetic_click or click_score >= 0.85):
        active_peaks.append(click_score)

    if active_peaks:
        peak_score = max(active_peaks)
        if peak_score >= 0.78:
            raw_fusion = max(raw_fusion, min(0.96, 0.72 + (peak_score - 0.78) * 0.90))
        elif peak_score >= 0.50:
            raw_fusion = max(raw_fusion, 0.43 + (peak_score - 0.50) * 0.82)

    # Incorporate context fraud signals (paste injection / tab switching / rush exfiltration)
    if context_score >= 0.40:
        raw_fusion = min(0.92, max(raw_fusion, raw_fusion * 0.70 + context_score * 0.55))

    # 2b. Contextual Navigation & Behavioral Deliberation Analysis
    nav_explanations = []
    nav_trail = metrics.get("navigationTrail") or []
    dwell_on_page = metrics.get("pageDwellMs", 0) or 0
    rapid_exfiltration = metrics.get("rapidExfiltration", False)

    if rapid_exfiltration:
        raw_fusion = min(0.95, max(0.55, raw_fusion + 0.25))
        nav_explanations.append({
            "feature": "Rapid Exfiltration Pattern",
            "observed": "Direct Transfer Jump (<1.5s deliberation)",
            "baseline": "Legitimate customer banking habit",
            "zScore": 3.8,
            "contribution": 0.45,
            "desc": "Anomalous exfiltration rush: High-value transfer initiated with zero prior feature deliberation"
        })
    elif len(nav_trail) >= 2 or dwell_on_page >= 3500:
        raw_fusion = max(0.04, raw_fusion - 0.04)
        nav_explanations.append({
            "feature": "Contextual Banking Deliberation",
            "observed": f"{max(1, len(nav_trail))} features visited",
            "baseline": "Legitimate session engagement",
            "zScore": 0.3,
            "contribution": -0.06,
            "desc": "Natural human banking habit: Verified balance, investments or statements prior to payment"
        })

    # 3. 3-Stage Decision Enforcement
    if bot_detected:
        final_risk = max(0.92, raw_fusion)
        tier = "high"
        action = "block"
        auth_stage = "block_and_sms"
        reason_codes = []
        if is_bot_replay:
            reason_codes.append("BOT_REPLAY_DETECTED")
        if is_synthetic_click:
            reason_codes.append("SYNTHETIC_CLICK_DETECTED")
        if is_zero_hesitation:
            reason_codes.append("ZERO_HESITATION_SCRIPT")
        if is_bot_pin:
            reason_codes.append("SYNTHETIC_PIN_INJECTION")
        if is_impossible_spatial:
            reason_codes.append("IMPOSSIBLE_KEY_DISTANCE_TIMING")
        if is_bot_cursor:
            reason_codes.append("BOT_CURSOR_DETECTED")
            if cursor_bot_code:
                reason_codes.append(cursor_bot_code)
        if not reason_codes:
            reason_codes.append("BOT_REPLAY_DETECTED")
        reason_codes.append("SYNTHETIC_TIMING_CADENCE")
    elif raw_fusion >= 0.70:
        final_risk = raw_fusion
        tier = "high"
        action = "block"
        auth_stage = "block_and_sms"
        reason_codes = ["SEVERE_BEHAVIORAL_DRIFT", "IMPOSTOR_CADENCE_DETECTED"]
        if has_pin and pin_score >= 0.65:
            reason_codes.append("PIN_RHYTHM_MISMATCH")
    elif raw_fusion >= 0.40:
        final_risk = raw_fusion
        tier = "medium"
        action = "step_up"
        auth_stage = "pin_and_otp"
        reason_codes = ["MODERATE_CADENCE_DEVIATION", "ELEVATED_RISK_TIER"]
        if context_score >= 0.40:
            reason_codes.append("SUSPICIOUS_SESSION_POSTURE")
        if has_pin and pin_score >= 0.45:
            reason_codes.append("PIN_CADENCE_DRIFT")
    else:
        final_risk = raw_fusion
        tier = "low"
        action = "allow"
        auth_stage = "pin_only"
        reason_codes = ["NATURAL_CADENCE_CONFIRMED"]

    # 4. Collate SHAP / Feature Explanations
    all_explanations = (
        bot_reasons
        + nav_explanations
        + (pin_explanations or [])
        + (spatial_explanations or [])
        + (context_explanations or [])
        + (keystroke_explanations or [])
        + (mouse_explanations or [])
        + (click_explanations or [])
        + (response_explanations or [])
    )
    all_explanations.sort(key=lambda x: abs(x.get("contribution", 0)), reverse=True)

    return {
        "riskScore": round(float(final_risk), 3),
        "tier": tier,
        "action": action,
        "authStage": auth_stage,
        "reasonCodes": reason_codes,
        "modalityScores": {
            "keystroke": round(float(keystroke_score), 3),
            "spatialKeyboard": round(float(spatial_score), 3),
            "mouse": round(float(mouse_score), 3),
            "click": round(float(click_score), 3),
            "responseTime": round(float(response_score), 3),
            "pinBehavior": round(float(pin_score), 3),
            "contextRisk": round(float(context_score), 3),
            "botRisk": 0.95 if bot_detected else 0.05
        },
        "shapFactors": all_explanations[:6],
        "botDetected": bot_detected
    }
