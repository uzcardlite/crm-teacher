import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Cake, ChevronRight } from "lucide-react";
import { getMyAttendanceDiscipline, getMyWeek, getTeacherMe } from "../../api/teacher";
import { useTenantModules } from "../../context/TenantModulesContext";
import FirstVisitGuide from "../../components/ui/FirstVisitGuide";
import Skeleton from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { formatLongDate, localIsoDate } from "../../utils/format";
import { subjectArtUrl } from "../../utils/subjectArt";
import { cn } from "../../utils/cn";

// Cabinet home (yangi dizayn): "Bugun" title, pastel KPI cards, the lesson
// that matters right now on a dark navy plaque, today's lessons with state
// chips, and a short "needs attention" list. Little text, big figures.
const PAGE_CLASS = "mx-auto max-w-lg space-y-4 px-4 pb-24 pt-3";

function minutesOf(time) {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function durationLabel(minutes, t) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return t("teacher.schedule.hoursMinutes", { h, m });
  if (h) return t("teacher.schedule.hours", { count: h });
  return t("teacher.schedule.minutes", { count: m });
}

// The server's lesson state, refreshed against the device clock so "now" and
// the countdown move without reloading.
function withLiveState(lessons, current) {
  return lessons.map((lesson) => {
    if (lesson.state === "done" || lesson.state === "late" || !lesson.time) return lesson;
    const start = minutesOf(lesson.time);
    const end = start + lesson.duration_minutes;
    if (current >= start && current < end) return { ...lesson, state: "live" };
    if (current < start) return { ...lesson, state: "upcoming" };
    return lesson.state === "upcoming" || lesson.state === "live" ? { ...lesson, state: "pending" } : lesson;
  });
}

const STATE_CHIP = {
  done: "bg-tint-green-bg text-tint-green-fg",
  late: "bg-tint-orange-bg text-tint-orange-fg",
  missed: "bg-tint-rose-bg text-tint-rose-fg",
  pending: "bg-tint-orange-bg text-tint-orange-fg",
  live: "bg-tint-blue-bg text-tint-blue-fg",
  upcoming: "bg-surface-sunken text-fg-muted",
};

// Pastel KPI card: soft tint, label on top, the figure in the deep shade.
const KPI_TONE = {
  blue: ["bg-tint-blue-bg", "text-tint-blue-fg"],
  green: ["bg-tint-green-bg", "text-tint-green-fg"],
  rose: ["bg-tint-rose-bg", "text-tint-rose-fg"],
};

