import { describe, expect, it } from "vitest";
import {
  MONTHLY_CONTRIBUTION_POISHA,
  addPoisha,
  formatBdt,
  parseBdtToPoisha,
  poishaToDecimalString,
  subtractPoisha,
  sumPoisha,
} from "@/lib/finance/money";
import {
  addMonths,
  getDaysInMonth,
  getDhakaToday,
  getMonthBoundsFromIsoDate,
  getMonthEndIsoDate,
  isLeapYear,
  isPastDeadline,
} from "@/lib/finance/dates";
import {
  formatDepositMonthDuplicateMessage,
  translateFeedback,
} from "@/lib/i18n/feedback";
import {
  calculateRemainingPoisha,
  deriveContributionStatus,
} from "@/lib/finance/contributions";
import { poishaToBanglaWords, poishaToEnglishWords } from "@/lib/finance/words";

describe("money arithmetic (poisha precision, zero float drift)", () => {
  it("parses and formats exact decimals without IEEE-754 drift", () => {
    const a = parseBdtToPoisha("0.1");
    const b = parseBdtToPoisha("0.20");
    const sum = addPoisha(a, b);
    expect(sum).toBe(30);
    expect(poishaToDecimalString(sum)).toBe("0.30");
  });

  it("handles commas and large BDT values safely", () => {
    const p = parseBdtToPoisha("1,25,000.50");
    expect(p).toBe(12_500_050);
    expect(poishaToDecimalString(p)).toBe("125000.50");
    expect(formatBdt(p)).toBe("৳1,25,000.50");
  });

  it("formats whole numbers cleanly and negative balances clearly", () => {
    expect(formatBdt(500_000)).toBe("৳5,000");
    expect(formatBdt(500_000, { alwaysShowDecimals: true })).toBe("৳5,000.00");
    expect(formatBdt(-250_050)).toBe("-৳2,500.50");
    expect(formatBdt(0)).toBe("৳0");
  });

  it("rejects invalid inputs and >2 decimal precision", () => {
    expect(() => parseBdtToPoisha("")).toThrow();
    expect(() => parseBdtToPoisha("abc")).toThrow();
    expect(() => parseBdtToPoisha("10.123")).toThrow();
    expect(parseBdtToPoisha("10.500")).toBe(1050);
  });

  it("sums and subtracts cleanly", () => {
    const total = sumPoisha([200_000, 300_000]);
    expect(total).toBe(MONTHLY_CONTRIBUTION_POISHA);
    expect(subtractPoisha(750_000, 500_000)).toBe(250_000);
  });
});

describe("Asia/Dhaka calendar and month-end deadlines", () => {
  it("handles leap years and February accurately", () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(2100)).toBe(false);

    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getMonthEndIsoDate(2024, 2)).toBe("2024-02-29");
    expect(getMonthEndIsoDate(2026, 2)).toBe("2026-02-28");
  });

  it("handles 30/31 day months and year boundary transitions", () => {
    expect(getMonthEndIsoDate(2026, 11)).toBe("2026-11-30");
    expect(getMonthEndIsoDate(2026, 12)).toBe("2026-12-31");
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("evaluates Asia/Dhaka date independent of runtime timezone", () => {
    // 2026-02-28T18:30:00Z is 2026-03-01 00:30 in Asia/Dhaka (+06:00)
    const utcMoment = new Date("2026-02-28T18:30:00.000Z");
    const dhaka = getDhakaToday(utcMoment);
    expect(dhaka.isoDate).toBe("2026-03-01");
    expect(isPastDeadline("2026-02-28", dhaka.isoDate)).toBe(true);

    // 2026-02-28T17:59:59Z is 2026-02-28 23:59:59 in Asia/Dhaka
    const beforeMidnight = new Date("2026-02-28T17:59:59.000Z");
    expect(isPastDeadline("2026-02-28", getDhakaToday(beforeMidnight).isoDate)).toBe(false);
  });
});

