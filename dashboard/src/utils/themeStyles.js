/**
 * Theme Styling Helper for Light & Dark Combo, Pure Dark, and Pure Light
 */

export function getThemeClasses(theme = 'combo') {
  const isDark = theme === 'dark';
  const isLight = theme === 'light';
  const isCombo = theme === 'combo';

  return {
    isDark,
    isLight,
    isCombo,

    // Main Canvas Background
    canvasBg: isDark
      ? 'bg-slate-950 text-slate-100'
      : isLight
      ? 'bg-slate-50 text-slate-900'
      : 'bg-slate-100/90 text-slate-900',

    // Standard Content Card (Light in Combo, Dark in Dark, Light in Light)
    card: isDark
      ? 'bg-slate-900 border border-slate-800 shadow-xl rounded-2xl text-slate-100'
      : isLight
      ? 'bg-white border border-slate-200/90 shadow-sm rounded-2xl text-slate-900'
      : 'bg-white border border-slate-200/90 shadow-sm rounded-2xl text-slate-900', // Combo uses crisp white for banking

    // High-Tech Cyber Security Card (Always Dark in Combo & Dark for high contrast)
    cyberCard: isLight
      ? 'bg-slate-900 border border-slate-800 shadow-lg rounded-2xl text-slate-100'
      : 'bg-slate-950 border border-slate-800 shadow-xl rounded-2xl text-slate-100',

    // Inner Secondary Card / Well container
    innerCard: isDark
      ? 'bg-slate-950/70 border border-slate-800 text-slate-200'
      : isLight
      ? 'bg-slate-50 border border-slate-200 text-slate-800'
      : 'bg-slate-50/90 border border-slate-200 text-slate-800',

    innerCardHighlight: isDark
      ? 'bg-slate-850 border border-slate-700 text-slate-100'
      : isLight
      ? 'bg-white border border-slate-200 text-slate-900 shadow-sm'
      : 'bg-white border border-slate-200 text-slate-900 shadow-sm',

    // Headings & Text
    heading: isDark ? 'text-white' : 'text-slate-900',
    subtext: isDark ? 'text-slate-400' : 'text-slate-500',
    mutedText: isDark ? 'text-slate-500' : 'text-slate-400',
    bodyText: isDark ? 'text-slate-300' : 'text-slate-700',

    // Header & Sidebar backgrounds
    headerBg: isDark
      ? 'bg-slate-900/95 border-b border-slate-800 text-white'
      : isLight
      ? 'bg-white/95 border-b border-slate-200 text-slate-900 shadow-sm'
      : 'bg-slate-900/95 border-b border-slate-800 text-white', // Combo has dark cyber header

    sidebarBg: isDark
      ? 'bg-slate-900 border-r border-slate-800 text-slate-100'
      : isLight
      ? 'bg-white border-r border-slate-200 text-slate-900 shadow-sm'
      : 'bg-slate-900 border-r border-slate-800 text-slate-100', // Combo has dark cyber sidebar

    // Inputs
    input: isDark
      ? 'bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:border-cyan-500'
      : 'bg-slate-50 border border-slate-300 text-slate-900 placeholder-slate-400 focus:border-cyan-600 focus:bg-white',

    // Badges / Secondary Containers
    pill: isDark
      ? 'bg-slate-800/80 border border-slate-700 text-slate-300'
      : 'bg-slate-100 border border-slate-200 text-slate-700',

    badgeCyan: isDark
      ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800'
      : 'bg-cyan-50 text-cyan-700 border border-cyan-200',

    badgeEmerald: isDark
      ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800'
      : 'bg-emerald-50 text-emerald-700 border border-emerald-200',

    badgeAmber: isDark
      ? 'bg-amber-950/70 text-amber-300 border border-amber-800'
      : 'bg-amber-50 text-amber-700 border border-amber-200',

    badgePurple: isDark
      ? 'bg-purple-950/70 text-purple-300 border border-purple-800'
      : 'bg-purple-50 text-purple-700 border border-purple-200',

    // Table / Borders / Dividers
    rowHover: isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50/90',
    rowBorder: isDark ? 'border-slate-800' : 'border-slate-200',
    tableHeaderBg: isDark ? 'bg-slate-950/60' : 'bg-slate-50/80',
    divider: isDark ? 'border-slate-800' : 'border-slate-200',
  };
}
