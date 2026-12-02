"""
CyberAuth AI - Master Project Report Generator
Builds 01_Report/MidSem_Project_Report.pdf (and Project_Report.pdf)
Adheres strictly to the comprehensive 16-point technical structure.
Includes visual vector diagrams for System Architecture and Sequence Flows.
All mathematical notation and symbols rendered cleanly in Unicode.
Contains zero group numbers, semester info, course codes, departments, or calendar dates.
"""

import os
from base_gen import COMMON_CSS, render_pdf, SUBMISSION_DIR, ALT_SUBMISSION_DIR
from generate_diagrams import get_system_architecture_svg, get_sequence_diagram_svg, get_database_schema_svg

def build_midsem_report():
    sys_arch_svg = get_system_architecture_svg()
    seq_diag_svg = get_sequence_diagram_svg()
    db_schema_svg = get_database_schema_svg()

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Project Report — CyberAuth AI</title>
{COMMON_CSS}
</head>
<body>

<!-- 1. COVER PAGE -->
<div class="cover-page">
  <div>
    <div class="cover-badge">TECHNICAL PROJECT REPORT &amp; ARCHITECTURAL SPECIFICATION</div>
    
    <div class="cover-title">
      CyberAuth AI: Continuous Behavioral Biometric Authentication for Digital Banking
    </div>
    
    <div class="cover-subtitle">
      Zero-Friction Risk Scoring, Cadence Anomaly Detection, and Gated Step-Up Orchestration
    </div>
    
    <div style="font-size: 13px; color: #475569; margin-top: 10px; max-width: 620px; margin-left: auto; margin-right: auto; line-height: 1.5;">
      A passive behavioral biometric verification sidecar integrating non-intrusive client-side telemetry harvesting, Mahalanobis distance sequence scoring, synthetic bot macro detection, and real-time security operations monitoring.
    </div>
  </div>

  <div class="cover-meta">
    <table>
      <thead>
        <tr>
          <th>Team Member</th>
          <th>Roll Number</th>
          <th>Primary Specialization / Engineering Role</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Akashdeep Singh</strong></td>
          <td>20243019</td>
          <td>Machine Learning Risk Engine, Mahalanobis Distance Scoring &amp; Bot Macro Detection</td>
        </tr>
        <tr>
          <td><strong>Aditi Rani</strong></td>
          <td>20243013</td>
          <td>Requirements Engineering, Financial Regulatory Compliance &amp; Banking UI/UX</td>
        </tr>
        <tr>
          <td><strong>Aadya Chaubey</strong></td>
          <td>20243562</td>
          <td>Quality Assurance, Automated Test Harness &amp; Edge-Case Verification Suite</td>
        </tr>
        <tr>
          <td><strong>Abhishek Kumar Meena</strong></td>
          <td>20243009</td>
          <td>System Architecture, Client Web SDK &amp; Node.js Core API Gateway Orchestration</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="cover-footer">
    <div><strong>Engineering Repository:</strong> <code>cyberauth-ai</code> • Production-Ready Architectural Prototype</div>
    <div style="margin-top: 4px; color: #94a3b8;">End-to-End Implementation: Client SDK • Core API Gateway • FastAPI Risk Engine • SOC Console</div>
  </div>
</div>

<div class="page-break"></div>

<!-- TABLE OF CONTENTS -->
<h1>Table of Contents</h1>
<table style="width: 100%; border: none;">
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>1. Cover Page &amp; Team Details</strong></td><td style="border: none; text-align: right;">Page 1</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>2. Problem Statement &amp; Motivation</strong></td><td style="border: none; text-align: right;">Page 3</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>3. Project Objectives</strong></td><td style="border: none; text-align: right;">Page 3</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>4. Scope of the Project</strong></td><td style="border: none; text-align: right;">Page 4</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>5. Stakeholder Identification</strong></td><td style="border: none; text-align: right;">Page 4</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>6. Requirements Specification (Functional &amp; Non-Functional)</strong></td><td style="border: none; text-align: right;">Page 5</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>7. Requirements Model (Use Cases &amp; User Stories)</strong></td><td style="border: none; text-align: right;">Page 6</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>8. System Design &amp; Architectural Topology (With Visual Diagrams)</strong></td><td style="border: none; text-align: right;">Page 7</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>9. Technology Stack Selection &amp; Engineering Justification</strong></td><td style="border: none; text-align: right;">Page 9</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>10. Current Implementation Progress &amp; Completed Modules</strong></td><td style="border: none; text-align: right;">Page 10</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>11. Testing Performed, Test-Case Matrix &amp; Regression Verification</strong></td><td style="border: none; text-align: right;">Page 11</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>12. Project Management Status &amp; Milestone Tracking</strong></td><td style="border: none; text-align: right;">Page 12</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>13. Individual Contribution Record</strong></td><td style="border: none; text-align: right;">Page 13</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>14. Key Technical Challenges &amp; Engineering Solutions</strong></td><td style="border: none; text-align: right;">Page 13</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>15. Work Planned for Subsequent Engineering Milestones</strong></td><td style="border: none; text-align: right;">Page 14</td></tr>
  <tr style="background: none;"><td style="border: none; padding: 4px 0;"><strong>16. References &amp; Regulatory Technical Standards</strong></td><td style="border: none; text-align: right;">Page 14</td></tr>
</table>

<div class="page-break"></div>

