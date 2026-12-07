import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Check } from "lucide-react";
import { getMyLessonLog, saveMyLessonLog } from "../../api/teacher";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { toast } from "../ui/Toast";
import { getErrorMessage } from "../../utils/apiError";

// "Bugungi mavzu" beside the register. The plan's next uncovered topic is
// one tap away; anything else can be typed. Hidden when the server has no
// journal yet (older backend) or the day cannot be written.
export default function LessonTopicCard({ groupId, date }) {
  const { t } = useTranslation();
  const [day, setDay] = useState(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let alive = true;
    setDay(null);
    setUnavailable(false);
    getMyLessonLog({ group_id: groupId, date })
      .then((data) => {
        if (!alive) return;
        setDay(data);
        setDraft(data.topic || "");
      })
      .catch(() => alive && setUnavailable(true));
    return () => {
      alive = false;
    };
  }, [groupId, date]);

  if (unavailable || day === null) return null;

  async function save(topic, planId = null) {
    setSaving(true);
    try {
      const data = await saveMyLessonLog({ group_id: groupId, date, topic, plan_id: planId });
      setDay(data);
      setDraft(data.topic || "");
      toast.success(topic ? t("teacher.lessonTopic.saved") : t("teacher.lessonTopic.cleared"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.lessonTopic.saveError")));
    } finally {
      setSaving(false);
    }
  }

  const dirty = draft.trim() !== (day.topic || "");
  const suggestion = day.suggestion;
  const showSuggestion = suggestion && !day.topic && !draft.trim();

  return (
    <Card padding="p-4" className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm font-medium text-fg-secondary" htmlFor="lesson-topic">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        {t("teacher.lessonTopic.label")}
      </label>
      {showSuggestion && (
        <button
          type="button"
          disabled={saving}
          onClick={() => save(suggestion.topic, suggestion.plan_id)}
          className="flex items-center gap-3 rounded-btn border border-line-strong px-3 py-2.5 text-left transition-colors hover:bg-surface-sunken"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-xs font-semibold tabular-nums text-fg-secondary">
            {suggestion.lesson_number}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-fg-muted">{t("teacher.lessonTopic.fromPlan")}</span>
            <span className="block truncate text-sm text-fg">{suggestion.topic}</span>
          </span>
          <Check className="h-4 w-4 shrink-0 text-accent-dark dark:text-accent" aria-hidden="true" />
        </button>
      )}
      <div className="flex gap-2">
        <input
          id="lesson-topic"
          value={draft}
          maxLength={300}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("teacher.lessonTopic.placeholder")}
          className="h-11 min-w-0 flex-1 rounded-btn border border-line-strong bg-surface px-3 text-sm text-fg transition-colors placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        {dirty && (
          <Button
            className="h-11 shrink-0"
            disabled={saving}
            onClick={() =>
              save(
                draft.trim(),
                // Keep the plan link while the text is still the plan's topic.
                suggestion && draft.trim() === suggestion.topic ? suggestion.plan_id : null,
              )
            }
          >
            {saving ? t("teacher.common.saving") : t("teacher.common.save")}
          </Button>
        )}
      </div>
    </Card>
  );
}
