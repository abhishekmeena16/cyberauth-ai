# CyberAuth AI — Standards & Regulatory Compliance Mapping

This document details how the CyberAuth AI architectural design satisfies current and upcoming international banking and cybersecurity frameworks.

---

## 1. Reserve Bank of India (RBI) Authentication Directions, 2025
- **Enforcement Timeline:** Mandatory compliance required starting **April 1, 2026**.
- **Regulatory Requirement:** Explicitly names **Behavioral Biometrics** as an accepted *inherence* factor alongside fingerprint, facial, or voice recognition for two-factor authentication on digital payments.
- **CyberAuth AI Implementation:**
  - Continuous behavioral biometrics captures keystroke and pointer cadences passively during normal app interaction.
  - Dynamically issues step-up challenges (OTP / FIDO2) strictly when behavioral distance exceeds tolerance thresholds ($> 0.40$ risk score).
  - Eliminates consumer friction for genuine users while maintaining compliance with inherence requirements.

---

## 2. EU AI Act (Regulation (EU) 2024/1689)
- **Status & Timeline:** 
  - Article 50 (Transparency Obligations): Enforced from **August 2, 2026**.
  - Annex III High-Risk Systems (Biometric Categorization & Identity Verification): Final enforcement timeline set to **December 2, 2027** under the Digital Omnibus package.
- **CyberAuth AI Implementation:**
  - **Explainability (Article 13):** Every flagged session returns local feature contributions (SHAP-style deviations in ms and velocity) visible in the SOC Console.
  - **Human-in-the-Loop (Article 14):** Risk scores gate transactions into Tiers (`allow`, `step_up`, `block`), allowing human operators or out-of-band verification to resolve ambiguities.
  - **Logging & Traceability (Article 12):** Immutable audit trail logging with timestamps, risk scores, and decision criteria.

---

## 3. General Data Protection Regulation (GDPR) / India DPDP Act 2023
- **Article 9 Special Category Data:**
  - Behavioral biometrics used for 1:1 identity verification.
- **CyberAuth AI Privacy-by-Design Safeguards:**
  - **Zero Credential Capture (§6.1):** Keystrokes in password, PIN, CVV, and OTP fields are filtered out at the browser listener level.
  - **Data Minimization (§6.2):** Only statistical intervals (mean dwell time, flight timing, mouse trajectory straightness) are transmitted rather than raw character text.
  - **Ephemeral Profiling:** User baselines are stored as statistical distributions, not reversible biometric raw data.

---

## 4. PSD3 & Payment Services Regulation (PSR)
- **Status:** European Council agreement (April 2026) with roll-out ~2028.
- **CyberAuth AI Implementation:**
  - Fulfills continuous transaction monitoring and inherence signal verification without relying exclusively on SMS OTP.
