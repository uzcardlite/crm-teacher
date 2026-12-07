import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ListOrdered, Plus } from "lucide-react";
import {
  addMyLessonPlans,
  deleteMyLessonPlan,
  listMyLessonPlans,
  updateMyLessonPlan,
} from "../../api/teacher";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import Input from "../ui/Input";
import { GroupedList, ListRow } from "../ui/List";
import Modal from "../ui/Modal";
import Skeleton from "../ui/Skeleton";
import Textarea from "../ui/Textarea";
import { toast } from "../ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate } from "../../utils/format";
import { cn } from "../../utils/cn";

// The group's teaching plan, lesson by lesson. Topics are added in bulk —
// one per line, the way teachers already keep them in a notebook or in the
// Ustoz bot — and each lesson can then be renamed, annotated or removed.
export default function LessonPlanTab({ groupId }) {
  const { t } = useTranslation();
  const [plans, setPlans] = useState(null);
  const [adding, setAdding] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ topic: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setPlans(null);
    listMyLessonPlans(groupId)
      .then(setPlans)
      .catch((error) => {
        setPlans([]);
        toast.error(getErrorMessage(error, t("teacher.lessonPlan.loadError")));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const topics = bulkText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  async function handleAdd(event) {
    event.preventDefault();
    if (!topics.length) return;
    setBusy(true);
    try {
      setPlans(await addMyLessonPlans(groupId, topics));
      toast.success(t("teacher.lessonPlan.added", { count: topics.length }));
      setAdding(false);
      setBulkText("");
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.lessonPlan.saveError")));
    } finally {
      setBusy(false);
    }
  }

  function openEdit(plan) {
    setEditing(plan);
    setForm({ topic: plan.topic, notes: plan.notes || "" });
    setConfirmDelete(false);
  }

  async function handleUpdate(event) {
    event.preventDefault();
    if (!form.topic.trim()) return;
    setBusy(true);
    try {
      const saved = await updateMyLessonPlan(editing.id, {
        topic: form.topic,
        notes: form.notes || null,
      });
      setPlans((list) => list.map((plan) => (plan.id === saved.id ? saved : plan)));
      setEditing(null);
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.lessonPlan.saveError")));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await deleteMyLessonPlan(editing.id);
      setPlans(await listMyLessonPlans(groupId));
      setEditing(null);
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.lessonPlan.saveError")));
    } finally {
      setBusy(false);
    }
  }

  if (plans === null) return <Skeleton className="h-72 w-full rounded-card" />;

  return (
    <>
      {plans.length === 0 ? (
        <EmptyState
          size="md"
          icon={ListOrdered}
          title={t("teacher.lessonPlan.emptyTitle")}
          description={t("teacher.lessonPlan.emptyDescription")}
          action={
            <Button onClick={() => setAdding(true)}>
              <Plus size={16} aria-hidden="true" />
              {t("teacher.lessonPlan.add")}
            </Button>
          }
        />
      ) : (
        <GroupedList
          title={t("teacher.lessonPlan.count", { count: plans.length })}
          action={
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="min-h-[36px] text-[15px] text-accent-dark transition-colors dark:text-accent"
            >
              {t("teacher.lessonPlan.add")}
            </button>
          }
        >
          {plans.map((plan) => (
            <ListRow
              key={plan.id}
              onClick={() => openEdit(plan)}
              leading={
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                    plan.covered_on ? "bg-success-bg text-success" : "bg-surface-sunken text-fg-secondary",
                  )}
                >
                  {plan.covered_on ? <Check size={14} aria-hidden="true" /> : plan.lesson_number}
                </span>
              }
              title={plan.covered_on ? `${plan.lesson_number}. ${plan.topic}` : plan.topic}
              subtitle={
                [plan.covered_on && t("teacher.lessonPlan.coveredOn", { date: formatDate(plan.covered_on) }), plan.notes]
                  .filter(Boolean)
                  .join(" · ") || null
              }
            />
          ))}
        </GroupedList>
      )}

      <Modal
        open={adding}
        onClose={() => !busy && setAdding(false)}
        title={t("teacher.lessonPlan.addTitle")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)} disabled={busy}>
              {t("teacher.common.cancel")}
            </Button>
            <Button type="submit" form="lesson-plan-add" disabled={busy || !topics.length}>
              {busy ? t("teacher.common.saving") : t("teacher.common.save")}
            </Button>
          </>
        }
      >
        <form id="lesson-plan-add" onSubmit={handleAdd} className="flex flex-col gap-4">
          <Textarea
            label={t("teacher.lessonPlan.bulkLabel")}
            rows={8}
            value={bulkText}
            onChange={(event) => setBulkText(event.target.value)}
            placeholder={t("teacher.lessonPlan.bulkPlaceholder")}
          />
          <p className="text-xs text-fg-muted">
            {t("teacher.lessonPlan.bulkHint", { from: plans.length + 1, count: topics.length })}
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => !busy && setEditing(null)}
        title={editing ? t("teacher.lessonPlan.editTitle", { number: editing.lesson_number }) : ""}
        footer={
          confirmDelete ? (
            <>
              <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={busy}>
                {t("teacher.common.cancel")}
              </Button>
              <Button variant="danger" onClick={handleDelete} disabled={busy}>
                {busy ? t("teacher.common.saving") : t("teacher.lessonPlan.deleteConfirm")}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setEditing(null)} disabled={busy}>
                {t("teacher.common.cancel")}
              </Button>
              <Button type="submit" form="lesson-plan-edit" disabled={busy || !form.topic.trim()}>
                {busy ? t("teacher.common.saving") : t("teacher.common.save")}
              </Button>
            </>
          )
        }
      >
        <form id="lesson-plan-edit" onSubmit={handleUpdate} className="flex flex-col gap-4">
          <Input
            label={t("teacher.lessonPlan.topicLabel")}
            maxLength={300}
            value={form.topic}
            onChange={(event) => setForm((prev) => ({ ...prev, topic: event.target.value }))}
          />
          <Textarea
            label={t("teacher.lessonPlan.notesLabel")}
            rows={3}
            maxLength={2000}
            value={form.notes}
            onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
          />
          {confirmDelete ? (
            <p className="text-sm text-danger">{t("teacher.lessonPlan.deleteWarning")}</p>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="self-start text-sm text-danger transition-colors"
            >
              {t("teacher.lessonPlan.delete")}
            </button>
          )}
        </form>
      </Modal>
    </>
  );
}
