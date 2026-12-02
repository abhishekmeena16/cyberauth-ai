"""
CyberAuth AI - Vector Diagram Generator
Produces professional, high-resolution SVG diagrams for:
1. System Architecture
2. Sequence Diagram (Behavioral Gating Flow)
3. Database Entity Relationship Diagram
"""

import os
from base_gen import SUBMISSION_DIR, ALT_SUBMISSION_DIR

def get_system_architecture_svg():
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 620" width="100%" height="100%" style="background:#f8fafc; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <defs>
    <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%" filterUnits="userSpaceOnUse">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0f172a" flood-opacity="0.08"/>
    </filter>
    <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0284c7" />
    </marker>
    <marker id="arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#16a34a" />
    </marker>
    <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#d97706" />
    </marker>
    <marker id="arrow-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#64748b" />
    </marker>
  </defs>

  <!-- Title & Header Bar -->
  <rect x="0" y="0" width="1000" height="52" fill="#0f172a" />
  <text x="24" y="32" font-size="16" font-weight="700" fill="#ffffff" letter-spacing="0.5">CyberAuth AI — System Architecture &amp; Data Pipeline</text>
  <rect x="760" y="16" width="216" height="22" rx="11" fill="#0284c7" />
  <text x="868" y="31" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="0.3">CONTINUOUS PASSIVE AUTH</text>

  <!-- 1. CLIENT TIER -->
  <g transform="translate(30, 75)">
    <rect x="0" y="0" width="280" height="380" rx="8" fill="#ffffff" stroke="#bae6fd" stroke-width="1.5" filter="url(#shadow)" />
    <path d="M 0 8 Q 0 0 8 0 L 272 0 Q 280 0 280 8 L 280 40 L 0 40 Z" fill="#e0f2fe" />
    <text x="16" y="25" font-size="13" font-weight="700" fill="#0369a1">CLIENT TIER: Digital Banking</text>
    <text x="16" y="60" font-size="11" font-weight="700" fill="#0f172a">Passive Web SDK (JavaScript ES2022)</text>
    
    <rect x="14" y="75" width="252" height="56" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="93" font-size="10" font-weight="700" fill="#334155">DOM Privacy Filter</text>
    <text x="24" y="112" font-size="9.5" fill="#64748b">Zero capture on password, PIN, CVV, OTP</text>
    <text x="24" y="123" font-size="9" fill="#0284c7">Keystrokes anonymized &amp; hashed</text>

    <rect x="14" y="142" width="252" height="56" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="160" font-size="10" font-weight="700" fill="#334155">Cadence &amp; Dynamics Harvester</text>
    <text x="24" y="177" font-size="9.5" fill="#64748b">Dwell time (t_up - t_down)</text>
    <text x="24" y="190" font-size="9.5" fill="#64748b">Flight time (t_down_next - t_up_prev)</text>

    <rect x="14" y="210" width="252" height="52" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="228" font-size="10" font-weight="700" fill="#334155">Anomaly &amp; Idle Purge Filter</text>
    <text x="24" y="246" font-size="9.5" fill="#64748b">Discards idle thinking gaps &gt; 1800 ms</text>
    <text x="24" y="256" font-size="9" fill="#b91c1c">Purges stuck keys &gt; 2000 ms</text>

    <rect x="14" y="274" width="252" height="50" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="292" font-size="10" font-weight="700" fill="#334155">Pointer &amp; Trajectory Tracker</text>
    <text x="24" y="310" font-size="9.5" fill="#64748b">Velocities, straight-line ratios, micro-jitter</text>

    <rect x="14" y="334" width="252" height="32" rx="4" fill="#0284c7" />
    <text x="140" y="354" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">Telemetry Batch Buffer (2.5s / Submit)</text>
  </g>

  <!-- 2. GATEWAY TIER -->
  <g transform="translate(360, 75)">
    <rect x="0" y="0" width="280" height="380" rx="8" fill="#ffffff" stroke="#c7d2fe" stroke-width="1.5" filter="url(#shadow)" />
    <path d="M 0 8 Q 0 0 8 0 L 272 0 Q 280 0 280 8 L 280 40 L 0 40 Z" fill="#e0e7ff" />
    <text x="16" y="25" font-size="13" font-weight="700" fill="#4338ca">GATEWAY: Core API (:4000)</text>
    <text x="16" y="60" font-size="11" font-weight="700" fill="#0f172a">Node.js Express Banking BFF</text>

    <rect x="14" y="75" width="252" height="52" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="93" font-size="10" font-weight="700" fill="#334155">Financial Ingestion &amp; Sanitizer</text>
    <text x="24" y="111" font-size="9.5" fill="#64748b">Prevents NaN, negative, zero values</text>
    <text x="24" y="121" font-size="9" fill="#16a34a">Validates balance sufficiency ($0.01 - $100k)</text>

    <rect x="14" y="138" width="252" height="54" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="156" font-size="10" font-weight="700" fill="#334155">Policy Decision Engine</text>
    <text x="24" y="174" font-size="9.5" fill="#166534">Low (&lt; 0.40): ALLOW transaction</text>
    <text x="24" y="185" font-size="9.5" fill="#92400e">Med (0.40–0.69): STEP_UP (SMS/OOB OTP)</text>

    <rect x="14" y="203" width="252" height="50" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="221" font-size="10" font-weight="700" fill="#334155">Step-Up Challenge Orchestrator</text>
    <text x="24" y="239" font-size="9.5" fill="#64748b">Enforces 3-attempt OTP lockout window</text>
    <text x="24" y="249" font-size="9" fill="#b91c1c">Locks session on excessive failures</text>

    <rect x="14" y="264" width="252" height="50" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="282" font-size="10" font-weight="700" fill="#334155">WebSocket Feed Broadcaster</text>
    <text x="24" y="300" font-size="9.5" fill="#64748b">Streams live session events to SOC</text>
    <text x="24" y="310" font-size="9" fill="#4338ca">Endpoint: ws://localhost:4000/ws</text>

    <rect x="14" y="326" width="252" height="40" rx="4" fill="#312e81" />
    <text x="140" y="344" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">Gated Profile Adaptation</text>
    <text x="140" y="358" font-size="9" fill="#c7d2fe" text-anchor="middle">Retrains profile ONLY after verified OTP</text>
  </g>

  <!-- 3. AI RISK ENGINE -->
  <g transform="translate(690, 75)">
    <rect x="0" y="0" width="280" height="380" rx="8" fill="#ffffff" stroke="#a7f3d0" stroke-width="1.5" filter="url(#shadow)" />
    <path d="M 0 8 Q 0 0 8 0 L 272 0 Q 280 0 280 8 L 280 40 L 0 40 Z" fill="#d1fae5" />
    <text x="16" y="25" font-size="13" font-weight="700" fill="#065f46">AI RISK ENGINE: FastAPI (:8000)</text>
    <text x="16" y="60" font-size="11" font-weight="700" fill="#0f172a">Python ML Behavioral Scorer</text>

    <rect x="14" y="75" width="252" height="52" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="93" font-size="10" font-weight="700" fill="#334155">Enrolled Cadence Profile Store</text>
    <text x="24" y="111" font-size="9.5" fill="#64748b">Dwell &amp; flight mean (μ), variance (σ²)</text>
    <text x="24" y="121" font-size="9" fill="#059669">Digraph &amp; trigraph transition matrices</text>

    <rect x="14" y="138" width="252" height="54" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="156" font-size="10" font-weight="700" fill="#334155">Mahalanobis Distance Scoring</text>
    <text x="24" y="174" font-size="9.5" fill="#64748b">Calculates multidimensional deviation</text>
    <text x="24" y="185" font-size="9.5" fill="#64748b">D = sqrt((x - μ)ᵀ Σ⁻¹ (x - μ))</text>

    <rect x="14" y="203" width="252" height="52" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="221" font-size="10" font-weight="700" fill="#334155">Anti-Spoofing Bot Detector</text>
    <text x="24" y="239" font-size="9.5" fill="#991b1b">Detects micro-jitter variance σ &lt; 1.8 ms</text>
    <text x="24" y="249" font-size="9" fill="#b91c1c">Flags synthetic macros &amp; scripted replays</text>

    <rect x="14" y="266" width="252" height="50" rx="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
    <text x="24" y="284" font-size="10" font-weight="700" fill="#334155">Multi-Modal Risk Fusion</text>
    <text x="24" y="302" font-size="9.5" fill="#64748b">Fused = 0.55*Keystroke + 0.35*Mouse + 0.10*Ctx</text>
    <text x="24" y="311" font-size="9" fill="#047857">Stable Sigmoid Normalization [0.0, 1.0]</text>

    <rect x="14" y="328" width="252" height="38" rx="4" fill="#065f46" />
    <text x="140" y="346" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">Explainability &amp; SHAP Drivers</text>
    <text x="140" y="358" font-size="9" fill="#a7f3d0" text-anchor="middle">Reason codes: HIGH_FLIGHT_TIME_DRIFT, etc.</text>
  </g>

  <!-- 4. BOTTOM TIER: PERSISTENCE & SOC CONSOLE -->
  <g transform="translate(30, 480)">
    <rect x="0" y="0" width="440" height="115" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" filter="url(#shadow)" />
    <path d="M 0 8 Q 0 0 8 0 L 432 0 Q 440 0 440 8 L 440 32 L 0 32 Z" fill="#f1f5f9" />
    <text x="16" y="22" font-size="12" font-weight="700" fill="#334155">PERSISTENCE LAYER (Relational &amp; Audit Datastore)</text>
    
    <text x="20" y="56" font-size="10.5" font-weight="700" fill="#0f172a">• Users &amp; Sessions:</text>
    <text x="140" y="56" font-size="10" fill="#475569">Account balances, baseline biometric vectors, lockout state</text>
    
    <text x="20" y="78" font-size="10.5" font-weight="700" fill="#0f172a">• Transfers Ledger:</text>
    <text x="140" y="78" font-size="10" fill="#475569">Beneficiary, amount, risk score, OTP resolution status</text>
    
    <text x="20" y="100" font-size="10.5" font-weight="700" fill="#0f172a">• Immutable Audit Logs:</text>
    <text x="140" y="100" font-size="10" fill="#475569">Append-only audit trail meeting regulatory requirements</text>
  </g>

  <g transform="translate(530, 480)">
    <rect x="0" y="0" width="440" height="115" rx="8" fill="#ffffff" stroke="#fde68a" stroke-width="1.5" filter="url(#shadow)" />
    <path d="M 0 8 Q 0 0 8 0 L 432 0 Q 440 0 440 8 L 440 32 L 0 32 Z" fill="#fef3c7" />
    <text x="16" y="22" font-size="12" font-weight="700" fill="#92400e">SOC SECURITY CONSOLE (React + Vite + Recharts :5173)</text>
    
    <text x="20" y="56" font-size="10.5" font-weight="700" fill="#0f172a">• Live Active Session Matrix:</text>
    <text x="180" y="56" font-size="10" fill="#475569">Real-time risk scores, tiers, and policy actions</text>
    
    <text x="20" y="78" font-size="10.5" font-weight="700" fill="#0f172a">• ROC &amp; EER Curves:</text>
    <text x="180" y="78" font-size="10" fill="#475569">Empirical FAR vs FRR curves (4.8% EER, 0.942 AUC)</text>
    
    <text x="20" y="100" font-size="10.5" font-weight="700" fill="#0f172a">• Anomaly Inspector:</text>
    <text x="180" y="100" font-size="10" fill="#475569">Feature breakdown: flight drift, dwell skew, bot jitter</text>
  </g>

  <!-- Connectors -->
  <path d="M 310 230 L 352 230" fill="none" stroke="#0284c7" stroke-width="2" marker-end="url(#arrow)" />
  <rect x="314" y="206" width="34" height="16" rx="3" fill="#e0f2fe" />
  <text x="331" y="218" font-size="8.5" font-weight="700" fill="#0369a1" text-anchor="middle">HTTP</text>

  <path d="M 640 230 L 682 230" fill="none" stroke="#0284c7" stroke-width="2" marker-end="url(#arrow)" />
  <rect x="644" y="206" width="34" height="16" rx="3" fill="#e0f2fe" />
  <text x="661" y="218" font-size="8.5" font-weight="700" fill="#0369a1" text-anchor="middle">REST</text>

  <path d="M 690 280 L 648 280" fill="none" stroke="#16a34a" stroke-width="2" marker-end="url(#arrow-green)" />
  <rect x="645" y="286" width="42" height="16" rx="3" fill="#dcfce7" />
  <text x="666" y="298" font-size="8" font-weight="700" fill="#166534" text-anchor="middle">SCORE</text>

  <path d="M 450 455 L 450 472" fill="none" stroke="#64748b" stroke-width="2" marker-end="url(#arrow-slate)" />

  <path d="M 610 455 L 610 472" fill="none" stroke="#d97706" stroke-width="2" marker-end="url(#arrow-amber)" />
  <rect x="618" y="456" width="46" height="16" rx="3" fill="#fef3c7" />
  <text x="641" y="468" font-size="8.5" font-weight="700" fill="#b45309" text-anchor="middle">WS FEED</text>

</svg>"""

def get_sequence_diagram_svg():
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 720" width="100%" height="100%" style="background:#f8fafc; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <defs>
    <filter id="box-shadow" x="-5%" y="-5%" width="110%" height="110%" filterUnits="userSpaceOnUse">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.1"/>
    </filter>
    <marker id="seq-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0284c7" />
    </marker>
    <marker id="seq-arrow-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#16a34a" />
    </marker>
    <marker id="seq-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#dc2626" />
    </marker>
    <marker id="seq-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#d97706" />
    </marker>
  </defs>

  <rect x="0" y="0" width="960" height="50" fill="#0f172a" />
  <text x="24" y="31" font-size="15" font-weight="700" fill="#ffffff">Sequence Diagram: Continuous Behavioral Verification &amp; Step-Up Flow</text>
  <rect x="740" y="15" width="200" height="22" rx="11" fill="#0284c7" />
  <text x="840" y="30" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">TRANSACTION POLICY GATING</text>

  <!-- Lifelines -->
  <g transform="translate(70, 70)">
    <rect x="-55" y="0" width="110" height="34" rx="5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" filter="url(#box-shadow)"/>
    <text x="0" y="21" font-size="11" font-weight="700" fill="#0f172a" text-anchor="middle">User / Browser</text>
    <line x1="0" y1="34" x2="0" y2="610" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
  </g>

  <g transform="translate(260, 70)">
    <rect x="-55" y="0" width="110" height="34" rx="5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5" filter="url(#box-shadow)"/>
    <text x="0" y="21" font-size="11" font-weight="700" fill="#0369a1" text-anchor="middle">Client Web SDK</text>
    <line x1="0" y1="34" x2="0" y2="610" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
  </g>

  <g transform="translate(470, 70)">
    <rect x="-65" y="0" width="130" height="34" rx="5" fill="#ede9fe" stroke="#a78bfa" stroke-width="1.5" filter="url(#box-shadow)"/>
    <text x="0" y="21" font-size="11" font-weight="700" fill="#5b21b6" text-anchor="middle">Core API Gateway</text>
    <line x1="0" y1="34" x2="0" y2="610" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
  </g>

  <g transform="translate(680, 70)">
    <rect x="-65" y="0" width="130" height="34" rx="5" fill="#d1fae5" stroke="#34d399" stroke-width="1.5" filter="url(#box-shadow)"/>
    <text x="0" y="21" font-size="11" font-weight="700" fill="#065f46" text-anchor="middle">FastAPI ML Engine</text>
    <line x1="0" y1="34" x2="0" y2="610" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
  </g>

  <g transform="translate(870, 70)">
    <rect x="-55" y="0" width="110" height="34" rx="5" fill="#fef3c7" stroke="#fbbf24" stroke-width="1.5" filter="url(#box-shadow)"/>
    <text x="0" y="21" font-size="11" font-weight="700" fill="#92400e" text-anchor="middle">SOC Dashboard</text>
    <line x1="0" y1="34" x2="0" y2="610" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 4"/>
  </g>

  <!-- Steps -->
  <line x1="70" y1="130" x2="252" y2="130" stroke="#0284c7" stroke-width="1.5" marker-end="url(#seq-arrow)"/>
  <text x="160" y="123" font-size="9.5" font-weight="600" fill="#0f172a" text-anchor="middle">1. Types transfer memo &amp; navigates form</text>

  <rect x="250" y="145" width="20" height="35" rx="3" fill="#bae6fd" stroke="#0284c7" stroke-width="1"/>
  <path d="M 270 152 Q 295 152 295 162 Q 295 172 272 172" fill="none" stroke="#0284c7" stroke-width="1.5" marker-end="url(#seq-arrow)"/>
  <text x="302" y="166" font-size="9" fill="#0369a1">2. Discard pauses &gt; 1800ms; compute dwell/flight</text>

  <line x1="70" y1="200" x2="252" y2="200" stroke="#0284c7" stroke-width="1.5" marker-end="url(#seq-arrow)"/>
  <text x="160" y="193" font-size="9.5" font-weight="600" fill="#0f172a" text-anchor="middle">3. Clicks "Authorize Wire Transfer"</text>

  <line x1="260" y1="220" x2="462" y2="220" stroke="#0284c7" stroke-width="1.5" marker-end="url(#seq-arrow)"/>
  <text x="360" y="213" font-size="9.5" font-weight="600" fill="#0f172a" text-anchor="middle">4. POST /api/v1/transfer (Amount + Telemetry)</text>

  <line x1="470" y1="245" x2="672" y2="245" stroke="#0284c7" stroke-width="1.5" marker-end="url(#seq-arrow)"/>
  <text x="570" y="238" font-size="9.5" font-weight="600" fill="#0f172a" text-anchor="middle">5. POST /api/v1/score (Features vs Baseline)</text>

  <rect x="670" y="258" width="20" height="40" rx="3" fill="#a7f3d0" stroke="#059669" stroke-width="1"/>
  <path d="M 690 265 Q 720 265 720 278 Q 720 290 692 290" fill="none" stroke="#059669" stroke-width="1.5" marker-end="url(#seq-arrow-green)"/>
  <text x="726" y="282" font-size="9" fill="#065f46">6. Mahalanobis distance &amp; bot jitter check</text>

  <line x1="680" y1="315" x2="478" y2="315" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="4 2" marker-end="url(#seq-arrow-green)"/>
  <text x="575" y="308" font-size="9.5" font-weight="600" fill="#166534" text-anchor="middle">7. Return { riskScore, tier, action, reasonCodes }</text>

  <line x1="470" y1="340" x2="862" y2="340" stroke="#d97706" stroke-width="1.5" marker-end="url(#seq-arrow-amber)"/>
  <text x="670" y="333" font-size="9.5" font-weight="600" fill="#b45309" text-anchor="middle">8. WebSocket Broadcast (Session Risk Update)</text>

  <!-- Decision Frame -->
  <rect x="30" y="365" width="900" height="315" rx="6" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>
  <rect x="30" y="365" width="130" height="24" rx="4" fill="#64748b"/>
  <text x="40" y="381" font-size="10" font-weight="700" fill="#ffffff">POLICY EVALUATION</text>

  <!-- Branch A -->
  <rect x="42" y="396" width="876" height="60" rx="4" fill="#f0fdf4" stroke="#86efac" stroke-width="1"/>
  <text x="54" y="412" font-size="10" font-weight="700" fill="#166534">Branch A: Low Risk (Score &lt; 0.40) — Legitimate User Cadence Verified</text>
  <line x1="470" y1="432" x2="78" y2="432" stroke="#16a34a" stroke-width="1.5" marker-end="url(#seq-arrow-green)"/>
  <text x="270" y="426" font-size="9" font-weight="600" fill="#166534" text-anchor="middle">200 OK: Transfer Approved (Frictionless Execution)</text>

  <!-- Branch B -->
  <rect x="42" y="464" width="876" height="135" rx="4" fill="#fffbeb" stroke="#fde68a" stroke-width="1"/>
  <text x="54" y="480" font-size="10" font-weight="700" fill="#92400e">Branch B: Medium Risk (0.40 ≤ Score &lt; 0.70) — Behavioral Anomaly Detected</text>
  
  <line x1="470" y1="496" x2="78" y2="496" stroke="#d97706" stroke-width="1.5" marker-end="url(#seq-arrow-amber)"/>
  <text x="270" y="490" font-size="9" font-weight="600" fill="#92400e" text-anchor="middle">202 Accepted: Action STEP_UP — Render Out-of-Band OTP Modal</text>

  <line x1="70" y1="524" x2="462" y2="524" stroke="#0284c7" stroke-width="1.5" marker-end="url(#seq-arrow)"/>
  <text x="260" y="518" font-size="9" font-weight="600" fill="#0f172a" text-anchor="middle">Submits 6-digit SMS OTP</text>

  <line x1="470" y1="552" x2="78" y2="552" stroke="#16a34a" stroke-width="1.5" marker-end="url(#seq-arrow-green)"/>
  <text x="270" y="546" font-size="9" font-weight="600" fill="#166534" text-anchor="middle">OTP Valid: Transaction Released &amp; Completed</text>

  <line x1="470" y1="580" x2="672" y2="580" stroke="#059669" stroke-width="1.5" marker-end="url(#seq-arrow-green)"/>
  <text x="570" y="574" font-size="9" font-weight="600" fill="#065f46" text-anchor="middle">Gated Profile Adaptation: Retrain baseline with verified session data</text>

  <!-- Branch C -->
  <rect x="42" y="607" width="876" height="60" rx="4" fill="#fef2f2" stroke="#fca5a5" stroke-width="1"/>
  <text x="54" y="623" font-size="10" font-weight="700" fill="#991b1b">Branch C: High Risk (Score ≥ 0.70) or Bot Detected (σ &lt; 1.8ms)</text>
  <line x1="470" y1="645" x2="78" y2="645" stroke="#dc2626" stroke-width="1.5" marker-end="url(#seq-arrow-red)"/>
  <text x="270" y="639" font-size="9" font-weight="600" fill="#b91c1c" text-anchor="middle">403 Forbidden: Transaction Blocked &amp; Session Suspended</text>

</svg>"""

def get_database_schema_svg():
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 460" width="100%" height="100%" style="background:#f8fafc; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <defs>
    <filter id="er-shadow" x="-5%" y="-5%" width="110%" height="110%" filterUnits="userSpaceOnUse">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.08"/>
    </filter>
    <marker id="crow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 2 L 8 5 L 0 8 M 8 1 L 8 9" fill="none" stroke="#475569" stroke-width="1.5"/>
    </marker>
  </defs>

  <rect x="0" y="0" width="920" height="46" fill="#0f172a"/>
  <text x="24" y="28" font-size="14" font-weight="700" fill="#ffffff">Entity-Relationship Diagram — Relational &amp; Auditing Datastore</text>

  <!-- Table 1: USERS -->
  <g transform="translate(40, 70)">
    <rect x="0" y="0" width="220" height="230" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" filter="url(#er-shadow)"/>
    <path d="M 0 6 Q 0 0 6 0 L 214 0 Q 220 0 220 6 L 220 32 L 0 32 Z" fill="#0284c7"/>
    <text x="14" y="21" font-size="12" font-weight="700" fill="#ffffff">users</text>
    
    <text x="14" y="52" font-size="10.5" font-family="monospace" font-weight="700" fill="#b91c1c">PK id</text>
    <text x="95" y="52" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(36)</text>
    
    <text x="14" y="74" font-size="10" font-family="monospace" fill="#0f172a">   name</text>
    <text x="95" y="74" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(100)</text>

    <text x="14" y="96" font-size="10" font-family="monospace" fill="#0f172a">   email</text>
    <text x="95" y="96" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(150)</text>

    <text x="14" y="118" font-size="10" font-family="monospace" fill="#0f172a">   accountNo</text>
    <text x="95" y="118" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(20)</text>

    <text x="14" y="140" font-size="10" font-family="monospace" fill="#0f172a">   balance</text>
    <text x="95" y="140" font-size="10" font-family="monospace" fill="#64748b">DECIMAL(12,2)</text>

    <text x="14" y="162" font-size="10" font-family="monospace" fill="#0f172a">   cadenceProf</text>
    <text x="95" y="162" font-size="10" font-family="monospace" fill="#64748b">JSONB (μ, σ)</text>

    <text x="14" y="184" font-size="10" font-family="monospace" fill="#0f172a">   enrolled</text>
    <text x="95" y="184" font-size="10" font-family="monospace" fill="#64748b">BOOLEAN</text>

    <text x="14" y="206" font-size="10" font-family="monospace" fill="#0f172a">   createdAt</text>
    <text x="95" y="206" font-size="10" font-family="monospace" fill="#64748b">TIMESTAMPTZ</text>
  </g>

  <!-- Table 2: SESSIONS -->
  <g transform="translate(350, 70)">
    <rect x="0" y="0" width="230" height="230" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" filter="url(#er-shadow)"/>
    <path d="M 0 6 Q 0 0 6 0 L 224 0 Q 230 0 230 6 L 230 32 L 0 32 Z" fill="#4338ca"/>
    <text x="14" y="21" font-size="12" font-weight="700" fill="#ffffff">sessions</text>

    <text x="14" y="52" font-size="10.5" font-family="monospace" font-weight="700" fill="#b91c1c">PK sessionId</text>
    <text x="110" y="52" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(64)</text>

    <text x="14" y="74" font-size="10.5" font-family="monospace" font-weight="700" fill="#2563eb">FK userId</text>
    <text x="110" y="74" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(36)</text>

    <text x="14" y="96" font-size="10" font-family="monospace" fill="#0f172a">   riskScore</text>
    <text x="110" y="96" font-size="10" font-family="monospace" fill="#64748b">FLOAT (0.0-1.0)</text>

    <text x="14" y="118" font-size="10" font-family="monospace" fill="#0f172a">   tier</text>
    <text x="110" y="118" font-size="10" font-family="monospace" fill="#64748b">ENUM(L,M,H)</text>

    <text x="14" y="140" font-size="10" font-family="monospace" fill="#0f172a">   action</text>
    <text x="110" y="140" font-size="10" font-family="monospace" fill="#64748b">ENUM(ALLOW,etc)</text>

    <text x="14" y="162" font-size="10" font-family="monospace" fill="#0f172a">   stepUpTries</text>
    <text x="110" y="162" font-size="10" font-family="monospace" fill="#64748b">INT DEFAULT 0</text>

    <text x="14" y="184" font-size="10" font-family="monospace" fill="#0f172a">   ipAddress</text>
    <text x="110" y="184" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(45)</text>

    <text x="14" y="206" font-size="10" font-family="monospace" fill="#0f172a">   lastActive</text>
    <text x="110" y="206" font-size="10" font-family="monospace" fill="#64748b">TIMESTAMPTZ</text>
  </g>

  <!-- Table 3: TRANSFERS -->
  <g transform="translate(670, 70)">
    <rect x="0" y="0" width="210" height="230" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" filter="url(#er-shadow)"/>
    <path d="M 0 6 Q 0 0 6 0 L 204 0 Q 210 0 210 6 L 210 32 L 0 32 Z" fill="#059669"/>
    <text x="14" y="21" font-size="12" font-weight="700" fill="#ffffff">transfers</text>

    <text x="14" y="52" font-size="10.5" font-family="monospace" font-weight="700" fill="#b91c1c">PK id</text>
    <text x="95" y="52" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(36)</text>

    <text x="14" y="74" font-size="10.5" font-family="monospace" font-weight="700" fill="#2563eb">FK sessionId</text>
    <text x="95" y="74" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(64)</text>

    <text x="14" y="96" font-size="10.5" font-family="monospace" font-weight="700" fill="#2563eb">FK userId</text>
    <text x="95" y="96" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(36)</text>

    <text x="14" y="118" font-size="10" font-family="monospace" fill="#0f172a">   recipient</text>
    <text x="95" y="118" font-size="10" font-family="monospace" fill="#64748b">VARCHAR(100)</text>

    <text x="14" y="140" font-size="10" font-family="monospace" fill="#0f172a">   amount</text>
    <text x="95" y="140" font-size="10" font-family="monospace" fill="#64748b">DECIMAL(10,2)</text>

    <text x="14" y="162" font-size="10" font-family="monospace" fill="#0f172a">   riskScore</text>
    <text x="95" y="162" font-size="10" font-family="monospace" fill="#64748b">FLOAT</text>

    <text x="14" y="184" font-size="10" font-family="monospace" fill="#0f172a">   status</text>
    <text x="95" y="184" font-size="10" font-family="monospace" fill="#64748b">ENUM(APP,DEN)</text>

    <text x="14" y="206" font-size="10" font-family="monospace" fill="#0f172a">   executedAt</text>
    <text x="95" y="206" font-size="10" font-family="monospace" fill="#64748b">TIMESTAMPTZ</text>
  </g>

  <!-- Table 4: AUDIT LOGS -->
  <g transform="translate(200, 335)">
    <rect x="0" y="0" width="520" height="105" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" filter="url(#er-shadow)"/>
    <path d="M 0 6 Q 0 0 6 0 L 514 0 Q 520 0 520 6 L 520 28 L 0 28 Z" fill="#334155"/>
    <text x="14" y="19" font-size="11" font-weight="700" fill="#ffffff">audit_logs (Immutable Append-Only Audit Trail)</text>

    <text x="14" y="48" font-size="10" font-family="monospace" font-weight="700" fill="#b91c1c">PK logId (UUID)</text>
    <text x="14" y="68" font-size="10" font-family="monospace" fill="#2563eb">FK sessionId</text>
    <text x="14" y="88" font-size="10" font-family="monospace" fill="#2563eb">FK userId</text>

    <text x="180" y="48" font-size="10" font-family="monospace" fill="#0f172a">eventType: VARCHAR(50)</text>
    <text x="180" y="68" font-size="10" font-family="monospace" fill="#0f172a">riskScore: FLOAT</text>
    <text x="180" y="88" font-size="10" font-family="monospace" fill="#0f172a">action: VARCHAR(20)</text>

    <text x="350" y="48" font-size="10" font-family="monospace" fill="#0f172a">reasonCodes: TEXT[]</text>
    <text x="350" y="68" font-size="10" font-family="monospace" fill="#0f172a">tamperHash: SHA256</text>
    <text x="350" y="88" font-size="10" font-family="monospace" fill="#0f172a">recordedAt: TIMESTAMPTZ</text>
  </g>

  <!-- Connectors -->
  <line x1="260" y1="140" x2="348" y2="140" stroke="#475569" stroke-width="1.5" marker-end="url(#crow)"/>
  <text x="300" y="132" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">1 : N</text>

  <line x1="580" y1="140" x2="668" y2="140" stroke="#475569" stroke-width="1.5" marker-end="url(#crow)"/>
  <text x="620" y="132" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">1 : N</text>

  <path d="M 460 300 L 460 333" fill="none" stroke="#475569" stroke-width="1.5" marker-end="url(#crow)"/>
  <text x="475" y="322" font-size="9" font-weight="700" fill="#475569">1 : N</text>

</svg>"""

def generate_all_diagrams():
    for base in [SUBMISSION_DIR, ALT_SUBMISSION_DIR]:
        out_dir = os.path.join(base, "03_Design")
        os.makedirs(out_dir, exist_ok=True)
        
        with open(os.path.join(out_dir, "system_architecture.svg"), "w", encoding="utf-8") as f:
            f.write(get_system_architecture_svg())

        with open(os.path.join(out_dir, "sequence_diagram.svg"), "w", encoding="utf-8") as f:
            f.write(get_sequence_diagram_svg())

        with open(os.path.join(out_dir, "database_schema.svg"), "w", encoding="utf-8") as f:
            f.write(get_database_schema_svg())

    print("All vector SVG diagrams written successfully.")

if __name__ == "__main__":
    generate_all_diagrams()
