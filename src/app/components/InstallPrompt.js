"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export default function InstallPrompt({ forceOpen = false }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useTranslation();

  // Detect device and register event
  useEffect(() => {
    const iOS = /iphone|ipad|ipod/.test(
      window.navigator.userAgent.toLowerCase()
    );
    setIsIOS(iOS);

    // Detect if already installed (PWA mode)
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    // Android installation event
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handler);

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Auto-open when used on /install page
  useEffect(() => {
    if (forceOpen) setIsOpen(true);
  }, [forceOpen]);

  const installApp = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;

    if (result.outcome === "accepted") {
      console.log("PWA installed");
    }

    setDeferredPrompt(null);
    setIsOpen(false);
  };

  const openPrompt = () => setIsOpen(true);

  return (
    <>
      {/* NAVBAR BUTTON (hidden if already installed) */}
      {!isStandalone && !forceOpen && (
        <button
          onClick={openPrompt}
          className="text-sm px-3 py-2 rounded-md bg-green-600 text-white"
        >
          {t("installPrompt.button")}
        </button>
      )}

      {/* MODAL POPUP */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl max-w-sm shadow-lg">

            {/* TITLE */}
            <h2 className="text-lg font-bold mb-3">
              {t("installPrompt.title")}
            </h2>

            {/* ANDROID: Install available */}
            {deferredPrompt && !isIOS && (
              <>
                <p className="mb-3">{t("installPrompt.androidMessage")}</p>
                <button
                  className="px-4 py-2 bg-green-600 text-white rounded-md w-full"
                  onClick={installApp}
                >
                  {t("installPrompt.installNow")}
                </button>
              </>
            )}

            {/* ANDROID FALLBACK: No install event yet */}
            {!deferredPrompt && !isIOS && (
              <p className="text-gray-600">
                {t("installPrompt.goToNavigation")}
              </p>
            )}

            {/* IOS GUIDE */}
            {isIOS && (
              <div>
                <p className="mb-2">{t("installPrompt.iosMessage")}</p>
                <ol className="list-decimal ml-4 space-y-1 text-sm">
                  <li>{t("installPrompt.iosStep1")}</li>
                  <li>{t("installPrompt.iosStep2")}</li>
                </ol>
              </div>
            )}

            {/* CLOSE BUTTON */}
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
