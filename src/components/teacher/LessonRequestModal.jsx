import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { createLessonRequest } from "../../api/teacher";
import Button from "../ui/Button";
import DateInput from "../ui/DateInput";
import Input from "../ui/Input";
import Modal from "../ui/Modal";
import Segmented from "../ui/Segmented";
import Textarea from "../ui/Textarea";
import { toast } from "../ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate } from "../../utils/format";

// Ask the office to cancel or move one upcoming lesson. Nothing changes in
// the timetable until an administrator approves; the answer comes back on
// the Ustoz bot and in "So'rovlarim".
export default function LessonRequestModal({ lesson, onClose, onCreated }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState("cancel");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!lesson) return;
    setKind("cancel");
    setNewDate("");
    setNewTime(lesson.time || "");
    setReason("");
  }, [lesson]);

  const valid = reason.trim() && (kind === "cancel" || (newDate && newDate !== lesson?.date));

  async function handleSubmit(event) {
    event.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      const created = await createLessonRequest({
        group_id: lesson.group_id,
        kind,
        lesson_date: lesson.date,
        new_date: kind === "move" ? newDate : null,
        new_time: kind === "move" && newTime ? newTime : null,
        reason: reason.trim(),
      });
      toast.success(t("teacher.lessonRequest.sent"));
      onCreated(created);
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.lessonRequest.sendError")));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={Boolean(lesson)}
      onClose={() => !saving && onClose()}
      title={t("teacher.lessonRequest.title")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            {t("teacher.common.cancel")}
          </Button>
          <Button type="submit" form="lesson-request-form" disabled={saving || !valid}>
            {saving ? t("teacher.lessonRequest.sending") : t("teacher.lessonRequest.send")}
          </Button>
        </>
      }
    >
      {lesson && (
        <form id="lesson-request-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <p className="text-sm text-fg-secondary">
            {t("teacher.lessonRequest.lesson", {
              group: lesson.group_name,
              date: formatDate(lesson.date),
              time: lesson.time || "—",
            })}
          </p>
          <Segmented
            options={[
              { value: "cancel", label: t("teacher.lessonRequest.kind.cancel") },
              { value: "move", label: t("teacher.lessonRequest.kind.move") },
            ]}
            value={kind}
            onChange={setKind}
            ariaLabel={t("teacher.lessonRequest.title")}
          />
          {kind === "cancel" ? (
            <p className="text-xs text-fg-muted">{t("teacher.lessonRequest.cancelHint")}</p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <DateInput
                label={t("teacher.lessonRequest.newDate")}
                value={newDate}
                onChange={(event) => setNewDate(event.target.value)}
              />
              <Input
                type="time"
                label={t("teacher.lessonRequest.newTime")}
                value={newTime}
                onChange={(event) => setNewTime(event.target.value)}
              />
            </div>
          )}
          <Textarea
            label={t("teacher.lessonRequest.reason")}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t("teacher.lessonRequest.reasonPlaceholder")}
          />
        </form>
      )}
    </Modal>
  );
}
