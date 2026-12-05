import { redirect } from "next/navigation";
import Image from "next/image";
import { getAuthContext } from "@/lib/auth/guards";
import { isAdminRole } from "@/types/domain";

export default async function HomePage() {
  const ctx = await getAuthContext();

  // If user is logged in and has an active/valid membership, redirect to dashboard
  if (ctx) {
    if (isAdminRole(ctx.role)) {
      redirect("/admin/dashboard");
    }
    redirect("/dashboard");
  }

  // If user is NOT logged in, show the bilingual landing page directly at root (http://localhost:3000/)
  return (
    <html lang="bn" className="scroll-smooth">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Barakat Welfare Society — Transparent Financial Ledger & Welfare Management</title>
        <meta name="description" content="Invitation-only, auditable financial record-keeping ledger for managing monthly member contributions, deposits, expenses, and bank reconciliations." />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <style dangerouslySetInnerHTML={{ __html: `
          body { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; }
          .emerald-gradient { background: linear-gradient(135deg, #047857 0%, #065f46 100%); }
          .emerald-glow { box-shadow: 0 10px 30px -5px rgba(4, 120, 87, 0.3); }
          .glass-card { background: rgba(255, 255, 255, 0.9); backdrop-filter: blur(12px); border: 1px solid rgba(226, 232, 240, 0.8); }
        ` }} />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased selection:bg-emerald-600 selection:text-white">

        {/* Header / Navbar */}
        <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center p-1 shadow-sm overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="Barakat Welfare Society Logo"
                  width={44}
                  height={44}
                  className="object-contain rounded-full"
                />
              </div>
              <div>
                <span className="block font-extrabold text-lg text-slate-900 tracking-tight">Barakat Welfare Society</span>
                <span className="block text-xs font-semibold text-emerald-700 tracking-wide uppercase">বারাকাত ওয়েলফেয়ার সোসাইটি</span>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
              <a href="#overview" className="hover:text-emerald-700 transition">পরিচিতি</a>
              <a href="#features" className="hover:text-emerald-700 transition">বৈশিষ্ট্যসমূহ</a>
              <a href="#roles" className="hover:text-emerald-700 transition">ব্যবহারকারী ও রোল</a>
              <a href="/docs/user-guide.html" target="_blank" className="hover:text-emerald-700 transition flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
                <span>📖 ইউজার গাইড (Walkthrough)</span>
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <a href="/docs/user-guide.html" target="_blank" className="md:hidden text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                গাইড
              </a>
              <a href="/login" className="emerald-gradient text-white px-5 py-2.5 rounded-xl text-sm font-bold emerald-glow hover:opacity-95 transition flex items-center gap-2">
                <span>লগইন করুন</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
              </a>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32 bg-gradient-to-b from-emerald-900/5 via-slate-50 to-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-3xl mx-auto">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 mb-6 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                স্বচ্ছ ও নিখুঁত আর্থিক খাতা (Invitation-Only Auditable Ledger)
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
                সোসাইটির আর্থিক ব্যবস্থাপনা এখন আরও <span className="text-emerald-700">স্বচ্ছ ও নির্ভরযোগ্য</span>
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-slate-600 leading-relaxed">
                বারাকাত ওয়েলফেয়ার সোসাইটির মাসিক চাঁদা সংগ্রহ, ডিপোজিট যাচাইকরণ, খরচ ব্যবস্থাপনা, রসিদ এবং অফিশিয়াল মাসিক স্টেটমেন্ট তৈরির জন্য একটি আধুনিক, নিরাপদ ও সম্পূর্ণ ডিজিটাল প্ল্যাটফর্ম।
              </p>
              <div className="mt-10 flex flex-wrap justify-center gap-4">
                <a href="/login" className="emerald-gradient text-white px-8 py-4 rounded-xl text-base font-bold emerald-glow hover:opacity-95 transition flex items-center gap-3">
                  <span>পোর্টালে প্রবেশ করুন</span>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                </a>
                <a href="/docs/user-guide.html" target="_blank" className="bg-white text-slate-700 border border-slate-300 px-8 py-4 rounded-xl text-base font-bold hover:bg-slate-100 transition shadow-sm flex items-center gap-2">
                  <span>📚 ইন্টারেক্টিভ ইউজার গাইড দেখুন</span>
                </a>
              </div>
            </div>

            {/* Quick KPI Stats Bar */}
            <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
              <div className="glass-card p-5 rounded-2xl text-center shadow-sm">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">কারেন্সি ও টাইমজোন</span>
                <span className="block text-xl font-extrabold text-emerald-700 mt-1">BDT (৳) &amp; Dhaka</span>
                <span className="block text-[11px] text-slate-400 mt-0.5">নিখুঁত পয়সা হিসাব (NUMERIC)</span>
              </div>
              <div className="glass-card p-5 rounded-2xl text-center shadow-sm">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">মাসিক চাঁদা (Default)</span>
                <span className="block text-xl font-extrabold text-emerald-700 mt-1">৳৫,০০০.০০</span>
                <span className="block text-[11px] text-slate-400 mt-0.5">সদস্যপ্রতি নির্ধারিত</span>
              </div>
              <div className="glass-card p-5 rounded-2xl text-center shadow-sm">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">নিরাপত্তা লেয়ার</span>
                <span className="block text-xl font-extrabold text-emerald-700 mt-1">3-Tier RBAC</span>
                <span className="block text-[11px] text-slate-400 mt-0.5">Super Admin, Admin, Member</span>
              </div>
              <div className="glass-card p-5 rounded-2xl text-center shadow-sm">
                <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">অফিশিয়াল স্ট্যাটাস</span>
                <span className="block text-xl font-extrabold text-emerald-700 mt-1">ইমিউটেবল লেজার</span>
                <span className="block text-[11px] text-slate-400 mt-0.5">রসিদ ও ব্যাংক রিকনসিলিয়েশন</span>
              </div>
            </div>
          </div>
        </section>

        {/* Overview Section */}
        <section id="overview" className="py-20 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <h2 className="text-3xl font-extrabold text-slate-900">বারাকাত ওয়েলফেয়ার সোসাইটি কি?</h2>
              <p className="mt-4 text-slate-600 text-lg">
                এটি কোনো বাণিজ্যিক পেমেন্ট গেটওয়ে বা ব্যাংকিং অ্যাপ নয়। এটি একটি সম্পূর্ণ নিজস্ব, আমন্ত্রণমূলক (Invitation-Only) এবং অ্যাডমিন-নিয়ন্ত্রিত আর্থিক খাতা যা সোসাইটির অভ্যন্তরীণ শৃঙ্খলা ও স্বচ্ছতা নিশ্চিত করে।
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-slate-50 p-8 rounded-2xl border border-slate-200 hover:border-emerald-500 transition shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl mb-6">01</div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">মাসিক চাঁদা ও সঞ্চয়</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  প্রতিটি সদস্যের মাসিক চাঁদা ট্র্যাক করা হয়। কোনো মাস বকেয়া থাকলে ড্যাশবোর্ডে স্বয়ংক্রিয়ভাবে Overdue অ্যালার্ট দেখায়।
                </p>
              </div>
              <div className="bg-slate-50 p-8 rounded-2xl border border-slate-200 hover:border-emerald-500 transition shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl mb-6">02</div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">ডিপোজিট ও প্রুফ যাচাই</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  সদস্যরা ব্যাংক জমার স্লিপ বা স্ক্রিনশট আপলোড করে ডিপোজিট সাবমিট করেন। অ্যাডমিন যাচাই করার পরই তা সোসাইটির ব্যালেন্সে যুক্ত হয়।
                </p>
              </div>
              <div className="bg-slate-50 p-8 rounded-2xl border border-slate-200 hover:border-emerald-500 transition shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl mb-6">03</div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">খরচ ও মাসিক স্টেটমেন্ট</h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  সোসাইটির সকল যৌথ খরচ রেকর্ড করা হয় এবং যেকোনো সময় অফিশিয়াল প্রিন্ট-রেডি A4 মাসিক স্টেটমেন্ট ডাউনলোড বা প্রিন্ট করা যায়।
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">মূল বৈশিষ্ট্যসমূহ</span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-4">প্রযুক্তির উৎকর্ষে নিখুঁত হিসাব-নিকাশ</h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 font-bold">৳</div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">নিখুঁত পয়সা হিসাব (Exact Money Math)</h4>
                <p className="text-slate-600 text-sm">ফ্লোটিং পয়েন্ট সমস্যার সমাধান করতে পোস্টগ্রেসের NUMERIC(14,2) এবং টাইপস্ক্রিপ্টে নিখুঁত পয়সা রূপান্তর ব্যবহার করা হয়।</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 font-bold">🔒</div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">নো সেল্ফ-এপ্রুভাল (No Self-Approval)</h4>
                <p className="text-slate-600 text-sm">ডিপোজিট সাবমিটকারী নিজে বা নিজের জমা নিজেই অ্যাপ্রুভ করতে পারবেন না—ডাটাবেজ লেভেলে কঠোর কনস্ট্রেইন্ট নিশ্চিত করা আছে।</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 font-bold">📁</div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">সুরক্ষিত পেমেন্ট প্রুফ ও রসিদ</h4>
                <p className="text-slate-600 text-sm">প্রাইভেট স্টোরেজ বাকেটে জমা হওয়া স্লিপ বা রসিদ শুধুমাত্র অনুমোদিত অ্যাডমিন এবং সংশ্লিষ্ট সদস্যরাই সুরক্ষিত সাইনড ইউআরএলে দেখতে পান।</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 font-bold">📈</div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">ক্যাশফ্লো গ্রাফ ও রিপোর্ট</h4>
                <p className="text-slate-600 text-sm">রিপোর্টস ও রিকনসিলিয়েশন প্যানেলে রিয়েল-টাইম ক্যাশফ্লো গ্রাফ (Recharts) এবং ব্যাংক স্টেটমেন্টের সাথে মেলবন্ধন যাচাই করা যায়।</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 font-bold">📱</div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">পিডা ও মোবাইল-ফার্স্ট অভিজ্ঞতা</h4>
                <p className="text-slate-600 text-sm">মোবাইল ব্রাউজারে অ্যাপের মতো ইনস্টল করার সুবিধা (PWA), স্টিকি বটম নেভবার এবং রেসপন্সিভ কার্ড লেআউট।</p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 font-bold">⚖️</div>
                <h4 className="text-lg font-bold text-slate-900 mb-2">ইমিউটেবল লেজার ও অডিট লগ</h4>
                <p className="text-slate-600 text-sm">লেজার এন্ট্রি ও অডিট ট্রেইল ডাটাবেজ ট্রিগার দ্বারা সুরক্ষিত; কোনো এন্ট্রি ডিলিট বা এডিট করা যায় না, কেবল রিভার্সাল ওয়ার্কফ্লো সমর্থিত।</p>
              </div>
            </div>
          </div>
        </section>

        {/* Roles Section */}
        <section id="roles" className="py-20 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center mb-16">
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">ভূমিকা ও ক্ষমতা (3-Tier RBAC)</span>
              <h2 className="text-3xl font-extrabold text-slate-900 mt-4">কার কী দায়িত্ব?</h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="bg-gradient-to-b from-emerald-50 to-white p-8 rounded-2xl border-2 border-emerald-600 shadow-md relative">
                <span className="absolute top-4 right-4 bg-emerald-700 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase">Strictly 1 Owner</span>
                <h3 className="text-xl font-extrabold text-slate-900 mb-2">সুপার অ্যাডমিন (Super Admin)</h3>
                <p className="text-xs font-bold text-emerald-700 mb-4">প্রাথমিক মালিক (habibxswe@gmail.com)</p>
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2">✓ ইউজার একাউন্ট তৈরি ও ইমেইল ইনভাইট</li>
                  <li className="flex items-start gap-2">✓ পাসওয়ার্ড রিসেট ও মেম্বার অ্যাক্টিভেশন</li>
                  <li className="flex items-start gap-2">✓ রোল পরিবর্তন (Admin ⇄ Member)</li>
                  <li className="flex items-start gap-2">✓ সোসাইটি সেটিংস ও মাসিক টার্গেট পরিবর্তন</li>
                </ul>
              </div>

              <div className="bg-slate-50 p-8 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-xl font-extrabold text-slate-900 mb-2">অ্যাডমিন (Admin)</h3>
                <p className="text-xs font-bold text-emerald-600 mb-4">পরিচালনা ও অপারেশনস</p>
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2">✓ ডিপোজিট কিউ চেক ও অ্যাপ্রুভ/রিজেক্ট</li>
                  <li className="flex items-start gap-2">✓ যৌথ খরচ পোস্ট ও রিভার্সাল</li>
                  <li className="flex items-start gap-2">✓ ব্যাংক রিকনসিলিয়েশন ও অডিট লগ</li>
                  <li className="flex items-start gap-2 text-rose-600">✗ ইউজার তৈরি বা সেটিংস বদলাতে পারে না</li>
                </ul>
              </div>

              <div className="bg-slate-50 p-8 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-xl font-extrabold text-slate-900 mb-2">সদস্য (Member)</h3>
                <p className="text-xs font-bold text-emerald-600 mb-4">মেম্বার পোর্টাল অ্যাক্সেস</p>
                <ul className="space-y-3 text-sm text-slate-600">
                  <li className="flex items-start gap-2">✓ ব্যক্তিগত ড্যাশবোর্ড ও বকেয়া স্ট্যাটাস</li>
                  <li className="flex items-start gap-2">✓ মাসিক চাঁদা জমা ও স্লিপ আপলোড</li>
                  <li className="flex items-start gap-2">✓ ট্রানজেকশন লেজার ও মাসিক স্টেটমেন্ট</li>
                  <li className="flex items-start gap-2">✓ প্রোফাইল ও পাসওয়ার্ড পরিবর্তন</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="py-20 bg-slate-900 text-white relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">সোসাইটির কার্যক্রমে স্বচ্ছতা আনতে আজই যুক্ত হোন</h2>
            <p className="mt-4 text-slate-300 text-lg max-w-2xl mx-auto">
              ধাপসমূহ বিস্তারিত জানতে এবং ধাপে ধাপে ব্যবহার শিখতে আমাদের ইন্টারেক্টিভ ইউজার গাইডটি একবার ঘুরে আসুন।
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <a href="/login" className="emerald-gradient text-white px-8 py-4 rounded-xl text-base font-bold emerald-glow hover:opacity-95 transition">
                পোর্টালে লগইন করুন
              </a>
              <a href="/docs/user-guide.html" target="_blank" className="bg-slate-800 text-white border border-slate-700 px-8 py-4 rounded-xl text-base font-bold hover:bg-slate-700 transition">
                📖 ইউজার গাইড দেখুন (Interactive Walkthrough)
              </a>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 py-12 text-slate-500 text-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center p-0.5 shadow-sm overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="Barakat Welfare Society Logo"
                  width={28}
                  height={28}
                  className="object-contain rounded-full"
                />
              </div>
              <span className="font-bold text-slate-800">Barakat Welfare Society</span>
            </div>
            <div>
              <p>&copy; 2026 Barakat Welfare Society. All rights reserved. Built with Next.js &amp; Supabase.</p>
            </div>
            <div className="flex items-center gap-6 text-xs font-semibold">
              <a href="/docs/user-guide.html" target="_blank" className="hover:text-emerald-700">ইউজার গাইড</a>
              <a href="/login" className="hover:text-emerald-700">লগইন</a>
            </div>
          </div>
        </footer>

      </body>
    </html>
  );
}
