"""
CyberAuth AI - Multi-Modal Risk Fusion Engine & Anti-Spoofing
Merges behavioral modalities (keystroke, cursor movement, click dynamics, response time, and deliberation)
into a unified explainable risk decision.
"""

def fuse_risk_signals(
    keystroke_score: float,
    keystroke_explanations: list[dict],
    mouse_score: float,
    mouse_explanations: list[dict],
    metrics: dict,
    click_score: float = 0.10,
    click_explanations: list[dict] = None,
    response_score: float = 0.10,
    response_explanations: list[dict] = None
) -> dict:
    """
    Combines modality anomaly probabilities into a final risk score [0.0, 1.0],
    evaluates multi-modal anti-spoofing constraints, and assigns an enforcement tier.
    """
    bot_detected = False
    is_bot_replay = False
    is_synthetic_click = False
    is_zero_hesitation = False
    bot_reasons = []

    k_count = metrics.get("keystrokeCount", 0) or 0
    click_count = metrics.get("clickCount", 0) or 0
    raw_dwell_std = metrics.get("dwellTimeStd")
    raw_flight_std = metrics.get("flightTimeStd")
    raw_click_dwell = metrics.get("clickDwellMean")
    raw_click_std = metrics.get("clickDwellStd")
    raw_response = metrics.get("responseTimeMs") or metrics.get("responseTimeMean")

    # 1. Anti-Spoofing Naturalness Check: Keystroke Micro-Jitter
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

    bot_detected = is_bot_replay or is_synthetic_click or is_zero_hesitation

    # 2. Multi-Modal Dynamic Fusion
    mouse_vel = metrics.get("mouseAvgVelocity", 0) or 0
    has_clicks = click_count >= 1 and raw_click_dwell is not None
    has_resp = raw_response is not None and float(raw_response) > 0

    if k_count >= 5 and mouse_vel > 0:
        w_k = 0.55
        w_m = 0.25
        w_c = 0.10 if has_clicks else 0.0
        w_r = 0.10 if has_resp else 0.0
        total_w = w_k + w_m + w_c + w_r
        raw_fusion = (w_k * keystroke_score + w_m * mouse_score + w_c * click_score + w_r * response_score) / total_w
    elif k_count >= 5:
        w_k = 0.75
        w_m = 0.10
        w_c = 0.08 if has_clicks else 0.0
        w_r = 0.07 if has_resp else 0.0
        total_w = w_k + w_m + w_c + w_r
        raw_fusion = (w_k * keystroke_score + w_m * mouse_score + w_c * click_score + w_r * response_score) / total_w
    elif has_clicks and mouse_vel > 0:
        # User interacting via mouse and clicks (e.g., browsing account, clicking cards/loans)
        raw_fusion = 0.40 * mouse_score + 0.35 * click_score + (0.25 * response_score if has_resp else 0.25 * 0.10)
        raw_fusion = min(0.35, raw_fusion)
    elif mouse_vel > 0:
        # Cursor dynamics only (low keystroke volume): blend with neutral prior
        w_keystroke = 0.15
        w_mouse = 0.40
        w_prior = 0.45
        raw_fusion = (w_keystroke * keystroke_score) + (w_mouse * mouse_score) + (w_prior * 0.10)
        raw_fusion = min(0.22, raw_fusion)
    else:
        # Idle / unexercised window: maintain neutral baseline
        raw_fusion = 0.10

    # 2b. Contextual Navigation & Behavioral Deliberation Analysis
    nav_explanations = []
    nav_trail = metrics.get("navigationTrail") or []
    dwell_on_page = metrics.get("pageDwellMs", 0) or 0
    rapid_exfiltration = metrics.get("rapidExfiltration", False)

    if rapid_exfiltration:
        # Fraudster/script jumps straight to exfiltration without browsing accounts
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
        # Genuine customer browsing: checked balance, transactions, SIP or cashbacks
        raw_fusion = max(0.04, raw_fusion - 0.04)
        nav_explanations.append({
            "feature": "Contextual Banking Deliberation",
            "observed": f"{max(1, len(nav_trail))} features visited",
            "baseline": "Legitimate session engagement",
            "zScore": 0.3,
            "contribution": -0.06,
            "desc": "Natural human banking habit: Verified balance, investments or statements prior to payment"
        })

    # 3. Decision Enforcement
    if bot_detected:
        final_risk = max(0.92, raw_fusion)
        tier = "high"
        action = "block"
        reason_codes = []
        if is_bot_replay:
            reason_codes.append("BOT_REPLAY_DETECTED")
        if is_synthetic_click:
            reason_codes.append("SYNTHETIC_CLICK_DETECTED")
        if is_zero_hesitation:
            reason_codes.append("ZERO_HESITATION_SCRIPT")
        if not reason_codes:
            reason_codes.append("BOT_REPLAY_DETECTED")
        reason_codes.append("SYNTHETIC_TIMING_CADENCE")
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
    click_expl = click_explanations or []
    resp_expl = response_explanations or []
    all_explanations = bot_reasons + nav_explanations + keystroke_explanations + mouse_explanations + click_expl + resp_expl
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
            "click": round(float(click_score), 3),
            "responseTime": round(float(response_score), 3),
            "botRisk": 0.95 if bot_detected else 0.05
        },
        "shapFactors": all_explanations[:5],
        "botDetected": bot_detected
    }
