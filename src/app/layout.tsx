import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/layout/pwa-register";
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
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 text-slate-900 antialiased"
      >
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
