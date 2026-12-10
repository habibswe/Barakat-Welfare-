import * as React from "react";
import { formatLocalizedNumber } from "@/lib/finance/money";
import type { AppLocale } from "@/lib/i18n/types";

export interface ArticleSection {
  numberBn: string;
  numberEn: string;
  titleBn: string;
  titleEn: string;
  itemsBn: Array<{ text: string; badge?: string }>;
  itemsEn: Array<{ text: string; badge?: string }>;
}

export function buildConstitutionArticles(
  monthlyAmountFormatted: string,
  dueDay: number
): ArticleSection[] {
  const dueDayBn = formatLocalizedNumber(dueDay, "bn");
  const dueDayEn = formatLocalizedNumber(dueDay, "en");

  return [
    {
      numberBn: "১",
      numberEn: "1",
      titleBn: "নাম, ঠিকানা ও প্রতিষ্ঠাকাল",
      titleEn: "Name, Address & Establishment",
      itemsBn: [
        { text: "সমিতির নাম: বারাকাত ওয়েলফেয়ার সোসাইটি।" },
        { text: "ঠিকানা: সাবালিয়া, টাঙ্গাইল সদর।" },
        { text: "প্রতিষ্ঠাকাল: ০১ / ০৮ / ২০২৬।" },
      ],
      itemsEn: [
        { text: "Society Name: Barakat Welfare Society." },
        { text: "Address: Sabalia, Tangail Sadar." },
        { text: "Established: 01 / 08 / 2026." },
      ],
    },
    {
      numberBn: "২",
      numberEn: "2",
      titleBn: "সমিতির উদ্দেশ্য",
      titleEn: "Objectives of the Society",
      itemsBn: [
        { text: "সদস্যদের মধ্যে ঐক্য, ভ্রাতৃত্ব ও পারস্পরিক সহযোগিতা বৃদ্ধি করা।" },
        { text: "সদস্যদের সঞ্চয়ের অভ্যাস তৈরি করে সামাজিক এবং আর্থিক উন্নয়নে কাজ করা।" },
      ],
      itemsEn: [
        { text: "Foster unity, brotherhood, and mutual cooperation among members." },
        {
          text: "Build a disciplined savings habit to support members' social and financial growth.",
        },
      ],
    },
    {
      numberBn: "৩",
      numberEn: "3",
      titleBn: "সদস্য হওয়ার নিয়ম ও সদস্যপদ বাতিল",
      titleEn: "Membership Eligibility & Cancellation",
      itemsBn: [
        { text: "বয়স কমপক্ষে ১৮ বছর হতে হবে।" },
        { text: "এলাকার স্থায়ী বাসিন্দা অথবা সমিতির উদ্দেশ্যের সাথে একমত হতে হবে।" },
        { text: "নির্ধারিত ফরম পূরণ করে সভাপতি বা সম্পাদকের কাছে আবেদন করতে হবে।" },
        { text: "কার্যকরী কমিটির অনুমোদন সাপেক্ষে সদস্যপদ কার্যকর হবে।" },
        {
          text: "কোনো সদস্য সমিতির ক্ষতি করে এমন কাজ করলে কমিটির সিদ্ধান্তে সদস্যপদ বাতিল হবে।",
        },
        {
          text: "সদস্যপদ বাতিল হলে উক্ত সদস্য কেবল তাঁর যাচাইকৃত মূল জমা টাকা ফেরত পাবেন; কোনো লভ্যাংশ পাবেন না।",
          badge: "সদস্য প্রস্তাবনা",
        },
      ],
      itemsEn: [
        { text: "Applicant must be at least 18 years of age." },
        { text: "Must be a local resident or aligned with the objectives of the society." },
        { text: "Must apply via the prescribed form to the President or General Secretary." },
        { text: "Membership takes effect upon approval by the Executive Committee." },
        {
          text: "If any member acts against the society's interest, membership may be cancelled by committee decision.",
        },
        {
          text: "Upon membership cancellation, the member receives only their verified principal deposits with no profit or dividend.",
          badge: "Member Proposal",
        },
      ],
    },
    {
      numberBn: "৪",
      numberEn: "4",
      titleBn: "চাঁদা, তহবিল ও লেনদেন নীতিমালা",
      titleEn: "Contributions, Fund & Payment Rules",
      itemsBn: [
        {
          text: `মাসিক চাঁদা ${monthlyAmountFormatted} (প্রতি মাসের ${dueDayBn} তারিখের মধ্যে জমা দিতে হবে)।`,
        },
        {
          text: "কেউ সরাসরি হাতে বা ব্যাংকে জমা দিতে না পেরে বিকাশ বা নগদে পাঠালে অবশ্যই ক্যাশ-আউট খরচসহ টাকা পাঠাতে হবে।",
          badge: "সদস্য প্রস্তাবনা",
        },
        { text: "টানা ৬ মাস চাঁদা না দিলে সদস্যপদ স্থগিত (Suspended) থাকবে।" },
        { text: "সমিতির তহবিল সভাপতি ও কোষাধ্যক্ষের যৌথ স্বাক্ষরে ব্যাংকে জমা থাকবে।" },
        { text: "তহবিল থেকে কোনো টাকা উত্তোলনের জন্য কমিটির অনুমোদন বাধ্যতামূলক।" },
      ],
      itemsEn: [
        {
          text: `Monthly contribution is ${monthlyAmountFormatted}, payable by the ${dueDayEn}th of each month.`,
        },
        {
          text: "If sending via bKash or Nagad instead of cash or bank deposit, the sender must include all cash-out/transfer charges.",
          badge: "Member Proposal",
        },
        { text: "Six (6) consecutive unpaid months will place membership under suspension review." },
        { text: "Society funds shall be held in a joint bank account of the President and Treasurer." },
        { text: "Committee approval is mandatory before withdrawing any funds." },
      ],
    },
    {
      numberBn: "৫",
      numberEn: "5",
      titleBn: "কার্যকরী কমিটি (মেয়াদ: ২ বছর)",
      titleEn: "Executive Committee (Term: 2 Years)",
      itemsBn: [
        { text: "সভাপতি (১ জন), সহ-সভাপতি (১ জন), সাধারণ সম্পাদক (১ জন), সহ-সম্পাদক (১ জন)।" },
        { text: "কোষাধ্যক্ষ (১ জন), অডিট সম্পাদক (৩ জন), ধর্ম বিষয়ক সম্পাদক (১ জন)।" },
        { text: "কমিটি নির্বাচনের মাধ্যমে অথবা সবার সম্মতিতে গঠিত হবে।" },
        { text: "কোনো পদ শূন্য হলে কমিটি নতুন কাউকে দায়িত্ব দিতে পারবে।" },
      ],
      itemsEn: [
        { text: "President (1), Vice President (1), General Secretary (1), Joint Secretary (1)." },
        { text: "Treasurer (1), Audit Secretary (3), Religious Affairs Secretary (1)." },
        { text: "The committee is formed through election or unanimous consensus." },
        { text: "If any position becomes vacant, the committee may appoint a replacement." },
      ],
    },
    {
      numberBn: "৬",
      numberEn: "6",
      titleBn: "দায়িত্বসমূহ",
      titleEn: "Roles & Responsibilities",
      itemsBn: [
        { text: "সভাপতি: সভা পরিচালনা করা এবং সমিতির প্রতিনিধিত্ব করা।" },
        { text: "সাধারণ সম্পাদক: সভা ডাকা, রেজুলেশন লেখা এবং সার্বিক পরিচালনা।" },
        { text: "কোষাধ্যক্ষ: টাকা-পয়সার হিসাব রাখা, রশিদ দেওয়া এবং প্রতি মাসে হিসাব পেশ করা।" },
      ],
      itemsEn: [
        { text: "President: Preside over meetings and represent the society." },
        { text: "General Secretary: Convene meetings, record resolutions, and oversee operations." },
        { text: "Treasurer: Maintain financial accounts, issue receipts, and present monthly statements." },
      ],
    },
    {
      numberBn: "৭",
      numberEn: "7",
      titleBn: "সভা ও সিদ্ধান্ত গ্রহণ",
      titleEn: "Meetings & Quorum",
      itemsBn: [
        { text: "মাসিক সভা: মাসে ১ বার।" },
        { text: "জরুরি সভা: প্রয়োজনে যেকোনো সময় ডাকা যাবে।" },
        { text: "বার্ষিক সাধারণ সভা (AGM): বছরে ১ বার হিসাব-নিকাশ ও নতুন কমিটি গঠনের জন্য।" },
        { text: "মোট সদস্যের অর্ধেকের বেশি উপস্থিত থাকলে সভা বৈধ (Quorum) হবে ও সংখ্যাগরিষ্ঠ ভোটে সিদ্ধান্ত নেওয়া হবে।" },
      ],
      itemsEn: [
        { text: "Monthly Meeting: Once every month." },
        { text: "Emergency Meeting: May be called anytime as required." },
        { text: "Annual General Meeting (AGM): Once a year for annual accounts and new committee formation." },
        { text: "More than 50% member attendance forms quorum; decisions pass by majority vote." },
      ],
    },
    {
      numberBn: "৮",
      numberEn: "8",
      titleBn: "ঋণ ও সাহায্য নীতিমালা",
      titleEn: "Loan & Welfare Assistance Policy",
      itemsBn: [
        { text: "কমপক্ষে ৬ মাস নিয়মিত চাঁদা দেওয়া সদস্য ঋণ বা সাহায্যের জন্য আবেদন করতে পারবেন।" },
        { text: "ঋণের পরিমাণ ও পরিশোধের সময়সীমা কমিটি নির্ধারণ করবে।" },
        { text: "কোনো সদস্য ইচ্ছাকৃতভাবে টাকা পরিশোধ না করলে কমিটি তাঁর বিরুদ্ধে ব্যবস্থা নেবে।" },
      ],
      itemsEn: [
        { text: "Members with at least 6 months of regular contributions may apply for a loan or assistance." },
        { text: "The committee determines loan limits and repayment schedules." },
        { text: "Committee action will be taken against intentional default." },
      ],
    },
    {
      numberBn: "৯",
      numberEn: "9",
      titleBn: "শৃঙ্খলা",
      titleEn: "Discipline & Code of Conduct",
      itemsBn: [
        { text: "সভায় খারাপ আচরণ, ঝগড়া বা সমিতির বদনাম করা সম্পূর্ণ নিষেধ।" },
        { text: "প্রথমবার সতর্ক করা হবে; দ্বিতীয়বার জরিমানা বা সদস্যপদ বাতিল হতে পারে।" },
        { text: "সকল সদস্যকে একে অপরের প্রতি সম্মান প্রদর্শন করতে হবে।" },
      ],
      itemsEn: [
        { text: "Misconduct, quarreling in meetings, or defaming the society is strictly prohibited." },
        { text: "First offense incurs a warning; repeated offenses may result in fines or cancellation." },
        { text: "All members must treat each other with mutual respect." },
      ],
    },
    {
      numberBn: "১০",
      numberEn: "10",
      titleBn: "হিসাব নিরীক্ষা (অডিট)",
      titleEn: "Financial Audit",
      itemsBn: [
        { text: "প্রতি ৬ মাস বা ১ বছর পর পর হিসাব অডিট করতে হবে।" },
        { text: "অডিটের দায়িত্বে থাকবেন সভাপতি ব্যতীত অন্য ৩ জন অডিট সম্পাদক।" },
      ],
      itemsEn: [
        { text: "Accounts must be audited every 6 months or annually." },
        { text: "Audits are conducted by 3 Audit Secretaries excluding the President." },
      ],
    },
    {
      numberBn: "১১",
      numberEn: "11",
      titleBn: "নীতিমালা পরিবর্তন ও বিলুপ্তি",
      titleEn: "Amendments & Dissolution",
      itemsBn: [
        { text: "এই নীতিমালা পরিবর্তন করতে হলে বার্ষিক সাধারণ সভায় ২/৩ ভাগ সদস্যের সম্মতি লাগবে।" },
      ],
      itemsEn: [
        { text: "Amending this constitution requires a 2/3 majority vote at the Annual General Meeting." },
      ],
    },
  ];
}