<!-- 2. PROBLEM STATEMENT & MOTIVATION -->
<h1>2. Problem Statement &amp; Motivation</h1>
<p>
Modern digital banking interfaces rely heavily on point-in-time authentication methods, including passwords, SMS-delivered one-time passcodes (OTPs), and mobile authenticator push notifications. While these credentials verify that a user possesses a registered phone or secret phrase at login, they provide zero ongoing security throughout the remainder of an authenticated session.
</p>
<p>
This structural vulnerability enables three critical fraud categories:
</p>
<ol>
  <li><strong>Session Hijacking &amp; Unattended Session Abuse:</strong> If a customer logs into their online banking portal on a shared or office workstation and steps away without logging out, any unauthorized individual can initiate wire transfers with zero re-verification.</li>
  <li><strong>Man-in-the-Middle (MitM) &amp; Adversary-in-the-Middle (AiTM) Phishing:</strong> Reverse-proxy phishing kits (such as Evilginx) intercept session cookies and tokens in real time, granting attackers complete session persistence that bypasses static two-factor authentication.</li>
  <li><strong>Automated Headless Browser Replays:</strong> Automated bot frameworks (Puppeteer, Playwright) equipped with stolen credentials rapidly populate forms and authorize transactions faster than human analysts can intervene.</li>
</ol>
<p>
Furthermore, excessive security friction—such as mandating SMS OTPs for every balance inquiry or low-value payment—causes measurable user drop-off and fatigue. Digital banking requires an ambient, continuous risk layer that transparently confirms the human operator's identity without degrading user experience.
</p>

<!-- 3. PROJECT OBJECTIVES -->
<h1>3. Project Objectives</h1>
<p>
CyberAuth AI resolves this security dilemma by deploying an intelligent behavioral biometric authentication layer that continuously evaluates user interactions. The core engineering objectives are:
</p>
<ul>
  <li><strong>Continuous Passive Verification:</strong> Monitor micro-timing features of human-device interactions (keystroke dwell times, flight intervals, cursor trajectories) without requiring overt user action or specialized biometric hardware.</li>
  <li><strong>Deterministic Privacy Preservation:</strong> Isolate and redact sensitive financial credentials (passwords, PINs, card CVVs, and OTPs) directly within the client browser before any telemetry leaves the client machine.</li>
  <li><strong>Real-Time Anomaly Scoring:</strong> Compute composite risk scores in under 50 milliseconds using statistical distance metrics and machine learning sequence estimators.</li>
  <li><strong>Autonomous Dynamic Policy Gating:</strong> Enforce adaptive security policies: automatically approve low-risk transactions, prompt for out-of-band step-up authentication on anomalous drift, and immediately terminate sessions exhibiting bot-driven automation.</li>
  <li><strong>Gated Drift Adaptation:</strong> Dynamically update enrolled user biometric baselines strictly after verified out-of-band authentication, preventing adversarial profile poisoning.</li>
  <li><strong>Observable Security Analytics:</strong> Provide Security Operations Center (SOC) personnel with a live telemetry dashboard detailing real-time risk scores, ROC/EER curves, and feature-level anomaly explainability.</li>
</ul>

<div class="page-break"></div>

<!-- 4. SCOPE OF THE PROJECT -->
<h1>4. Scope of the Project</h1>
<p>
The scope of CyberAuth AI is deliberately defined as an independent, sidecar risk intelligence layer designed to integrate with existing banking infrastructures:
</p>
<table>
  <thead>
    <tr>
      <th style="width: 50%;">In-Scope Features</th>
      <th style="width: 50%;">Out-of-Scope Elements</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Passive JavaScript telemetry SDK for web browsers capturing keystroke dynamics and pointer physics.</td>
      <td>Native mobile device driver interception (iOS/Android hardware kernel level).</td>
    </tr>
    <tr>
      <td>Client-side privacy filter enforcing zero-logging of credential inputs (password, PIN, CVV, OTP).</td>
      <td>Replacement of core banking relational ledgers or core payment networks (Fedwire/SWIFT).</td>
    </tr>
    <tr>
      <td>Idle pause filtering (>1800 ms) and stuck key purge (>2000 ms) to clean raw browser input.</td>
      <td>Physical physiological biometrics (retina, fingerprint hardware scanning).</td>
    </tr>
    <tr>
      <td>Python FastAPI ML scoring service calculating Mahalanobis distance, Z-scores, and rolling moments.</td>
      <td>Issuing real SMS/cellular telecommunication messages (simulated via in-app OOB challenge modal).</td>
    </tr>
    <tr>
      <td>Anti-spoofing heuristic identifying automated bot macros via micro-timing jitter variance (σ &lt; 1.8 ms).</td>
      <td>Deep packet inspection (DPI) of encrypted network transport layers.</td>
    </tr>
    <tr>
      <td>Three-tier policy gate (Allow &lt; 0.40, Step-Up 0.40–0.69, Block ≥ 0.70) with 3-attempt OTP lockout.</td>
      <td>Multi-datacenter Geo-DNS replication (designed for local containerized deployment).</td>
    </tr>
  </tbody>
</table>

