import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../../i18n";
import HomeworkCheckModal from "../../components/teacher/HomeworkCheckModal";
import * as api from "../../api/teacher";

vi.mock("../../api/teacher", () => ({ getHomeworkMarks: vi.fn(), saveHomeworkMarks: vi.fn() }));

describe("HomeworkCheckModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("marks one student and the rest as done", async () => {
    api.getHomeworkMarks.mockResolvedValue([
      { student_id: "a", student_full_name: "Ali", done: null },
      { student_id: "b", student_full_name: "Bek", done: null },
    ]);
    api.saveHomeworkMarks.mockResolvedValue([]);
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(<HomeworkCheckModal homework={{ id: "h1", title: "12-mashq" }} onClose={() => {}} onSaved={onSaved} />);

    await screen.findByText("Bek");
    const notDone = screen.getAllByRole("button", { name: /bajarmadi|не сделал/i });
    await user.click(notDone[1]);
    await user.click(screen.getByRole("button", { name: /qolganlari|остальные/i }));
    await user.click(screen.getByRole("button", { name: /saqlash|сохранить/i }));

    await waitFor(() =>
      expect(api.saveHomeworkMarks).toHaveBeenCalledWith("h1", [
        { student_id: "b", done: false },
        { student_id: "a", done: true },
      ]),
    );
    expect(onSaved).toHaveBeenCalled();
  });
});
