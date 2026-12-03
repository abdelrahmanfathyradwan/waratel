import type { Metadata, Viewport } from "next";
import { Amiri, Cairo } from "next/font/google";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export const viewport: Viewport = {
  themeColor: "#065F46",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "أكاديمية ورتل | نظام تحصيل اشتراكات الطلاب",
  description:
    "نظام سريع وبسيط لتحصيل اشتراكات طلاب أكاديمية ورتل لتحفيظ القرآن الكريم بإشراف الشيخ محمود إبراهيم",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "أكاديمية ورتل",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF9F6] text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-900">
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