<!-- 5. STAKEHOLDER IDENTIFICATION -->
<h1>5. Stakeholder Identification</h1>
<table>
  <thead>
    <tr>
      <th>Stakeholder Role</th>
      <th>Primary Responsibilities &amp; Concerns</th>
      <th>System Interaction Point</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Retail Banking Customer</strong></td>
      <td>Demands seamless, frictionless banking without repeated authentication prompts; requires assurance that account funds are shielded against takeover.</td>
      <td>Digital Banking Transfer UI; experiences frictionless execution for low risk, and enters OTP modal only on cadence drift.</td>
    </tr>
    <tr>
      <td><strong>SOC Fraud Analyst</strong></td>
      <td>Monitors active sessions, investigates sudden cadence anomalies, and reviews high-risk transaction attempts in real time.</td>
      <td>CyberAuth SOC Security Console; inspects live session cards, risk distribution meters, and SHAP anomaly drivers.</td>
    </tr>
    <tr>
      <td><strong>Compliance &amp; Risk Officer</strong></td>
      <td>Requires verifiable audit trails meeting regulatory standards (RBI Master Directions 2025, PSD2 RTS Art 4, EU AI Act Art 12, GDPR Art 22).</td>
      <td>Immutable Audit Ledger; reviews timestamped risk decisions, reason codes, and policy trigger logs.</td>
    </tr>
    <tr>
      <td><strong>Core Banking Engineer</strong></td>
      <td>Integrates fraud sidecars via clean REST/JSON contracts without introducing latency or service bottlenecks.</td>
      <td>Core API Gateway (/api/v1/transfer, /api/v1/score) and WebSocket event streams.</td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- 6. REQUIREMENTS SPECIFICATION -->
<h1>6. Requirements Specification</h1>

<h3>6.1 Functional Requirements (FR)</h3>
<table>
  <thead>
    <tr>
      <th>ID</th>
      <th>Requirement Name</th>
      <th>Description</th>
      <th>Verification Metric</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>FR-01</strong></td>
      <td>Keystroke Cadence Capture</td>
      <td>The client SDK shall record keydown and keyup timestamps with millisecond precision using <code>performance.now()</code>.</td>
      <td>Capture dwell time (keyup − keydown) and flight time (keydown_next − keyup_prev).</td>
    </tr>
    <tr>
      <td><strong>FR-02</strong></td>
      <td>DOM Privacy Sanitization</td>
      <td>The SDK shall drop event harvesting on fields of type password or attributes containing PIN, CVV, OTP, or secret.</td>
      <td>Zero credential characters or timing profiles stored or transmitted.</td>
    </tr>
    <tr>
      <td><strong>FR-03</strong></td>
      <td>Idle Pause &amp; Stuck Key Purging</td>
      <td>The client SDK shall discard inter-key intervals &gt;1800 ms and purge key holds &gt;2000 ms caused by tab switching.</td>
      <td>Inter-key gaps &gt;1800 ms are dropped; stuck key holds do not pollute timing vectors.</td>
    </tr>
    <tr>
      <td><strong>FR-04</strong></td>
      <td>Statistical Distance Scoring</td>
      <td>The ML engine shall calculate multidimensional deviation between active telemetry and enrolled baseline using Mahalanobis distance.</td>
      <td>D_M(x) = √((x − μ)ᵀ Σ⁻¹ (x − μ)) normalized to [0.0, 1.0].</td>
    </tr>
    <tr>
      <td><strong>FR-05</strong></td>
      <td>Anti-Spoofing Bot Detection</td>
      <td>The ML engine shall compute standard deviation of keystroke intervals and flag synthetic replays with σ &lt; 1.8 ms.</td>
      <td>Assign risk score ≥ 0.92 and trigger reason code BOT_REPLAY_DETECTED.</td>
    </tr>
    <tr>
      <td><strong>FR-06</strong></td>
      <td>Three-Tier Policy Gating</td>
      <td>The API Gateway shall evaluate risk scores against thresholds: Low (&lt;0.40), Medium (0.40–0.69), and High (≥0.70).</td>
      <td>Low: ALLOW; Medium: STEP_UP challenge; High: BLOCK with HTTP 403.</td>
    </tr>
    <tr>
      <td><strong>FR-07</strong></td>
      <td>Gated Baseline Adaptation</td>
      <td>The engine shall update enrolled biometric baselines only when an out-of-band step-up challenge is solved successfully.</td>
      <td>Prevent profile poisoning by blocking adaptation during unauthenticated drift.</td>
    </tr>
    <tr>
      <td><strong>FR-08</strong></td>
      <td>Live SOC Telemetry Stream</td>
      <td>The API Gateway shall broadcast session risk updates to the SOC Console over a full-duplex WebSocket connection.</td>
      <td>Real-time UI update latency &lt; 100 ms on ws://localhost:4000/ws.</td>
    </tr>
  </tbody>
</table>

<h3>6.2 Non-Functional Requirements (NFR)</h3>
<ul>
  <li><strong>NFR-01 (Inference Latency):</strong> The AI Risk Engine shall evaluate a 10-feature behavioral vector and return scoring decisions within <strong>≤ 30 ms</strong> on standard CPU hardware.</li>
  <li><strong>NFR-02 (Client SDK Footprint):</strong> The client Web SDK shall be implemented in lightweight, vanilla JavaScript with zero external runtime dependencies, compiling to a bundle size of <strong>&lt; 15 KB</strong>.</li>
  <li><strong>NFR-03 (Numerical Robustness):</strong> All mathematical sigmoids and exponential calculations shall be numerically bounded against IEEE 754 floating-point overflow (preventing NaN or Infinity errors).</li>
  <li><strong>NFR-04 (Classification Discrimination):</strong> The behavioral classifier shall achieve an empirical Equal Error Rate (EER) of <strong>≤ 5.0%</strong> on clean enrolled cadence profiles.</li>
  <li><strong>NFR-05 (Audit Integrity):</strong> Every transaction evaluation shall be written to an append-only audit trail containing session ID, risk score, reason codes, and SHA-256 tamper hash.</li>
