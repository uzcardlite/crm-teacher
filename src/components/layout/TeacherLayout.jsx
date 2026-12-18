import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChevronRight,
  Globe,
  Headset,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTenantModules } from "../../context/TenantModulesContext";
import SubscriptionExpired from "../../pages/SubscriptionExpired";
import { TEACHER_NAV_ITEMS, teacherRouteTitle } from "../../constants/teacherNav";
import {
  bulkMarkMyAttendance,
  getChatUnreadCount,
  getMyAttendanceDiscipline,
} from "../../api/teacher";
import { flushAttendance } from "../../utils/attendanceQueue";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate } from "../../utils/format";
import { toast } from "../ui/Toast";
import { prefetchAllRoutes, prefetchRoute } from "../../utils/prefetch";
import { SUPPORT_URL, openSupport } from "../../utils/support";
import { cn } from "../../utils/cn";
import { getStoredLang } from "../../i18n";
import {
  getStoredTheme,
  resolveTheme,
  setLanguage as applyLanguage,
  setTheme as applyTheme,
} from "../../utils/appearance";
import { applyTabBarPrefs } from "../../utils/tabBarPrefs";
import Avatar from "../ui/Avatar";
import NotificationBell from "./NotificationBell";

const CHAT_PATH = "/teacher/chat";
const SETTINGS_PATH = "/teacher/settings";
const UNREAD_POLL_MS = 12000;
// The raised centre button of the dock: the teacher's most frequent action.
const CENTER_PATH = "/teacher/attendance";
// Round white header buttons with a soft shadow (CRM web top bar).
const HEADER_ICON_BTN =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-fg-secondary shadow-card transition-colors hover:text-fg";

