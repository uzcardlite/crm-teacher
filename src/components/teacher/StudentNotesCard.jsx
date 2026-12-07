import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Lock, Trash2 } from "lucide-react";
import { addStudentNote, deleteStudentNote, listStudentNotes } from "../../api/teacher";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Skeleton from "../ui/Skeleton";
import Textarea from "../ui/Textarea";
import { toast } from "../ui/Toast";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate } from "../../utils/format";

// Staff-only notes on one student ("reads slowly", "talked to mum"): shared
// with the centre's administrators, never shown to parents. Hidden when the
// server does not offer notes (older backend).
export default function StudentNotesCard({ studentId }) {
  const { t } = useTranslation();
  const [notes, setNotes] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    let alive = true;
    setNotes(null);
    setUnavailable(false);
    listStudentNotes(studentId)
      .then((data) => alive && setNotes(data))
      .catch(() => alive && setUnavailable(true));
    return () => {
      alive = false;
    };
  }, [studentId]);

  if (unavailable) return null;

  async function handleAdd() {
    const body = draft.trim();
    if (!body) return;
    setSaving(true);
    try {
      setNotes(await addStudentNote(studentId, body));
      setDraft("");
      toast.success(t("teacher.studentNotes.added"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.studentNotes.saveError")));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(noteId) {
    setDeleting(noteId);
    try {
      await deleteStudentNote(studentId, noteId);
      setNotes((current) => current.filter((note) => note.id !== noteId));
      toast.success(t("teacher.studentNotes.deleted"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("teacher.studentNotes.deleteError")));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <Card padding="p-4" className="flex flex-col gap-3">
      <div className="space-y-1">
        <p className="flex items-center gap-2 text-sm font-semibold text-fg">
          <Lock className="h-4 w-4 text-fg-muted" aria-hidden="true" />
          {t("teacher.studentNotes.title")}
        </p>
        <p className="text-xs text-fg-muted">{t("teacher.studentNotes.hint")}</p>
      </div>

      <Textarea
        aria-label={t("teacher.studentNotes.title")}
        rows={2}
        maxLength={2000}
        value={draft}
        placeholder={t("teacher.studentNotes.placeholder")}
        onChange={(event) => setDraft(event.target.value)}
      />
      {draft.trim() && (
        <Button className="self-end" disabled={saving} onClick={handleAdd}>
          {saving ? t("teacher.common.saving") : t("teacher.studentNotes.add")}
        </Button>
      )}

      {notes === null ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full rounded-btn" />
          <Skeleton className="h-14 w-full rounded-btn" />
        </div>
      ) : notes.length === 0 ? (
        <p className="text-sm text-fg-faint">{t("teacher.studentNotes.empty")}</p>
      ) : (
        <ul className="divide-y divide-line">
          {notes.map((note) => (
            <li key={note.id} className="flex gap-2 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line break-words text-sm text-fg">{note.body}</p>
                <p className="mt-1 text-xs text-fg-muted">
                  {note.author_name} · {formatDate(note.created_at)}
                </p>
              </div>
              {note.mine && (
                <button
                  type="button"
                  aria-label={t("teacher.studentNotes.delete")}
                  disabled={deleting === note.id}
                  onClick={() => handleDelete(note.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-btn text-fg-muted transition-colors hover:bg-danger-bg hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