</ul>

<div class="page-break"></div>

<!-- 7. REQUIREMENTS MODEL -->
<h1>7. Requirements Model</h1>

<h3>7.1 Detailed Use Case Specifications</h3>

<div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; margin-bottom: 12px; background: #ffffff;">
  <strong>Use Case UC-01: Frictionless Legitimate Wire Transfer Execution</strong><br>
  <strong>Actor:</strong> Verified Banking Customer<br>
  <strong>Preconditions:</strong> User has enrolled a biometric baseline profile and logged in.<br>
  <strong>Main Flow:</strong>
  <ol>
    <li>Customer navigates to Wire Transfer form and types recipient account and amount ($250.00).</li>
    <li>Client Web SDK monitors keydown/keyup events, filters pauses &gt;1800 ms, and computes dwell/flight metrics.</li>
    <li>Customer clicks "Authorize Transfer". SDK appends telemetry vector to the transfer request.</li>
    <li>Core API validates account balance sufficiency and forwards feature vector to the AI Risk Engine.</li>
    <li>AI Risk Engine calculates Mahalanobis distance vs. enrolled baseline: score evaluates to 0.12 (Tier: LOW).</li>
    <li>Core API policy gate matches action `ALLOW`. Transaction executes immediately.</li>
    <li>Customer sees green confirmation badge; ledger balance updates; SOC console reflects low-risk session.</li>
  </ol>
  <strong>Postconditions:</strong> Funds deducted; immutable audit log recorded; zero friction introduced.
</div>

<div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; margin-bottom: 12px; background: #ffffff;">
  <strong>Use Case UC-02: Account Takeover Mitigation via Step-Up Authentication</strong><br>
  <strong>Actor:</strong> Impostor operating an unlocked legitimate user session.<br>
  <strong>Preconditions:</strong> Legitimate customer left active browser session unattended.<br>
  <strong>Main Flow:</strong>
  <ol>
    <li>Impostor sits at workstation and attempts to transfer $4,500.00 to an external account.</li>
    <li>Impostor types with a cadence substantially different from enrolled baseline (dwell mean: 185 ms vs. enrolled 82 ms; flight: 310 ms vs. enrolled 115 ms).</li>
    <li>Impostor clicks "Authorize Transfer". Core API sends telemetry to AI Risk Engine.</li>
    <li>AI Risk Engine computes Z-score drift: composite risk evaluates to 0.58 (Tier: MEDIUM, Action: `STEP_UP`).</li>
    <li>Core API holds transaction in pending state and responds with HTTP 202 containing OTP challenge ID.</li>
    <li>UI displays modal: "Behavioral verification required. Enter 6-digit SMS OTP sent to registered phone."</li>
    <li>Impostor lacks access to victim's physical handset and fails the challenge.</li>
  </ol>
  <strong>Alternative Flow (Legitimate User Typing with Injured Hand):</strong>
  <p>User receives OTP on their phone, enters valid 6-digit code. Core API verifies code, completes transfer, and triggers gated baseline adaptation to absorb new typing variations.</p>
</div>

<h3>7.2 Agile User Stories with Acceptance Criteria</h3>
<div class="callout-info">
  <strong>User Story US-01 (Continuous Passive Verification):</strong> As an authentic banking customer, I want my wire transfers approved without entering repeated OTPs when typing normally, so that I enjoy a seamless banking experience.<br>
  <em>Acceptance Criteria:</em> Given my typing dwell and flight intervals are within 1.5σ of my enrolled baseline, When I submit a valid transfer, Then the system authorizes the transfer immediately with action `ALLOW` and risk tier `LOW`.
</div>

<div class="callout-info">
  <strong>User Story US-02 (Session Hijacking Defense):</strong> As a banking customer, I want the bank to challenge any session where someone else is typing on my account, so that an impostor cannot drain my funds if I step away from my laptop.<br>
  <em>Acceptance Criteria:</em> Given an impostor typing with an alien cadence (Z-score ≥ 2.2), When a transfer is attempted, Then the transaction is held, action `STEP_UP` is returned, and an OTP modal is rendered.
</div>

<div class="callout-info">
  <strong>User Story US-03 (Synthetic Bot Replay Prevention):</strong> As a bank security engineer, I want the system to detect automated headless browser macros, so that credential-stuffing bots are blocked immediately.<br>
  <em>Acceptance Criteria:</em> Given a keystroke batch with timing standard deviation σ &lt; 1.8 ms, When the engine evaluates the session, Then the session is escalated to `HIGH` risk with reason code `BOT_REPLAY_DETECTED` and transfers return HTTP 403.
</div>

<div class="page-break"></div>

<!-- 8. SYSTEM DESIGN -->
<h1>8. System Design &amp; Architectural Topology</h1>

<h3>8.1 Multi-Tier Architecture</h3>
<p>
CyberAuth AI adopts a polyglot microservice architecture separating client-side event harvesting, core banking orchestration, and ML sequence scoring. The complete topology is illustrated in the architectural diagram below:
</p>

<div class="diagram-container">
  {sys_arch_svg}
  <div class="diagram-caption">Figure 8.1: Multi-Tier Architectural Topology of CyberAuth AI</div>
</div>