describe("derived contribution statuses", () => {
  it("derives PENDING, PARTIAL, PAID, and OVERDUE accurately", () => {
    const dueFebLeap = getMonthEndIsoDate(2024, 2); // 2024-02-29

    // On deadline day: 0 -> PENDING, partial -> PARTIAL, full -> PAID
    expect(
      deriveContributionStatus({
        expectedPoisha: 500_000,
        approvedAllocatedPoisha: 0,
        dueIsoDate: dueFebLeap,
        todayDhakaIsoDate: "2024-02-29",
      })
    ).toBe("PENDING");

    expect(
      deriveContributionStatus({
        expectedPoisha: 500_000,
        approvedAllocatedPoisha: 200_000,
        dueIsoDate: dueFebLeap,
        todayDhakaIsoDate: "2024-02-29",
      })
    ).toBe("PARTIAL");

    expect(
      deriveContributionStatus({
        expectedPoisha: 500_000,
        approvedAllocatedPoisha: 500_000,
        dueIsoDate: dueFebLeap,
        todayDhakaIsoDate: "2024-02-29",
      })
    ).toBe("PAID");

    // Day after leap-year deadline: < 5000 is OVERDUE; >= 5000 remains PAID
    expect(
      deriveContributionStatus({
        expectedPoisha: 500_000,
        approvedAllocatedPoisha: 0,
        dueIsoDate: dueFebLeap,
        todayDhakaIsoDate: "2024-03-01",
      })
    ).toBe("OVERDUE");

    expect(
      deriveContributionStatus({
        expectedPoisha: 500_000,
        approvedAllocatedPoisha: 499_900,
        dueIsoDate: dueFebLeap,
        todayDhakaIsoDate: "2024-03-01",
      })
    ).toBe("OVERDUE");

    expect(
      deriveContributionStatus({
        expectedPoisha: 500_000,
        approvedAllocatedPoisha: 500_000,
        dueIsoDate: dueFebLeap,
        todayDhakaIsoDate: "2024-03-01",
      })
    ).toBe("PAID");
  });

  it("calculates remaining balance safely without negative values", () => {
    expect(calculateRemainingPoisha(500_000, 200_000)).toBe(300_000);
    expect(calculateRemainingPoisha(500_000, 600_000)).toBe(0);
  });

  it("formats poisha into English South-Asian Taka words", () => {
    expect(poishaToEnglishWords(0)).toBe("Zero Taka Only");
    expect(poishaToEnglishWords(5_000_000)).toBe("Fifty Thousand Taka Only");
    expect(poishaToEnglishWords(15_500_000)).toBe(
      "One Lakh Fifty-Five Thousand Taka Only"
    );
    expect(poishaToEnglishWords(150_050)).toBe(
      "One Thousand Five Hundred Taka and Fifty Poisha Only"
    );
  });

  it("formats Bangla BDT numerals and Bangla South-Asian Taka words", () => {
    expect(formatBdt(500_000, { locale: "bn" })).toBe("৳৫,০০০");
    expect(formatBdt(10_000_050, { locale: "bn" })).toBe("৳১,০০,০০০.৫০");
    expect(poishaToBanglaWords(0)).toBe("শূন্য টাকা মাত্র");
    expect(poishaToBanglaWords(5_000_000)).toBe("পঞ্চাশ হাজার টাকা মাত্র");
    expect(poishaToBanglaWords(15_500_000)).toBe("এক লক্ষ পঞ্চান্ন হাজার টাকা মাত্র");
  });

  it("computes calendar month bounds and localized duplicate deposit warnings", () => {
    expect(getMonthBoundsFromIsoDate("2026-12-12")).toEqual({
      year: 2026,
      month: 12,
      yearMonth: "2026-12",
      monthStart: "2026-12-01",
      monthEnd: "2026-12-31",
    });

    expect(
      formatDepositMonthDuplicateMessage("2026-12", "APPROVED", "bn")
    ).toBe("আপনার ডিসেম্বর ২০২৬ মাসের টাকা ইতিমধ্যে জমা হয়েছে।");

    expect(
      formatDepositMonthDuplicateMessage("2026-12", "PENDING", "en", "Karim")
    ).toBe("Karim already has a pending deposit for December 2026.");

    expect(
      translateFeedback("ALREADY_DEPOSITED_FOR_MONTH:2026-12", "bn")
    ).toBe("আপনার ডিসেম্বর ২০২৬ মাসের টাকা ইতিমধ্যে জমা হয়েছে।");
  });
});
