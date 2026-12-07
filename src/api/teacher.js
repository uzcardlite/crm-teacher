import apiClient from "./client";

// Teacher cabinet endpoints (/api/v1/teacher/*). Every call is scoped to the
// authenticated teacher on the backend — no teacher_id is ever sent from the
// client. These mirror the admin group/attendance/exam calls but hit the
// teacher-only, ownership-guarded routes.

export function getTeacherMe() {
  return apiClient.get("/api/v1/teacher/me").then((res) => res.data);
}

export function listMyGroups() {
  return apiClient.get("/api/v1/teacher/groups").then((res) => res.data);
}

export function listMyGroupStudents(groupId) {
  return apiClient
    .get(`/api/v1/teacher/groups/${groupId}/students`)
    .then((res) => res.data);
}

export function getMyStudent(studentId) {
  return apiClient.get(`/api/v1/teacher/students/${studentId}`).then((res) => res.data);
}

export function getMySchedule() {
  return apiClient.get("/api/v1/teacher/schedule").then((res) => res.data);
}

// One week of dated lessons (Mon..Sun around `start`, default this week):
// { start, end, today, lessons: [{ date, time, end_time, group_name, state, ... }] }.
export function getMyWeek(start) {
  return apiClient
    .get("/api/v1/teacher/schedule/week", { params: start ? { start } : {} })
    .then((res) => res.data);
}

export function listMyAttendance(params) {
  return apiClient
    .get("/api/v1/teacher/attendance", { params })
    .then((res) => res.data);
}

// Parents' "my child will miss this lesson" notes for one group and day.
export function listMyAbsenceNotices(params) {
  return apiClient
    .get("/api/v1/teacher/absence-notices", { params })
    .then((res) => res.data);
}

// On a weak classroom signal the request would otherwise hang; after the
// timeout it counts as "no connection" and the register is queued on the
// phone (utils/attendanceQueue). Marking is an upsert, so a resend after a
// request that did arrive is harmless.
export function bulkMarkMyAttendance(payload) {
  return apiClient
    .post("/api/v1/teacher/attendance/bulk", payload, { timeout: 20000 })
    .then((res) => res.data);
}

// Registers this teacher still owes, plus their on-time streak.
export function getMyAttendanceDiscipline() {
  return apiClient.get("/api/v1/teacher/attendance/discipline").then((res) => res.data);
}

export function listMyDailyGrades(params) {
  return apiClient
    .get("/api/v1/teacher/daily-grades", { params })
    .then((res) => res.data);
}

export function bulkSaveMyDailyGrades(payload) {
  return apiClient
    .post("/api/v1/teacher/daily-grades/bulk", payload)
    .then((res) => res.data);
}

export function listMyExams(params) {
  return apiClient.get("/api/v1/teacher/exams", { params }).then((res) => res.data);
}

export function createMyExam(payload) {
  return apiClient.post("/api/v1/teacher/exams", payload).then((res) => res.data);
}

export function listMyExamGrades(examId) {
  return apiClient
    .get(`/api/v1/teacher/exams/${examId}/grades`)
    .then((res) => res.data);
}

export function bulkSaveMyExamGrades(examId, payload) {
  return apiClient
    .post(`/api/v1/teacher/exams/${examId}/grades`, payload)
    .then((res) => res.data);
}

export function listMyHomework(params) {
  return apiClient
    .get("/api/v1/teacher/homework", { params })
    .then((res) => res.data);
}

export function createMyHomework(payload) {
  return apiClient.post("/api/v1/teacher/homework", payload).then((res) => res.data);
}

export function updateMyHomework(id, payload) {
  return apiClient.put(`/api/v1/teacher/homework/${id}`, payload).then((res) => res.data);
}

export function deleteMyHomework(id) {
  return apiClient.delete(`/api/v1/teacher/homework/${id}`).then((res) => res.data);
}

export function listMyBehaviour(groupId) {
  return apiClient
    .get("/api/v1/teacher/behaviour", { params: { group_id: groupId } })
    .then((res) => res.data);
}

export function createBehaviour(payload) {
  return apiClient.post("/api/v1/teacher/behaviour", payload).then((res) => res.data);
}

