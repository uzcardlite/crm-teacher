import { useTranslation } from "react-i18next";
import { cn } from "../../utils/cn";
import { subjectArtUrl } from "../../utils/subjectArt";

/**
 * The teacher's groups as cards with the subject's 3D picture — the one group
 * switch for every page (Davomat, Vazifa, Baholar, Rag'bat). The picked card
 * is the dark navy plaque (blue in dark mode); a long list scrolls sideways.
 * With a single group there is nothing to pick: a plain white card fills the
 * row and simply names the group (no "selected" plaque next to blue buttons).
 *
 * `meta(group)` optionally returns a short line above the name (e.g. a time).
 */
export default function GroupPicker({ groups, value, onChange, meta, className }) {
  const { t } = useTranslation();
  if (!groups?.length) return null;
  const single = groups.length === 1;

  return (
    <div
      role="tablist"
      aria-label={t("teacher.attendance.groupLabel")}
      className={cn("-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1", className)}
    >
      {groups.map((group) => {
        const id = String(group.id);
        const active = !single && id === String(value);
        const line = meta?.(group);
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={single || active}
            onClick={() => onChange(id)}
            className={cn(
              "flex snap-start items-center gap-3 rounded-[20px] p-2.5 pr-4 text-left shadow-card transition-colors",
              single ? "w-full" : "w-[13.5rem] shrink-0",
              active ? "bg-ink text-white dark:bg-primary" : "bg-surface text-fg hover:bg-surface-sunken",
            )}
          >
            <img
              src={subjectArtUrl(group.name)}
              alt=""
              className={cn("h-11 w-11 shrink-0 rounded-xl object-cover", active ? "bg-white/90" : "bg-tint-blue-bg")}
            />
            <span className="min-w-0 flex-1">
              {line && (
                <span className={cn("block truncate text-xs tabular-nums", active ? "text-white/70" : "text-fg-muted")}>
                  {line}
                </span>
              )}
              <span className="block truncate text-[15px] font-semibold">{group.name}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
