"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";

export default function NewFeaturePopup() {
  const [show, setShow] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const seen = localStorage.getItem("seenNewFeatures_v1");
    if (!seen) {
      setShow(true);
      localStorage.setItem("seenNewFeatures_v1", "true");
    }
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <>
          {/* Background Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Popup Box */}
          <motion.div
            className="fixed z-50 top-1/2 left-1/2 w-[90%] max-w-md -translate-x-1/2 -translate-y-1/2
            bg-white rounded-2xl shadow-2xl p-6"
            initial={{ opacity: 0, scale: 0.7, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: 50 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-4 text-center">
              ✨ {t("newFeatures.title")}
            </h2>

            <ul className="text-gray-700 space-y-2 mb-6">
              <li>✔ {t("newFeatures.last5Days")}</li>
              <li>✔ {t("newFeatures.calendarAttendance")}</li>
              <li>✔ {t("newFeatures.multilingual")}</li>
            </ul>

            <button
              onClick={() => setShow(false)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl 
                         transition-all active:scale-95"
            >
              {t("newFeatures.close")}
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