export function updateBehaviour(id, payload) {
  return apiClient.put(`/api/v1/teacher/behaviour/${id}`, payload).then((res) => res.data);
}

export function deleteBehaviour(id) {
  return apiClient.delete(`/api/v1/teacher/behaviour/${id}`).then((res) => res.data);
}

export function listMyReactions(groupId) {
  return apiClient
    .get("/api/v1/teacher/reactions", { params: { group_id: groupId } })
    .then((res) => res.data);
}

export function createReaction(payload) {
  return apiClient.post("/api/v1/teacher/reactions", payload).then((res) => res.data);
}

export function listMyGroupFriends(groupId) {
  return apiClient
    .get("/api/v1/teacher/friends", { params: { group_id: groupId } })
    .then((res) => res.data);
}

export function createGroupFriendship(payload) {
  return apiClient.post("/api/v1/teacher/friends", payload).then((res) => res.data);
}

export function deleteGroupFriendship(id) {
  return apiClient.delete(`/api/v1/teacher/friends/${id}`).then((res) => res.data);
}

// Teacher booking: the teacher opens free time slots; parents book them from
// the portal. Every route is scoped to the authenticated teacher on the
// backend — no teacher_id is ever sent from the client. After any mutation the
// caller reloads the relevant list (loadSlots/loadBookings pattern).

export function listMySlots() {
  return apiClient.get("/api/v1/teacher/booking/slots").then((res) => res.data);
}

export function createMySlot(payload) {
  return apiClient.post("/api/v1/teacher/booking/slots", payload).then((res) => res.data);
}

export function deleteMySlot(id) {
  return apiClient.delete(`/api/v1/teacher/booking/slots/${id}`).then((res) => res.data);
}

export function listMyBookings() {
  return apiClient.get("/api/v1/teacher/booking/bookings").then((res) => res.data);
}

export function confirmMyBooking(id) {
  return apiClient.post(`/api/v1/teacher/booking/bookings/${id}/confirm`).then((res) => res.data);
}

export function cancelMyBooking(id) {
  return apiClient.post(`/api/v1/teacher/booking/bookings/${id}/cancel`).then((res) => res.data);
}

// Teacher <-> parent chat. Threads and messages come back fully denormalized
// from the backend (student/parent names, group, unread counts) so the client
// never joins. Ordering is done server-side: threads by last_message_at DESC,
// messages by created_at ASC.

export function listChatThreads() {
  return apiClient.get("/api/v1/teacher/chat/threads").then((res) => res.data);
}

export function createChatThread(payload) {
  return apiClient.post("/api/v1/teacher/chat/threads", payload).then((res) => res.data);
}

export function listChatMessages(threadId) {
  return apiClient
    .get(`/api/v1/teacher/chat/threads/${threadId}/messages`)
    .then((res) => res.data);
}

export function sendChatMessage(threadId, body) {
  return apiClient
    .post(`/api/v1/teacher/chat/threads/${threadId}/messages`, { body })
    .then((res) => res.data);
}

export function markChatRead(threadId) {
  return apiClient
    .post(`/api/v1/teacher/chat/threads/${threadId}/read`)
    .then((res) => res.data);
}

export function getChatUnreadCount() {
  return apiClient.get("/api/v1/teacher/chat/unread-count").then((res) => res.data);
}

// Platform announcements addressed to teachers (super-admin broadcasts).
export function getTeacherAnnouncementFeed() {
  return apiClient.get("/api/v1/announcements/teacher-feed").then((res) => res.data);
}

// --- Settings ---

export function getGradingSettings() {
  return apiClient.get("/api/v1/teacher/settings/grading").then((res) => res.data);
}

export function updateGradingSettings(payload) {
  return apiClient
    .patch("/api/v1/teacher/settings/grading", payload)
    .then((res) => res.data);
}

export function getNotificationSettings() {
  return apiClient.get("/api/v1/teacher/settings/notifications").then((res) => res.data);
}

export function updateNotificationSettings(payload) {
  return apiClient
    .patch("/api/v1/teacher/settings/notifications", payload)
    .then((res) => res.data);
}

