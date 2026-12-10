import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/layout/pwa-register";
import { PreferencesProvider } from "@/components/providers/preferences-provider";
import { getServerPreferences } from "@/lib/i18n/server";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Barakat Welfare Society",
    template: "%s | Barakat Welfare Society",
  },
  description:
    "Financial record-keeping and monthly savings management for Barakat Welfare Society.",
  applicationName: "Barakat Welfare Society",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Barakat Welfare",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#2E2A85",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { lang, theme } = await getServerPreferences();

  return (
    <html lang={lang} className={theme === "dark" ? "dark" : undefined}>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8F9FC] text-slate-900 antialiased dark:bg-[#0B0E14] dark:text-slate-100"
      >
        <PreferencesProvider initialLang={lang} initialTheme={theme}>
          <PwaRegister />
          {children}
        </PreferencesProvider>
      </body>
    </html>
  );
}
