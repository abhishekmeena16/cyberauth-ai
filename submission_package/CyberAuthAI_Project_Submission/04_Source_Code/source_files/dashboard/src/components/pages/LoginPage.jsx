import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  KeyRound, 
  Sparkles,
  ArrowLeft,
  Smartphone
} from 'lucide-react';
import { getThemeClasses } from '../../utils/themeStyles.js';
import ThemeToggle from '../ThemeToggle.jsx';

export default function LoginPage({
  onLoginSuccess,
  onOpenOtpLogin,
  onBackToLanding,
  users = [],
  theme = 'combo',
  setTheme
}) {
  const [identifier, setIdentifier] = useState('abhishek@neobank.com');
  const [password, setPassword] = useState('BankPass123!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const t = getThemeClasses(theme);
  const isDarkCard = theme === 'dark';
  const isLightCanvas = theme === 'light';

  const DEMO_ACCOUNTS = [
    { name: 'Abhishek Kumar Meena', id: 'abhishek@neobank.com', role: 'Checking' },
    { name: 'Akashdeep Singh', id: 'akashdeep@neobank.com', role: 'Savings' },
    { name: 'Aditi Rani', id: 'aditi@neobank.com', role: 'Premier' },
    { name: 'Aadya Chaubey', id: 'aadya@neobank.com', role: 'Investment' },
    { name: 'Marcus Vance', id: 'marcus.vance@neobank.com', role: 'Senior Checking' },
    { name: 'Elena Rostova', id: 'elena.rostova@neobank.com', role: 'Student' }
  ];

  const handleSelectDemo = (demoId) => {
    setIdentifier(demoId);
    setPassword('BankPass123!');
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setErrorMsg('Please enter your User ID or Email');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Please enter your password');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/v1/auth/login-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: password.trim()
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed. Please verify credentials.');
      }

      if (data?.user && data?.session) {
        onLoginSuccess(data.user, data.session);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid User ID or Password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col justify-between font-sans selection:bg-cyan-500 selection:text-slate-950 transition-colors duration-200 ${
      isLightCanvas ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'
    }`}>
      {/* Top Bar with Back Button & Theme Switcher */}
      <header className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className={`text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
            isLightCanvas ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to CyberAuth Bank Home</span>
        </button>

        <div className="flex items-center gap-3">
          {setTheme && (
            <ThemeToggle theme={theme} setTheme={setTheme} />
          )}

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <span className={`text-xs font-bold font-mono tracking-tight hidden sm:inline ${
              isLightCanvas ? 'text-slate-800' : 'text-white'
            }`}>
              256-Bit SSL Enforced
            </span>
          </div>
        </div>
      </header>

      {/* Main Login Card Canvas */}
      <div className="max-w-md w-full mx-auto px-4 py-8">
        <div className={`rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all duration-200 ${
          isDarkCard
            ? 'bg-slate-900 border border-slate-800 text-white'
            : 'bg-white border border-slate-200/90 text-slate-900 shadow-xl'
        }`}>
          {/* Subtle Glow */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

          {/* Card Header */}
          <div className="text-center space-y-2 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-500 mx-auto flex items-center justify-center shadow-lg shadow-cyan-500/20 mb-3">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <h1 className={`text-xl sm:text-2xl font-extrabold tracking-tight ${isDarkCard ? 'text-white' : 'text-slate-900'}`}>
              Internet Banking Sign-In
            </h1>
            <p className={`text-xs ${isDarkCard ? 'text-slate-400' : 'text-slate-500'}`}>
              Enter your registered User ID and Password to proceed to your banking accounts.
            </p>
          </div>

          {/* Error Alert */}
          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 text-xs flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* User ID Field */}
            <div>
              <label className={`block text-xs font-semibold mb-1.5 ${isDarkCard ? 'text-slate-300' : 'text-slate-700'}`}>
                User ID / Registered Email / Account No.
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. abhishek@neobank.com"
                  autoFocus
                  required
                  className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-xs transition ${
                    isDarkCard
                      ? 'bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500'
                      : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white'
                  }`}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`text-xs font-semibold ${isDarkCard ? 'text-slate-300' : 'text-slate-700'}`}>
                  Password
                </label>
                <span className="text-[10px] text-cyan-600 font-mono font-medium">Demo: BankPass123!</span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className={`w-full rounded-xl pl-10 pr-10 py-2.5 text-xs transition font-mono ${
                    isDarkCard
                      ? 'bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500'
                      : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className={`absolute right-3.5 top-2.5 p-0.5 cursor-pointer ${
                    isDarkCard ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Help */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className={`flex items-center gap-2 cursor-pointer ${isDarkCard ? 'text-slate-300' : 'text-slate-600'}`}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-cyan-600 focus:ring-0"
                />
                <span className="text-[11px]">Remember User ID</span>
              </label>

              <button
                type="button"
                onClick={onOpenOtpLogin}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 underline font-medium cursor-pointer"
              >
                Sign In with OTP
              </button>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Authenticating Credentials...</span>
                ) : (
                  <>
                    <span>Sign In to Internet Banking</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Quick Demo Credentials Autofill Palette */}
          <div className={`mt-6 pt-5 border-t ${isDarkCard ? 'border-slate-800' : 'border-slate-150'}`}>
            <span className={`text-[10px] font-mono uppercase tracking-wider block mb-2.5 flex items-center gap-1 ${
              isDarkCard ? 'text-slate-400' : 'text-slate-500'
            }`}>
              <Sparkles className="w-3 h-3 text-cyan-500" />
              <span>1-Click Quick Demo Sign-Ins:</span>
            </span>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleSelectDemo(acc.id)}
                  className={`p-2 rounded-xl text-left transition cursor-pointer ${
                    identifier === acc.id
                      ? 'bg-cyan-500/10 border border-cyan-500 text-cyan-700'
                      : isDarkCard
                      ? 'bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300'
                      : 'bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <div className={`text-[11px] font-bold truncate ${isDarkCard ? 'text-white' : 'text-slate-900'}`}>
                    {acc.name.split(' ')[0]}
                  </div>
                  <div className={`text-[9px] font-mono truncate ${isDarkCard ? 'text-slate-400' : 'text-slate-500'}`}>
                    {acc.role}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className={`p-4 sm:p-6 text-center text-xs font-mono ${
        isLightCanvas ? 'text-slate-500' : 'text-slate-500'
      }`}>
        Protected by CyberAuth AI Inherence Biometrics Engine • Version 2026.4
      </footer>
    </div>
  );
}
