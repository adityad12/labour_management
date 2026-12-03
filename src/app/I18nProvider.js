"use client";

import { useEffect } from "react";
import { I18nextProvider } from "react-i18next";
import i18n, { LANGUAGES, LANGUAGE_STORAGE_KEY } from "./i18n";
export default function I18nProvider({ children }) {
  // Runs only in the browser, after hydration: now it's safe to switch from
  // the server-rendered English to the user's saved language.
  useEffect(() => {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved && saved !== i18n.language && LANGUAGES.some((l) => l.code === saved)) {
      i18n.changeLanguage(saved);
    }
    // Keep <html lang> in sync for screen readers and fonts.
    const syncLang = (lng) => (document.documentElement.lang = lng);
    syncLang(i18n.language);
    i18n.on("languageChanged", syncLang);
    return () => i18n.off("languageChanged", syncLang);
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