// One group's register for a month: { days: [{date, kind}], students: [{ full_name, marks, present, late, absent, rate }] }.
export function getMyGroupMonthAttendance(groupId, month) {
  return apiClient
    .get(`/api/v1/teacher/groups/${groupId}/attendance/month`, { params: month ? { month } : {} })
    .then((res) => res.data);
}

// Who has paid this month in a group — status only (paid / partial / unpaid), never amounts.
export function getMyGroupPayments(groupId, month) {
  return apiClient
    .get(`/api/v1/teacher/groups/${groupId}/payments`, { params: month ? { month } : {} })
    .then((res) => res.data);
}

// A group's month in money terms: per-student charge / paid / debt, group
// totals and (for percentage or per-student pay) the teacher's estimated share.
export function getMyGroupFinance(groupId, month) {
  return apiClient
    .get(`/api/v1/teacher/groups/${groupId}/finance`, { params: month ? { month } : {} })
    .then((res) => res.data);
}

// --- Lesson plan (ish reja): the same rows the Ustoz bot writes ----------

export function listMyLessonPlans(groupId) {
  return apiClient
    .get(`/api/v1/teacher/groups/${groupId}/lesson-plans`)
    .then((res) => res.data);
}

// Appends topics after the last lesson; resolves to the whole plan.
export function addMyLessonPlans(groupId, topics) {
  return apiClient
    .post(`/api/v1/teacher/groups/${groupId}/lesson-plans`, { topics })
    .then((res) => res.data);
}

export function updateMyLessonPlan(planId, payload) {
  return apiClient
    .put(`/api/v1/teacher/lesson-plans/${planId}`, payload)
    .then((res) => res.data);
}

export function deleteMyLessonPlan(planId) {
  return apiClient.delete(`/api/v1/teacher/lesson-plans/${planId}`);
}

// --- Class journal: the topic taught at one lesson -------------------------

export function getMyLessonLog(params) {
  return apiClient.get("/api/v1/teacher/lesson-log", { params }).then((res) => res.data);
}

// A blank topic clears the day's line.
export function saveMyLessonLog(payload) {
  return apiClient.put("/api/v1/teacher/lesson-log", payload).then((res) => res.data);
}

// --- Lesson cancel / move requests (decided by an administrator) ---------

export function listMyLessonRequests() {
  return apiClient.get("/api/v1/teacher/lesson-requests").then((res) => res.data);
}

export function createLessonRequest(payload) {
  return apiClient.post("/api/v1/teacher/lesson-requests", payload).then((res) => res.data);
}

export function withdrawLessonRequest(id) {
  return apiClient
    .post(`/api/v1/teacher/lesson-requests/${id}/withdraw`)
    .then((res) => res.data);
}

// --- Homework: one picture and the per-student check ----------------------

export function uploadHomeworkAttachment(homeworkId, file) {
  const body = new FormData();
  body.append("file", file, file.name || "homework.jpg");
  return apiClient
    .post(`/api/v1/teacher/homework/${homeworkId}/attachment`, body)
    .then((res) => res.data);
}

export function deleteHomeworkAttachment(homeworkId) {
  return apiClient
    .delete(`/api/v1/teacher/homework/${homeworkId}/attachment`)
    .then((res) => res.data);
}

export function getHomeworkMarks(homeworkId) {
  return apiClient.get(`/api/v1/teacher/homework/${homeworkId}/marks`).then((res) => res.data);
}

export function saveHomeworkMarks(homeworkId, marks) {
  return apiClient
    .put(`/api/v1/teacher/homework/${homeworkId}/marks`, { marks })
    .then((res) => res.data);
}

// --- Staff-only notes on a student (never shown to parents) ----------------

export function listStudentNotes(studentId) {
  return apiClient.get(`/api/v1/teacher/students/${studentId}/notes`).then((res) => res.data);
}

export function addStudentNote(studentId, body) {
  return apiClient
    .post(`/api/v1/teacher/students/${studentId}/notes`, { body })
    .then((res) => res.data);
}

export function deleteStudentNote(studentId, noteId) {
  return apiClient
    .delete(`/api/v1/teacher/students/${studentId}/notes/${noteId}`)
    .then((res) => res.data);
}
