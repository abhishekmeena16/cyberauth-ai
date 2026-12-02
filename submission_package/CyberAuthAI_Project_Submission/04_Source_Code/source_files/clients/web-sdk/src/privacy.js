/**
 * CyberAuth AI - Privacy & Credential Sanitization
 * Enforces Security-by-Design by preventing credential leakage at the DOM level.
 * Hardened to catch password, PIN, CVV, OTP, and sensitive numeric fields.
 */

const SENSITIVE_KEYWORDS = [
  'password',
  'passwd',
  'pwd',
  'pin',
  'cvv',
  'cvc',
  'card',
  'credit',
  'debit',
  'pan',
  'ssn',
  'secret',
  'token',
  'otp',
  'authcode',
  'twofactor',
  'passcode',
  'securitycode'
];

/**
 * Checks whether an event target is an element containing sensitive credentials.
 * @param {EventTarget|null} target - DOM Element
 * @returns {boolean} True if the input should be skipped entirely
 */
export function isSensitiveInput(target) {
  if (!target || !(target instanceof HTMLElement)) {
    return false;
  }

  // 1. Explicit data attribute opt-out
  if (target.hasAttribute('data-cyberauth-ignore')) {
    return true;
  }

  // 2. Sensitive HTML input types
  const type = (target.getAttribute('type') || '').toLowerCase();
  if (type === 'password' || type === 'hidden') {
    return true;
  }

  // 3. Inspect attribute names and IDs for credential terms
  const name = (target.getAttribute('name') || '').toLowerCase();
  const id = (target.getAttribute('id') || '').toLowerCase();
  const autocomplete = (target.getAttribute('autocomplete') || '').toLowerCase();
  const ariaLabel = (target.getAttribute('aria-label') || '').toLowerCase();
  const placeholder = (target.getAttribute('placeholder') || '').toLowerCase();
  const className = (typeof target.className === 'string' ? target.className : '').toLowerCase();

  // Autocomplete sensitive tags
  if (
    autocomplete.includes('password') ||
    autocomplete.includes('one-time-code') ||
    autocomplete.includes('cc-') ||
    autocomplete.includes('bday')
  ) {
    return true;
  }

  // Check all identifier strings
  return SENSITIVE_KEYWORDS.some(term => 
    name.includes(term) || 
    id.includes(term) || 
    ariaLabel.includes(term) ||
    placeholder.includes(term) ||
    className.includes(term)
  );
}

/**
 * Classifies a keyboard event into a coarse category instead of logging actual characters.
 * This guarantees privacy while preserving natural biometric rhythm.
 * @param {KeyboardEvent} event 
 * @returns {'alpha'|'digit'|'space'|'backspace'|'punctuation'|'modifier'|'navigation'|'special'}
 */
export function classifyKey(event) {
  const key = event.key;
  if (!key) return 'special';

  if (key === 'Backspace' || key === 'Delete') return 'backspace';
  if (key === ' ' || key === 'Spacebar') return 'space';
  if (key === 'Enter' || key === 'Tab' || key.startsWith('Arrow')) return 'navigation';
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(key)) return 'modifier';
  if (/^[a-zA-Z]$/.test(key)) return 'alpha';
  if (/^[0-9]$/.test(key)) return 'digit';
  if (/^[.,!?;:'"()\-/@#%&*+=]$/.test(key)) return 'punctuation';

  return 'special';
}
