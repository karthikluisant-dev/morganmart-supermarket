import api from './client.js';

// ─────────────────────────────────────────────────────────────────────────────
// Staff API: employees + shifts + attendance.
//
// EmploymentType and AttendanceStatus serialize as integers:
//   Employment: 1 FullTime · 2 PartTime · 3 Contract · 4 Intern
//   Attendance: 1 Present · 2 Absent · 3 HalfDay · 4 Leave · 5 Holiday
// ─────────────────────────────────────────────────────────────────────────────

// ── Employees ──────────────────────────────────────────────────────────────

// Existing dropdown helper: returns a flat array.
export async function fetchEmployees(search) {
  const { data } = await api.get('/employees', { params: search ? { search } : {} });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchEmployeesPaged({ search, page, pageSize } = {}) {
  const { data } = await api.get('/employees', { params: { search, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}
export async function fetchEmployee(id) {
  const { data } = await api.get(`/employees/${id}`);
  return data;
}
export async function createEmployee(dto) {
  const { data } = await api.post('/employees', dto);
  return data;
}
export async function updateEmployee(id, dto) {
  const { data } = await api.put(`/employees/${id}`, dto);
  return data;
}
export async function deleteEmployee(id) {
  await api.delete(`/employees/${id}`);
}

// ── Shifts ─────────────────────────────────────────────────────────────────

export async function fetchShifts({ employeeId, fromDate, toDate } = {}) {
  const params = {};
  if (employeeId) params.employeeId = employeeId;
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const { data } = await api.get('/shifts', { params });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchShiftsPaged({ employeeId, fromDate, toDate, page, pageSize } = {}) {
  const { data } = await api.get('/shifts', { params: { employeeId, fromDate, toDate, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}
export async function createShift(dto) {
  const { data } = await api.post('/shifts', dto);
  return data;
}
export async function deleteShift(id) {
  await api.delete(`/shifts/${id}`);
}

// ── Attendance ─────────────────────────────────────────────────────────────

export async function fetchAttendance({ employeeId, fromDate, toDate } = {}) {
  const params = {};
  if (employeeId) params.employeeId = employeeId;
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const { data } = await api.get('/attendance', { params });
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchAttendancePaged({ employeeId, fromDate, toDate, page, pageSize } = {}) {
  const { data } = await api.get('/attendance', { params: { employeeId, fromDate, toDate, page, pageSize } });
  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    page: data?.page ?? 1,
    pageSize: data?.pageSize ?? 0,
    totalPages: data?.totalPages ?? 1
  };
}

export async function checkIn(employeeId, notes) {
  const { data } = await api.post('/attendance/check-in', { employeeId, notes: notes || null });
  return data;
}

export async function checkOut(employeeId) {
  const { data } = await api.post(`/attendance/check-out/${employeeId}`);
  return data;
}

export async function markAttendance(dto) {
  const { data } = await api.post('/attendance/mark', dto);
  return data;
}

// ── Display helpers ────────────────────────────────────────────────────────

export const EMPLOYMENT_TYPE = {
  FullTime: 1, PartTime: 2, Contract: 3, Intern: 4
};

export const EMPLOYMENT_TYPE_NAME = {
  1: 'Full-time',
  2: 'Part-time',
  3: 'Contract',
  4: 'Intern'
};

export const ATTENDANCE_STATUS = {
  Present: 1, Absent: 2, HalfDay: 3, Leave: 4, Holiday: 5
};

export const ATTENDANCE_STATUS_NAME = {
  1: 'Present',
  2: 'Absent',
  3: 'Half-day',
  4: 'Leave',
  5: 'Holiday'
};

export const ATTENDANCE_STATUS_STYLE = {
  1: 'bg-green-100 text-green-700',
  2: 'bg-red-100 text-red-700',
  3: 'bg-amber-100 text-amber-700',
  4: 'bg-blue-100 text-blue-700',
  5: 'bg-violet-100 text-violet-700'
};
