# CyberAuth AI — Continuous Multi-Modal Behavioral Authentication for Digital Banking

**Course:** CSN15101 — Software Engineering Project (`Section A`, `Group07`)  
**Repository / Package Scope:** End-Semester Final Deliverable (`21-Dimensional Vector Risk Engine + Payment Fraud Engine + 3-Stage PIN/OTP/SMS Workflow + NeoBank & SOC Dashboard`)

A passive, privacy-preserving continuous authentication and payment fraud platform running alongside digital banking portals. CyberAuth AI captures millisecond keystroke timing, QWERTY spatial transitions, cursor kinematics, click contact dwell, cognitive response latency, and PIN muscle-memory rhythm, fusing them via an adaptive Diagonal Mahalanobis + Isolation Forest ensemble while enforcing a 3-stage banking security policy compliant with **RBI Authentication Directions 2025**, **EU AI Act (2024/1689)**, **GDPR Article 9**, and **PSD3/PSR**.

---

## Demonstration Video Link (End-Semester Showcase)
- **End-Semester Demo Video URL:** `[PASTE_YOUR_DEMONSTRATION_VIDEO_LINK_HERE]`
- Also recorded in `05_Demo/DEMO_VIDEO_LINK.txt` and `01_Final_Report/Final_Project_Report.pdf`.

---

## Project Engineering Team (`Group07`, Section A)

| Team Member | Registration No. | Engineering Role & Domain |
|---|---|---|
| **Abhishek Kumar Meena** | `20243009` | System Architecture, Client Web SDK (21D & Cursor/Spatial Sensors), Node.js Core API Gateway & 3-Stage PIN/OTP/SMS Orchestration |
| **Aditi Rani** | `20243013` | Requirements Engineering (IEEE 830 SRS), Payment Fraud UI, Regulatory Compliance Mapping & Banking Portal UX |
| **Akashdeep Singh** | `20243019` | 21D Behavioral Vector ML Engine (`IsolationForest` + Diagonal Mahalanobis), CPM Typist Speed Modeling, Bot Cursor & Payment Risk Analytics |
| **Aadya Chaubey** | `20243562` | Quality Assurance, Multi-Suite Automated Regression & Benchmark Harness, Traceability Matrix & Defect Verification |

---

## Architecture Overview

```text
Web SDK (Vanilla JS / React Hook, <15 KB zero-dep sensor)
   ├── Keystroke DU/UD/DD/UU, CPM Typist Speed Bands, QWERTY Spatial Reach
   ├── Cursor Kinematics (150ms live stream, chord lateral jitter >=22px, sharp-turn detection)
   ├── Click Contact Dwell, Cognitive Deliberation Time, PIN Cosine Signature
   └── DOM Privacy Filter (excludes password, PIN, CVV, OTP, data-cyberauth-ignore)
         │
         ▼ REST JSON
Node.js Core API Gateway (Express + WebSocket Server on :4002)
   ├── Auth & Persistent Session Store + 3-Attempt PIN/OTP Lockout & SMS Alerting
   ├── Banking Suite (Wire & Atomic P2P Transfers, Cards, Loans, SIP, Cashbacks, Passbook)
   ├── WebSocket Risk Feed (ws://localhost:4002/ws/risk-feed)
   └── Sync Reset & Validation Middleware
         │
         ▼ Loopback HTTP
Python FastAPI Risk & Payment Engine (:8000)
   ├── /api/v1/score          (21D Ensemble: Mahalanobis + async-updated 60-tree IsolationForest)
   ├── /api/v1/score/pin      (PIN Muscle-Memory Cosine Similarity)
   ├── /api/v1/score/payment  (Account Drain %, Mule Beneficiary Regex, Threat Memo NLP, Smurfing)
   ├── /api/v1/enroll         (Multi-sample Vector Baseline Fitting + Typist CPM Classification)
   └── /api/v1/reset-profile  (Single or Full ML Profile Reset synced with Core DB)
```

