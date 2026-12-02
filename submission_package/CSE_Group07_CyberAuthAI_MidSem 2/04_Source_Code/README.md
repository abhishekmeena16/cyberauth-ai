# CyberAuth AI — AI-Based Behavioral Authentication for Digital Banking

A continuous, passive behavioral biometrics authentication layer that runs alongside digital banking applications, evaluating keystroke timing, mouse dynamics, and naturalness jitter in real-time. Compliant with **RBI Authentication Directions 2025**, **EU AI Act Annex III**, and **GDPR Article 9**.

Built entirely in **JavaScript (ES2022+ / Node.js ESM / React JSX)** for the client and web tier, coupled with a **Python FastAPI** microservice for ML scoring and explainability.

---

## Project Engineering Team

| Team Member | Roll Number | Primary Specialization / Engineering Role |
|---|---|---|
| **Akashdeep Singh** | 20243019 | Machine Learning Risk Engine & Anti-Spoofing Analytics |
| **Aditi Rani** | 20243013 | Requirements Engineering, Financial Regulatory Compliance & UI/UX |
| **Aadya Chaubey** | 20243562 | Quality Assurance, Automated Test Harness & Verification Suite |
| **Abhishek Kumar Meena** | 20243009 | System Architecture, Client Web SDK & Node.js Core API Gateway |

---

## Architecture Overview

```mermaid
flowchart LR
    SDK["Web SDK (Vanilla JS)"] -->|Telemetry| API["Node.js Core API Gateway (:4000)"]
    API -->|Features| ML["Python Risk Engine (:8000)"]
    ML -->|Fusion Decision| API
    API -->|WebSocket Stream| SOC["SOC Console (:5173)"]
    API -->|Enforcement| BANK["NeoBank App (:5173)"]
```

- **Client Web SDK (`clients/web-sdk/`)**: Passive listeners capturing dwell time, flight intervals, mouse velocity, and curvature. Built-in DOM sanitizer strictly excludes password, PIN, and sensitive credential fields.
- **Node.js Core API Gateway (`services/core-api/`)**: Session lifecycle, banking operations (wire transfers), step-up OTP challenge enforcement, immutable audit logging, and WebSocket risk broadcasting.
- **AI Risk Engine (`services/risk-engine/`)**: Statistical Mahalanobis and Isolation Forest profiling, multi-modal risk fusion, bot/zero-jitter replay detection, SHAP-style local explainability, and benchmark evaluation (EER, FAR, FRR).
- **Frontend Console (`dashboard/`)**: Dual-mode application featuring:
  1. **NeoBank Banking Portal**: Interactive fund transfer with live biometrics pill and Red-Team Impostor simulator.
  2. **CyberAuth SOC Dashboard**: Real-time session monitoring matrix with SHAP factor breakdowns and audit logs.
  3. **Biometric EER Benchmark**: Interactive ROC and FAR/FRR trade-off curves with adjustable decision threshold.
  4. **Compliance Matrix**: Direct mapping to RBI Directions 2025, EU AI Act, and GDPR.

---

## Quickstart

### Prerequisites
- Node.js ≥ 18
- Python ≥ 3.10

### 1. Launch All Services (One Command)
```bash
./start.sh
```

This starts:
- **Python ML Risk Engine**: `http://localhost:8000`
- **Node.js Core API Gateway**: `http://localhost:4000`
- **NeoBank & SOC Dashboard**: `http://localhost:5173`

---

## Verifying the Implementation (Test Flows)

### Flow 1: Natural Genuine Transfer (Frictionless Low Risk)
1. Open `http://localhost:5173` on the **NeoBank App** tab.
2. Select **Alice Henderson** from the top user switcher.
3. Type a transfer memo and click **Authorize Transfer**.
4. Result: The transaction executes immediately with `ALLOW` status and a low risk score (~10%–18%).

### Flow 2: Impostor Cadence Attack (Step-Up Challenge)
1. Click **Simulate Cadence Mismatch (OTP Trigger)** in the Red-Team bar.
2. The Risk Score drifts into the **Medium** tier (40%–69%).
3. Attempt a transfer: CyberAuth AI flags the behavioral divergence and renders the **Step-Up Verification Modal**.
4. Enter test OTP `123456`: The transfer is approved and the user baseline safely adapts behind the verified challenge.

### Flow 3: Automated Zero-Jitter Bot Replay Attack (Hard Block)
1. Click **Simulate Zero-Jitter Bot Replay** in the Red-Team bar.
2. Risk jumps immediately to **≥ 92%** with reason code `BOT_REPLAY_DETECTED` (micro-timing jitter variance σ < 1.8 ms).
3. The transaction is instantly denied with **HTTP 403 Forbidden**.

---

## Automated Edge-Case & Regression Suite
To run all 15 automated integration tests verifying 41 assertions:
```bash
node test_edge_cases.js
```
Expected result: **15 / 15 Passed, 41 / 41 Assertions Verified (100% Pass Rate)**.
