import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Wallet } from "lucide-react";
import { getMyGroupFinance, listMyGroups } from "../../api/teacher";
import MonthGrid from "../../components/attendance/MonthGrid";
import LessonPlanTab from "../../components/teacher/LessonPlanTab";
import Avatar from "../../components/ui/Avatar";
import EmptyState from "../../components/ui/EmptyState";
import FirstVisitGuide from "../../components/ui/FirstVisitGuide";
import { GroupedList, ListRow } from "../../components/ui/List";
import MonthSwitcher, { currentMonthValue } from "../../components/ui/MonthSwitcher";
import PageTitle from "../../components/ui/PageTitle";
import Segmented from "../../components/ui/Segmented";
import Skeleton from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { useTenantModules } from "../../context/TenantModulesContext";
import { formatDate, groupThousands } from "../../utils/format";
import { getErrorMessage } from "../../utils/apiError";
import { cn } from "../../utils/cn";
import { subjectArtUrl } from "../../utils/subjectArt";

const PAGE_CLASS = "mx-auto max-w-lg space-y-5 px-4 pb-24 pt-3";

const PAYMENT_TONE = {
  paid: "text-tint-green-fg",
  partial: "text-tint-orange-fg",
  unpaid: "text-tint-rose-fg",
};

function shortDate(iso) {
  return iso ? formatDate(iso).slice(0, 5) : "";
}

// Students with their money for the month: what each paid, what is left,
// the group's totals and the teacher's own estimated share — so the teacher
// can reckon their pay without asking the office.
function StudentsTab({ groupId, month }) {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    setData(null);
    getMyGroupFinance(groupId, month)
      .then(setData)
      .catch((error) => {
        setData({ students: [] });
        toast.error(getErrorMessage(error, t("teacher.groupPayments.loadError")));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, month]);

  if (data === null) return <Skeleton className="h-72 w-full rounded-card" />;
  if (!data.students?.length) return <EmptyState size="md" icon={Wallet} title={t("teacher.groups.emptyRoster")} />;

  const expected = Number(data.expected) || 0;
  const collected = Number(data.collected) || 0;
  const pct = expected > 0 ? Math.min(100, Math.round((collected / expected) * 100)) : 0;
  const owing = data.students.filter((row) => row.status !== "paid");
  const rows = filter === "owing" ? owing : data.students;
  const currency = t("finance.currency");

  return (
    <div className="space-y-4">
      {/* group totals: a pastel green card, counts as small tinted tiles */}
      <section className="relative rounded-card bg-tint-green-bg p-4">
        <img src="/kpi/tushum.webp" alt="" className="pointer-events-none absolute right-3 top-3 h-14 w-14 object-contain" />
        <p className="text-[13px] font-medium text-fg-secondary">{t("teacher.groupFinance.collected")}</p>
        <p className="mt-1 font-display text-[30px] font-bold leading-tight tabular-nums text-tint-green-fg">
          {groupThousands(collected)} <span className="text-lg font-semibold opacity-60">{currency}</span>
        </p>
        <p className="text-[13px] text-fg-secondary">
          {t("teacher.groupFinance.ofExpected", { amount: `${groupThousands(expected)} ${currency}`, pct })}
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface/70">
          <div className="h-full rounded-full bg-tint-green-fg" style={{ width: `${pct}%` }} />
        </div>
      </section>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["paid", data.paid_count, "bg-surface shadow-card", PAYMENT_TONE.paid],
          ["partial", data.partial_count, "bg-tint-orange-bg", "text-tint-orange-fg"],
          ["unpaid", data.unpaid_count, "bg-tint-rose-bg", "text-tint-rose-fg"],
        ].map(([key, value, bg, tone]) => (
          <div key={key} className={cn("min-w-0 rounded-card px-2 py-3 text-center", bg)}>
            <p className={cn("font-display text-2xl font-bold leading-none tabular-nums", tone)}>{value}</p>
            <p className="mt-1.5 truncate text-xs font-medium text-fg-secondary">{t(`teacher.groupPayments.${key}`)}</p>
          </div>
        ))}
      </div>

      {/* the teacher's own estimate */}
      {data.share_estimate !== null && data.share_estimate !== undefined && (
        <section className="flex items-center gap-3 rounded-card bg-surface p-4 shadow-card">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-btn bg-tint-blue-bg text-tint-blue-fg">
            <Wallet size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-fg-muted">{t("teacher.groupFinance.share")}</p>
            <p className="font-display text-xl font-bold tabular-nums text-fg">
              ≈ {groupThousands(data.share_estimate)} {currency}
            </p>
            <p className="text-xs text-fg-secondary">
              {data.salary_type === "percentage"
                ? t("teacher.groupFinance.sharePercent", { rate: Number(data.salary_rate) })
                : t("teacher.groupFinance.sharePerStudent", { rate: groupThousands(data.salary_rate), count: data.students.length })}
            </p>
          </div>
        </section>
      )}

      <Segmented
        options={[
          { value: "all", label: t("teacher.groupFinance.filterAll", { count: data.students.length }) },
          { value: "owing", label: t("teacher.groupFinance.filterOwing", { count: owing.length }) },
        ]}
        value={filter}
        onChange={setFilter}
        ariaLabel={t("teacher.groupDetail.tabs.students")}
      />

      {rows.length === 0 ? (
        <EmptyState size="sm" title={t("teacher.groupFinance.nobodyOwes")} />
      ) : (
        <GroupedList>
          {rows.map((row) => (
            <ListRow
              key={row.student_id}
              to={`/teacher/students/${row.student_id}?group=${groupId}`}
              leading={<Avatar photoUrl={row.photo_url} name={row.full_name} size="md" />}
              title={row.full_name}
              subtitle={
                Number(row.paid) > 0
                  ? t("teacher.groupFinance.paidOn", { date: shortDate(row.last_payment_date) })
                  : t("teacher.groupFinance.notPaidYet")
              }
              trailing={
                <span className="flex flex-col items-end leading-tight">
                  <span className={cn("font-display text-base font-semibold tabular-nums", PAYMENT_TONE[row.status])}>
                    {groupThousands(row.paid)}
                  </span>
                  <span className="text-xs tabular-nums text-fg-muted">
                    {row.status === "paid"
                      ? t("teacher.groupFinance.fullyPaid")
                      : t("teacher.groupFinance.debt", { amount: groupThousands(row.debt) })}
                  </span>
                </span>
              }
            />
          ))}
        </GroupedList>
      )}
    </div>
  );
}

