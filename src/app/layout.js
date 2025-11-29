import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/app/components/NavBar";
import SessionProvider from "@/app/providers/SessionProvider";
import { Toaster } from "react-hot-toast";
import AttendanceCheck from "./components/AttendanceCheck";
import I18nProvider from "./I18nProvider";
import NewFeaturePopup from "./components/NewFeaturePopup";
import RegisterServiceWorkers from "./components/RegisterServiceWorkers"; 
import NotificationSetup from "./components/NotificationSetup";


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "FarmEasy",
  description: "Farm Labour & Attendance Management System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* PWA Required Meta */}
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/apple-touch-icon-180.png" />
        <meta name="theme-color" content="#2E7D32" />
      </head>

      <body className="bg-white text-black">

        {/* REGISTER SERVICE WORKERS HERE */}
        <RegisterServiceWorkers />

        {/* ⭐ translations wrapped here */}
        <I18nProvider>
          <SessionProvider>
            <Navbar />
            <NewFeaturePopup />
            <NotificationSetup />
            <main className="p-6">{children}</main>
            <Toaster position="top-right" reverseOrder={false} />
            <AttendanceCheck />
          </SessionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