---

## Typist Speed Band Classification (`5 chars = 1 word`)
- **Slow Typist:** `25 WPM × 5 = 125 chars/min` (`< 240 chars/min`)
- **Balanced Typist:** `240–280 chars/min` (`48–56 WPM`)
- **Fast Typist:** `280–400 chars/min` (`56–80 WPM`)
- Variance bounds scale proportionally per user baseline, while short/backspace receiver field edits and genuine Fast-to-Balanced pauses avoid false lockouts.

---

## System Requirements & Installation

### 1. Prerequisites
- **Operating System:** macOS, Linux, or Windows (WSL2 / Git Bash for `.sh` runner, or run services individually)
- **Node.js:** `>= 18.0` (verified on `v26.12.1`) with `npm >= 9`
- **Python:** `>= 3.10` with `pip`
- **Modern Browser:** Chromium / Google Chrome / Firefox / Safari

### 2. Dependency Installation
From the source root (`02_Source_Code/` or repository root):

```bash
# 1. Install Python ML dependencies
pip install -r services/risk-engine/requirements.txt

# 2. Install Node.js workspace dependencies (Core API + Dashboard + Web SDK)
npm install
npm --prefix services/core-api install
npm --prefix dashboard install
```

### 3. Configuration (Optional Environment Variables)
Copy `.env.example` to `.env` if overriding default ports:

| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `4002` | Node.js Core API & WebSocket port |
| `RISK_ENGINE_URL` | `http://127.0.0.1:8000` | Python FastAPI ML Risk Engine base URL |
| `VITE_API_BASE_URL` | `http://localhost:4002/api/v1` | React dashboard REST API endpoint |

