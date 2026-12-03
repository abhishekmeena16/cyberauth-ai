"""
CyberAuth AI - Real-Time Payment Risk & Fraud Detection Model
Evaluates transactional features, financial exposure (drain ratio), beneficiary trust,
memo threat NLP, velocity/smurfing patterns, and in-flight behavioral biometrics.
"""

import re
import math
from typing import Dict, Any, List, Optional, Tuple

# Known trusted beneficiaries (whitelist patterns including registered internal accounts)
TRUSTED_BENEFICIARIES = [
    "vendor payment ltd",
    "campus bookstore",
    "alex rivera",
    "priya sharma",
    "liam smith",
    "elena rostova",
    "abhishek kumar meena",
    "akashdeep singh",
    "aditi rani",
    "aadya chaubey",
    "marcus vance",
    "nexus global treasury",
    "nb-8829-4102",
    "nb-3190-7741",
    "nb-5541-9920",
    "nb-6712-3388",
    "nb-1204-8833",
    "nb-9900-corp",
    "nb-7789-0012",
    "acme utilities",
    "electricity board",
    "national water supply",
    "internal account",
    "city council tax",
    "telecom broadband"
]

# High-risk / mule / attacker signatures (Triggers immediate BLOCK)
MALICIOUS_BENEFICIARY_PATTERNS = [
    r"\battacker\b",
    r"\bbot\s+extraction\b",
    r"\bmule\b",
    r"\bdarknet\b",
    r"\bcrypto\s+mixer\b",
    r"\bhacker\b",
    r"\bunauthorized\b",
    r"\bexfiltration\b",
    r"\bshadow\s+wallet\b",
    r"\bbypass\b",
    r"\bransom\b",
    r"\btheft\b",
    r"\bblackmail\b",
    r"\blaundering\b",
    r"\btornado\b",
    r"\bexploit\b"
]

# Suspicious external / crypto destinations (Triggers STEP_UP 2FA challenge)
SUSPICIOUS_BENEFICIARY_PATTERNS = [
    r"\bcrypto\s+ledger\b",
    r"\bcrypto\s+wallet\b",
    r"\bunverified\s+ledger\b",
    r"\boffshore\s+ledger\b",
    r"\bexternal\s+crypto\b"
]

# Malicious or coercive transaction memo keywords
SUSPICIOUS_MEMO_KEYWORDS = [
    "ransom", "ransomware", "hacked", "stolen", "theft", "drain", "extortion",
    "urgent crypto", "cashout", "bypass", "untraceable", "launder", "unauthorized",
    "exfiltration", "blackmail", "drain all", "compromised", "bribe"
]

# Legitimate routine memo keywords
LEGITIMATE_MEMO_KEYWORDS = [
    "textbooks", "tuition", "rent", "invoice", "hosting", "monthly", "bill",
    "groceries", "utilities", "consulting", "reimbursement", "salary", "dinner",
    "subscription", "books", "cloud", "payment", "project fee"
]


