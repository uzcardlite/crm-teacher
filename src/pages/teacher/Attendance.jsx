import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, CheckCheck, CloudOff, MessageSquareText } from "lucide-react";
import {
  bulkMarkMyAttendance,
  listMyAbsenceNotices,
  listMyAttendance,
  listMyGroups,
  listMyGroupStudents,
} from "../../api/teacher";
import MonthGrid from "../../components/attendance/MonthGrid";
import UnmarkedBanner from "../../components/attendance/UnmarkedBanner";
import GroupPicker from "../../components/teacher/GroupPicker";
import LessonTopicCard from "../../components/teacher/LessonTopicCard";
import MonthSwitcher, { currentMonthValue } from "../../components/ui/MonthSwitcher";
import PageTitle from "../../components/ui/PageTitle";
import Segmented from "../../components/ui/Segmented";
import Avatar from "../../components/ui/Avatar";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import DateInput from "../../components/ui/DateInput";
import Skeleton from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { useAuth } from "../../context/AuthContext";
import {
  QUEUE_EVENT,
  enqueueAttendance,
  isNetworkError,
  pendingAttendance,
  pendingFor,
} from "../../utils/attendanceQueue";
import { cn } from "../../utils/cn";
import { localIsoDate } from "../../utils/format";

// Tile look per mark — same cycle as the admin DailyAttendance: one tap walks
// Bor → Yo'q → Kech → Bor, so a register is one tap per student.
const STATUS_LOOK = {
  present: { tile: "bg-tint-green-bg", text: "text-tint-green-fg" },
  absent: { tile: "bg-tint-rose-bg", text: "text-tint-rose-fg" },
  late: { tile: "bg-tint-orange-bg", text: "text-tint-orange-fg" },
};
const NEXT_STATUS = { undefined: "present", present: "absent", absent: "late", late: "present" };

// "Aziza Karimova" → "Aziza K." — a tile is narrow; the full name is its label.
function shortName(full) {
  const parts = String(full || "").trim().split(/\s+/);
  if (parts.length < 2) return parts[0] || "";
  return `${parts[0]} ${parts[1][0]}.`;
}

const PAGE_CLASS = "mx-auto max-w-lg space-y-4 px-4 pb-24 pt-3";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

// Last roster seen per group, so a register can still be filled in when the
// connection drops between opening the app and reaching the classroom.
const ROSTER_CACHE = "ustoz.rosterCache";

function cachedRoster(groupId) {
  try {
    return JSON.parse(localStorage.getItem(ROSTER_CACHE) || "{}")[groupId] || null;
  } catch {
    return null;
  }
}

function cacheRoster(groupId, roster) {
  try {
    const all = JSON.parse(localStorage.getItem(ROSTER_CACHE) || "{}");
    all[groupId] = roster;
    localStorage.setItem(ROSTER_CACHE, JSON.stringify(all));
  } catch {
    // Storage full or blocked: the cache is a convenience only.
  }
}

