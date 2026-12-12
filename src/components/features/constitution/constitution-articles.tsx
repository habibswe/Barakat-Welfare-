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
      titleBn: "নাম ও ঠিকানা",
      titleEn: "Name & Address",
      itemsBn: [
        { text: "নাম: বারাকাত ওয়েলফেয়ার সোসাইটি।" },
        { text: "ঠিকানা: সাবালিয়া, টাঙ্গাইল সদর।" },
        { text: "প্রতিষ্ঠাকাল: ০১ / ০৮ / ২০২৬ ইং।" },
      ],
      itemsEn: [
        { text: "Name: Barakat Welfare Society." },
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
          text: "Build a savings habit among members to work for social and financial development.",
        },
      ],
    },
    {
      numberBn: "৩",
      numberEn: "3",
      titleBn: "সদস্য হওয়ার নিয়ম",
      titleEn: "Membership Rules",
      itemsBn: [
        { text: "সমিতির উদ্দেশ্যের সাথে একমত হতে হবে।" },
        { text: "সভাপতি / সম্পাদকের কাছে আবেদন করতে হবে।" },
        { text: "কার্যকরী কমিটির অনুমোদন সাপেক্ষে সদস্যপদ পাবে।" },
        {
          text: "কোনো সদস্য সমিতির ক্ষতি করে এমন কাজ করলে কমিটির সিদ্ধান্তে সদস্যপদ বাতিল হবে।",
        },
      ],
      itemsEn: [
        { text: "Must agree with the objectives of the society." },
        { text: "Must apply to the President / Secretary." },
        { text: "Membership will be granted subject to Executive Committee approval." },
        {
          text: "If any member acts against the society's interest, membership will be cancelled by committee decision.",
        },
      ],
    },
    {
      numberBn: "৪",
      numberEn: "4",
      titleBn: "চাঁদা ও তহবিল",
      titleEn: "Contributions & Fund",
      itemsBn: [
        {
          text: `মাসিক চাঁদা: ${monthlyAmountFormatted}, প্রতি মাসের ${dueDayBn} তারিখের মধ্যে জমা দিতে হবে।`,
        },
        { text: "টানা ৬ মাস চাঁদা না দিলে সদস্যপদ স্থগিত থাকবে।" },
        { text: "সমিতির তহবিল সভাপতি ও কোষাধ্যক্ষের যৌথ স্বাক্ষরে ব্যাংকে জমা থাকবে।" },
        { text: "কোনো টাকা তোলার জন্য কমিটির অনুমোদন লাগবে।" },
      ],
      itemsEn: [
        {
          text: `Monthly contribution: ${monthlyAmountFormatted}, payable by the ${dueDayEn}th of each month.`,
        },
        { text: "Failure to pay for 6 consecutive months will suspend membership." },
        { text: "Society funds shall be kept in a bank under the joint signature of the President and Treasurer." },
        { text: "Committee approval is required to withdraw any money." },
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
        { text: "কমিটি সবার সম্মতিতে গঠিত হবে।" },
        { text: "কোনো পদ শূন্য হলে কমিটি নতুন কাউকে দায়িত্ব দিতে পারবে।" },
      ],
      itemsEn: [
        { text: "President (1), Vice President (1), General Secretary (1), Joint Secretary (1)." },
        { text: "Treasurer (1), Audit Secretary (3), Religious Affairs Secretary (1)." },
        { text: "The committee will be formed with everyone's consensus." },
        { text: "If any position becomes vacant, the committee may assign someone new." },
      ],
    },
    {
      numberBn: "৬",
      numberEn: "6",
      titleBn: "দায়িত্বসমূহ",
      titleEn: "Responsibilities",
      itemsBn: [
        { text: "সভাপতি: সভা পরিচালনা করা, সমিতির প্রতিনিধিত্ব করা।" },
        { text: "সম্পাদক: সভা ডাকা, রেজুলেশন লেখা, সার্বিক পরিচালনা।" },
        { text: "কোষাধ্যক্ষ: টাকা-পয়সার হিসাব রাখা, মাসে একবার PDF File আকারে হিসাব পেশ করা।" },
      ],
      itemsEn: [
        { text: "President: Preside over meetings and represent the society." },
        { text: "Secretary: Call meetings, write resolutions, and oversee overall operations." },
        { text: "Treasurer: Maintain financial accounts and present monthly accounts as a PDF file once a month." },
      ],
    },
    {
      numberBn: "৭",
      numberEn: "7",
      titleBn: "সভা",
      titleEn: "Meetings",
      itemsBn: [
        { text: "মাসিক সভা: মাসে ১ বার।" },
        { text: "জরুরি সভা: প্রয়োজনে যেকোনো সময় ডাকা যাবে।" },
        { text: "বার্ষিক সাধারণ সভা: বছরে ১ বার, হিসাব-নিকাশ ও নতুন কমিটি গঠনের জন্য।" },
        { text: "মোট সদস্যের অর্ধেকের বেশি উপস্থিত থাকলে সভা বৈধ হবে।" },
        { text: "সিদ্ধান্ত সংখ্যাগরিষ্ঠ ভোটে নেওয়া হবে।" },
      ],
      itemsEn: [
        { text: "Monthly Meeting: Once a month." },
        { text: "Emergency Meeting: Can be called anytime if necessary." },
        { text: "Annual General Meeting: Once a year, for accounting and forming a new committee." },
        { text: "A meeting is valid if more than half of the total members are present." },
        { text: "Decisions will be taken by majority vote." },
      ],
    },
    {
      numberBn: "৮",
      numberEn: "8",
      titleBn: "শৃঙ্খলা",
      titleEn: "Discipline",
      itemsBn: [
        { text: "সভায় খারাপ আচরণ, সমিতির বদনাম করা নিষেধ।" },
        { text: "সকল সদস্য একে অপরকে সম্মান করতে হবে।" },
      ],
      itemsEn: [
        { text: "Misbehavior in meetings and defaming the society are prohibited." },
        { text: "All members must respect each other." },
      ],
    },
    {
      numberBn: "৯",
      numberEn: "9",
      titleBn: "হিসাব নিরীক্ষা",
      titleEn: "Financial Audit",
      itemsBn: [
        { text: "বছরে ১ বার হিসাব অডিট করতে হবে।" },
        { text: "অডিটের দায়িত্বে থাকবে সভাপতি ছাড়া অন্য ৩ জন সদস্য।" },
      ],
      itemsEn: [
        { text: "Accounts must be audited once a year." },
        { text: "Three members other than the President will be responsible for the audit." },
      ],
    },
    {
      numberBn: "১০",
      numberEn: "10",
      titleBn: "নীতিমালা পরিবর্তন ও বিলুপ্তি",
      titleEn: "Amendments & Dissolution",
      itemsBn: [
        { text: "এই নীতিমালা পরিবর্তন করতে হলে বার্ষিক সাধারণ সভায় ২/৩ ভাগ সদস্যের সম্মতি লাগবে।" },
      ],
      itemsEn: [
        { text: "To amend this constitution, approval of 2/3 of the members at the Annual General Meeting is required." },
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