// One group: its students, who has paid this month, and the monthly register.
export default function GroupDetail() {
  const { t } = useTranslation();
  const { groupId } = useParams();
  const { hasPermission } = useTenantModules();
  const [searchParams, setSearchParams] = useSearchParams();
  const [group, setGroup] = useState(null);
  const [month, setMonth] = useState(currentMonthValue);
  const canAttendance = hasPermission("teacher_cabinet.attendance");

  const tabs = [
    { value: "students", label: t("teacher.groupDetail.tabs.students") },
    ...(canAttendance ? [{ value: "attendance", label: t("teacher.groupDetail.tabs.attendance") }] : []),
    { value: "plan", label: t("teacher.groupDetail.tabs.plan") },
  ];
  const tab = tabs.some((item) => item.value === searchParams.get("tab")) ? searchParams.get("tab") : "students";

  useEffect(() => {
    listMyGroups()
      .then((list) => setGroup(list.find((item) => String(item.id) === String(groupId)) || null))
      .catch(() => {});
  }, [groupId]);

  return (
    <div className={PAGE_CLASS}>
      <PageTitle
        eyebrow={t("teacher.groups.title")}
        title={group?.name || "…"}
        subtitle={group ? t("teacher.groups.studentsCount", { count: group.current_students_count }) : null}
        action={
          group ? (
            <img src={subjectArtUrl(group.name)} alt="" className="h-16 w-16 rounded-2xl bg-surface object-cover shadow-card" />
          ) : null
        }
      />
      <Segmented
        options={tabs}
        value={tab}
        onChange={(value) => setSearchParams({ tab: value }, { replace: true })}
        ariaLabel={group?.name}
      />
      {tab !== "plan" && <MonthSwitcher value={month} onChange={setMonth} />}
      {tab === "students" && <StudentsTab groupId={groupId} month={month} />}
      {tab === "attendance" && <MonthGrid groupId={groupId} month={month} />}
      {tab === "plan" && <LessonPlanTab groupId={groupId} />}

      <FirstVisitGuide
        id="group-detail-v2"
        steps={["tabs", "money", "register"].map((key) => ({
          title: t(`teacher.groupDetail.guide.${key}Title`),
          body: t(`teacher.groupDetail.guide.${key}Body`),
        }))}
      />
    </div>
  );
}