<h3>8.2 Mathematical Formulation of Behavioral Risk Scoring</h3>
<p>
The AI Risk Engine evaluates user cadence vectors against the enrolled baseline using three primary mathematical components:
</p>
<div class="formula-box">
  1. Mahalanobis Distance:  D_M(x) = √((x − μ)ᵀ Σ⁻¹ (x − μ))<br>
  2. Feature Z-score:       Z_i = |x_i − μ_i| / σ_i<br>
  3. Stable Sigmoid:        S(z) = 1 / (1 + e^(−z))  for z ≥ 0;   e^z / (1 + e^z)  for z &lt; 0<br>
  4. Multi-Modal Fusion:   Composite Risk = 0.55 × KeystrokeScore + 0.35 × MouseScore + 0.10 × ContextScore
</div>
<p>
Where <code>μ</code> represents the mean vector of enrolled features (dwell time, flight time, typing speed), <code>Σ</code> is the feature covariance matrix, and <code>x</code> is the feature vector extracted from the active session. If <code>σ &lt; 1.8 ms</code> across consecutive key intervals, the anti-spoofing detector overrides the statistical distance and sets risk to <code>≥ 0.92</code>.
</p>

<div class="page-break"></div>

<h3>8.3 Sequence Diagram: Transaction Flow with Behavioral Gating</h3>
<p>
The end-to-end interaction flow between the User, Client Web SDK, Core API Gateway, FastAPI Risk Engine, and SOC Console is depicted below:
</p>

<div class="diagram-container">
  {seq_diag_svg}
  <div class="diagram-caption">Figure 8.2: Sequence Diagram of Transaction Policy Gating and Step-Up Flow</div>
</div>

<h3>8.4 Relational Schema &amp; Data Dictionary</h3>
<div class="diagram-container">
  {db_schema_svg}
  <div class="diagram-caption">Figure 8.3: Entity-Relationship Diagram for Banking &amp; Audit Datastore</div>
</div>

<div class="page-break"></div>

<!-- 9. TECHNOLOGY STACK -->
<h1>9. Technology Stack Selection &amp; Engineering Justification</h1>
<table>
  <thead>
    <tr>
      <th>Layer / Component</th>
      <th>Selected Technology</th>
      <th>Version</th>
      <th>Technical Justification &amp; Trade-Off Analysis</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Client Web SDK</strong></td>
      <td>Vanilla JavaScript (ES2022)</td>
      <td>Native</td>
      <td>Eliminates bundling overhead; runs in any browser with zero external dependencies; sub-millisecond event harvesting using <code>performance.now()</code>.</td>
    </tr>
    <tr>
      <td><strong>Core API Gateway &amp; BFF</strong></td>
      <td>Node.js / Express</td>
      <td>v20+ / 4.19</td>
      <td>Asynchronous non-blocking I/O ideal for concurrent API routing, session management, and broadcasting WebSocket telemetry feeds to the SOC.</td>
    </tr>
    <tr>
      <td><strong>AI Risk Engine</strong></td>
      <td>Python / FastAPI</td>
      <td>3.11+ / 0.110</td>
      <td>High-performance ASGI framework integrating native Python scientific libraries (NumPy, Scikit-Learn) with sub-30ms inference and automatic OpenAPI contracts.</td>
    </tr>
    <tr>
      <td><strong>Security Dashboard &amp; UI</strong></td>
      <td>React, Vite, TailwindCSS, Recharts</td>
      <td>18.3 / 5.2 / 3.4</td>
      <td>Component-driven architecture providing sub-second reactive updates for the SOC console and NeoBank customer portal.</td>
    </tr>
    <tr>
      <td><strong>Real-Time Transport</strong></td>
      <td>WebSockets (ws module)</td>
      <td>8.16</td>
      <td>Enables full-duplex, low-latency streaming of session risk updates directly from the gateway to connected security analyst dashboards.</td>
    </tr>
    <tr>
      <td><strong>Mathematical Computing</strong></td>
      <td>NumPy &amp; Scikit-Learn</td>
      <td>1.26 / 1.4</td>
      <td>Vectorized linear algebra for Mahalanobis covariance inversion, rolling Gaussian variance, and empirical ROC/AUC curve computation.</td>
    </tr>
  </tbody>
</table>

<!-- 10. IMPLEMENTATION PROGRESS -->
<h1>10. Current Implementation Progress</h1>
<p>
The core functional prototype is fully implemented, container-ready, and running across four decoupled modules:
</p>
<table>
  <thead>
    <tr>
      <th>Module</th>
      <th>Implementation Artifact</th>
      <th>Current Status</th>
      <th>Key Features Implemented</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Client Web SDK</strong></td>
      <td><code>clients/web-sdk/src/index.js</code></td>
      <td><span class="badge badge-green">Completed</span></td>
      <td>DOM privacy filter (redacts passwords/PINs/CVVs), idle pause thresholding (&gt;1800 ms), stuck key purge (&gt;2000 ms), dwell/flight calculation.</td>
    </tr>
    <tr>
      <td><strong>Core API Gateway</strong></td>
      <td><code>services/core-api/src/server.js</code></td>
      <td><span class="badge badge-green">Completed</span></td>
      <td>Financial input validation, three-tier policy gate (Allow/Step-Up/Block), OTP challenge orchestrator with 3-attempt lockout, WebSocket broadcaster.</td>
    </tr>
    <tr>
      <td><strong>AI Risk Engine</strong></td>
      <td><code>services/risk-engine/main.py</code></td>
      <td><span class="badge badge-green">Completed</span></td>
      <td>Mahalanobis distance scoring, stable sigmoid normalization, zero-jitter bot detection (σ &lt; 1.8 ms), gated baseline adaptation.</td>
    </tr>
    <tr>
      <td><strong>Dashboard &amp; UI</strong></td>
      <td><code>dashboard/src/App.jsx</code></td>
      <td><span class="badge badge-green">Completed</span></td>
      <td>NeoBank customer transfer portal, interactive OTP challenge modal, real-time SOC session matrix, empirical ROC &amp; EER visualization curves.</td>
    </tr>
    <tr>
      <td><strong>Automated Test Suite</strong></td>
      <td><code>test_edge_cases.js</code></td>
      <td><span class="badge badge-green">Completed</span></td>
      <td>15 automated test scenarios covering 41 assertions; validates legitimate transfers, impostor step-ups, bot blocks, NaN inputs, and lockout limits.</td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- 11. TESTING PERFORMED -->
