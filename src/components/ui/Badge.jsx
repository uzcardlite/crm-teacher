import { cn } from "../../utils/cn";

const VARIANT_STYLES = {
  success: "bg-tint-green-bg text-tint-green-fg",
  danger: "bg-tint-rose-bg text-tint-rose-fg",
  warning: "bg-tint-orange-bg text-tint-orange-fg",
  neutral: "bg-surface-sunken text-fg-secondary",
  teal: "bg-scheduleBlock-teal-bg text-scheduleBlock-teal-text",
  rose: "bg-scheduleBlock-rose-bg text-scheduleBlock-rose-text",
  violet: "bg-scheduleBlock-violet-bg text-scheduleBlock-violet-text",
  // Semantic token instead of the calendar-block hue it used to borrow.
  info: "bg-tint-blue-bg text-tint-blue-fg",
  // `blue` is the legacy alias of `info` — same pixels, kept so existing
  // callers (constants/marketing.js, constants/moliya.js) keep working.
  blue: "bg-tint-blue-bg text-tint-blue-fg",
};

export default function Badge({ variant = "neutral", className, children }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        VARIANT_STYLES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
