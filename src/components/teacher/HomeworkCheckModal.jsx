import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getHomeworkMarks, saveHomeworkMarks } from "../../api/teacher";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Modal from "../ui/Modal";
import Skeleton from "../ui/Skeleton";
import { toast } from "../ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { cn } from "../../utils/cn";

// Who did the homework: one Bajardi / Bajarmadi switch per student. Parents
// see their own child's mark in the portal.
export default function HomeworkCheckModal({ homework, onClose, onSaved }) {
  const { t } = useTranslation();
  const [rows, setRows] = useState(null);
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!homework) return;
    setRows(null);
    getHomeworkMarks(homework.id)
      .then((data) => {
        setRows(data);
        setMarks(Object.fromEntries(data.filter((r) => r.done !== null).map((r) => [r.student_id, r.done])));
      })
      .catch((error) => {
        setRows([]);
        toast.error(getErrorMessage(error, t("teacher.homeworkCheck.loadError")));
      });
  }, [homework, t]);

  function allDone() {
    setMarks((prev) => {
      const next = { ...prev };
      (rows || []).forEach((row) => {
        if (next[row.student_id] === undefined) next[row.student_id] = true;
      });
      return next;
    });
  }

  async function handleSave() {
    const payload = Object.entries(marks).map(([student_id, done]) => ({ student_id, done }));
    if (!payload.length) return;
    setSaving(true);
    try {
      await saveHomeworkMarks(homework.id, payload);
      toast.success(t("teacher.homeworkCheck.saved"));
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.homeworkCheck.saveError")));
    } finally {
      setSaving(false);
    }
  }

  const unchecked = (rows || []).filter((row) => marks[row.student_id] === undefined).length;

  return (
    <Modal
      open={Boolean(homework)}
      onClose={() => !saving && onClose()}
      title={homework ? homework.title : ""}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("teacher.common.cancel")}
          </Button>
          <Button onClick={handleSave} disabled={saving || !Object.keys(marks).length}>
            {saving ? t("teacher.common.saving") : t("teacher.common.save")}
          </Button>
        </>
      }
    >
      {rows === null ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-fg-muted">{t("teacher.groups.emptyRoster")}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {unchecked > 0 && (
            <button
              type="button"
              onClick={allDone}
              className="self-end text-sm text-accent-dark transition-colors dark:text-accent"
            >
              {t("teacher.homeworkCheck.allDone")}
            </button>
          )}
          <ul className="flex flex-col">
            {rows.map((row, index) => (
              <li
                key={row.student_id}
                className={cn("flex items-center gap-3 py-2", index > 0 && "border-t border-line")}
              >
                <Avatar photoUrl={row.photo_url} name={row.student_full_name} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm text-fg">{row.student_full_name}</span>
                <span className="grid shrink-0 grid-cols-2 gap-0.5 rounded-[9px] bg-surface-sunken p-0.5">
                  {[
                    [true, "done", "bg-success text-white shadow-card"],
                    [false, "notDone", "bg-danger text-white shadow-card"],
                  ].map(([value, key, active]) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={marks[row.student_id] === value}
                      onClick={() => setMarks((prev) => ({ ...prev, [row.student_id]: value }))}
                      className={cn(
                        "h-8 rounded-[7px] px-2.5 text-xs font-semibold transition-colors",
                        marks[row.student_id] === value ? active : "text-fg-muted",
                      )}
                    >
                      {t(`teacher.homeworkCheck.${key}`)}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