// Mobile-first cabinet shell: a sticky light header + a page container + a
// fixed bottom tab-bar (there is no desktop sidebar). The whole cabinet is
// held to a phone-width column with max-w-lg, on desktop as well as mobile.
// The ☰ drawer is the single home for everything personal: profile identity,
// the overflow nav items, day/night mode, language and logout.
export default function TeacherLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { hasPermission } = useTenantModules();
  const [unreadCount, setUnreadCount] = useState(0);
  // Registers still owed — the badge on the centre "Davomat" button.
  const [owedCount, setOwedCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const tabBarRef = useRef(null);
  const headerRef = useRef(null);
  // A chat thread is a full-screen conversation: its composer takes the
  // bottom edge, so the dock steps aside there.
  const inThread = /^\/teacher\/chat\/[^/]+/.test(location.pathname);

  // Publish the tab bar's real height (labels can wrap, and iPhones add a
  // home-indicator inset) so pages can park a fixed bar right above it.
  useEffect(() => {
    const node = tabBarRef.current;
    if (!node) return undefined;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--tab-bar-h", `${node.offsetHeight}px`);
    publish();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(publish);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--tab-bar-h");
    };
  }, []);
  // Same for the header, so a full-height page (the chat thread) can take
  // exactly the space below it.
  useEffect(() => {
    const node = headerRef.current;
    if (!node) return undefined;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--app-header-h", `${node.offsetHeight}px`);
    publish();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(publish);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--app-header-h");
    };
  }, []);
  const [theme, setTheme] = useState(getStoredTheme);
  const [lang, setLang] = useState(getStoredLang);

  useEffect(() => {
    prefetchAllRoutes("/teacher");
  }, []);

  // Close the ☰ menu whenever the route changes (e.g. after tapping an item).
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const canChat = hasPermission("teacher_cabinet.chat");
  const canAttendance = hasPermission("teacher_cabinet.attendance");

  // Registers saved without a connection (see utils/attendanceQueue) go out
  // on app start and whenever the phone comes back online.
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !canAttendance) return undefined;
    let running = false;
    const sync = async () => {
      if (running) return;
      running = true;
      try {
        const { sent, rejected } = await flushAttendance(userId, bulkMarkMyAttendance);
        if (sent.length) toast.success(t("teacher.attendance.syncSent", { count: sent.length }));
        rejected.forEach(({ entry, error }) =>
          toast.error(
            t("teacher.attendance.syncRejected", {
              date: formatDate(entry.date),
              reason: getErrorMessage(error, t("teacher.attendance.saveError")),
            }),
          ),
        );
      } finally {
        running = false;
      }
    };
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, canAttendance]);

  // Refreshed on every page change, so the badge drops as soon as a register
  // is saved and the teacher moves on.
  useEffect(() => {
    if (!canAttendance) return;
    getMyAttendanceDiscipline()
      .then((data) => setOwedCount((data?.to_mark?.length ?? 0) + (data?.locked?.length ?? 0)))
      .catch(() => {});
  }, [canAttendance, location.pathname]);

  // Global unread badge for the chat tab. Polled only when the teacher has the
  // chat permission and only while the tab is visible; same silent-refresh
  // rhythm as the open conversation, no spinner.
  useEffect(() => {
    if (!canChat) return undefined;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      getChatUnreadCount()
        .then((data) => setUnreadCount(data?.count ?? 0))
        .catch(() => {});
    };
    load();
    const interval = setInterval(load, UNREAD_POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", load);
    };
  }, [canChat, location.pathname]);

  // Quick flip between light and dark. A teacher who wants "follow the
  // system" picks it in Sozlamalar; this button only ever lands on an explicit
  // choice, which is what makes it predictable as a one-tap control.
  function toggleTheme() {
    setTheme(applyTheme(resolveTheme(theme) === "dark" ? "light" : "dark"));
  }

  function toggleLanguage() {
    setLang(applyLanguage(lang === "uz" ? "ru" : "uz"));
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    navigate("/login", { replace: true });
  }

  // Permission gating first, then the teacher's own order/hidden list from
  // Sozlamalar. Prefs never widen access: an item the role cannot see stays
  // out either way.
  const allowedTabs = TEACHER_NAV_ITEMS.filter((item) => {
    if (!item.permission) return true;
    // An array permission is "any of" — e.g. Rag'batlantirish stays visible
    // to a teacher who only has reactions OR only behaviour, not both.
    return Array.isArray(item.permission)
      ? item.permission.some(hasPermission)
      : hasPermission(item.permission);
  });
  const visibleTabs = applyTabBarPrefs(
    allowedTabs.filter((item) => !item.headerOnly),
    user?.sidebar_prefs,
  ).concat(allowedTabs.filter((item) => item.headerOnly));
  // Up to 5 primary items in the bottom bar; header-only items (chat) live in
  // the header pill; the rest open from the ☰ menu.
  const primaryTabs = visibleTabs.filter((item) => item.primary).slice(0, 5);
  // "Davomat" always takes the dock's raised centre seat, whatever order the
  // teacher saved in Sozlamalar; the other tabs keep their order around it.
  const centerIndex = primaryTabs.findIndex((item) => item.to === CENTER_PATH);
  if (centerIndex !== -1) {
    const [centerTab] = primaryTabs.splice(centerIndex, 1);
    primaryTabs.splice(Math.floor(primaryTabs.length / 2), 0, centerTab);
  }
  const moreTabs = visibleTabs.filter((item) => !item.primary && !item.headerOnly);

  // If /auth/me ever reports the teacher's tenant subscription as blocked,
  // fall back to the block screen. (The primary teacher path is the apiClient
  // 403 subscription_expired interceptor, since /auth/me subscription is null
  // for teachers.) Super admin never carries this flag. Placed after all hooks
  // to keep hook order stable.
  if (user?.subscription?.blocked === true) {
    return <SubscriptionExpired />;
  }

  // "system" is a valid choice, so the drawer's icon/label/switch describe the
  // appearance in effect, not the raw stored value.
  const isDark = resolveTheme(theme) === "dark";

  const drawerRowClass =
    "flex w-full items-center gap-3 rounded-btn px-3 py-3 text-sm font-medium transition-colors";

  return (
    // Transparent root so the ambient corner-glows painted on body::before show
    // through the gaps between cards (see index.css). Surfaces paint their own
    // backgrounds on top.
    <div className="min-h-dvh">
      {/* The bar spans the screen (blurred backdrop), its buttons sit in the
          same phone-width column as the page, so on a wide screen they stay
          above the content instead of drifting to the window edges. */}
      <header ref={headerRef} className="sticky top-0 z-30 bg-background/90 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t("teacher.nav.more")}
            className={cn(HEADER_ICON_BTN, "u-press-sm")}
          >
            <Menu size={20} />
          </button>
          {teacherRouteTitle(location.pathname, t) && (
            <h1 className="truncate font-display text-lg font-semibold text-fg">
              {teacherRouteTitle(location.pathname, t)}
            </h1>
          )}
        </div>
        {/* Right side: the "O'quvchim" chat pill (Farzandim's "Ustoz" pattern
            mirrored for teachers) + the avatar door into the drawer. */}
        <div className="flex shrink-0 items-center gap-2">
          <NotificationBell />
          {canChat && (
            <button
              type="button"
              onClick={() => navigate(CHAT_PATH)}
              onMouseEnter={() => prefetchRoute(CHAT_PATH)}
              aria-label={
                unreadCount > 0
                  ? t("teacher.chatButton.ariaUnread", { count: unreadCount })
                  : t("teacher.chatButton.aria")
              }
              className="u-press relative flex h-11 items-center gap-1.5 rounded-full bg-surface pl-3.5 pr-4 text-fg shadow-card transition-shadow hover:shadow-card-hover"
            >
              <MessageCircle size={18} />
              <span className="text-sm font-semibold">{t("teacher.chatButton.label")}</span>
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-surface" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={user?.full_name}
            className="u-press-sm flex items-center rounded-full shadow-card hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Avatar photoUrl={user?.photo_url} name={user?.full_name} size="header" />
          </button>
        </div>
        </div>
      </header>

      {/* ☰ drawer: profile identity on a dark national header, overflow nav,
          then the personal controls (theme, language) and logout. */}
      {menuOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-ink/40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col rounded-r-card bg-surface shadow-card-hover">
            {/* Profile header: the dark navy plaque with the teacher's identity. */}
            <div className="relative m-3 mb-1 overflow-hidden rounded-card bg-ink px-4 pb-4 pt-4 text-white mt-[max(0.75rem,env(safe-area-inset-top))]">
              <div className="flex items-start justify-between">
                <Avatar photoUrl={user?.photo_url} name={user?.full_name} size="lg" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={t("teacher.nav.close")}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="mt-3 truncate font-display text-lg font-semibold">{user?.full_name}</p>
              <p className="truncate text-xs text-white/60">
                {t("profile.roles.teacher")}
              </p>
            </div>

            {moreTabs.length > 0 && (
              <div className="space-y-0.5 border-b border-line px-2 py-2">
                {moreTabs.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onMouseEnter={() => prefetchRoute(item.to)}
                    className={({ isActive }) =>
                      cn(
                        drawerRowClass,
                        isActive
                          ? "bg-tint-blue-bg font-semibold text-accent-dark"
                          : "text-fg-secondary hover:bg-surface-sunken",
                      )
                    }
                  >
                    <item.icon size={20} className="shrink-0" />
                    <span>{t(item.labelKey)}</span>
                  </NavLink>
                ))}
              </div>
            )}

            <div className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2">
              <NavLink
                to={SETTINGS_PATH}
                onMouseEnter={() => prefetchRoute(SETTINGS_PATH)}
                className={({ isActive }) =>
                  cn(
                    drawerRowClass,
                    isActive
                      ? "bg-tint-blue-bg font-semibold text-accent-dark"
                      : "text-fg-secondary hover:bg-surface-sunken",
                  )
                }
              >
                <Settings size={20} className="shrink-0 text-fg-faint" />
                <span className="flex-1 text-left">{t("teacher.nav.settings")}</span>
                <ChevronRight size={14} className="text-fg-faint" />
              </NavLink>
              <a
                href={SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={openSupport}
                className={cn(drawerRowClass, "text-fg-secondary hover:bg-surface-sunken")}
              >
                <Headset size={20} className="shrink-0 text-fg-faint" />
                <span className="flex-1 text-left">{t("teacher.nav.support")}</span>
                <ChevronRight size={14} className="text-fg-faint" />
              </a>
              <button
                type="button"
                onClick={toggleTheme}
                className={cn(drawerRowClass, "text-fg-secondary hover:bg-surface-sunken")}
              >
                {/* Icon + label name the CURRENT mode, and the switch is ON in
                    that same mode — so nothing contradicts (dark → Moon +
                    "Tungi rejim" + switch on). */}
                {isDark ? (
                  <Moon size={20} className="shrink-0 text-fg-faint" />
                ) : (
                  <Sun size={20} className="shrink-0 text-fg-faint" />
                )}
                <span className="flex-1 text-left">
                  {t(isDark ? "profile.darkMode" : "profile.lightMode")}
                </span>
                {/* Flex + padding keeps the knob inside the track at both ends:
                    32px inner width, 16px knob, 16px travel (translate-x-4). */}
                <span
                  className={cn(
                    "flex h-5 w-9 shrink-0 items-center rounded-full px-0.5 transition-colors",
                    isDark ? "bg-accent" : "bg-line-strong",
                  )}
                >
                  <span
                    className={cn(
                      "h-4 w-4 rounded-full bg-white shadow-card transition-transform",
                      isDark ? "translate-x-4" : "translate-x-0",
                    )}
                  />
                </span>
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                className={cn(drawerRowClass, "text-fg-secondary hover:bg-surface-sunken")}
              >
                <Globe size={20} className="shrink-0 text-fg-faint" />
                <span className="flex-1 text-left">{t("profile.language")}</span>
                <span className="flex items-center gap-1 text-xs text-fg-faint">
                  {lang === "uz" ? t("profile.languageUz") : t("profile.languageRu")}
                  <ChevronRight size={14} />
                </span>
              </button>
            </div>

            <div className="border-t border-line px-2 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={handleLogout}
                className={cn(drawerRowClass, "text-danger hover:bg-danger-bg")}
              >
                <LogOut size={20} className="shrink-0" />
                {t("profile.logout")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Room for the floating dock and its raised centre button. */}
      <main className={inThread ? undefined : "pb-8"}>
        {/* Re-keyed on the path so each section fades + lifts in (see index.css). */}
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      {/* Floating dock: inset from the edges, hairline border, and the register
          ("Davomat") as a raised primary button carrying the owed count. */}
      <div
        ref={tabBarRef}
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
          inThread && "hidden",
        )}
      >
        <nav
          aria-label={t("teacher.nav.more")}
          className="pointer-events-auto mx-auto grid h-[68px] max-w-lg items-center rounded-card bg-surface/95 shadow-dock backdrop-blur-xl"
          style={{ gridTemplateColumns: `repeat(${Math.max(primaryTabs.length, 1)}, minmax(0, 1fr))` }}
        >
          {primaryTabs.map((item) => {
            const label = t(item.shortLabelKey || item.labelKey);
            if (item.to === CENTER_PATH) {
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={() => prefetchRoute(item.to)}
                  aria-label={owedCount ? t("teacher.nav.attendanceOwed", { count: owedCount }) : label}
                  className="u-press-sm flex flex-col items-center"
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={cn(
                          "relative -mt-7 flex h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-background bg-primary text-primary-fg shadow-dock-center transition-shadow",
                          isActive && "ring-2 ring-accent/30",
                        )}
                      >
                        <item.icon size={24} strokeWidth={2.2} />
                        {owedCount > 0 && (
                          <span className="absolute -right-2 -top-1.5 flex h-[22px] min-w-[22px] items-center justify-center rounded-full border-2 border-background bg-danger px-1.5 text-[11px] font-extrabold leading-none text-white">
                            {owedCount > 99 ? "99+" : owedCount}
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 text-[11px]",
                          isActive ? "font-semibold text-accent-dark" : "font-medium text-fg-muted",
                        )}
                      >
                        {label}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onMouseEnter={() => prefetchRoute(item.to)}
                className={({ isActive }) =>
                  cn(
                    "u-press-sm relative flex h-[60px] min-w-0 flex-col items-center justify-center gap-1 transition-colors",
                    isActive ? "text-accent-dark" : "text-fg-muted hover:text-fg-secondary",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon size={22} strokeWidth={isActive ? 2.4 : 1.9} />
                    <span
                      className={cn(
                        "w-full truncate px-0.5 text-center text-[11px]",
                        isActive ? "font-semibold" : "font-medium",
                      )}
                    >
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
