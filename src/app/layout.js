import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/app/components/NavBar";
import SessionProvider from "@/app/providers/SessionProvider";
import { Toaster } from "react-hot-toast";
import AttendanceCheck from "./components/AttendanceCheck";
import I18nProvider from "./I18nProvider";
import NewFeaturePopup from "./components/NewFeaturePopup";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Labour Management App",
  description: "Track worker attendance, payouts, and ledger",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-white text-black">
        {/* ⭐ translations wrapped here */}
        <I18nProvider>
          <SessionProvider>
            <Navbar />
            <NewFeaturePopup />
            <main className="p-6">{children}</main>
            <Toaster position="top-right" reverseOrder={false} />
            <AttendanceCheck />
          </SessionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
  