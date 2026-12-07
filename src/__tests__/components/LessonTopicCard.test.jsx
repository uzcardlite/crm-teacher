import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../../i18n";
import LessonTopicCard from "../../components/teacher/LessonTopicCard";
import * as api from "../../api/teacher";

vi.mock("../../api/teacher", () => ({
  getMyLessonLog: vi.fn(),
  saveMyLessonLog: vi.fn(),
}));

const suggestion = { plan_id: "p2", lesson_number: 2, topic: "Present Simple" };

describe("LessonTopicCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("writes the plan's next topic with one tap", async () => {
    api.getMyLessonLog.mockResolvedValue({ topic: null, plan_id: null, suggestion });
    api.saveMyLessonLog.mockResolvedValue({ topic: "Present Simple", plan_id: "p2", suggestion });
    const user = userEvent.setup();
    render(<LessonTopicCard groupId="g1" date="2026-12-07" />);

    await user.click(await screen.findByText("Present Simple"));
    await waitFor(() =>
      expect(api.saveMyLessonLog).toHaveBeenCalledWith({
        group_id: "g1", date: "2026-12-07", topic: "Present Simple", plan_id: "p2",
      }),
    );
    expect(await screen.findByDisplayValue("Present Simple")).toBeInTheDocument();
  });

  it("saves a typed topic without a plan link", async () => {
    api.getMyLessonLog.mockResolvedValue({ topic: null, plan_id: null, suggestion });
    api.saveMyLessonLog.mockResolvedValue({ topic: "Takrorlash", plan_id: null, suggestion });
    const user = userEvent.setup();
    render(<LessonTopicCard groupId="g1" date="2026-12-07" />);

    await user.type(await screen.findByRole("textbox"), "Takrorlash");
    await user.click(screen.getByRole("button", { name: /saqlash|сохранить/i }));
    await waitFor(() =>
      expect(api.saveMyLessonLog).toHaveBeenCalledWith({
        group_id: "g1", date: "2026-12-07", topic: "Takrorlash", plan_id: null,
      }),
    );
  });

  it("stays hidden when the journal is unavailable", async () => {
    api.getMyLessonLog.mockRejectedValue(Object.assign(new Error("404"), { response: { status: 404 } }));
    const { container } = render(<LessonTopicCard groupId="g1" date="2026-12-07" />);
    await waitFor(() => expect(api.getMyLessonLog).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });
});
