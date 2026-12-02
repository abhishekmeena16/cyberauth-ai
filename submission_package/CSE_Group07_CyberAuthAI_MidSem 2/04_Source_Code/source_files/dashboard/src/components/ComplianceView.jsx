import React from 'react';
import { ShieldCheck, BookOpen, Scale, Globe, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ComplianceView() {
  const regulations = [
    {
      title: "RBI Authentication Directions, 2025",
      jurisdiction: "Reserve Bank of India (India)",
      timeline: "Mandatory Compliance: April 1, 2026",
      status: "In Force / Mandatory 2026",
      badgeColor: "emerald",
      highlight: "Directly names 'Behavioral Biometrics' as an accepted inherence factor alongside fingerprint/face for two-factor authentication on digital payments.",
      cyberauthMapping: [
        "Provides dynamic risk-based continuous authentication for digital payments.",
        "Triggers step-up authentication (OTP/WebAuthn) strictly upon cadence deviation.",
        "Excludes credential fields to eliminate password leakage risks."
      ]
    },
    {
      title: "EU AI Act (Regulation 2024/1689)",
      jurisdiction: "European Union",
      timeline: "Annex III High-Risk Deadline: Dec 2, 2027 | Art. 50: Aug 2026",
      status: "Phased Enforcement",
      badgeColor: "cyan",
      highlight: "Biometric categorization and continuous risk AI classified under high-risk AI governance; requires human oversight and explainability.",
      cyberauthMapping: [
        "SHAP-style local explainability feature vectors provided for every flagged session.",
        "Immutable audit logging of risk score shifts and automated interventions.",
        "Model integrity verification with protection against slow poisoning (§6.4)."
      ]
    },
    {
      title: "GDPR (General Data Protection Regulation)",
      jurisdiction: "European Union / Global Impact",
      timeline: "Enforced since May 2018",
      status: "In Force",
      badgeColor: "blue",
      highlight: "Article 9 special category biometrics data handling for 1:1 identity verification.",
      cyberauthMapping: [
        "Data Minimization: On-device aggregation ships statistical distributions, not raw keylogging streams.",
        "Credential Masking: Passwords, PINs, and CVV fields are completely excluded from capture.",
        "Ephemeral In-Memory Profiling with AES-256 encrypted datastore."
      ]
    },
    {
      title: "PSD3 / Payment Services Regulation (PSR)",
      jurisdiction: "European Union",
      timeline: "Targeted application ~2028",
      status: "Political Agreement Reached",
      badgeColor: "purple",
      highlight: "Expanded transaction monitoring and mandatory fraud-liability regime for payment service providers.",
      cyberauthMapping: [
        "Continuous session validation without introducing unnecessary consumer friction.",
        "Zero-latency continuous risk score query API (<30ms).",
        "Adaptive step-up gating on wire transfers exceeding risk thresholds."
      ]
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-cyan-500/10 rounded-xl border border-cyan-500/20 text-cyan-400">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Regulatory Compliance & Standards Architecture</h2>
            <p className="text-xs text-slate-400">
              Architecture verified against current 2025/2026 banking and AI governance frameworks
            </p>
          </div>
        </div>
      </div>

      {/* Regulation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {regulations.map((reg, idx) => (
          <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">{reg.title}</h3>
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono mt-0.5">
                    <Globe className="w-3 h-3 text-cyan-400" />
                    <span>{reg.jurisdiction}</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full uppercase bg-emerald-950 text-emerald-400 border border-emerald-800 shrink-0">
                  {reg.status}
                </span>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 mb-4 text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-cyan-300">Regulatory Requirement: </span>
                {reg.highlight}
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  CyberAuth AI Architectural Controls:
                </h4>
                <ul className="space-y-1.5">
                  {reg.cyberauthMapping.map((item, i) => (
                    <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-800 text-[11px] font-mono text-slate-500">
              Timeline: {reg.timeline}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