export default function Attendance() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const userId = user?.id;
  const [groups, setGroups] = useState([]);
  // The timetable links here with ?group=&date= for one lesson.
  const [searchParams] = useSearchParams();
  const [groupId, setGroupId] = useState(searchParams.get("group") || "");
  const [date, setDate] = useState(() => {
    const wanted = searchParams.get("date");
    return wanted && ISO_DAY.test(wanted) ? wanted : localIsoDate();
  });
  const [roster, setRoster] = useState([]);
  // "day": mark one lesson; "month": the whole month as a grid (read-only).
  const [mode, setMode] = useState(searchParams.get("view") === "month" ? "month" : "day");
  const [month, setMonth] = useState(currentMonthValue);
  const [attendanceMap, setAttendanceMap] = useState({});
  // student_id -> parent's reasons for this lesson (portal "kelolmaydi").
  const [notices, setNotices] = useState({});
  const [loadingDaily, setLoadingDaily] = useState(false);
  const [saving, setSaving] = useState(false);
  // Bumped after a save so the unmarked list reloads without a page refresh.
  const [disciplineKey, setDisciplineKey] = useState(0);
  // Registers saved offline and not yet sent (TeacherLayout sends them).
  const [pendingCount, setPendingCount] = useState(() => (userId ? pendingAttendance(userId).length : 0));
  const [offlineRoster, setOfflineRoster] = useState(false);

  useEffect(() => {
    const refresh = () => setPendingCount(userId ? pendingAttendance(userId).length : 0);
    refresh();
    window.addEventListener(QUEUE_EVENT, refresh);
    return () => window.removeEventListener(QUEUE_EVENT, refresh);
  }, [userId]);

  useEffect(() => {
    listMyGroups()
      .then((list) => {
        setGroups(list);
        setGroupId((current) => current || (list[0] ? String(list[0].id) : ""));
      })
      .catch((error) => toast.error(getErrorMessage(error, t("teacher.attendance.groupsError"))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!groupId) return;
    loadDaily();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, date]);

  async function loadDaily() {
    setLoadingDaily(true);
    setOfflineRoster(false);
    try {
      const [groupStudents, records, noticeList] = await Promise.all([
        listMyGroupStudents(groupId),
        listMyAttendance({ group_id: groupId, date }),
        // A hint only: the register must still open if this call fails.
        listMyAbsenceNotices({ group_id: groupId, date }).catch(() => []),
      ]);
      setRoster(groupStudents);
      cacheRoster(groupId, groupStudents);
      const byStudent = {};
      noticeList.forEach((notice) => {
        (byStudent[notice.student_id] ||= []).push(notice.reason);
      });
      setNotices(byStudent);
      const map = {};
      records.forEach((record) => {
        map[record.student_id] = record.status;
      });
      // A register queued offline is newer than what the server has.
      pendingFor(userId, groupId, date)?.records.forEach((record) => {
        map[record.student_id] = record.status;
      });
      setAttendanceMap(map);
    } catch (error) {
      const cached = isNetworkError(error) ? cachedRoster(groupId) : null;
      if (cached) {
        setRoster(cached);
        setNotices({});
        const map = {};
        pendingFor(userId, groupId, date)?.records.forEach((record) => {
          map[record.student_id] = record.status;
        });
        setAttendanceMap(map);
        setOfflineRoster(true);
      } else {
        toast.error(getErrorMessage(error, t("teacher.attendance.loadError")));
      }
    } finally {
      setLoadingDaily(false);
    }
  }

  function cycleStatus(studentId) {
    setAttendanceMap((prev) => ({ ...prev, [studentId]: NEXT_STATUS[prev[studentId]] }));
  }

  async function handleSave() {
    if (!groupId) return;
    const records = roster
      .filter((student) => attendanceMap[student.student_id])
      .map((student) => ({
        student_id: student.student_id,
        status: attendanceMap[student.student_id],
      }));

    if (records.length === 0) {
      toast.error(t("teacher.attendance.noStatus"));
      return;
    }

    setSaving(true);
    try {
      await bulkMarkMyAttendance({ group_id: groupId, date, records });
      toast.success(t("teacher.attendance.saved"));
      setDisciplineKey((key) => key + 1);
      await loadDaily();
    } catch (error) {
      if (isNetworkError(error) && userId) {
        // Kept on the phone; TeacherLayout sends it when the connection is back.
        enqueueAttendance({ user_id: userId, group_id: groupId, date, records });
        toast.success(t("teacher.attendance.savedOffline"));
      } else {
        toast.error(getErrorMessage(error, t("teacher.attendance.saveError")));
      }
    } finally {
      setSaving(false);
    }
  }

  const counts = { present: 0, late: 0, absent: 0 };
  roster.forEach((student) => {
    const status = attendanceMap[student.student_id];
    if (status) counts[status] += 1;
  });
  const unmarked = roster.length - counts.present - counts.late - counts.absent;

  function markAllPresent() {
    setAttendanceMap((prev) => {
      const next = { ...prev };
      // A child whose parent announced the absence is left for the teacher
      // to decide — "all present" must not quietly overrule the parent.
      roster.forEach((student) => {
        if (!next[student.student_id] && !notices[student.student_id]) {
          next[student.student_id] = "present";
        }
      });
      return next;
    });
  }

  return (
    <div className={PAGE_CLASS}>
      <PageTitle title={t("teacher.nav.attendance")} />
      <Segmented
        options={[
          { value: "day", label: t("teacher.attendance.modeDay") },
          { value: "month", label: t("teacher.attendance.modeMonth") },
        ]}
        value={mode}
        onChange={setMode}
        ariaLabel={t("teacher.nav.attendance")}
      />

      {mode === "month" ? (
        <>
          <GroupPicker groups={groups} value={groupId} onChange={setGroupId} meta={(group) => group.schedule?.time} />
          <MonthSwitcher value={month} onChange={setMonth} />
          {groupId ? <MonthGrid groupId={groupId} month={month} /> : null}
        </>
      ) : (
      <>
      {pendingCount > 0 && (
        <Card padding="p-4" className="flex items-start gap-3">
          <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p className="text-sm text-fg-secondary">
            {t("teacher.attendance.pendingSync", { count: pendingCount })}
          </p>
        </Card>
      )}
      {offlineRoster && (
        <p className="px-1 text-xs text-fg-muted">{t("teacher.attendance.offlineRoster")}</p>
      )}

      <UnmarkedBanner
        refreshKey={disciplineKey}
        onPick={(lesson) => {
          setGroupId(String(lesson.group_id));
          setDate(lesson.date);
        }}
      />

      <GroupPicker groups={groups} value={groupId} onChange={setGroupId} meta={(group) => group.schedule?.time} />

      <DateInput
        aria-label={t("teacher.attendance.dateLabel")}
        className="w-full"
        value={date}
        onChange={(event) => setDate(event.target.value)}
      />

      {!groupId ? (
        <EmptyState size="md" icon={CheckCheck} title={groups.length === 0 ? t("teacher.attendance.noGroups") : t("teacher.attendance.selectGroupTitle")} />
      ) : loadingDaily ? (
        <div className="grid grid-cols-3 gap-2.5">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[132px] rounded-[20px]" />
          ))}
        </div>
      ) : roster.length === 0 ? (
        <EmptyState size="md" icon={CheckCheck} title={t("teacher.attendance.emptyTitle")} />
      ) : (
        <>
          {/* Summary: pastel count cards (green / orange / rose + one plain). */}
          <div className="grid grid-cols-4 gap-2">
            {[
              ["present", counts.present, "bg-tint-green-bg", "text-tint-green-fg"],
              ["late", counts.late, "bg-tint-orange-bg", "text-tint-orange-fg"],
              ["absent", counts.absent, "bg-tint-rose-bg", "text-tint-rose-fg"],
              ["unmarked", unmarked, "bg-surface shadow-card", "text-fg"],
            ].map(([key, value, bg, fg]) => (
              <div key={key} className={cn("min-w-0 rounded-card px-2 py-3 text-center", bg)}>
                <p className={cn("font-display text-2xl font-bold leading-none tabular-nums", fg)}>{value}</p>
                <p className="mt-1.5 truncate text-[11px] font-medium text-fg-secondary">{t(`teacher.attendance.short.${key}`)}</p>
              </div>
            ))}
          </div>

          {/* Parents who announced an absence: the reason, never hidden in a tile. */}
          {roster.some((student) => notices[student.student_id]) && (
            <ul className="space-y-1.5 rounded-card bg-tint-blue-bg p-3">
              {roster
                .filter((student) => notices[student.student_id])
                .map((student) => (
                  <li key={student.student_id} className="flex items-start gap-2 text-xs text-tint-blue-fg">
                    <MessageSquareText className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <b className="font-semibold">{shortName(student.student_full_name)}</b>{" "}
                      {notices[student.student_id].join("; ")}
                    </span>
                  </li>
                ))}
            </ul>
          )}

          <section className="rounded-[26px] bg-surface p-3 shadow-card">
            <div className="mb-3 flex items-center justify-between gap-2 pl-1">
              <h2 className="font-display text-lg font-semibold text-fg">{t("teacher.attendance.studentsTitle")}</h2>
              <button
                type="button"
                onClick={markAllPresent}
                disabled={unmarked === 0}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-tint-green-bg px-3.5 text-sm font-semibold text-tint-green-fg transition-colors disabled:opacity-40"
              >
                <Check size={16} strokeWidth={2.5} />
                {t("teacher.attendance.allPresent")}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {roster.map((student) => {
                const status = attendanceMap[student.student_id];
                const look = STATUS_LOOK[status];
                const label = status ? t(`teacher.attendance.short.${status}`) : "—";
                return (
                  <button
                    key={student.student_id}
                    type="button"
                    onClick={() => cycleStatus(student.student_id)}
                    aria-label={`${student.student_full_name}: ${label}`}
                    className={cn(
                      "relative flex min-w-0 flex-col items-center gap-1.5 rounded-[20px] px-1.5 pb-3 pt-3.5 text-center transition-colors",
                      look ? look.tile : "bg-surface-sunken",
                    )}
                  >
                    {notices[student.student_id] && (
                      <MessageSquareText
                        className="absolute right-2 top-2 h-4 w-4 text-tint-blue-fg"
                        aria-label={t("teacher.attendance.parentNotice", { reason: notices[student.student_id].join("; ") })}
                      />
                    )}
                    <Avatar
                      photoUrl={student.photo_url}
                      name={student.student_full_name}
                      size="lg"
                      className="h-14 w-14 ring-4 ring-surface/80"
                    />
                    <span className="w-full truncate text-sm font-semibold text-fg">{shortName(student.student_full_name)}</span>
                    <span className={cn("text-xs font-bold", look ? look.text : "text-fg-faint")}>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {!offlineRoster && <LessonTopicCard groupId={groupId} date={date} />}

          {/* Save sits right above the tab bar so it never scrolls away. */}
          <div className="sticky bottom-[calc(var(--tab-bar-h,5rem)+0.5rem)] z-10">
            <Button className="h-12 w-full text-base shadow-dock" onClick={handleSave} disabled={saving}>
              {saving ? t("teacher.common.saving") : t("teacher.common.save")}
            </Button>
          </div>
        </>
      )}
      </>
      )}
    </div>
  );
}
