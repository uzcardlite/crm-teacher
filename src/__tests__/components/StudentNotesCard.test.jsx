import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "../../i18n";
import StudentNotesCard from "../../components/teacher/StudentNotesCard";
import * as api from "../../api/teacher";

vi.mock("../../api/teacher", () => ({
  listStudentNotes: vi.fn(),
  addStudentNote: vi.fn(),
  deleteStudentNote: vi.fn(),
}));

const mine = {
  id: "n1", body: "Sekin o'qiydi", author_name: "Ustoz", mine: true,
  created_at: "2026-12-06T10:00:00Z",
};
const admins = {
  id: "n2", body: "Onasi bilan gaplashildi", author_name: "Admin", mine: false,
  created_at: "2026-12-05T10:00:00Z",
};

describe("StudentNotesCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists notes and lets the author delete only their own", async () => {
    api.listStudentNotes.mockResolvedValue([mine, admins]);
    api.deleteStudentNote.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<StudentNotesCard studentId="s1" />);

    expect(await screen.findByText("Onasi bilan gaplashildi")).toBeInTheDocument();
    const deleteButtons = screen.getAllByRole("button", { name: /o'chirish|удалить/i });
    expect(deleteButtons).toHaveLength(1);

    await user.click(deleteButtons[0]);
    await waitFor(() => expect(api.deleteStudentNote).toHaveBeenCalledWith("s1", "n1"));
    await waitFor(() => expect(screen.queryByText("Sekin o'qiydi")).not.toBeInTheDocument());
  });

  it("adds a note", async () => {
    api.listStudentNotes.mockResolvedValue([]);
    api.addStudentNote.mockResolvedValue([mine]);
    const user = userEvent.setup();
    render(<StudentNotesCard studentId="s1" />);

    await user.type(await screen.findByRole("textbox"), "  Sekin o'qiydi ");
    await user.click(screen.getByRole("button", { name: /qo'shish|добавить/i }));
    await waitFor(() => expect(api.addStudentNote).toHaveBeenCalledWith("s1", "Sekin o'qiydi"));
    expect(await screen.findByText("Sekin o'qiydi")).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("stays hidden when notes are unavailable", async () => {
    api.listStudentNotes.mockRejectedValue(Object.assign(new Error("404"), { response: { status: 404 } }));
    const { container } = render(<StudentNotesCard studentId="s1" />);
    await waitFor(() => expect(api.listStudentNotes).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
