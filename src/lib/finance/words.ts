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

const BN_0_TO_99 = [
  "শূন্য", "এক", "দুই", "তিন", "চার", "পাঁচ", "ছয়", "সাত", "আট", "নয়",
  "দশ", "এগারো", "বারো", "তেরো", "চৌদ্দ", "পনেরো", "ষোল", "সতেরো", "আঠারো", "উনিশ",
  "বিশ", "একুশ", "বাইশ", "তেইশ", "চব্বিশ", "পঁচিশ", "ছাব্বিশ", "সাতাশ", "আটাশ", "ঊনত্রিশ",
  "ত্রিশ", "একত্রিশ", "বত্রিশ", "তেত্রিশ", "চৌত্রিশ", "পঁয়ত্রিশ", "ছত্রিশ", "সাঁইত্রিশ", "আটত্রিশ", "ঊনচল্লিশ",
  "চল্লিশ", "একচল্লিশ", "বিয়াল্লিশ", "তেতাল্লিশ", "চুয়াল্লিশ", "পঁয়তাল্লিশ", "ছেচল্লিশ", "সাতচল্লিশ", "আটচল্লিশ", "ঊনপঞ্চাশ",
  "পঞ্চাশ", "একান্ন", "বায়ান্ন", "তিপ্পান্ন", "চুয়ান্ন", "পঞ্চান্ন", "ছাপ্পান্ন", "সাতান্ন", "আটান্ন", "ঊনষাট",
  "ষাট", "একষট্টি", "বাষট্টি", "তেষট্টি", "চৌষট্টি", "পঁয়ষট্টি", "ছেষট্টি", "সাতষট্টি", "আটষট্টি", "ঊনসত্তর",
  "সত্তর", "একাত্তর", "বাহাত্তর", "তিয়াত্তর", "চুয়াত্তর", "পঁচাত্তর", "ছিয়াত্তর", "সাতাত্তর", "আটাত্তর", "ঊনআশি",
  "আশি", "একাশি", "বিরাশি", "তিরাশি", "চুরাশি", "পঁচাশি", "ছিয়াশি", "সাতাশি", "আটাশি", "ঊননব্বই",
  "নব্বই", "একানব্বই", "বিরানব্বই", "তিরানব্বই", "চুরানব্বই", "পঁচানব্বই", "ছিয়ানব্বই", "সাতানব্বই", "আটানব্বই", "নিরানব্বই",
] as const;

function threeDigitsBangla(n: number): string {
  if (n === 0) return "";
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(`${BN_0_TO_99[hundreds]} শত`);
  if (rem > 0) parts.push(BN_0_TO_99[rem] ?? "");
  return parts.join(" ");
}

function integerToBanglaWords(amount: number): string {
  if (amount === 0) return "শূন্য";
  const parts: string[] = [];
  let rem = amount;

  const crore = Math.floor(rem / 10_000_000);
  rem %= 10_000_000;
  if (crore > 0) parts.push(`${integerToBanglaWords(crore)} কোটি`);

  const lakh = Math.floor(rem / 100_000);
  rem %= 100_000;
  if (lakh > 0) parts.push(`${BN_0_TO_99[lakh]} লক্ষ`);

  const thousand = Math.floor(rem / 1_000);
  rem %= 1_000;
  if (thousand > 0) parts.push(`${BN_0_TO_99[thousand]} হাজার`);

  if (rem > 0) parts.push(threeDigitsBangla(rem));
  return parts.join(" ");
}

export function poishaToBanglaWords(poisha: number): string {
  if (!Number.isSafeInteger(poisha)) {
    throw new Error(`Unsafe poisha amount: ${poisha}`);
  }
  if (poisha === 0) return "শূন্য টাকা মাত্র";
  const isNegative = poisha < 0;
  const abs = Math.abs(poisha);
  const taka = Math.trunc(abs / 100);
  const remPoisha = abs % 100;

  const segments: string[] = [];
  if (taka > 0) segments.push(`${integerToBanglaWords(taka)} টাকা`);
  if (remPoisha > 0) segments.push(`${BN_0_TO_99[remPoisha]} পয়সা`);
  return `${isNegative ? "মাইনাস " : ""}${segments.join(" ")} মাত্র`;
}
