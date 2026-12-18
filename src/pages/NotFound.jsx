import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FileQuestion } from "lucide-react";
import Button from "../components/ui/Button";

export default function NotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-card bg-tint-blue-bg text-tint-blue-fg">
        <FileQuestion size={30} />
      </span>
      <h1 className="font-display text-2xl font-bold text-fg">{t("pages.notFound.title")}</h1>
      <Button onClick={() => navigate("/")}>{t("pages.notFound.backHome")}</Button>
    </div>
  );
}