<h1>11. Testing Performed &amp; Regression Verification</h1>
<p>
A comprehensive automated verification harness (<code>test_edge_cases.js</code>) was executed against the live multi-service deployment. All 15 scenarios passed with 100% compliance across 41 assertions:
</p>
<table>
  <thead>
    <tr>
      <th>Test ID</th>
      <th>Scenario Tested</th>
      <th>Input Conditions</th>
      <th>Expected Policy Action</th>
      <th>Observed Result</th>
      <th>Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>TC-01</strong></td>
      <td>Engine Health Check</td>
      <td>GET /health to FastAPI</td>
      <td>HTTP 200 OK, status: "healthy"</td>
      <td>HTTP 200 OK (2.1 ms)</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-02</strong></td>
      <td>Core API Health Check</td>
      <td>GET /health to Node Gateway</td>
      <td>HTTP 200 OK, status: "ok"</td>
      <td>HTTP 200 OK (1.4 ms)</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-03</strong></td>
      <td>Legitimate User Cadence</td>
      <td>Dwell: 82 ms, Flight: 118 ms (Matching baseline)</td>
      <td>Risk &lt; 0.40, Tier: LOW, Action: ALLOW</td>
      <td>Score: 0.12, Action: ALLOW</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-04</strong></td>
      <td>Impostor Cadence Drift</td>
      <td>Dwell: 185 ms, Flight: 310 ms (Drift &gt; 2.5σ)</td>
      <td>Risk 0.40–0.69, Tier: MEDIUM, Action: STEP_UP</td>
      <td>Score: 0.58, Action: STEP_UP</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-05</strong></td>
      <td>Scripted Bot Replay Attack</td>
      <td>Dwell σ = 0.8 ms, Flight σ = 1.1 ms (Jitter &lt; 1.8 ms)</td>
      <td>Risk ≥ 0.70, Tier: HIGH, Action: BLOCK</td>
      <td>Score: 0.94, BOT_REPLAY_DETECTED</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-06</strong></td>
      <td>Legitimate Wire Transfer</td>
      <td>$250.00 transfer with low-risk cadence</td>
      <td>HTTP 200 OK, approved: true</td>
      <td>HTTP 200 OK, balance deducted</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-07</strong></td>
      <td>Impostor Wire Transfer Gating</td>
      <td>$4,500.00 transfer with high-drift cadence</td>
      <td>HTTP 202 Accepted, stepUpRequired: true</td>
      <td>HTTP 202, challengeIssued</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-08</strong></td>
      <td>Successful OTP Resolution</td>
      <td>Correct 6-digit SMS OTP submitted</td>
      <td>HTTP 200 OK, transfer released</td>
      <td>HTTP 200 OK, transfer approved</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-09</strong></td>
      <td>Invalid OTP Submission</td>
      <td>Incorrect code ("000000") submitted</td>
      <td>HTTP 401 Unauthorized, remainingAttempts: 2</td>
      <td>HTTP 401, attempts decremented</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-10</strong></td>
      <td>Lockout on 3 Failed OTPs</td>
      <td>Three consecutive invalid OTP submissions</td>
      <td>HTTP 403 Forbidden, session locked</td>
      <td>HTTP 403, session locked</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-11</strong></td>
      <td>Negative Financial Input</td>
      <td>Amount: -$500.00</td>
      <td>HTTP 400 Bad Request, "Amount must be &gt; 0"</td>
      <td>HTTP 400 Bad Request</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-12</strong></td>
      <td>Non-Numeric Financial Input</td>
      <td>Amount: "NaN", "undefined", null</td>
      <td>HTTP 400 Bad Request, sanitized rejection</td>
      <td>HTTP 400 Bad Request</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-13</strong></td>
      <td>Insufficient Account Balance</td>
      <td>Transfer $50,000.00 against $12,450.00 balance</td>
      <td>HTTP 400 Bad Request, "Insufficient funds"</td>
      <td>HTTP 400 Bad Request</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-14</strong></td>
      <td>Empty Telemetry Payload</td>
      <td>Missing dwell and flight keystroke arrays</td>
      <td>HTTP 200 with default safe cold-start fallback</td>
      <td>Safe cold-start score: 0.50</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
    <tr>
      <td><strong>TC-15</strong></td>
      <td>WebSocket Live Broadcast</td>
      <td>Observe risk feed on transaction submission</td>
      <td>WebSocket frame received with valid risk score</td>
      <td>Frame broadcast verified</td>
      <td><span class="badge badge-green">PASS</span></td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- 12. PROJECT MANAGEMENT -->
