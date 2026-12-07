import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../../i18n";
import LessonRequestModal from "../../components/teacher/LessonRequestModal";
import * as api from "../../api/teacher";

vi.mock("../../api/teacher", () => ({ createLessonRequest: vi.fn() }));

const lesson = { group_id: "g1", group_name: "Ingliz A1", date: "2026-12-10", time: "14:00" };

describe("LessonRequestModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sends a cancel request with the reason", async () => {
    api.createLessonRequest.mockResolvedValue({ id: "r1", status: "pending" });
    const onCreated = vi.fn();
    const user = userEvent.setup();
    render(<LessonRequestModal lesson={lesson} onClose={() => {}} onCreated={onCreated} />);

    const send = screen.getByRole("button", { name: /yuborish|отправить/i });
    expect(send).toBeDisabled();
    await user.type(screen.getByRole("textbox"), "Kasalman");
    await user.click(send);

    await waitFor(() =>
      expect(api.createLessonRequest).toHaveBeenCalledWith({
        group_id: "g1", kind: "cancel", lesson_date: "2026-12-10",
        new_date: null, new_time: null, reason: "Kasalman",
      }),
    );
    expect(onCreated).toHaveBeenCalledWith({ id: "r1", status: "pending" });
  });

  it("needs a different day to move", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <LessonRequestModal lesson={lesson} onClose={() => {}} onCreated={() => {}} />,
    );
    await user.click(screen.getByRole("tab", { name: /ko'chirish|перенести/i }));
    await user.type(screen.getByRole("textbox"), "Seminar");
    const send = screen.getByRole("button", { name: /yuborish|отправить/i });
    expect(send).toBeDisabled();

    fireEvent.change(container.ownerDocument.querySelector('input[type="date"]'), {
      target: { value: "2026-12-11" },
    });
    expect(send).not.toBeDisabled();
  });
});
