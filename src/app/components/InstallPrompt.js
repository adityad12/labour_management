"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

export default function InstallPrompt({ forceOpen = false }) {
  const [isIOS, setIsIOS] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const iOS = /iphone|ipad|ipod/.test(
      window.navigator.userAgent.toLowerCase()
    );
    setIsIOS(iOS);

    if (forceOpen) setIsOpen(true);
  }, [forceOpen]);

  return (
    <>
      {/* NAVBAR BUTTON */}
      <button
        onClick={() => setIsOpen(true)}
        className="px-1 py-1 bg-green-600 text-white rounded-sm shadow hover:bg-green-700 transition block text-center"
      >
        {t("installPrompt.button")}
      </button>

      {/* MODAL */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl max-w-sm shadow-lg">

            <h2 className="text-lg font-bold mb-3">
              {t("installPrompt.title")}
            </h2>

            {/* iOS GUIDE */}
            {isIOS && (
              <>
                <p className="mb-3">{t("installPrompt.iosMessage")}</p>
                <ol className="list-decimal ml-4 space-y-1 text-sm">
                  <li>{t("installPrompt.iosStep1")}</li>
                  <li>{t("installPrompt.iosStep2")}</li>
                </ol>
              </>
            )}

            {/* ANDROID GUIDE */}
            {!isIOS && (
              <>
                <p className="mb-3">{t("installPrompt.androidGuideMessage")}</p>
                <ol className="list-decimal ml-4 space-y-1 text-sm">
                  <li>{t("installPrompt.androidStep1")}</li>
                  <li>{t("installPrompt.androidStep2")}</li>
                  <li>{t("installPrompt.androidStep3")}</li>
                </ol>
              </>
            )}

            <button
              className="mt-4 px-4 py-2 bg-gray-300 rounded-md w-full"
              onClick={() => setIsOpen(false)}
            >
              {t("installPrompt.close")}
            </button>

          </div>
        </div>
      )}
    </>
  );
}