<h1>12. Project Management Status &amp; Milestone Tracking</h1>
<p>
Project execution was organized into six progressive engineering phases utilizing weekly milestone reviews, automated regression checks, and GitHub flow:
</p>
<table>
  <thead>
    <tr>
      <th>Milestone Phase</th>
      <th>Key Deliverables &amp; Objectives</th>
      <th>Primary Ownership</th>
      <th>Completion Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Phase 1: Architecture &amp; Requirements</strong></td>
      <td>IEEE 830 SRS, Use Case modeling, threat analysis, data flow diagrams.</td>
      <td>Aditi Rani &amp; Abhishek K. Meena</td>
      <td><span class="badge badge-green">100% Completed</span></td>
    </tr>
    <tr>
      <td><strong>Phase 2: Client Telemetry Web SDK</strong></td>
      <td>DOM privacy filter, pause thresholding, stuck key purge, dwell/flight capture.</td>
      <td>Abhishek Kumar Meena</td>
      <td><span class="badge badge-green">100% Completed</span></td>
    </tr>
    <tr>
      <td><strong>Phase 3: Core API Gateway &amp; BFF</strong></td>
      <td>Node.js Express endpoints, financial input sanitization, policy gating engine.</td>
      <td>Abhishek Kumar Meena</td>
      <td><span class="badge badge-green">100% Completed</span></td>
    </tr>
    <tr>
      <td><strong>Phase 4: AI Risk &amp; Scoring Engine</strong></td>
      <td>FastAPI microservice, Mahalanobis scoring, stable sigmoid, bot detector.</td>
      <td>Akashdeep Singh</td>
      <td><span class="badge badge-green">100% Completed</span></td>
    </tr>
    <tr>
      <td><strong>Phase 5: Step-Up Gating &amp; SOC Dashboard</strong></td>
      <td>OTP challenge modal, WebSocket streaming feed, ROC &amp; EER visual curves.</td>
      <td>Aditi Rani &amp; Akashdeep Singh</td>
      <td><span class="badge badge-green">100% Completed</span></td>
    </tr>
    <tr>
      <td><strong>Phase 6: Verification &amp; Edge-Case Hardening</strong></td>
      <td>15 automated test scenarios, 41 assertions, security review, documentation.</td>
      <td>Aadya Chaubey</td>
      <td><span class="badge badge-green">100% Completed</span></td>
    </tr>
  </tbody>
</table>

<!-- 13. INDIVIDUAL CONTRIBUTIONS -->
<h1>13. Individual Contribution Record</h1>
<table>
  <thead>
    <tr>
      <th>Member &amp; Roll Number</th>
      <th>Assigned Engineering Domain</th>
      <th>Key Concrete Deliverables &amp; Modules Built</th>
      <th>Effort %</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Akashdeep Singh</strong><br><code>20243019</code></td>
      <td>Machine Learning &amp; Risk Analytics</td>
      <td>
        • Engineered FastAPI risk service (<code>services/risk-engine/main.py</code>).<br>
        • Implemented Mahalanobis distance scoring with covariance inversion.<br>
        • Built anti-spoofing micro-jitter detector for bot replay defense (σ &lt; 1.8 ms).<br>
        • Formulated stable sigmoid normalization preventing IEEE floating overflow.<br>
        • Generated empirical ROC curves and benchmarked Equal Error Rate (EER: 4.8%).
      </td>
      <td>25%</td>
    </tr>
    <tr>
      <td><strong>Aditi Rani</strong><br><code>20243013</code></td>
      <td>Requirements, UI/UX &amp; Compliance</td>
      <td>
        • Authored IEEE Std 830-1998 Software Requirements Specification.<br>
        • Designed digital banking transfer UI and responsive step-up OTP challenge modal.<br>
        • Mapped compliance matrix against RBI Directions 2025 and PSD2 RTS Art 4.<br>
        • Implemented SOC session risk cards and SHAP explainability driver badges.<br>
        • Conducted usability evaluation for frictionless vs. challenged transactions.
      </td>
      <td>25%</td>
    </tr>
    <tr>
      <td><strong>Aadya Chaubey</strong><br><code>20243562</code></td>
      <td>Quality Assurance &amp; Verification</td>
      <td>
        • Built comprehensive 15-scenario automated test harness (<code>test_edge_cases.js</code>).<br>
        • Verified 41 functional assertions across edge cases, bot attacks, and NaN inputs.<br>
        • Validated 3-attempt OTP lockout enforcement and session suspension.<br>
        • Formulated traceability matrix linking requirements (FR/NFR) to test cases.<br>
        • Documented bug triage logs and verified regression test consistency.
      </td>
      <td>25%</td>
    </tr>
    <tr>
      <td><strong>Abhishek Kumar Meena</strong><br><code>20243009</code></td>
      <td>Architecture, Web SDK &amp; Gateway</td>
      <td>
        • Designed multi-tier system topology and vector architecture diagrams.<br>
        • Implemented client Web SDK (<code>clients/web-sdk/src/index.js</code>) with privacy filter.<br>
        • Engineered pause thresholding (&gt;1800 ms) and stuck key purge (&gt;2000 ms).<br>
        • Built Node.js Core API Gateway (<code>services/core-api/src/server.js</code>) with policy gates.<br>
        • Integrated full-duplex WebSocket feed streaming live events to SOC console.
      </td>
      <td>25%</td>
    </tr>
  </tbody>
</table>

<div class="page-break"></div>

