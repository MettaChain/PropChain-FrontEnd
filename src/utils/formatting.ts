/**
 * Centralised, edge-case-safe formatting for on-chain values (issue #1617).
 *
 * Addresses, hashes and token amounts used to be formatted by many slightly
 * different inline helpers (`slice(0, 6)...slice(-4)`, `Number(x).toFixed()`,
 * `parseFloat(formatEther(...))`). Those helpers broke in predictable ways:
 *
 * - short or empty strings produced garbage such as `0x...x`;
 * - `Number(bigint)` / `parseFloat` silently lose precision above 2^53 wei;
 * - `NaN`, `Infinity` and malformed strings rendered as `"NaN"`;
 * - very small non-zero amounts rendered as `0.000`, which reads as "empty";
 * - values like `1e21` rendered in scientific notation.
 *
 * Everything here works on decimal *strings* and `bigint`s, so it is exact for
 * any value and never throws: invalid input returns the caller's fallback.
 * It deliberately has no dependency on viem so it can be used anywhere
 * (server components, tests with a mocked viem, workers).
 */

/** Placeholder rendered when an amount cannot be formatted. */
export const AMOUNT_PLACEHOLDER = '—';

/** Exponents beyond this are rejected rather than expanded into huge strings. */
const MAX_EXPONENT = 400;
/** Upper bound for fraction digits / token decimals accepted from callers. */
const MAX_DIGITS = 100;

// ---------------------------------------------------------------------------
// Addresses and hashes
// ---------------------------------------------------------------------------

export interface ShortenAddressOptions {
  /** Characters kept at the start, including the `0x` prefix. Default 6. */
  head?: number;
  /** Characters kept at the end. Default 4. */
  tail?: number;
  /** Separator between head and tail. Default `...`. */
  separator?: string;
  /** Returned for non-string or blank input. Default `''`. */
  fallback?: string;
}

/**
 * Shortens an address or hash for display: `0x1234...5678`.
 *
 * - Non-string or blank input returns `fallback`.
 * - Surrounding whitespace is removed.
 * - Values that would not get shorter are returned unchanged, so short ids
 *   never turn into `0x12...x12`.
 */
export function shortenAddress(value: unknown, options: ShortenAddressOptions = {}): string {
  const { separator = '...', fallback = '' } = options;
  if (typeof value !== 'string') return fallback;

  const trimmed = value.trim();
  if (!trimmed) return fallback;

  const head = toNonNegativeInt(options.head, 6);
  const tail = toNonNegativeInt(options.tail, 4);

  if (trimmed.length <= head + tail + separator.length) return trimmed;

  const end = tail > 0 ? trimmed.slice(-tail) : '';
  return `${trimmed.slice(0, head)}${separator}${end}`;
}

// ---------------------------------------------------------------------------
// Amounts
// ---------------------------------------------------------------------------

export type AmountInput = bigint | number | string | null | undefined;

export interface FormatAmountOptions {
  /**
   * Decimals of the *input* unit. `0` (default) means the input is already in
   * display units (e.g. `1.5` ETH). Use `18` for wei, `6` for USDC base units.
   */
  decimals?: number;
  /** Default 4. */
  maximumFractionDigits?: number;
  /** Default 0. Clamped to `maximumFractionDigits`. */
  minimumFractionDigits?: number;
  /**
   * `round` (default) rounds half away from zero. `truncate` never overstates
   * the value, which is safer for balances a user is about to spend.
   */
  rounding?: 'round' | 'truncate';
  /** BCP 47 locale for separators. Invalid locales fall back to `en-US`. */
  locale?: string;
  /** Thousands separators. Default true. */
  useGrouping?: boolean;
  /** Appended after a space, e.g. `ETH`. */
  symbol?: string;
  /** Returned for missing or invalid input. Default {@link AMOUNT_PLACEHOLDER}. */
  fallback?: string;
  /**
   * Show `<0.0001` instead of `0` for non-zero amounts too small to display.
   * Default true.
   */
  showLessThan?: boolean;
}

