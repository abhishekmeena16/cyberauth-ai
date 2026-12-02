import React from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ theme = 'combo', setTheme, className = '' }) {
  return (
    <div className={`flex items-center rounded-xl p-1 border transition-all ${
      theme === 'dark'
        ? 'bg-slate-950 border-slate-800'
        : theme === 'light'
        ? 'bg-slate-100 border-slate-200'
        : 'bg-slate-950/90 border-slate-800'
    } ${className}`}>
      {/* Combo Mode Button */}
      <button
        type="button"
        onClick={() => setTheme('combo')}
        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
          theme === 'combo'
            ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-sm font-bold'
            : theme === 'light'
            ? 'text-slate-600 hover:text-slate-900'
            : 'text-slate-400 hover:text-white'
        }`}
        title="Light & Dark Combo Theme"
      >
        <span className="text-sm leading-none">🌗</span>
        <span className="text-[11px] font-medium hidden sm:inline">Combo</span>
      </button>

      {/* Pure Dark Mode Button */}
      <button
        type="button"
        onClick={() => setTheme('dark')}
        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
          theme === 'dark'
            ? 'bg-slate-800 text-cyan-400 shadow-sm font-bold'
            : theme === 'light'
            ? 'text-slate-600 hover:text-slate-900'
            : 'text-slate-400 hover:text-white'
        }`}
        title="Dark Mode"
      >
        <Moon className="w-3.5 h-3.5" />
        <span className="text-[11px] font-medium hidden sm:inline">Dark</span>
      </button>

      {/* Pure Light Mode Button */}
      <button
        type="button"
        onClick={() => setTheme('light')}
        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
          theme === 'light'
            ? 'bg-white text-slate-900 shadow-sm font-bold'
            : 'text-slate-400 hover:text-white'
        }`}
        title="Light Mode"
      >
        <Sun className="w-3.5 h-3.5 text-amber-500" />
        <span className="text-[11px] font-medium hidden sm:inline">Light</span>
      </button>
    </div>
  );
}