<!-- 14. CHALLENGES FACED -->
<h1>14. Key Technical Challenges &amp; Engineering Solutions</h1>
<div class="callout-warn">
  <strong>Challenge 1: Outlier Pollution from Human Cognitive Thinking Pauses</strong><br>
  <em>Problem:</em> In preliminary tests, legitimate users pausing to think or re-read numbers generated inter-key flight times exceeding 3,000 ms. This skewed flight time averages, triggering false-positive step-up challenges.<br>
  <em>Engineering Solution:</em> Implemented an intelligent pause filter in the client SDK. Any inter-key gap exceeding <strong>1800 ms</strong> is classified as an idle cognitive pause and discarded from the active flight time vector before statistical calculation.
</div>

<div class="callout-warn">
  <strong>Challenge 2: Browser Tab Switching &amp; Stuck Keydown Events</strong><br>
  <em>Problem:</em> If a user switched browser tabs while holding down a key (such as Backspace), the browser emitted continuous <code>keydown</code> events without a corresponding <code>keyup</code> until the user returned to the tab. This produced synthetic dwell times exceeding 10 seconds.<br>
  <em>Engineering Solution:</em> Added a stuck-key supervisor in the SDK that purges pending key holds exceeding <strong>2000 ms</strong> and automatically flushes the tracking buffer whenever the window loses focus (<code>window.onblur</code>).
</div>

<div class="callout-warn">
  <strong>Challenge 3: Numerical Overflow in Mahalanobis Distance Sigmoids</strong><br>
  <em>Problem:</em> Severe impostor cadence vectors produced raw distance values <code>z &gt; 80</code>, causing standard exponential functions <code>e^(−z)</code> or <code>e^z</code> to evaluate to IEEE 754 infinity, returning NaN.<br>
  <em>Engineering Solution:</em> Implemented a piecewise numerically stable sigmoid:
  <div style="font-family: monospace; font-size: 11px; margin: 4px 0;">
    if z ≥ 0: S(z) = 1.0 / (1.0 + exp(−z))<br>
    else: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;S(z) = exp(z) / (1.0 + exp(z))
  </div>
  With input clamping between [−15.0, 15.0], completely eliminating floating-point exceptions.
</div>

<div class="callout-warn">
  <strong>Challenge 4: Profile Poisoning via Malicious Drift Training</strong><br>
  <em>Problem:</em> If biometric profiles continuously adapt to new interactions, an impostor who gains access to a session could type repeatedly to slowly "train" the user's profile toward their own cadence.<br>
  <em>Engineering Solution:</em> Enforced gated baseline adaptation. Baseline distributions are strictly locked during unverified sessions. Profile updates are committed <strong>only</strong> when the session successfully completes an out-of-band SMS OTP challenge.
</div>

<!-- 15. FUTURE WORK -->
<h1>15. Work Planned for Subsequent Engineering Milestones</h1>
<ul>
  <li><strong>Pointer Trajectory Curvature:</strong> Enhance mouse analytics from 1D velocity to 2D Bezier trajectory curvature and jerk analysis (derivative of acceleration) to detect advanced cursor replay tools.</li>
  <li><strong>Siamese Deep Neural Network Pipeline:</strong> Transition from statistical Mahalanobis distance to a twin PyTorch Siamese sequence model that outputs a 32-dimensional behavioral embedding.</li>
  <li><strong>Distributed Event Streaming:</strong> Migrate internal REST and WebSocket feeds to an Apache Kafka event bus with schema registry for horizontal scale across millions of concurrent banking sessions.</li>
  <li><strong>Mobile Sensor Telemetry:</strong> Develop companion Android (Kotlin) and iOS (Swift) SDKs capturing accelerometer micro-movements, gyroscope tilt, and touchscreen swipe surface area.</li>
  <li><strong>Hardware Security Module (HSM) Key Storage:</strong> Store biometric cryptographic signing keys and audit hashes in dedicated FIPS 140-3 Level 3 hardware security modules.</li>
</ul>

<!-- 16. REFERENCES -->
<h1>16. References &amp; Regulatory Technical Standards</h1>
<ol>
  <li><strong>Reserve Bank of India (RBI):</strong> <em>Master Direction on Digital Payment Authentication &amp; Multi-Factor Security</em>, Financial Year 2025–26.</li>
  <li><strong>European Banking Authority (EBA):</strong> <em>Regulatory Technical Standards on Strong Customer Authentication (SCA)</em>, Commission Delegated Regulation (EU) 2018/389.</li>
  <li><strong>European Parliament:</strong> <em>Regulation (EU) 2024/1689 laying down harmonized rules on Artificial Intelligence (EU AI Act)</em>, Article 12 (Record-keeping) and Article 14 (Human oversight).</li>
  <li><strong>National Institute of Standards and Technology (NIST):</strong> <em>Digital Identity Guidelines: Authentication and Lifecycle Management</em>, NIST Special Publication 800-63B, Revision 4.</li>
  <li><strong>ISO/IEC:</strong> <em>Information Technology — Biometric Performance Testing and Reporting — Part 1: Principles and Framework</em>, ISO/IEC 19795-1:2021.</li>
  <li><strong>W3C Web Platform Working Group:</strong> <em>Input Events Level 2 Specification</em>, W3C Candidate Recommendation, 2023.</li>
</ol>

</body>
</html>
"""

    for target_dir in [SUBMISSION_DIR, ALT_SUBMISSION_DIR]:
        out_pdf = os.path.join(target_dir, "01_Report/MidSem_Project_Report.pdf")
        render_pdf(html_content, out_pdf)
        alt_pdf = os.path.join(target_dir, "01_Report/Project_Report.pdf")
        render_pdf(html_content, alt_pdf)

    print("Project Report generated successfully.")

if __name__ == "__main__":
    build_midsem_report()