interface Decimal {
  negative: boolean;
  /** Integer digits, no leading zeros (`'0'` for zero). */
  int: string;
  /** Fraction digits, may have trailing zeros. */
  frac: string;
}

/**
 * Formats a token amount for display. Exact for any magnitude, never throws.
 *
 * @example
 * formatTokenAmount(1234.56789)                         // "1,234.5679"
 * formatTokenAmount(10n ** 18n, { decimals: 18 })       // "1"
 * formatTokenAmount('1', { decimals: 18 })              // "<0.0001"
 * formatTokenAmount(NaN)                                // "—"
 */
export function formatTokenAmount(value: AmountInput, options: FormatAmountOptions = {}): string {
  const {
    rounding = 'round',
    locale,
    useGrouping = true,
    symbol,
    fallback = AMOUNT_PLACEHOLDER,
    showLessThan = true,
  } = options;

  const decimals = clampInt(options.decimals, 0, 0, MAX_DIGITS);
  const maxFrac = clampInt(options.maximumFractionDigits, 4, 0, MAX_DIGITS);
  const minFrac = Math.min(clampInt(options.minimumFractionDigits, 0, 0, MAX_DIGITS), maxFrac);

  const parsed = toDecimal(value, decimals);
  if (!parsed) return fallback;

  const rounded = roundDecimal(parsed, maxFrac, rounding);
  const separators = getSeparators(locale);

  let text: string;
  if (showLessThan && !isZero(parsed) && isZero(rounded)) {
    const smallest: Decimal = {
      negative: false,
      int: maxFrac > 0 ? '0' : '1',
      frac: maxFrac > 0 ? `${'0'.repeat(maxFrac - 1)}1` : '',
    };
    const body = renderDecimal(smallest, minFrac, useGrouping, separators);
    text = parsed.negative ? `>-${body}` : `<${body}`;
  } else {
    // Never render "-0".
    const normalised = isZero(rounded) ? { ...rounded, negative: false } : rounded;
    const body = renderDecimal(normalised, minFrac, useGrouping, separators);
    text = normalised.negative ? `-${body}` : body;
  }

  return symbol ? `${text} ${symbol}` : text;
}

/** Formats a wei amount as ETH (`decimals: 18`). */
export function formatEthFromWei(wei: AmountInput, options: Omit<FormatAmountOptions, 'decimals'> = {}): string {
  return formatTokenAmount(wei, { ...options, decimals: 18 });
}

/**
 * Converts an amount to an exact decimal string in display units, or `null`
 * if it is invalid. Useful when a plain string is needed for further work.
 *
 * @example toDecimalString(1500000000000000000n, 18) // "1.5"
 */
export function toDecimalString(value: AmountInput, decimals = 0): string | null {
  const parsed = toDecimal(value, clampInt(decimals, 0, 0, MAX_DIGITS));
  if (!parsed) return null;
  const frac = parsed.frac.replace(/0+$/, '');
  const sign = parsed.negative && !isZero(parsed) ? '-' : '';
  return `${sign}${parsed.int}${frac ? `.${frac}` : ''}`;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function toNonNegativeInt(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.floor(value));
}

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

const DECIMAL_PATTERN = /^([+-])?(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;
const HEX_PATTERN = /^(-)?0x([0-9a-fA-F]+)$/;

function parseDecimalString(input: string): Decimal | null {
  const match = DECIMAL_PATTERN.exec(input);
  if (!match) return null;

  const [, sign, intDigits = '', fracDigits = '', exponentText] = match;
  if (!intDigits && !fracDigits) return null;

  const exponent = exponentText ? Number(exponentText) : 0;
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > MAX_EXPONENT) return null;

  // Move the decimal point by `exponent` places.
  const digits = intDigits + fracDigits;
  const point = intDigits.length + exponent;
  let int: string;
  let frac: string;
  if (point <= 0) {
    int = '0';
    frac = '0'.repeat(-point) + digits;
  } else if (point >= digits.length) {
    int = digits + '0'.repeat(point - digits.length);
    frac = '';
  } else {
    int = digits.slice(0, point);
    frac = digits.slice(point);
  }

  return { negative: sign === '-', int: int.replace(/^0+(?=\d)/, '') || '0', frac };
}

