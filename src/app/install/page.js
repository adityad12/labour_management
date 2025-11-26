"use client";

import InstallPrompt from "@/app/components/InstallPrompt";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";


export default function InstallPage() {
  const [open, setOpen] = useState(false);
  const {t} = useTranslation();

  // Auto-open the install modal when page loads
  useEffect(() => {
    setTimeout(() => setOpen(true), 200);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-white text-black">
      
      <h1 className="text-3xl font-extrabold mb-4 text-black">
        {t("installPrompt.title")}
      </h1>

      <p className="text-lg text-gray-800 mb-6 text-center leading-relaxed">
        Follow the steps below to install the FarmEasy app on your device.
      </p>

      {/* Open the actual install modal */}
      <InstallPrompt forceOpen={open} />

      {/* Fallback button */}
      <button
        onClick={() => setOpen(true)}
        className="mt-4 bg-green-600 text-white px-5 py-2 rounded-lg shadow-md font-medium hover:bg-green-700 transition"
      >
        Open Install Popup
      </button>
    </div>
  );
}
