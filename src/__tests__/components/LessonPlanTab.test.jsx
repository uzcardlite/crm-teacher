import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../../i18n";
import LessonPlanTab from "../../components/teacher/LessonPlanTab";
import * as api from "../../api/teacher";

vi.mock("../../api/teacher", () => ({
  listMyLessonPlans: vi.fn(),
  addMyLessonPlans: vi.fn(),
  updateMyLessonPlan: vi.fn(),
  deleteMyLessonPlan: vi.fn(),
}));

describe("LessonPlanTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adds topics one per line, skipping blank lines", async () => {
    api.listMyLessonPlans.mockResolvedValue([]);
    api.addMyLessonPlans.mockResolvedValue([
      { id: "a", lesson_number: 1, topic: "Kirish", notes: null },
      { id: "b", lesson_number: 2, topic: "Present Simple", notes: null },
    ]);
    const user = userEvent.setup();
    render(<LessonPlanTab groupId="g1" />);

    await user.click(await screen.findByRole("button", { name: /qo'shish|добавить/i }));
    await user.type(screen.getByRole("textbox"), "Kirish{enter}{enter}  Present Simple  ");
    await user.click(screen.getByRole("button", { name: /saqlash|сохранить/i }));

    await waitFor(() =>
      expect(api.addMyLessonPlans).toHaveBeenCalledWith("g1", ["Kirish", "Present Simple"]),
    );
    expect(await screen.findByText("Present Simple")).toBeInTheDocument();
  });

  it("edits a lesson's topic and notes", async () => {
    api.listMyLessonPlans.mockResolvedValue([
      { id: "a", lesson_number: 1, topic: "Kirish", notes: null },
    ]);
    api.updateMyLessonPlan.mockResolvedValue({
      id: "a", lesson_number: 1, topic: "Kirish va alifbo", notes: "1-5 mashq",
    });
    const user = userEvent.setup();
    render(<LessonPlanTab groupId="g1" />);

    await user.click(await screen.findByText("Kirish"));
    const [topic, notes] = screen.getAllByRole("textbox");
    await user.clear(topic);
    await user.type(topic, "Kirish va alifbo");
    await user.type(notes, "1-5 mashq");
    await user.click(screen.getByRole("button", { name: /saqlash|сохранить/i }));

    await waitFor(() =>
      expect(api.updateMyLessonPlan).toHaveBeenCalledWith("a", {
        topic: "Kirish va alifbo",
        notes: "1-5 mashq",
      }),
    );
    expect(await screen.findByText("1-5 mashq")).toBeInTheDocument();
  });
});
