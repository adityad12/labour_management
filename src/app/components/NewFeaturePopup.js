"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { SparklesIcon, CheckCircleIcon } from "@heroicons/react/24/outline";
import { Button } from "@/app/components/ui";

const SEEN_KEY = "seenNewFeatures_v1.1";

// Shown once per device (remembered in localStorage).
export default function NewFeaturePopup() {
  const [show, setShow] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    if (!localStorage.getItem(SEEN_KEY)) {
      setShow(true);
      localStorage.setItem(SEEN_KEY, "true");
    }
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 z-[110] flex items-end justify-center p-4 sm:items-center">
          <motion.div
            className="absolute inset-0 bg-ink/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShow(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <span className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-subtle text-brand-600">
              <SparklesIcon className="h-5 w-5" aria-hidden />
            </span>
            <h2 className="mb-4 text-center text-lg font-semibold text-ink">{t("newFeatures.title")}</h2>
            <ul className="mb-6 space-y-3">
              {["newFeatures.feature1", "newFeatures.feature2"].map((k) => (
                <li key={k} className="flex items-start gap-2 text-sm text-muted">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-good" aria-hidden />
                  {t(k)}
                </li>
              ))}
            </ul>
            <Button size="lg" block onClick={() => setShow(false)}>
              {t("newFeatures.close")}
            </Button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
