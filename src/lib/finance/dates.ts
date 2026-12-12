/**
 * Calendar and deadline utilities anchored strictly to Asia/Dhaka (UTC+06:00, no DST).
 */

export const DHAKA_TIMEZONE = "Asia/Dhaka";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function isLeapYear(year: number): boolean {
  if (!Number.isInteger(year) || year < 1) {
    throw new Error(`Invalid year: ${year}`);
  }
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid month: ${month}`);
  }
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function getMonthStartIsoDate(year: number, month: number): string {
  getDaysInMonth(year, month);
  return `${String(year).padStart(4, "0")}-${pad2(month)}-01`;
}

export function getMonthEndIsoDate(year: number, month: number): string {
  const days = getDaysInMonth(year, month);
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(days)}`;
}

export function addMonths(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  getDaysInMonth(year, month);
  if (!Number.isInteger(delta)) {
    throw new Error(`Month delta must be an integer: ${delta}`);
  }
  const zeroBased = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(zeroBased / 12);
  const nextMonth = (((zeroBased % 12) + 12) % 12) + 1;
  return { year: nextYear, month: nextMonth };
}

export interface DhakaDateParts {
  year: number;
  month: number;
  day: number;
  isoDate: string;
}

const dhakaDatePartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: DHAKA_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Returns the current calendar date in Asia/Dhaka regardless of runtime host timezone.
 */
export function getDhakaToday(now: Date = new Date()): DhakaDateParts {
  const parts = dhakaDatePartsFormatter.formatToParts(now);
  const yearStr = parts.find((p) => p.type === "year")?.value;
  const monthStr = parts.find((p) => p.type === "month")?.value;
  const dayStr = parts.find((p) => p.type === "day")?.value;

  if (!yearStr || !monthStr || !dayStr) {
    throw new Error("Failed to format Asia/Dhaka date parts");
  }

  return {
    year: Number.parseInt(yearStr, 10),
    month: Number.parseInt(monthStr, 10),
    day: Number.parseInt(dayStr, 10),
    isoDate: `${yearStr}-${monthStr}-${dayStr}`,
  };
}

export function assertValidIsoDate(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate);
  if (!match) {
    throw new Error(`Invalid ISO date: "${isoDate}"`);
  }
  const year = Number.parseInt(match[1] ?? "", 10);
  const month = Number.parseInt(match[2] ?? "", 10);
  const day = Number.parseInt(match[3] ?? "", 10);
  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    throw new Error(`Calendar day out of range in "${isoDate}"`);
  }
  return isoDate;
}

/**
 * Returns true if today's calendar date in Asia/Dhaka is strictly after the deadline date.
 * On the deadline day itself, the obligation is not yet overdue.
 */
export function isPastDeadline(
  dueIsoDate: string,
  todayDhakaIsoDate: string = getDhakaToday().isoDate
): boolean {
  assertValidIsoDate(dueIsoDate);
  assertValidIsoDate(todayDhakaIsoDate);
  return todayDhakaIsoDate > dueIsoDate;
}

const BN_DIGITS_MAP = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;
function toBnDigits(s: string | number): string {
  return String(s).replace(/\d/g, (d) => BN_DIGITS_MAP[Number(d)] ?? d);
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const BN_MONTH_NAMES = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
] as const;

export function getMonthName(month: number, locale: "en" | "bn" = "en"): string {
  return (locale === "bn" ? BN_MONTH_NAMES[month - 1] : MONTH_NAMES[month - 1]) ?? "";
}

export function formatMonthLabel(
  year: number,
  month: number,
  locale: "en" | "bn" = "en"
): string {
  getDaysInMonth(year, month);
  if (locale === "bn") {
    return `${BN_MONTH_NAMES[month - 1]} ${toBnDigits(year)}`;
  }
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatMonthShort(
  year: number,
  month: number,
  locale: "en" | "bn" = "en"
): string {
  getDaysInMonth(year, month);
  if (locale === "bn") {
    return `${BN_MONTH_NAMES[month - 1]} ${toBnDigits(year)}`;
  }
  const name = MONTH_NAMES[month - 1] ?? "";
  return `${name.slice(0, 3)} ${year}`;
}

const dhakaDisplayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: DHAKA_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dhakaPartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: DHAKA_TIMEZONE,
  day: "2-digit",
  month: "numeric",
  year: "numeric",
});

const dhakaDisplayDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: DHAKA_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

function formatBnDateFromParts(date: Date): string {
  const parts = dhakaPartsFormatter.formatToParts(date);
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const monthNum = Number(parts.find((p) => p.type === "month")?.value ?? "1");
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  return `${toBnDigits(day)} ${BN_MONTH_NAMES[monthNum - 1] ?? ""} ${toBnDigits(year)}`;
}

export function formatDhakaDate(
  isoDateOrTimestamp: string,
  locale: "en" | "bn" = "en"
): string {
  if (ISO_DATE_PATTERN.test(isoDateOrTimestamp)) {
    const [y, m, d] = isoDateOrTimestamp.split("-").map((v) => Number.parseInt(v, 10));
    if (y && m && d) {
      if (locale === "bn") {
        return `${toBnDigits(String(d).padStart(2, "0"))} ${BN_MONTH_NAMES[m - 1]} ${toBnDigits(y)}`;
      }
      const utcMidnight = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
      return dhakaDisplayDateFormatter.format(utcMidnight);
    }
  }
  const date = new Date(isoDateOrTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoDateOrTimestamp;
  }
  return locale === "bn"
    ? formatBnDateFromParts(date)
    : dhakaDisplayDateFormatter.format(date);
}

export function formatDhakaDateTime(
  isoTimestamp: string,
  locale: "en" | "bn" = "en"
): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  const formatted = dhakaDisplayDateTimeFormatter.format(date);
  return locale === "bn" ? `${toBnDigits(formatted)} (BST)` : `${formatted} (BST)`;
}

/**
 * Returns the calendar month bounds (YYYY-MM-01 .. YYYY-MM-lastDay) for an ISO date.
 */
export function getMonthBoundsFromIsoDate(isoDate: string): {
  year: number;
  month: number;
  yearMonth: string;
  monthStart: string;
  monthEnd: string;
} {
  assertValidIsoDate(isoDate);
  const [yearStr, monthStr] = isoDate.split("-");
  const year = Number.parseInt(yearStr ?? "0", 10);
  const month = Number.parseInt(monthStr ?? "0", 10);
  return {
    year,
    month,
    yearMonth: `${yearStr}-${monthStr}`,
    monthStart: getMonthStartIsoDate(year, month),
    monthEnd: getMonthEndIsoDate(year, month),
  };
}
