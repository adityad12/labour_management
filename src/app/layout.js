import { Geist, Geist_Mono, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import AppShell from "@/app/components/AppShell";
import SessionProvider from "@/app/providers/SessionProvider";
import { Toaster } from "react-hot-toast";
import AttendanceCheck from "./components/AttendanceCheck";
import I18nProvider from "./I18nProvider";
import NewFeaturePopup from "./components/NewFeaturePopup";

// next/font downloads these at build time and serves them from this app,
// so visitors' browsers never contact Google.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Hindi and Marathi are written in Devanagari, which Geist doesn't include.
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "600", "700"],
});

export const metadata = {
  title: "FarmEasy",
  description: "Farm Labour & Attendance Management System",
};

export const viewport = {
  themeColor: "#ffffff", // browser bar matches the white header
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the bottom nav use the safe area on notched phones
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* PWA */}
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon-180.png" />
      </head>

      <body className={`${geistSans.variable} ${geistMono.variable} ${devanagari.variable} antialiased`}>
        <I18nProvider>
          <SessionProvider>
            <AppShell>{children}</AppShell>
            <NewFeaturePopup />
            <Toaster
              position="top-center"
              toastOptions={{ className: "!rounded-lg !text-sm !shadow-md !border !border-line", duration: 4000 }}
            />
            <AttendanceCheck />
          </SessionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
