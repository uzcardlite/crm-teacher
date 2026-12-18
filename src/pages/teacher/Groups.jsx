import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ChevronRight, UsersRound } from "lucide-react";
import { listMyGroups } from "../../api/teacher";
import EmptyState from "../../components/ui/EmptyState";
import PageTitle from "../../components/ui/PageTitle";
import Skeleton from "../../components/ui/Skeleton";
import { toast } from "../../components/ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { subjectArtUrl } from "../../utils/subjectArt";

const PAGE_CLASS = "mx-auto max-w-lg space-y-5 px-4 pb-24 pt-3";

// The teacher's groups as cards with the subject picture; a card opens the group page
// (students, who has paid, the monthly register).
export default function Groups() {
  const { t } = useTranslation();
  const [groups, setGroups] = useState(null);

  useEffect(() => {
    listMyGroups()
      .then(setGroups)
      .catch((error) => {
        setGroups([]);
        toast.error(getErrorMessage(error, t("teacher.groups.loadError")));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = (groups || []).reduce((sum, group) => sum + (group.current_students_count || 0), 0);

  return (
    <div className={PAGE_CLASS}>
      <PageTitle
        title={t("teacher.groups.title")}
        subtitle={groups ? t("teacher.groups.summary", { groups: groups.length, students: total }) : null}
      />
      {groups === null ? (
        <Skeleton className="h-48 w-full rounded-card" />
      ) : groups.length === 0 ? (
        <EmptyState size="md" icon={UsersRound} title={t("teacher.groups.emptyTitle")} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group) => (
            <Link
              key={group.id}
              to={`/teacher/groups/${group.id}`}
              className="flex items-center gap-3.5 rounded-card bg-surface p-3 pr-4 shadow-card transition-shadow hover:shadow-card-hover"
            >
              <img src={subjectArtUrl(group.name)} alt="" className="h-14 w-14 shrink-0 rounded-2xl bg-tint-blue-bg object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[17px] font-semibold text-fg">{group.name}</span>
                <span className="mt-0.5 block truncate text-[13px] tabular-nums text-fg-muted">
                  {[t("teacher.groups.studentsCount", { count: group.current_students_count }), group.schedule?.time]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-fg-faint" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