function toDecimal(value: AmountInput, decimals: number): Decimal | null {
  let parsed: Decimal | null = null;

  if (typeof value === 'bigint') {
    const text = value.toString();
    parsed = { negative: text.startsWith('-'), int: text.replace('-', ''), frac: '' };
  } else if (typeof value === 'number') {
    if (!Number.isFinite(value)) return null;
    parsed = parseDecimalString(String(value));
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const hex = HEX_PATTERN.exec(trimmed);
    if (hex) {
      parsed = { negative: hex[1] === '-', int: BigInt(`0x${hex[2]}`).toString(), frac: '' };
    } else {
      parsed = parseDecimalString(trimmed);
    }
  }

  if (!parsed) return null;
  if (decimals === 0) return parsed;

  // Move the decimal point `decimals` places left (base units -> display units).
  // Fractional base units (e.g. a computed average in wei) stay exact.
  const digits = parsed.int.padStart(decimals + 1, '0') + parsed.frac;
  const point = Math.max(parsed.int.length, decimals + 1) - decimals;
  return {
    negative: parsed.negative,
    int: digits.slice(0, point).replace(/^0+(?=\d)/, '') || '0',
    frac: digits.slice(point),
  };
}

function isZero(decimal: Decimal): boolean {
  return /^0*$/.test(decimal.int) && /^0*$/.test(decimal.frac);
}

function roundDecimal(decimal: Decimal, maxFrac: number, mode: 'round' | 'truncate'): Decimal {
  if (decimal.frac.length <= maxFrac) return decimal;

  const kept = decimal.frac.slice(0, maxFrac);
  const roundUp = mode === 'round' && decimal.frac.charCodeAt(maxFrac) >= 53; // >= '5'
  if (!roundUp) return { ...decimal, frac: kept };

  const width = decimal.int.length + kept.length;
  const bumped = (BigInt(decimal.int + kept) + BigInt(1)).toString().padStart(width, '0');
  return {
    negative: decimal.negative,
    int: bumped.slice(0, bumped.length - kept.length) || '0',
    frac: kept.length ? bumped.slice(-kept.length) : '',
  };
}

const separatorCache = new Map<string, { group: Intl.NumberFormat; decimal: string }>();

function getSeparators(locale: string | undefined): {
  group: Intl.NumberFormat;
  decimal: string;
} {
  const key = locale ?? '';
  const cached = separatorCache.get(key);
  if (cached) return cached;

  let group: Intl.NumberFormat;
  try {
    group = new Intl.NumberFormat(locale, { maximumFractionDigits: 0, numberingSystem: 'latn' });
  } catch {
    group = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  }

  let decimal = '.';
  try {
    const parts = new Intl.NumberFormat(group.resolvedOptions().locale, {
      numberingSystem: 'latn',
    }).formatToParts(1.5);
    decimal = parts.find((part) => part.type === 'decimal')?.value ?? '.';
  } catch {
    decimal = '.';
  }

  const entry = { group, decimal };
  separatorCache.set(key, entry);
  return entry;
}

function renderDecimal(
  decimal: Decimal,
  minFrac: number,
  useGrouping: boolean,
  separators: { group: Intl.NumberFormat; decimal: string },
): string {
  const int = useGrouping ? separators.group.format(BigInt(decimal.int)) : decimal.int;

  let frac = decimal.frac.replace(/0+$/, '');
  if (frac.length < minFrac) frac = frac.padEnd(minFrac, '0');

  return frac ? `${int}${separators.decimal}${frac}` : int;
}
