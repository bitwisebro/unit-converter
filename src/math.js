/**
 * Safe mathematical expression parser & engineering number formatter.
 * Supports: +, -, *, /, ^, parentheses, scientific notation (1.5e-3),
 * and constants: pi, e, g0, c.
 */

const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
  g0: 9.80665,
  c: 299792458,
};

function tokenize(expr) {
  const tokens = [];
  let i = 0;
  const s = expr.trim();

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number (with optional decimal & exponent)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i++];
      }
      if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
        const next = s[i + 1];
        if (next && (/[0-9]/.test(next) || ((next === '+' || next === '-') && /[0-9]/.test(s[i + 2] || '')))) {
          numStr += s[i++];
          if (s[i] === '+' || s[i] === '-') {
            numStr += s[i++];
          }
          while (i < s.length && /[0-9]/.test(s[i])) {
            numStr += s[i++];
          }
        }
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', value: val });
      continue;
    }

    // Identifier (constant)
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      const lower = id.toLowerCase();
      if (!(lower in CONSTANTS)) {
        throw new Error(`Unknown identifier: ${id}`);
      }
      tokens.push({ type: 'num', value: CONSTANTS[lower] });
      continue;
    }

    // Operators & parens
    if ('+-*/^()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

export function evaluateExpression(raw) {
  if (typeof raw !== 'string') return NaN;
  const trimmed = raw.trim();
  if (!trimmed) return NaN;

  // Fast path for plain numbers
  if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }

  try {
    const tokens = tokenize(trimmed);
    if (tokens.length === 0) return NaN;
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr() {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parsePower();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }

    function parsePower() {
      const base = parseUnary();
      if (peek()?.type === 'op' && peek().value === '^') {
        consume();
        const exp = parsePower();
        return Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary() {
      if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const val = parseExpr();
        if (peek()?.type !== 'op' || peek().value !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        consume();
        return val;
      }
      throw new Error('Unexpected token');
    }

    const result = parseExpr();
    if (pos !== tokens.length) return NaN;
    return result;
  } catch {
    return NaN;
  }
}

const SUPERSCRIPTS = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

function toSuperscript(n) {
  return String(n)
    .split('')
    .map((c) => SUPERSCRIPTS[c] ?? c)
    .join('');
}

/**
 * Format a numeric result according to notation mode & significant figures.
 * @param {number} value
 * @param {'auto'|'sci'|'eng'} notation
 * @param {number} sigFigs
 */
export function formatNumber(value, notation = 'auto', sigFigs = 6) {
  if (!Number.isFinite(value)) return '—';
  if (Object.is(value, -0) || value === 0) return '0';

  const abs = Math.abs(value);

  if (notation === 'sci') {
    return value.toExponential(Math.max(1, sigFigs - 1)).replace('e+', 'e');
  }

  if (notation === 'eng') {
    const exp = Math.floor(Math.log10(abs));
    const engExp = Math.floor(exp / 3) * 3;
    const mantissa = value / Math.pow(10, engExp);
    const cleaned = Number(mantissa.toPrecision(sigFigs));
    if (engExp === 0) return String(cleaned);
    return `${cleaned} × 10${toSuperscript(engExp)}`;
  }

  // Auto mode: clean decimal within [1e-4, 1e7), scientific outside
  const cleaned = Number(value.toPrecision(Math.min(12, Math.max(sigFigs, 1))));
  const absCleaned = Math.abs(cleaned);
  if (absCleaned !== 0 && (absCleaned < 1e-4 || absCleaned >= 1e7)) {
    return cleaned.toExponential(Math.max(1, sigFigs - 1)).replace('e+', 'e');
  }
  // Avoid scientific notation from Number.prototype.toString for 1e-4..1e-6
  if (absCleaned < 1 && absCleaned >= 1e-4) {
    return String(Number(cleaned.toFixed(10)));
  }
  return String(cleaned);
}
