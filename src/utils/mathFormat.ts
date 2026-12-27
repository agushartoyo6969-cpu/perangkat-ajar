/**
 * Converts plain ASCII / accidental LaTeX math notation into standard
 * Indonesian textbook Unicode math symbols (no LaTeX required).
 * Works cleanly in browser preview, Print/PDF, copy-paste, and Word (.doc).
 */

const SUPERSCRIPT_MAP: Record<string, string> = {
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
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
  a: 'ᵃ',
  b: 'ᵇ',
  c: 'ᶜ',
  d: 'ᵈ',
  e: 'ᵉ',
  f: 'ᶠ',
  g: 'ᵍ',
  h: 'ʰ',
  i: 'ⁱ',
  j: 'ʲ',
  k: 'ᵏ',
  l: 'ˡ',
  m: 'ᵐ',
  n: 'ⁿ',
  o: 'ᵒ',
  p: 'ᵖ',
  r: 'ʳ',
  s: 'ˢ',
  t: 'ᵗ',
  u: 'ᵘ',
  v: 'ᵛ',
  w: 'ʷ',
  x: 'ˣ',
  y: 'ʸ',
  z: 'ᶻ',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  '+': '₊',
  '-': '₋',
  '−': '₋',
  '=': '₌',
  '(': '₍',
  ')': '₎',
  a: 'ₐ',
  e: 'ₑ',
  h: 'ₕ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  l: 'ₗ',
  m: 'ₘ',
  n: 'ₙ',
  o: 'ₒ',
  p: 'ₚ',
  r: 'ᵣ',
  s: 'ₛ',
  t: 'ₜ',
  u: 'ᵤ',
  v: 'ᵥ',
  x: 'ₓ',
};

const LATEX_SYMBOLS: Array<[RegExp, string]> = [
  [/\\times\b/g, '×'],
  [/\\cdot\b/g, '·'],
  [/\\div\b/g, '÷'],
  [/\\pm\b/g, '±'],
  [/\\mp\b/g, '∓'],
  [/\\neq\b|\\ne\b/g, '≠'],
  [/\\leq\b|\\le\b/g, '≤'],
  [/\\geq\b|\\ge\b/g, '≥'],
  [/\\approx\b/g, '≈'],
  [/\\equiv\b/g, '≡'],
  [/\\propto\b/g, '∝'],
  [/\\infty\b/g, '∞'],
  [/\\pi\b/g, 'π'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\gamma\b/g, 'γ'],
  [/\\delta\b/g, 'δ'],
  [/\\Delta\b/g, 'Δ'],
  [/\\theta\b/g, 'θ'],
  [/\\lambda\b/g, 'λ'],
  [/\\mu\b/g, 'μ'],
  [/\\sigma\b/g, 'σ'],
  [/\\Sigma\b/g, 'Σ'],
  [/\\Omega\b/g, 'Ω'],
  [/\\omega\b/g, 'ω'],
  [/\\phi\b|\\varphi\b/g, 'φ'],
  [/\\circ\b|\\degree\b/g, '°'],
  [/\\notin\b/g, '∉'],
  [/\\in\b/g, '∈'],
  [/\\subseteq\b/g, '⊆'],
  [/\\subset\b/g, '⊂'],
  [/\\supseteq\b/g, '⊇'],
  [/\\supset\b/g, '⊃'],
  [/\\cup\b/g, '∪'],
  [/\\cap\b/g, '∩'],
  [/\\emptyset\b|\\varnothing\b/g, '∅'],
  [/\\forall\b/g, '∀'],
  [/\\exists\b/g, '∃'],
  [/\\Rightarrow\b/g, '⇒'],
  [/\\Leftrightarrow\b/g, '⇔'],
  [/\\rightarrow\b|\\to\b/g, '→'],
  [/\\leftarrow\b/g, '←'],
  [/\\leftrightarrow\b/g, '↔'],
  [/\\therefore\b/g, '∴'],
  [/\\because\b/g, '∵'],
  [/\\angle\b/g, '∠'],
  [/\\triangle\b/g, '△'],
  [/\\parallel\b/g, '∥'],
  [/\\perp\b/g, '⊥'],
  [/\\dots\b|\\ldots\b|\\cdots\b/g, '…'],
  [/\\[,;!]/g, ' '],
  [/\\quad\b|\\qquad\b/g, '  '],
  [/\\left\b|\\right\b/g, ''],
];

const SIMPLE_FRACTIONS: Record<string, string> = {
  '1/2': '½',
  '1/3': '⅓',
  '2/3': '⅔',
  '1/4': '¼',
  '3/4': '¾',
  '1/5': '⅕',
  '2/5': '⅖',
  '3/5': '⅗',
  '4/5': '⅘',
  '1/6': '⅙',
  '5/6': '⅚',
  '1/8': '⅛',
  '3/8': '⅜',
  '5/8': '⅝',
  '7/8': '⅞',
};

function toMappedChars(value: string, map: Record<string, string>): string | null {
  let out = '';
  for (const ch of value) {
    if (ch === ' ') continue;
    const mapped = map[ch];
    if (!mapped) return null;
    out += mapped;
  }
  return out || null;
}

