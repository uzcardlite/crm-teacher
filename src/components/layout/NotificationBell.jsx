import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getTeacherAnnouncementFeed } from "../../api/teacher";
import { cn } from "../../utils/cn";
import { formatDate } from "../../utils/format";

const SEEN_KEY = "crm_teacher_announcements_seen_at";

function getSeenAt() {
  const raw = localStorage.getItem(SEEN_KEY);
  const ts = raw ? Date.parse(raw) : 0;
  return Number.isNaN(ts) ? 0 : ts;
}

function formatWhen(iso, t) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return t("teacher.notifications.now");
  if (mins < 60) return t("teacher.notifications.minutesAgo", { count: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t("teacher.notifications.hoursAgo", { count: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t("teacher.notifications.daysAgo", { count: days });
  return formatDate(iso);
}

// Live announcement inbox for teachers (super-admin broadcasts to the teachers
// audience). Unread tracked per-device in localStorage.
export default function NotificationBell() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [seenAt, setSeenAt] = useState(getSeenAt);
  const ref = useRef(null);

  const load = useCallback(() => {
    getTeacherAnnouncementFeed()
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  // The feed is read live from the server, so an announcement the super
  // admin deletes is already gone from it. Without this the bell would keep
  // showing the deleted one until a full page reload, and these apps stay
  // open for hours. Refresh on a slow interval and whenever the tab comes
  // back to the foreground.
  useEffect(() => {
    load();
    const timer = setInterval(load, 120000);
    function onVisible() {
      if (document.visibilityState === "visible") load();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = items.filter((a) => new Date(a.created_at).getTime() > seenAt).length;

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) load();
    if (next && unread > 0) {
      const now = new Date().toISOString();
      localStorage.setItem(SEEN_KEY, now);
      setSeenAt(Date.parse(now));
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={t("teacher.notifications.title")}
        className="u-press-sm relative flex h-11 w-11 items-center justify-center rounded-full bg-surface text-fg-secondary shadow-card transition-colors hover:text-fg"
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-surface">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed right-3 top-[3.75rem] z-50 w-[calc(100vw-1.5rem)] max-w-[22rem] overflow-hidden rounded-card bg-surface-raised shadow-card-hover md:absolute md:right-0 md:top-full md:mt-2 md:w-80">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="font-display text-base font-semibold text-fg">
              {t("teacher.notifications.title")}
            </span>
            {items.length > 0 && (
              <span className="text-xs text-fg-muted">
                {t("teacher.notifications.count", { count: items.length })}
              </span>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-fg-muted">
                {t("teacher.notifications.empty")}
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((a) => {
                  const fresh = new Date(a.created_at).getTime() > seenAt;
                  return (
                    <li key={a.id} className={cn("px-4 py-3", fresh && "bg-tint-blue-bg/60")}>
                      <div className="flex items-start gap-2">
                        {fresh && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-medium text-fg">{a.title}</span>
                            <span className="shrink-0 text-[11px] text-fg-faint">
                              {formatWhen(a.created_at, t)}
                            </span>
                          </div>
                          {a.body && (
                            <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-fg-secondary">
                              {a.body}
                            </p>
                          )}
                          {a.action_path && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpen(false);
                                navigate(a.action_path);
                              }}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-btn bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg transition-colors hover:bg-accent-dark"
                            >
                              {t("teacher.notifications.go")}
                              <ArrowRight size={14} />
                            </button>
                          )}
                          {a.media_type === "photo" && a.media_url && (
                            <img
                              src={a.media_url}
                              alt=""
                              className="mt-2 max-h-40 w-full rounded-btn object-cover"
                            />
                          )}
                          {a.media_type === "video" && a.media_url && (
                            <video
                              src={a.media_url}
                              controls
                              className="mt-2 max-h-40 w-full rounded-btn"
                            />
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
