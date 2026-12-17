import { cn } from "../../utils/cn";

// Pill segmented control (yangi dizayn): a white pill, the active option a
// dark navy plaque (blue in dark mode). options: [{ value, label }]. Scrolls sideways
// when the labels do not fit (e.g. many groups).
export default function Segmented({ options, value, onChange, ariaLabel, className }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={cn("flex gap-1 overflow-x-auto rounded-full bg-surface p-1 shadow-card", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-9 min-w-[30%] flex-1 shrink-0 truncate rounded-full px-3 text-[13px] transition-colors",
              active ? "bg-ink font-semibold text-white dark:bg-primary" : "font-medium text-fg-secondary hover:text-fg",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