class PaymentRiskModel:
    """
    Intelligent multi-layered payment fraud detection engine.
    Fuses financial heuristics, entity intelligence, NLP threat signals,
    velocity metrics, and behavioral biometrics into an explainable risk output.
    """

    def __init__(self):
        # Default user transfer profile priors
        self.default_mean_transfer = 180.0
        self.default_std_transfer = 120.0

    def evaluate(
        self,
        transaction: Dict[str, Any],
        user_profile: Optional[Dict[str, Any]] = None,
        session_evaluation: Optional[Dict[str, Any]] = None,
        recent_transfers: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """
        Evaluate payment risk.
        Returns:
            {
                "paymentRiskScore": float (0.0 to 1.0),
                "tier": "low" | "medium" | "high",
                "action": "allow" | "step_up" | "block",
                "reasonCodes": list[str],
                "shapFactors": list[dict],
                "componentScores": dict
            }
        """
        amount = float(transaction.get("amount", 0.0))
        recipient = str(transaction.get("recipient", "")).strip()
        note = str(transaction.get("note", "")).strip()
        balance = float(transaction.get("currentBalance", 10000.0))
        recipient_lower = recipient.lower()
        note_lower = note.lower()

        factors: List[Dict[str, Any]] = []
        reason_codes: List[str] = []

        # --- 1. Drain Ratio Analysis (Account Drainage Prevention) ---
        drain_ratio = (amount / balance) if balance > 0 else 1.0
        drain_score = 0.0

        if drain_ratio >= 0.85:
            # Critical account drainage attack
            drain_score = 0.85
            reason_codes.append("ACCOUNT_DRAIN_RISK")
            factors.append({
                "feature": "Account Drain Ratio",
                "observed": f"{drain_ratio * 100:.1f}% of total balance (${amount:.2f} / ${balance:.2f})",
                "baseline": "Typical transaction < 25% balance",
                "zScore": 4.8,
                "contribution": 0.50,
                "desc": "High financial drain: transfer depletes majority of available liquid assets in a single transaction."
            })
        elif drain_ratio >= 0.50:
            drain_score = 0.50
            reason_codes.append("ELEVATED_DRAIN_RATIO")
            factors.append({
                "feature": "Account Drain Ratio",
                "observed": f"{drain_ratio * 100:.1f}% of balance",
                "baseline": "< 25%",
                "zScore": 2.4,
                "contribution": 0.25,
                "desc": "Substantial account balance exposure: over half of account funds requested."
            })
        elif drain_ratio <= 0.05:
            drain_score = 0.02
            factors.append({
                "feature": "Account Drain Ratio",
                "observed": f"{drain_ratio * 100:.1f}% of balance",
                "baseline": "Low exposure (< 10%)",
                "zScore": 0.2,
                "contribution": -0.05,
                "desc": "Negligible account balance impact."
            })
        else:
            drain_score = 0.10

        # --- 2. Beneficiary Risk & Entity Intelligence ---
        beneficiary_score = 0.15
        is_trusted = any(t in recipient_lower for t in TRUSTED_BENEFICIARIES)
        is_malicious = any(re.search(pat, recipient_lower) for pat in MALICIOUS_BENEFICIARY_PATTERNS)
        is_suspicious = any(re.search(pat, recipient_lower) for pat in SUSPICIOUS_BENEFICIARY_PATTERNS)

        if is_malicious:
            beneficiary_score = 0.95
            reason_codes.append("MALICIOUS_BENEFICIARY_FLAGGED")
            factors.append({
                "feature": "Beneficiary Intelligence",
                "observed": f"Matched high-risk entity pattern: '{recipient}'",
                "baseline": "Verified banking payee",
                "zScore": 5.2,
                "contribution": 0.65,
                "desc": "Known suspicious entity, mule account, or attacker exfiltration pattern flagged."
            })
        elif is_suspicious:
            beneficiary_score = 0.50
            reason_codes.append("SUSPICIOUS_BENEFICIARY_FLAGGED")
            factors.append({
                "feature": "Beneficiary Intelligence",
                "observed": f"External unverified asset ledger: '{recipient}'",
                "baseline": "Verified banking payee",
                "zScore": 2.6,
                "contribution": 0.25,
                "desc": "Unverified external crypto ledger or wallet destination requiring 2FA challenge."
            })
        elif is_trusted:
            beneficiary_score = 0.02
            reason_codes.append("TRUSTED_BENEFICIARY")
            factors.append({
                "feature": "Beneficiary Intelligence",
                "observed": f"Pre-verified contact: '{recipient}'",
                "baseline": "Whitelisted verified counterparty",
                "zScore": 0.1,
                "contribution": -0.15,
                "desc": "Recipient matches high-trust counterparty."
            })
        else:
            # Unverified external beneficiary
            beneficiary_score = 0.25
            reason_codes.append("NEW_EXTERNAL_BENEFICIARY")
            factors.append({
                "feature": "Beneficiary Intelligence",
                "observed": f"First-time external recipient: '{recipient}'",
                "baseline": "Known counterparty",
                "zScore": 1.4,
                "contribution": 0.10,
                "desc": "External non-whitelisted beneficiary requiring standard risk scrutiny."
            })

        # --- 3. Amount Spike Anomaly ---
        mean_tx = self.default_mean_transfer
        std_tx = self.default_std_transfer
        if user_profile and "meanTransferAmount" in user_profile:
            mean_tx = float(user_profile.get("meanTransferAmount", mean_tx))
            std_tx = float(user_profile.get("stdTransferAmount", std_tx))

        amount_z = max(0.0, (amount - mean_tx) / max(20.0, std_tx))
        amount_score = 0.0

        if amount >= 10000:
            amount_score = 0.80
            reason_codes.append("LARGE_TRANSACTION_LIMIT")
            factors.append({
                "feature": "Transfer Amount Magnitude",
                "observed": f"${amount:.2f}",
                "baseline": f"Mean ${mean_tx:.2f}",
                "zScore": round(amount_z, 1),
                "contribution": 0.35,
                "desc": "High-value single transfer exceeding standard risk threshold ($10,000)."
            })
        elif amount_z >= 4.0:
            amount_score = 0.55
            reason_codes.append("AMOUNT_SPIKE_ANOMALY")
            factors.append({
                "feature": "Transfer Amount Anomaly",
                "observed": f"${amount:.2f} (Z={amount_z:.1f})",
                "baseline": f"Mean ${mean_tx:.2f}",
                "zScore": round(amount_z, 1),
                "contribution": 0.20,
                "desc": "Unusual volume deviation relative to customer's historical payment profile."
            })
        elif amount <= 300:
            amount_score = 0.05

        # --- 4. Transaction Memo / Note Threat NLP ---
        memo_score = 0.10
        has_suspicious_memo = any(term in note_lower for term in SUSPICIOUS_MEMO_KEYWORDS)
        has_legitimate_memo = any(term in note_lower for term in LEGITIMATE_MEMO_KEYWORDS)

        if has_suspicious_memo:
            memo_score = 0.90
            reason_codes.append("SUSPICIOUS_MEMO_DETECTED")
            matched_terms = [t for t in SUSPICIOUS_MEMO_KEYWORDS if t in note_lower]
            factors.append({
                "feature": "Memo Threat NLP Analysis",
                "observed": f"Suspicious keyword(s): {', '.join(matched_terms)}",
                "baseline": "Legitimate transaction memo",
                "zScore": 4.5,
                "contribution": 0.40,
                "desc": "Threat/coercion language detected in transaction reference description."
            })
        elif has_legitimate_memo:
            memo_score = 0.02
            factors.append({
                "feature": "Memo Threat NLP Analysis",
                "observed": f"Routine memo: '{note[:30]}'",
                "baseline": "Standard business or personal description",
                "zScore": 0.2,
                "contribution": -0.05,
                "desc": "Memo aligns with routine verified economic intent."
            })

        # --- 5. Velocity & Rapid Smurfing Defense ---
        velocity_score = 0.05
        recent_count = len(recent_transfers) if recent_transfers else 0
        velocity_threshold_stepup = 5 if is_trusted else 2
        velocity_threshold_block = 8 if is_trusted else 4

        if recent_transfers and recent_count > 0:
            total_recent_amount = sum(float(t.get("amount", 0)) for t in recent_transfers)

            if recent_count >= velocity_threshold_block:
                velocity_score = 0.85
                reason_codes.append("VELOCITY_BURST_DETECTED")
                factors.append({
                    "feature": "Transfer Velocity (Smurfing Defense)",
                    "observed": f"{recent_count} rapid transfers totaling ${total_recent_amount + amount:.2f}",
                    "baseline": "< 2 transfers per 5 minutes",
                    "zScore": 4.2,
                    "contribution": 0.45,
                    "desc": "Rapid burst / smurfing pattern detected: multiple successive wire transfers initiated."
                })
            elif recent_count >= velocity_threshold_stepup:
                velocity_score = 0.60
                reason_codes.append("ELEVATED_VELOCITY")
                factors.append({
                    "feature": "Transfer Velocity",
                    "observed": f"{recent_count} rapid transfers in short window",
                    "baseline": "Occasional single transfer",
                    "zScore": 2.8,
                    "contribution": 0.25,
                    "desc": "Successive payment activity in short window requiring inherence challenge."
                })

        # --- 6. Behavioral Biometrics Integration ---
        behavioral_score = 0.10
        bot_detected = False

        if session_evaluation:
            behavioral_score = float(session_evaluation.get("riskScore", 0.10))
            bot_detected = bool(session_evaluation.get("botDetected", False))
            session_tier = session_evaluation.get("tier", "low")

            if bot_detected:
                reason_codes.append("BOT_REPLAY_DETECTED")
                factors.append({
                    "feature": "Anti-Spoofing Biometrics",
                    "observed": "Zero-jitter synthetic automation",
                    "baseline": "Human motor cadence variance > 4ms",
                    "zScore": 5.0,
                    "contribution": 0.70,
                    "desc": "Synthetic keystroke/mouse injection detected during payment authorization."
                })
            elif session_tier == "high":
                reason_codes.append("IMPOSTOR_CADENCE_DETECTED")
                factors.append({
                    "feature": "Behavioral Biometrics Mismatch",
                    "observed": f"Cadence Risk {behavioral_score * 100:.1f}%",
                    "baseline": "Authorized user rhythm (< 30%)",
                    "zScore": 3.8,
                    "contribution": 0.45,
                    "desc": "Severe motor timing mismatch with enrolled account holder baseline."
                })
            elif session_tier == "medium":
                reason_codes.append("MODERATE_CADENCE_DEVIATION")
                factors.append({
                    "feature": "Behavioral Biometrics Drift",
                    "observed": f"Cadence Risk {behavioral_score * 100:.1f}%",
                    "baseline": "Typical typing cadence",
                    "zScore": 2.2,
                    "contribution": 0.20,
                    "desc": "Moderate behavioral divergence from established user baseline."
                })

        # --- 7. Multi-Layer Composite Risk Fusion ---
        # Weights for payment evaluation
        w_drain = 0.25
        w_beneficiary = 0.25
        w_amount = 0.10
        w_memo = 0.15
        w_velocity = 0.10
        w_behavior = 0.15

        raw_score = (
            w_drain * drain_score +
            w_beneficiary * beneficiary_score +
            w_amount * amount_score +
            w_memo * memo_score +
            w_velocity * velocity_score +
            w_behavior * behavioral_score
        )

        # Overrides for definitive threat indicators:
        # a. Zero-jitter bot, known malicious entity, or severe velocity smurfing -> immediate hard BLOCK + SMS
        if bot_detected or is_malicious or (recent_transfers and recent_count >= velocity_threshold_block):
            final_risk = max(0.85, raw_score + 0.35)
            tier = "high"
            action = "block"
            auth_stage = "block_and_sms"
        # b. Critical account drain (>= 85% balance) -> hard BLOCK + SMS
        elif drain_ratio >= 0.85:
            final_risk = max(0.78, raw_score + 0.30)
            tier = "high"
            action = "block"
            auth_stage = "block_and_sms"
        # c. Suspicious memo + external recipient -> high risk BLOCK + SMS
        elif has_suspicious_memo:
            final_risk = max(0.75, raw_score + 0.25)
            tier = "high"
            action = "block"
            auth_stage = "block_and_sms"
        # d. High behavioral risk (prior impostor) -> BLOCK + SMS
        elif session_evaluation and session_evaluation.get("tier") == "high":
            final_risk = max(0.75, raw_score + 0.25)
            tier = "high"
            action = "block"
            auth_stage = "block_and_sms"
        # e. Medium behavioral risk, suspicious beneficiary, elevated velocity, or moderate drain -> PIN + OTP
        elif (
            (session_evaluation and session_evaluation.get("tier") == "medium") or
            is_suspicious or
            (recent_transfers and recent_count >= velocity_threshold_stepup) or
            raw_score >= 0.38 or
            (drain_ratio >= 0.50 and not is_trusted) or
            (amount >= 1500 and not is_trusted)
        ):
            final_risk = max(0.42, min(0.68, raw_score + 0.20))
            tier = "medium"
            action = "step_up"
            auth_stage = "pin_and_otp"
        # f. Normal verified transaction -> Stage 1 Low Risk (PIN only, no OTP needed)
        else:
            final_risk = min(0.28, raw_score)
            tier = "low"
            action = "allow"
            auth_stage = "pin_only"
            if "NATURAL_CADENCE_CONFIRMED" not in reason_codes:
                reason_codes.append("LOW_TRANSACTION_RISK")

        # Ensure bounded [0.0, 1.0]
        final_risk = float(max(0.01, min(0.99, final_risk)))

        # Format and sort SHAP factors by impact magnitude
        factors.sort(key=lambda x: abs(x.get("contribution", 0)), reverse=True)

        return {
            "paymentRiskScore": round(final_risk, 3),
            "tier": tier,
            "action": action,
            "authStage": auth_stage,
            "reasonCodes": reason_codes,
            "shapFactors": factors[:6],
            "componentScores": {
                "drainScore": round(drain_score, 3),
                "beneficiaryScore": round(beneficiary_score, 3),
                "amountScore": round(amount_score, 3),
                "memoScore": round(memo_score, 3),
                "velocityScore": round(velocity_score, 3),
                "behavioralScore": round(behavioral_score, 3),
                "drainRatio": round(drain_ratio, 3)
            }
        }


# Singleton instance
payment_engine = PaymentRiskModel()