export function formatMathText(raw: string): string {
  if (!raw || typeof raw !== 'string') return raw || '';
  let text = raw;

  // 1. Skip URLs safely by temporarily swapping them with placeholders
  const urls: string[] = [];
  text = text.replace(/https?:\/\/[^\s)>,;]+/gi, (match) => {
    const token = `__URL_TOKEN_${urls.length}__`;
    urls.push(match);
    return token;
  });

  // 2. Unwrap accidental LaTeX inline/display delimiters when content looks mathematical
  text = text.replace(/\\\((.+?)\\\)/g, '$1');
  text = text.replace(/\\\[(.+?)\\\]/g, '$1');
  text = text.replace(/\$\$([^$]+)\$\$/g, '$1');
  text = text.replace(/\$([^$\n]{1,120})\$/g, (full, inner) => {
    if (/[\\^_=<>+\-*/()]/.test(inner) || /^[a-zA-Z0-9\s.,]+$/.test(inner)) {
      return inner;
    }
    return full;
  });

  // 3. Unwrap \text{...}, \mathrm{...}, \mathbf{...}
  text = text.replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]+)\}/g, '$1');

  // 4. Convert \frac{a}{b} to Unicode fraction or clean a/b
  text = text.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_m, a, b) => {
    const key = `${a.trim()}/${b.trim()}`;
    if (SIMPLE_FRACTIONS[key]) return SIMPLE_FRACTIONS[key];
    const num = a.trim().length <= 2 ? a.trim() : `(${a.trim()})`;
    const den = b.trim().length <= 2 ? b.trim() : `(${b.trim()})`;
    return `${num}/${den}`;
  });

  // 5. Convert \sqrt[n]{x} and \sqrt{x}
  text = text.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, (_m, n, x) => {
    const sup = toMappedChars(n.trim(), SUPERSCRIPT_MAP) || n.trim();
    const inner = x.trim().length === 1 ? x.trim() : `(${x.trim()})`;
    return `${sup}√${inner}`;
  });
  text = text.replace(/\\sqrt\{([^{}]+)\}/g, (_m, x) => {
    const clean = x.trim();
    return clean.length <= 2 && /^[a-zA-Z0-9]+$/.test(clean) ? `√${clean}` : `√(${clean})`;
  });

  // 6. Convert degree notations like 90^\circ or 90^o
  text = text.replace(/(\d)\s*\^\s*(?:\{\\circ\}|\\circ|o)\b/g, '$1°');

  // 7. Convert LaTeX symbol commands
  for (const [pattern, replacement] of LATEX_SYMBOLS) {
    text = text.replace(pattern, replacement);
  }

  // 8. Convert exponents: x^{2n+1}, x^(2), x^2, 4^3, 10^-5, a^n
  text = text.replace(/\^\{([^{}]+)\}/g, (match, exp) => {
    const mapped = toMappedChars(exp, SUPERSCRIPT_MAP);
    return mapped ?? `^(${exp})`;
  });
  text = text.replace(/\^\(([^()]+)\)/g, (match, exp) => {
    const mapped = toMappedChars(exp, SUPERSCRIPT_MAP);
    return mapped ?? match;
  });
  text = text.replace(/(?<=[a-zA-Z0-9)\]])\^(-?\d+|[a-zA-Z])\b/g, (match, exp) => {
    const mapped = toMappedChars(exp, SUPERSCRIPT_MAP);
    return mapped ?? match;
  });

  // 9. Convert subscripts in math/chemical notation: x_{1}, U_n, x_1, y_2, H_2O, CO_2
  // Guard against snake_case identifiers (like kode_tp or foo_bar)
  text = text.replace(/([a-zA-Z])_\{([^{}]+)\}/g, (match, base, sub) => {
    const mapped = toMappedChars(sub, SUBSCRIPT_MAP);
    return mapped ? `${base}${mapped}` : match;
  });
  text = text.replace(/(?<![a-zA-Z0-9_])([a-zA-Z]{1,2})_(\d{1,2}|n|i|k)(?![a-z_])/g, (match, base, sub) => {
    const mapped = toMappedChars(sub, SUBSCRIPT_MAP);
    return mapped ? `${base}${mapped}` : match;
  });

  // 10. Convert common SI area/volume units like cm2, m2, km2, m3, cm3
  text = text.replace(/\b(mm|cm|dm|m|km)2\b/g, '$1²');
  text = text.replace(/\b(mm|cm|dm|m|km)3\b/g, '$1³');

  // 11. Convert ASCII arithmetic & comparison operators safely
  // e.g. "3 x 2 x 1" -> "3 × 2 × 1", "4 * 5" -> "4 × 5"
  text = text.replace(/(\d+(?:,\d+)?)\s+x\s+(?=\d)/g, '$1 × ');
  text = text.replace(/(\d+(?:,\d+)?|[a-zA-Z)\]])\s*\*\s*(\d+(?:,\d+)?|[a-zA-Z(\[])/g, '$1 × $2');
  text = text.replace(/<=/g, '≤');
  text = text.replace(/>=/g, '≥');
  text = text.replace(/!=/g, '≠');
  text = text.replace(/\+\/-/g, '±');
  text = text.replace(/<=>/g, '⇔');
  text = text.replace(/=>/g, '⇒');
  text = text.replace(/->/g, '→');

  // 12. Restore URLs verbatim
  urls.forEach((url, idx) => {
    text = text.replace(`__URL_TOKEN_${idx}__`, url);
  });

  return text;
}

/**
 * Recursively applies formatMathText to every string inside an AI-generated JSON object.
 */
export function deepFormatMath<T>(value: T): T {
  if (typeof value === 'string') {
    return formatMathText(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepFormatMath(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      out[k] = deepFormatMath(v);
    }
    return out as T;
  }
  return value;
}
