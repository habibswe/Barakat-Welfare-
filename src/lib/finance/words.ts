/**
 * Converts integer poisha into English words using South Asian / Bangladeshi
 * numbering (Thousand, Lakh, Crore), e.g.:
 *   5000000 poisha (৳50,000)   -> "Fifty Thousand Taka Only"
 *   15500000 poisha (৳1,55,000) -> "One Lakh Fifty-Five Thousand Taka Only"
 */

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
] as const;

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
] as const;

function twoDigitsToWords(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n] ?? "";
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones > 0 ? `${TENS[tens]}-${ONES[ones]}` : `${TENS[tens]}`;
}

function threeDigitsToWords(n: number): string {
  if (n === 0) return "";
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`);
  }
  if (rem > 0) {
    parts.push(twoDigitsToWords(rem));
  }
  return parts.join(" ");
}

export function integerToSouthAsianWords(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`Invalid non-negative integer for words: ${amount}`);
  }
  if (amount === 0) return "Zero";

  const parts: string[] = [];
  let rem = amount;

  const crore = Math.floor(rem / 10_000_000);
  rem %= 10_000_000;
  if (crore > 0) {
    parts.push(`${integerToSouthAsianWords(crore)} Crore`);
  }

  const lakh = Math.floor(rem / 100_000);
  rem %= 100_000;
  if (lakh > 0) {
    parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  }

  const thousand = Math.floor(rem / 1_000);
  rem %= 1_000;
  if (thousand > 0) {
    parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  }

  if (rem > 0) {
    parts.push(threeDigitsToWords(rem));
  }

  return parts.join(" ");
}

export function poishaToEnglishWords(poisha: number): string {
  if (!Number.isSafeInteger(poisha)) {
    throw new Error(`Unsafe poisha amount: ${poisha}`);
  }
  if (poisha === 0) {
    return "Zero Taka Only";
  }

  const isNegative = poisha < 0;
  const abs = Math.abs(poisha);
  const taka = Math.trunc(abs / 100);
  const remPoisha = abs % 100;

  const segments: string[] = [];
  if (taka > 0) {
    segments.push(`${integerToSouthAsianWords(taka)} Taka`);
  }
  if (remPoisha > 0) {
    segments.push(`${twoDigitsToWords(remPoisha)} Poisha`);
  }

  const prefix = isNegative ? "Minus " : "";
  return `${prefix}${segments.join(" and ")} Only`;
}
