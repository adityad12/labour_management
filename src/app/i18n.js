"use client";

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "@/locales/en/translation.json";
import hi from "@/locales/hi/translation.json";
import mr from "@/locales/mr/translation.json";

// Load saved language from localStorage
const savedLang =
  typeof window !== "undefined" ? localStorage.getItem("language") : null;

if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: {
        en: { translation: en },
        hi: { translation: hi },
        mr: { translation: mr }
      },
      fallbackLng: "en",
      lng: savedLang || "en", 
      interpolation: { escapeValue: false }
    });
}

export default i18n;
