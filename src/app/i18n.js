"use client";

import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "@/locales/en/translation.json";
import hi from "@/locales/hi/translation.json";
import mr from "@/locales/mr/translation.json";

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "mr", label: "मराठी" },
];
export const LANGUAGE_STORAGE_KEY = "language";

// Always start in English, on the server AND in the browser's first render,
// so the two match (hydration). Bug fix: this used to read localStorage here,
// which only exists in the browser, so a Hindi user's first render differed
// from the server's English HTML and React reported a hydration mismatch.
// I18nProvider switches to the saved language right after hydration.
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      mr: { translation: mr },
    },
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
}

export function changeLanguage(code) {
  i18n.changeLanguage(code);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    // private mode / storage disabled: language still changes for this visit
  }
}

export default i18n;
