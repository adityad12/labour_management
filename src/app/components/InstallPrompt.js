"use client";
// "Install the app" instructions (iOS vs Android). Opened from the account sheet.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Modal } from "@/app/components/ui";

export default function InstallGuide({ open, onClose }) {
  const [isIOS, setIsIOS] = useState(false);
  const { t } = useTranslation();

  // navigator only exists in the browser, so detect after mount.
  useEffect(() => {
    setIsIOS(/iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()));
  }, []);

  const steps = isIOS
    ? ["installPrompt.iosStep1", "installPrompt.iosStep2"]
    : ["installPrompt.androidStep1", "installPrompt.androidStep2", "installPrompt.androidStep3"];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("installPrompt.title")}
      footer={
        <Button variant="secondary" block onClick={onClose}>
          {t("installPrompt.close")}
        </Button>
      }
    >
      <p className="mb-4 text-ink">
        {isIOS ? t("installPrompt.iosMessage") : t("installPrompt.androidGuideMessage")}
      </p>
      <ol className="space-y-3">
        {steps.map((key, i) => (
          <li key={key} className="flex items-start gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-subtle text-xs font-semibold text-muted">
              {i + 1}
            </span>
            <span className="pt-0.5 text-ink">{t(key)}</span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
