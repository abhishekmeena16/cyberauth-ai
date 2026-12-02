import React from 'react';
import { 
  ShieldCheck, 
  Lock, 
  ArrowRight, 
  CreditCard, 
  TrendingUp, 
  Award, 
  Coins, 
  Home, 
  Sparkles, 
  CheckCircle2, 
  Zap, 
  Smartphone,
  ChevronRight,
  ShieldAlert,
  Users
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import ThemeToggle from '../ThemeToggle.jsx';

export default function LandingPage({
  onLoginClick,
  onExploreDemo,
  theme = 'combo',
  setTheme
}) {
  const t = getThemeClasses(theme);
  const isLight = theme === 'light';

  return (
    <div className={`min-h-screen flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950 transition-colors duration-200 ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'
    }`}>
      {/* Top Public Header */}
      <header className={`border-b sticky top-0 z-40 transition-colors duration-200 backdrop-blur ${
        isLight ? 'border-slate-200 bg-white/95' : 'border-slate-800 bg-slate-900/90'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className={`font-extrabold text-lg tracking-tight flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <span>CyberAuth Bank</span>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 hidden sm:inline-block">
                  NextGen 2026
                </span>
              </div>
              <div className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Continuous Behavioral Biometrics & Digital Banking
              </div>
            </div>
          </div>

          {/* Navigation Links (Desktop) */}
          <nav className={`hidden md:flex items-center gap-6 text-xs font-semibold ${
            isLight ? 'text-slate-600' : 'text-slate-300'
          }`}>
            <a href="#cards" className="hover:text-cyan-500 transition">Cards</a>
            <a href="#loans" className="hover:text-cyan-500 transition">Loans & Mortgages</a>
            <a href="#wealth" className="hover:text-cyan-500 transition">Wealth & SIP</a>
            <a href="#security" className="hover:text-cyan-500 transition">Security AI</a>
          </nav>

          {/* Action CTAs: Theme Switcher & Login */}
          <div className="flex items-center gap-3">
            {setTheme && (
              <ThemeToggle theme={theme} setTheme={setTheme} />
            )}

            <button
              type="button"
              onClick={onLoginClick}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 shadow-lg shadow-cyan-500/20 transition flex items-center gap-2 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Internet Banking Login</span>
              <span className="sm:hidden">Login</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        {/* Glow ambient background elements */}
        <div className={`absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] rounded-full blur-3xl pointer-events-none ${
          isLight
            ? 'bg-gradient-to-tr from-cyan-400/15 via-blue-400/10 to-teal-400/10'
            : 'bg-gradient-to-tr from-cyan-600/20 via-blue-600/15 to-purple-600/10'
        }`} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Hero Pitch */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-medium ${
                isLight
                  ? 'bg-cyan-50 border border-cyan-200 text-cyan-800'
                  : 'bg-cyan-950/80 border border-cyan-800/80 text-cyan-300'
              }`}>
                <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
                <span>Zero Password Phishing • Autonomous Inherence Biometrics</span>
              </div>

              <h1 className={`text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}>
                Banking Designed for <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 via-teal-500 to-blue-600">Humans</span>, Protected by <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600">AI</span>.
              </h1>

              <p className={`text-sm sm:text-base leading-relaxed max-w-2xl mx-auto lg:mx-0 ${
                isLight ? 'text-slate-600' : 'text-slate-300'
              }`}>
                Experience full-service digital banking with instant credit & debit card controls, home mortgages, gold loans, compound wealth SIPs, and autonomous behavioral authentication that stops account takeovers without intrusive popups.
              </p>

              {/* Hero Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl text-sm font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-xl shadow-cyan-500/25 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Sign In with User ID & Password</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onExploreDemo}
                  className={`w-full sm:w-auto px-6 py-3.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer ${
                    isLight
                      ? 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-sm'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700'
                  }`}
                >
                  <span>Explore Demo Accounts</span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* Trust Badges */}
              <div className={`pt-6 border-t flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs font-mono ${
                isLight ? 'border-slate-200 text-slate-500' : 'border-slate-800/80 text-slate-400'
              }`}>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>RBI Directions 2025</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>EU AI Act Compliant</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>256-Bit Bank Encryption</span>
                </div>
              </div>
            </div>

            {/* Right Visual: Realistic 3D Card & Security Shield Graphic */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md">
                {/* Visual Glassmorphic Credit Card */}
                <div className="bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 border border-slate-700/80 rounded-3xl p-7 shadow-2xl relative text-white space-y-6 overflow-hidden transform hover:-rotate-1 transition-all duration-300">
                  <div className="absolute top-0 right-0 w-44 h-44 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono tracking-widest uppercase text-cyan-300">CyberAuth Sapphire Elite</span>
                    <span className="text-base font-bold font-mono tracking-tight text-white">VISA</span>
                  </div>

                  <div className="w-12 h-9 rounded-md bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-md flex items-center justify-center">
                    <div className="w-7 h-5 border border-amber-800/60 rounded" />
                  </div>

                  <div className="text-xl font-mono tracking-widest text-slate-100 font-bold">
                    4532 •••• •••• 8821
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs font-mono">
                    <div>
                      <div className="text-[9px] text-slate-400 uppercase">Cardholder</div>
                      <div className="font-bold">ABHISHEK K. MEENA</div>
                    </div>
                    <div>
                      <div className="text-[9px] text-slate-400 uppercase">Expires</div>
                      <div className="font-bold">11/30</div>
                    </div>
                  </div>
                </div>

                {/* Floating Continuous Biometrics Pill */}
                <div className="absolute -bottom-6 -left-4 sm:-left-6 bg-slate-900/95 border border-emerald-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur flex items-center gap-3 text-xs">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>Continuous Inherence</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      FAR: 0.05% • Micro-Jitter Active
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section id="cards" className={`py-20 border-t transition-colors duration-200 ${
        isLight ? 'border-slate-200 bg-white' : 'border-slate-900 bg-slate-900/40'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}>
              Comprehensive Modern Banking Features
            </h2>
            <p className={`text-xs sm:text-sm ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              Everything you expect from an elite tier financial institution, engineered with zero bloat and maximum security.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1: Card Management */}
            <div className={`rounded-2xl p-6 space-y-3 transition hover:border-cyan-500 ${
              isLight
                ? 'bg-slate-50 border border-slate-200 shadow-sm'
                : 'bg-slate-900 border border-slate-800'
            }`}>
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-600 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Credit & Debit Cards
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Instant card freeze & unfreeze, daily spending limits, contactless toggles, zero forex fees, and one-click application for new virtual or titanium physical cards.
              </p>
            </div>

            {/* Feature 2: Loans & Mortgages */}
            <div id="loans" className={`rounded-2xl p-6 space-y-3 transition hover:border-purple-500 ${
              isLight
                ? 'bg-slate-50 border border-slate-200 shadow-sm'
                : 'bg-slate-900 border border-slate-800'
            }`}>
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <Home className="w-5 h-5" />
              </div>
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Home & Gold Loans
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Home mortgages starting at 7.9% APR, sovereign gold jewelry loans with instant 75% LTV cash disbursement, and personal credit lines up to $100,000.
              </p>
            </div>

            {/* Feature 3: Wealth & SIPs */}
            <div id="wealth" className={`rounded-2xl p-6 space-y-3 transition hover:border-emerald-500 ${
              isLight
                ? 'bg-slate-50 border border-slate-200 shadow-sm'
                : 'bg-slate-900 border border-slate-800'
            }`}>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                SIP & Wealth Building
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Simulate compound interest with our live interactive SIP calculator. Invest in curated index funds, sovereign gold bonds, and high-yield fixed deposits.
              </p>
            </div>

            {/* Feature 4: Behavioral Biometrics */}
            <div id="security" className={`rounded-2xl p-6 space-y-3 transition hover:border-amber-500 ${
              isLight
                ? 'bg-slate-50 border border-slate-200 shadow-sm'
                : 'bg-slate-900 border border-slate-800'
            }`}>
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                AI Behavioral Shield
              </h3>
              <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Observes typing cadence, dwell time micro-jitter, and cursor gestures to distinguish authentic customer habits from credential stuffing, bots, and fraud.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Banner */}
      <section className={`py-16 border-t transition-colors duration-200 ${
        isLight
          ? 'border-slate-200 bg-gradient-to-b from-slate-100 to-white'
          : 'border-slate-900 bg-gradient-to-b from-slate-950 to-slate-900'
      }`}>
        <div className="max-w-4xl mx-auto px-4 text-center space-y-5">
          <h2 className={`text-2xl sm:text-3xl font-extrabold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            Ready to Experience the Future of Autonomous Cyber-Banking?
          </h2>
          <p className={`text-xs sm:text-sm max-w-xl mx-auto ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Log in with your customer credentials to access your checking balances, manage your cards, simulate loans, and view real-time behavioral telemetry.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onLoginClick}
              className="px-8 py-3.5 rounded-xl text-sm font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 shadow-xl shadow-cyan-500/25 transition inline-flex items-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Launch Internet Banking Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className={`border-t py-8 px-4 text-center text-xs font-mono transition-colors duration-200 ${
        isLight ? 'border-slate-200 bg-white text-slate-500' : 'border-slate-900 bg-slate-950 text-slate-500'
      }`}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            CyberAuth Bank — Dual Hybrid Node.js & Python Architecture
          </div>
          <div className={isLight ? 'text-slate-600' : 'text-slate-400'}>
            Compliant with RBI Directions 2025 & EU AI Act (Dec 2027)
          </div>
        </div>
      </footer>
    </div>
  );
}
