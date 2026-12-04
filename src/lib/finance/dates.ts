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

export function formatMonthLabel(year: number, month: number): string {
  getDaysInMonth(year, month);
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatMonthShort(year: number, month: number): string {
  getDaysInMonth(year, month);
  const name = MONTH_NAMES[month - 1] ?? "";
  return `${name.slice(0, 3)} ${year}`;
}

const dhakaDisplayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: DHAKA_TIMEZONE,
  day: "2-digit",
  month: "short",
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

export function formatDhakaDate(isoDateOrTimestamp: string): string {
  if (ISO_DATE_PATTERN.test(isoDateOrTimestamp)) {
    const [y, m, d] = isoDateOrTimestamp.split("-").map((v) => Number.parseInt(v, 10));
    if (y && m && d) {
      const utcMidnight = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
      return dhakaDisplayDateFormatter.format(utcMidnight);
    }
  }
  const date = new Date(isoDateOrTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoDateOrTimestamp;
  }
  return dhakaDisplayDateFormatter.format(date);
}

export function formatDhakaDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return `${dhakaDisplayDateTimeFormatter.format(date)} (BST)`;
}
