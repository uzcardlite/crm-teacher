import { useState } from "react";
import { useTranslation } from "react-i18next";
import { withdrawLessonRequest } from "../../api/teacher";
import { GroupedList } from "../ui/List";
import { toast } from "../ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate } from "../../utils/format";
import { cn } from "../../utils/cn";

const STATUS_TONE = {
  pending: "text-warning",
  approved: "text-success",
  rejected: "text-danger",
  withdrawn: "text-fg-muted",
};

// An answer stays in view for a week after it arrives.
const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

/** "So'rovlarim": open requests plus answers from the last week. */
export default function LessonRequestsCard({ requests, onChanged }) {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState(null);
  const now = Date.now();
  const visible = requests.filter(
    (req) =>
      req.status === "pending" ||
      (req.status !== "withdrawn" && req.decided_at && now - new Date(req.decided_at).getTime() < RECENT_MS),
  );
  if (!visible.length) return null;

  async function withdraw(req) {
    setBusyId(req.id);
    try {
      onChanged(await withdrawLessonRequest(req.id));
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.lessonRequest.sendError")));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <GroupedList title={t("teacher.lessonRequest.mine")}>
      {visible.map((req) => (
        <div key={req.id} className="flex items-start gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-fg">
              {req.group_name} · {formatDate(req.lesson_date)}
            </p>
            <p className="text-xs text-fg-secondary">
              {req.kind === "move"
                ? t("teacher.lessonRequest.moveTo", {
                    date: formatDate(req.new_date),
                    time: req.new_time ? req.new_time.slice(0, 5) : "",
                  })
                : t("teacher.lessonRequest.kind.cancel")}
            </p>
            {req.decision_note && (
              <p className="mt-0.5 text-xs text-fg-muted">
                {t("teacher.lessonRequest.note", { note: req.decision_note })}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className={cn("text-xs font-semibold", STATUS_TONE[req.status])}>
              {t(`teacher.lessonRequest.status.${req.status}`)}
            </span>
            {req.status === "pending" && (
              <button
                type="button"
                disabled={busyId === req.id}
                onClick={() => withdraw(req)}
                className="text-xs text-fg-muted transition-colors hover:text-danger"
              >
                {t("teacher.lessonRequest.withdraw")}
              </button>
            )}
          </div>
        </div>
      ))}
    </GroupedList>
  );
}
