/**
 * Exact monetary arithmetic in integer poisha (1 BDT = 100 poisha).
 * Never uses JavaScript floating-point arithmetic for currency math.
 */

export const MONTHLY_CONTRIBUTION_BDT_STRING = "5000.00";
export const MONTHLY_CONTRIBUTION_POISHA = 500_000;

const DECIMAL_PATTERN = /^([+-])?(\d+)(?:\.(\d+))?$/;

function assertSafePoisha(value: number, context = "monetary amount"): number {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Unsafe integer value for ${context}: ${String(value)}`);
  }
  return value;
}

/**
 * Parses a decimal string (e.g. "5000", "5000.5", "5000.00") or safe number string
 * into exact integer poisha without floating-point multiplication.
 */
export function parseBdtToPoisha(input: string | number): number {
  const raw = typeof input === "number" ? String(input) : input.trim();
  if (raw.length === 0) {
    throw new Error("Monetary amount cannot be empty");
  }

  const normalized = raw.replace(/,/g, "");
  const match = DECIMAL_PATTERN.exec(normalized);
  if (!match) {
    throw new Error(`Invalid BDT monetary format: "${raw}"`);
  }

  const sign = match[1] === "-" ? -1 : 1;
  const wholePart = match[2] ?? "0";
  const fracPart = match[3] ?? "";

  // Reject non-zero precision beyond 2 decimal places (poisha)
  if (fracPart.length > 2) {
    const extraDigits = fracPart.slice(2);
    if (!/^0+$/.test(extraDigits)) {
      throw new Error(`Amount "${raw}" has more than 2 decimal places`);
    }
  }

  const twoDigitFrac = fracPart.slice(0, 2).padEnd(2, "0");
  const whole = Number.parseInt(wholePart, 10);
  const frac = Number.parseInt(twoDigitFrac, 10);

  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(frac)) {
    throw new Error(`Amount out of safe integer range: "${raw}"`);
  }

  const total = sign * (whole * 100 + frac);
  return assertSafePoisha(total === 0 ? 0 : total, raw);
}

/**
 * Converts exact integer poisha into a canonical PostgreSQL NUMERIC string (e.g. "5000.00").
 */
export function poishaToDecimalString(poisha: number): string {
  assertSafePoisha(poisha, "poishaToDecimalString");
  const sign = poisha < 0 ? "-" : "";
  const abs = Math.abs(poisha);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;
  return `${sign}${whole}.${String(frac).padStart(2, "0")}`;
}

export function addPoisha(a: number, b: number): number {
  assertSafePoisha(a, "addPoisha(a)");
  assertSafePoisha(b, "addPoisha(b)");
  return assertSafePoisha(a + b, "addPoisha result");
}

export function subtractPoisha(a: number, b: number): number {
  assertSafePoisha(a, "subtractPoisha(a)");
  assertSafePoisha(b, "subtractPoisha(b)");
  return assertSafePoisha(a - b, "subtractPoisha result");
}

export function sumPoisha(values: readonly number[]): number {
  let total = 0;
  for (const val of values) {
    total = addPoisha(total, val);
  }
  return total;
}

function formatBangladeshiInteger(whole: number): string {
  const digits = String(whole);
  if (digits.length <= 3) {
    return digits;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${groupedRest},${lastThree}`;
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatLocalizedNumber(
  value: string | number,
  locale: "en" | "bn" = "en"
): string {
  return locale === "bn" ? toBanglaDigits(value) : String(value);
}

export interface FormatBdtOptions {
  alwaysShowDecimals?: boolean;
  showPlusSign?: boolean;
  locale?: "en" | "bn";
}

/**
 * Formats integer poisha as BDT (৳) with Bangladeshi grouping (e.g. "৳5,000", "৳৫,০০০").
 */
export function formatBdt(poisha: number, options: FormatBdtOptions = {}): string {
  assertSafePoisha(poisha, "formatBdt");
  const {
    alwaysShowDecimals = false,
    showPlusSign = false,
    locale = "en",
  } = options;

  const isNegative = poisha < 0;
  const abs = Math.abs(poisha);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;

  const formattedWhole = formatBangladeshiInteger(whole);
  const decimalSuffix =
    alwaysShowDecimals || frac !== 0 ? `.${String(frac).padStart(2, "0")}` : "";

  const prefix = isNegative ? "-৳" : showPlusSign && poisha > 0 ? "+৳" : "৳";
  const result = `${prefix}${formattedWhole}${decimalSuffix}`;
  return locale === "bn" ? toBanglaDigits(result) : result;
}

/**
 * Convenience helper to format a PostgreSQL NUMERIC string directly as BDT.
 */
export function formatBdtFromString(
  decimalString: string | number | null | undefined,
  options?: FormatBdtOptions
): string {
  if (decimalString === null || decimalString === undefined || decimalString === "") {
    return formatBdt(0, options);
  }
  return formatBdt(parseBdtToPoisha(decimalString), options);
}