function Kpi({ tone, label, value, to }) {
  const [bg, fg] = KPI_TONE[tone];
  const body = (
    <>
      <p className="truncate text-[13px] font-medium text-fg-secondary">{label}</p>
      <p className={cn("mt-1 font-display text-[26px] font-bold leading-none tabular-nums", fg)}>{value}</p>
    </>
  );
  const className = cn("block min-w-0 rounded-card px-3.5 py-3.5", bg);
  return to ? (
    <Link to={to} className={cn(className, "u-press")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function KpiRow({ lessons, owed, canMark }) {
  const { t } = useTranslation();
  const done = lessons.filter((lesson) => lesson.state === "done" || lesson.state === "late").length;
  return (
    <div className={cn("grid gap-3", canMark ? "grid-cols-3" : "grid-cols-2")}>
      <Kpi tone="blue" label={t("teacher.dashboard.kpi.lessons")} value={lessons.length} to="/teacher/schedule" />
      <Kpi
        tone="green"
        label={t("teacher.dashboard.kpi.marked")}
        value={
          <>
            {done}
            <span className="text-lg font-semibold opacity-60"> / {lessons.length}</span>
          </>
        }
      />
      {canMark && <Kpi tone="rose" label={t("teacher.dashboard.kpi.owed")} value={owed} to="/teacher/attendance" />}
    </div>
  );
}

// Buttons on the navy plaque: blue primary, translucent white secondary.
const HERO_PRIMARY = "u-press flex h-12 flex-1 items-center justify-center rounded-btn bg-primary text-[15px] font-semibold text-primary-fg";
const HERO_SECONDARY = "u-press flex h-12 items-center justify-center rounded-btn bg-white/10 text-[15px] font-semibold text-white hover:bg-white/15";

function NowCard({ lessons, current, canMark }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const live = lessons.find((lesson) => lesson.state === "live");
  const next = lessons.find((lesson) => lesson.state === "upcoming" && lesson.time);
  const focus = live || next;
  const owedToday = lessons.filter((lesson) => lesson.state === "missed" || lesson.state === "pending");
  const markTarget = live || owedToday[0];

  function mark(lesson) {
    navigate(`/teacher/attendance?group=${lesson.group_id}&date=${lesson.date}`);
  }

  if (!focus) {
    return (
      <section className="rounded-card bg-ink p-5 text-white shadow-card">
        <p className="font-display text-[22px] font-semibold leading-tight">
          {lessons.length ? t("teacher.dashboard.allDoneToday") : t("teacher.dashboard.noLessonsToday")}
        </p>
        <div className="mt-4 flex gap-2.5">
          {canMark && markTarget && (
            <button type="button" onClick={() => mark(markTarget)} className={HERO_PRIMARY}>
              {t("teacher.schedule.mark")}
            </button>
          )}
          <Link to="/teacher/schedule" className={cn(HERO_SECONDARY, "flex-1")}>
            {t("teacher.dashboard.weekSchedule")}
          </Link>
        </div>
      </section>
    );
  }

  const start = minutesOf(focus.time);
  const left = live ? start + live.duration_minutes - current : start - current;
  const progress = live ? Math.min(100, Math.max(0, Math.round(((current - start) / live.duration_minutes) * 100))) : 0;

  return (
    <section className="rounded-card bg-ink p-5 text-white shadow-card">
      <div className="flex items-center gap-2 text-[13px]">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", live ? "bg-success-bg" : "bg-white/40")} />
        <span className="font-semibold">{live ? t("teacher.dashboard.now") : t("teacher.dashboard.next")}</span>
        <span className="ml-auto shrink-0 rounded-full bg-white/10 px-2.5 py-1 font-semibold tabular-nums">
          {focus.time}–{focus.end_time}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3.5">
        <img src={subjectArtUrl(focus.group_name)} alt="" className="h-14 w-14 shrink-0 rounded-2xl bg-white/90 object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-2xl font-semibold leading-tight">{focus.group_name}</p>
          <p className="mt-1 truncate text-sm text-white/60">
        {[
          focus.room_name,
          t("teacher.schedule.students", { count: focus.students }),
          focus.exam_name,
          live
            ? t("teacher.dashboard.leftShort", { time: durationLabel(left, t) })
            : t("teacher.dashboard.inShort", { time: durationLabel(left, t) }),
        ]
          .filter(Boolean)
          .join(" · ")}
          </p>
        </div>
      </div>
      {live && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
      )}
      <div className="mt-4 flex gap-2.5">
        {canMark && markTarget ? (
          <button type="button" onClick={() => mark(markTarget)} className={HERO_PRIMARY}>
            {t("teacher.schedule.mark")}
          </button>
        ) : null}
        <Link to="/teacher/schedule" className={cn(HERO_SECONDARY, canMark && markTarget ? "px-5" : "flex-1")}>
          {t("teacher.nav.schedule")}
        </Link>
      </div>
    </section>
  );
}

function TodayList({ lessons }) {
  const { t } = useTranslation();
  if (lessons.length === 0) return null;
  return (
    <section className="rounded-card bg-surface p-2 shadow-card">
      <div className="flex items-baseline justify-between px-3 pb-1 pt-2">
        <h2 className="font-display text-lg font-semibold text-fg">{t("teacher.dashboard.kpi.lessons")}</h2>
        <Link to="/teacher/schedule" className="text-sm font-semibold text-accent-dark">
          {t("teacher.dashboard.week")}
        </Link>
      </div>
      {lessons.map((lesson) => (
        <Link
          key={`${lesson.group_id}-${lesson.time}`}
          to="/teacher/schedule"
          className={cn(
            "flex items-center gap-3 rounded-btn px-3 py-2.5 transition-colors hover:bg-surface-sunken",
            lesson.state === "missed" && "bg-tint-rose-bg/50",
          )}
        >
          <p className="w-12 shrink-0 font-display text-base font-semibold tabular-nums text-fg">{lesson.time || "—"}</p>
          <img src={subjectArtUrl(lesson.group_name)} alt="" className="h-10 w-10 shrink-0 rounded-xl bg-tint-blue-bg object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-fg">{lesson.group_name}</p>
            <p className="truncate text-xs text-fg-muted">
              {[lesson.room_name, t("teacher.schedule.students", { count: lesson.students })].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
              STATE_CHIP[lesson.state] || STATE_CHIP.upcoming,
            )}
          >
            {t(`teacher.dashboard.state.${lesson.state}`)}
          </span>
        </Link>
      ))}
    </section>
  );
}

function AttentionList({ birthdays }) {
  const { t } = useTranslation();
  const rows = [];
  if (birthdays.length > 0) {
    rows.push({
      key: "birthday",
      to: "/teacher/groups",
      icon: Cake,
      tone: "bg-tint-orange-bg text-tint-orange-fg",
      label: t("teacher.dashboard.birthday"),
      value: birthdays.length > 1 ? `${birthdays[0]} +${birthdays.length - 1}` : birthdays[0],
    });
  }
  rows.push({ key: "homework", to: "/teacher/homework", art: "/kpi/eslatma.webp", tone: "bg-tint-blue-bg", label: t("teacher.nav.homework"), value: "" });
  rows.push({ key: "salary", to: "/teacher/salary", art: "/kpi/fin-oylik.webp", tone: "bg-tint-green-bg", label: t("teacher.nav.salary"), value: "" });

  return (
    <section className="rounded-card bg-surface p-2 shadow-card">
      {rows.map((row) => (
        <Link
          key={row.key}
          to={row.to}
          className="flex min-h-[52px] items-center gap-3 rounded-btn px-3 py-2 transition-colors hover:bg-surface-sunken"
        >
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-btn", row.tone)}>
            {row.art ? <img src={row.art} alt="" className="h-9 w-9 object-contain" /> : <row.icon size={19} strokeWidth={2} />}
          </span>
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-fg">{row.label}</span>
          {row.value !== "" && <span className="max-w-[45%] truncate text-sm tabular-nums text-fg-muted">{row.value}</span>}
          <ChevronRight size={18} className="shrink-0 text-fg-faint" />
        </Link>
      ))}
    </section>
  );
}

export default function Dashboard() {
  const { t } = useTranslation();
  const { hasPermission } = useTenantModules();
  const canMark = hasPermission("teacher_cabinet.attendance");
  const [me, setMe] = useState(null);
  const [lessons, setLessons] = useState(null);
  const [owed, setOwed] = useState(0);
  const [current, setCurrent] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    getTeacherMe()
      .then(setMe)
      .catch((error) => toast.error(getErrorMessage(error, t("teacher.dashboard.loadError"))));
    getMyWeek()
      .then((week) => setLessons(week.lessons.filter((lesson) => lesson.date === localIsoDate())))
      .catch(() => setLessons([]));
    const timer = setInterval(() => {
      const now = new Date();
      setCurrent(now.getHours() * 60 + now.getMinutes());
    }, 30_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Separate from the mount effect: permissions can arrive after the first
  // render, and the owed count (now a KPI card) must not stay at 0 then.
  useEffect(() => {
    if (!canMark) return;
    getMyAttendanceDiscipline()
      .then((data) => setOwed((data?.to_mark?.length ?? 0) + (data?.locked?.length ?? 0)))
      .catch(() => {});
  }, [canMark]);

  const today = withLiveState(lessons || [], current);

  return (
    <div className={PAGE_CLASS}>
      {/* No greeting (yangi dizayn): the date above a one-word title. */}
      <header className="px-1">
        <p className="text-[13px] font-medium capitalize text-fg-muted">{formatLongDate()}</p>
        <h1 className="mt-0.5 font-display text-[28px] font-bold leading-tight tracking-tight text-fg">
          {t("teacher.dashboard.todayLabel")}
        </h1>
      </header>

      {lessons === null ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} className="h-[78px] rounded-card" />
            ))}
          </div>
          <Skeleton className="h-44 w-full rounded-card" />
        </>
      ) : (
        <>
          <KpiRow lessons={today} owed={owed} canMark={canMark} />
          <NowCard lessons={today} current={current} canMark={canMark} />
        </>
      )}

      {lessons !== null && <TodayList lessons={today} />}

      <AttentionList birthdays={me?.summary?.birthdays_today || []} />

      <FirstVisitGuide
        id="dashboard-v3"
        steps={["hero", "list", "owed"].map((key) => ({
          title: t(`teacher.dashboard.guide3.${key}Title`),
          body: t(`teacher.dashboard.guide3.${key}Body`),
        }))}
      />
    </div>
  );
}