export function ConstitutionArticlesGrid({
  lang,
  monthlyAmountFormatted,
  monthlyDueDay,
  forPrint = false,
}: {
  lang: AppLocale;
  monthlyAmountFormatted: string;
  monthlyDueDay: number;
  forPrint?: boolean;
}) {
  const articles = React.useMemo(
    () => buildConstitutionArticles(monthlyAmountFormatted, monthlyDueDay),
    [monthlyAmountFormatted, monthlyDueDay]
  );

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {articles.map((article) => {
        const items = lang === "bn" ? article.itemsBn : article.itemsEn;
        const num = lang === "bn" ? article.numberBn : article.numberEn;
        const title = lang === "bn" ? article.titleBn : article.titleEn;

        return (
          <section
            key={article.numberEn}
            className={`break-inside-avoid rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_28px_-16px_rgba(46,42,133,0.14)] dark:border-[#1F2937] dark:bg-[#151A25] ${
              forPrint ? "print:border-slate-200 print:bg-slate-50/40 print:shadow-none" : ""
            }`}
          >
            <div
              className={`flex items-center gap-2.5 border-b border-slate-100 pb-2.5 dark:border-[#1F2937] ${
                forPrint ? "print:border-slate-200" : ""
              }`}
            >
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#2E2A85] text-xs font-bold text-white dark:bg-[#4F46E5]">
                {num}
              </span>
              <h3
                className={`text-[14.5px] font-bold text-slate-900 dark:text-white ${
                  forPrint ? "print:text-slate-900" : ""
                }`}
              >
                {title}
              </h3>
            </div>
            <ul
              className={`mt-3 space-y-2 text-[13.5px] leading-relaxed text-slate-600 dark:text-slate-300 ${
                forPrint ? "print:text-slate-700" : ""
              }`}
            >
              {items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E2A85] dark:bg-[#A5B4FC]" />
                  <span>
                    {item.text}
                    {item.badge ? (
                      <span
                        className={`ml-2 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30 ${
                          forPrint ? "print:bg-amber-100 print:text-amber-800" : ""
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
