"use client";
// Present / Half day / Absent as one compact, colour-coded button group.
import { useTranslation } from "react-i18next";
import { cx } from "@/app/components/ui";

const STYLE = {
  present: "text-good hover:bg-good-soft",
  half: "text-warn hover:bg-warn-soft",
  absent: "text-bad hover:bg-bad-soft",
};
const DOT = { present: "bg-good", half: "bg-amber-400", absent: "bg-bad" };

export default function StatusButtons({ onPick, disabled, className }) {
  const { t } = useTranslation();
  return (
    <div className={cx("inline-flex overflow-hidden rounded-lg border border-line bg-surface", className)}>
      {["present", "half", "absent"].map((s, i) => (
        <button
          key={s}
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onPick(s);
          }}
          className={cx(
            "flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap px-3 text-sm font-medium transition-colors disabled:opacity-40",
            i > 0 && "border-l border-line",
            STYLE[s]
          )}
        >
          <span className={cx("h-1.5 w-1.5 rounded-full", DOT[s])} aria-hidden />
          {t(`attendance.${s}`)}
        </button>
      ))}
    </div>
  );
}