> Note: Dashboard dev server ([dashboard/vite.config.js](file:///Users/abhishekmeena/.gemini/antigravity/scratch/cyberauth-ai/dashboard/vite.config.js)) automatically proxies `/api` and `/ws` to `http://localhost:4002`.

---

## Database Initialization & Reset
CyberAuth AI uses a zero-setup ACID-safe JSON datastore (`services/core-api/data.json`) seeded automatically from `INITIAL_STATE` inside `services/core-api/src/db.js`.

- **Clean Startup:** If `services/core-api/data.json` is absent or needs resetting, `db.js` initializes the 7 non-sensitive sample customer accounts (`$387,050.50` combined ledger balance), sample cards, loans, cashbacks, and audit records automatically.
- **Resetting Both Database Profiles & ML Engine RAM at Runtime:**
  ```bash
  # Reset all user typist baselines to Adaptive / Learning (DB + Python RAM)
  curl -X POST http://127.0.0.1:4002/api/v1/users/reset-profiles -H "Content-Type: application/json" -d "{}"

  # Reset all account balances, cards, loans, and ML baselines cleanly
  curl -X POST http://127.0.0.1:4002/api/v1/banking/reset-balances -H "Content-Type: application/json" -d "{}"
  ```

---

## Running the Application

### Option A — One-Command Launch (Recommended)
```bash
chmod +x start.sh stop.sh
./start.sh
```
This launches and health-checks all 3 tiers:
- **NeoBank Portal & SOC Dashboard:** `http://localhost:5173`
- **Node.js Core API Gateway:** `http://localhost:4002`
- **WebSocket Live Risk Stream:** `ws://localhost:4002/ws/risk-feed`
- **Python ML Risk Engine:** `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`)

To shut down all services cleanly:
```bash
./stop.sh
```

### Option B — Manual 3-Terminal Startup (Windows / Custom)
```bash
# Terminal 1 — Python ML Risk Engine (:8000)
python3 services/risk-engine/main.py

# Terminal 2 — Node.js Core API Gateway (:4002)
node services/core-api/src/server.js

# Terminal 3 — Vite React Dashboard (:5173)
npm --prefix dashboard run dev -- --host 0.0.0.0 --port 5173
```

---

## Non-Sensitive Sample Demo Accounts

All accounts use purely synthetic sample fixtures (`@neobank.com` / sample local demo credentials):

| User ID | Name | Sample Email / Account No. | Sample Demo Password | Sample PIN | Sample OTP | Initial Balance |
|---|---|---|---|---|---|---|
| `usr_abhishek_101` | Abhishek Kumar Meena | `abhishek@neobank.com` / `NB-8829-4102` | `cyberauth2026` (or any 4+ chars) | `1234` | `123456` | `$14,250.00` |
| `usr_akashdeep_202` | Akashdeep Singh | `akashdeep@neobank.com` / `NB-3190-7741` | `cyberauth2026` | `1234` | `123456` | `$18,900.50` |
| `usr_aditi_303` | Aditi Rani | `aditi@neobank.com` / `NB-5541-9920` | `cyberauth2026` | `1234` | `123456` | `$22,400.00` |
| `usr_aadya_404` | Aadya Chaubey | `aadya@neobank.com` / `NB-6712-3388` | `cyberauth2026` | `1234` | `123456` | `$31,500.00` |
| `usr_marcus_505` | Marcus Vance | `marcus.vance@neobank.com` / `NB-1204-8833` | `cyberauth2026` | `1234` | `123456` | `$45,000.00` |
| `usr_corporate_707` | Nexus Global Treasury | `treasury@nexusglobal.com` / `NB-9900-CORP` | `cyberauth2026` | `1234` | `123456` | `$250,000.00` |
| `usr_elena_606` | Elena Rostova | `elena.rostova@neobank.com` / `NB-7789-0012` | `cyberauth2026` | `1234` | `123456` | `$5,000.00` |

---

## Automated Verification & Test Execution Commands

Start the services with `./start.sh` first, then run any or all of the automated test suites:

```bash
# 1. Core regression & edge-case suite (15 scenarios, 41 assertions)
node test_edge_cases.js

# 2. Behavioral enrollment, adaptation & autonomous enforcement pipeline
node test_learning_and_actions.js

# 3. Payment risk, drainage, mule entity, threat memo & smurfing defense
node test_payment_fraud.js

# 4. Click contact dwell, zero-hesitation script & cursor dynamics suite (19 assertions)
node test_interaction_dynamics.js

# 5. 21D vector risk model, PIN rhythm, SMS alerts & 3-stage PIN/OTP/Block workflow (23 assertions)
node test_three_stage_model.js

# 6. Tuned cursor turn detection, high-speed surge & P2P fund conservation (14 assertions)
node test_fine_tuned_behaviors.js

# 7. Quantitative ML benchmark (180 multi-band probes, confusion matrix & NFR-01 latency p50/p95/p99)
node evaluate_endsem_model.mjs

# Production frontend bundle verification
npm --prefix dashboard run build
```

---

## Troubleshooting

1. **Port already in use (`8000`, `4002`, or `5173`):**
   Run `./stop.sh` (or `lsof -ti :8000 -ti :4002 -ti :5173 | xargs kill -9`) and re-run `./start.sh`.
2. **Stale typist profile or locked session during interactive testing:**
   Click **Reset Profile** in **AI Rhythm Trainer**, **Reset Clean Session** in **Wire Transfer**, or run `curl -X POST http://127.0.0.1:4002/api/v1/banking/reset-balances -H "Content-Type: application/json" -d "{}"`.
3. **Python `ModuleNotFoundError` (`fastapi`, `sklearn`, `numpy`):**
   Ensure `pip install -r services/risk-engine/requirements.txt` ran inside the active `python3` environment used by `./start.sh`.
4. **Browser session not reflecting newly rebuilt backend state:**
   Click **Logout** cleanly or reload (`Cmd+R` / `Ctrl+R`) after restarting `./start.sh`; session continuity safely restores valid active sessions or returns cleanly to Login when expired.
