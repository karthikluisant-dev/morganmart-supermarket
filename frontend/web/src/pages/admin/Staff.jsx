import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users, Calendar, Clock, Plus, Search, RefreshCw, Pencil, Trash2,
  LogIn, LogOut, CheckCircle, Filter
} from 'lucide-react';
import {
  fetchEmployees, fetchEmployeesPaged,
  createEmployee, updateEmployee, deleteEmployee,
  fetchShiftsPaged, createShift, deleteShift,
  fetchAttendancePaged, checkIn, checkOut, markAttendance,
  EMPLOYMENT_TYPE_NAME, EMPLOYMENT_TYPE,
  ATTENDANCE_STATUS_NAME, ATTENDANCE_STATUS_STYLE
} from '../../api/staff.js';
import SimpleFormModal from '../../components/admin/SimpleFormModal.jsx';
import ConfirmDialog from '../../components/admin/ConfirmDialog.jsx';
import Pagination, { usePagedQuery, useDebouncedValue } from '../../components/Pagination.jsx';

const eur = (n) =>
  '€' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtDateTime = (s) => s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const fmtTime = (t) => t ? String(t).slice(0, 5) : '—'; // "09:00:00" → "09:00"

const todayISO = () => new Date().toISOString().slice(0, 10);

const TABS = [
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'shifts', label: 'Shifts', icon: Calendar },
  { id: 'attendance', label: 'Attendance', icon: Clock }
];

export default function Staff() {
  const [tab, setTab] = useState('employees');

  // The full employees list is needed by Shifts and Attendance for dropdowns,
  // and by the headline strip for counts. Loaded once via the unpaginated
  // helper (BE returns everything when no page params are passed).
  const [allEmployees, setAllEmployees] = useState([]);
  const [bootError, setBootError] = useState('');

  const reloadAllEmployees = useCallback(() => {
    setBootError('');
    return fetchEmployees()
      .then(setAllEmployees)
      .catch(err => setBootError(err?.response?.data?.message || 'Could not load employees.'));
  }, []);

  useEffect(() => { reloadAllEmployees(); }, [reloadAllEmployees]);

  return (
    <div className="space-y-6">
      {bootError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{bootError}</div>
      )}

      <HeadlineStrip employees={allEmployees} />

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-1 inline-flex">
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                active ? 'bg-brand-500 text-white shadow' : 'text-slate-600 hover:text-brand-600'
              }`}
            >
              <Icon size={14}/> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'employees' && <EmployeesTab onChanged={reloadAllEmployees} />}
      {tab === 'shifts' && <ShiftsTab employees={allEmployees} />}
      {tab === 'attendance' && <AttendanceTab employees={allEmployees} />}
    </div>
  );
}

// ── Headline strip ─────────────────────────────────────────────────────────

function HeadlineStrip({ employees }) {
  const total = employees.length;
  const active = employees.filter(e => e.isActive).length;
  const fullTime = employees.filter(e => e.employmentType === EMPLOYMENT_TYPE.FullTime).length;
  const partTime = employees.filter(e => e.employmentType === EMPLOYMENT_TYPE.PartTime).length;

  const cards = [
    { label: 'Total employees', value: total },
    { label: 'Active', value: active },
    { label: 'Full-time', value: fullTime },
    { label: 'Part-time', value: partTime }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {cards.map(c => (
        <div key={c.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="text-xs uppercase tracking-wide text-slate-500 font-semibold">{c.label}</div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-1">{c.value}</div>
        </div>
      ))}
    </div>
  );
}

// ── Employees tab ──────────────────────────────────────────────────────────

const EMPLOYEE_FIELDS = [
  { key: 'fullName', label: 'Full name', type: 'text', required: true },
  { key: 'phone', label: 'Phone', type: 'text', required: true, placeholder: '+30 …' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'dateOfBirth', label: 'Date of birth', type: 'date' },
  {
    key: 'gender', label: 'Gender', type: 'select',
    options: [
      { value: 'Male', label: 'Male' },
      { value: 'Female', label: 'Female' },
      { value: 'Other', label: 'Other' }
    ]
  },
  { key: 'address', label: 'Address', type: 'textarea', rows: 2 },
  { key: 'designation', label: 'Designation', type: 'text', required: true, placeholder: 'e.g. Cashier, Stocker, Manager' },
  { key: 'department', label: 'Department', type: 'text', required: true, placeholder: 'e.g. Front of House' },
  {
    key: 'employmentType', label: 'Employment type', type: 'select', required: true,
    options: Object.entries(EMPLOYMENT_TYPE_NAME).map(([v, n]) => ({ value: Number(v), label: n }))
  },
  { key: 'joiningDate', label: 'Joining date', type: 'date', required: true },
  { key: 'leavingDate', label: 'Leaving date', type: 'date', editOnly: true, help: 'Set this when an employee leaves the company.' },
  { key: 'basicSalary', label: 'Basic salary (€)', type: 'number', required: true, min: 0, step: 0.01 },
  { key: 'allowances', label: 'Allowances (€)', type: 'number', min: 0, step: 0.01 }
];

function EmployeesTab({ onChanged }) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 350);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  const fetcher = useCallback(
    (page, pageSize) => fetchEmployeesPaged({ search: debouncedSearch || undefined, page, pageSize }),
    [debouncedSearch]
  );
  const q = usePagedQuery(fetcher, [debouncedSearch]);

  const refreshAll = () => { q.reload(); onChanged?.(); };

  const handleCreate = async (dto) => { setMutationError(''); await createEmployee(dto); refreshAll(); };
  const handleUpdate = async (dto) => { setMutationError(''); await updateEmployee(editing.id, dto); refreshAll(); };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteEmployee(deleting.id);
      setDeleting(null);
      refreshAll();
    } catch (err) {
      setMutationError(err?.response?.data?.message || `Could not delete "${deleting.fullName}". They may have shifts or attendance attached.`);
    } finally {
      setDeleteBusy(false);
    }
  };

  const error = mutationError || q.error;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, designation…"
            className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
          />
        </div>
        <button
          onClick={q.reload}
          disabled={q.loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
        </button>
        <button
          onClick={() => setEditing('new')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
        >
          <Plus size={14}/> New employee
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Salary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    {search ? 'No employees match your search.' : 'No employees yet — add one to get started.'}
                  </td>
                </tr>
              ) : q.items.map(e => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 grid place-items-center font-bold flex-shrink-0">
                        {e.fullName?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800">{e.fullName}</div>
                        <div className="text-xs text-slate-400 font-mono">{e.employeeCode}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{e.designation}</td>
                  <td className="px-4 py-3 text-slate-600">{e.department}</td>
                  <td className="px-4 py-3 text-slate-600">{EMPLOYMENT_TYPE_NAME[e.employmentType] || '—'}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{eur((e.basicSalary || 0) + (e.allowances || 0))}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${e.isActive ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {e.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setEditing(e)}
                        aria-label={`Edit ${e.fullName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                      >
                        <Pencil size={14}/>
                      </button>
                      <button
                        onClick={() => setDeleting(e)}
                        aria-label={`Delete ${e.fullName}`}
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...q} />
      </div>

      <SimpleFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        entity={editing && editing !== 'new' ? editing : null}
        title={editing === 'new' ? 'New employee' : 'Edit employee'}
        subtitle={editing === 'new' ? 'Add a new staff member.' : `Editing ${editing?.fullName}`}
        fields={EMPLOYEE_FIELDS}
        onSubmit={editing === 'new' ? handleCreate : handleUpdate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this employee?"
        message={
          deleting
            ? `"${deleting.fullName}" will be removed permanently. The API will reject the delete if they have shifts or attendance records.`
            : ''
        }
        busy={deleteBusy}
      />
    </div>
  );
}

// ── Shifts tab ─────────────────────────────────────────────────────────────

function ShiftsTab({ employees }) {
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');

  const fetcher = useCallback(
    (page, pageSize) => fetchShiftsPaged({
      employeeId: employeeFilter ? Number(employeeFilter) : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      page,
      pageSize
    }),
    [employeeFilter, fromDate, toDate]
  );
  const q = usePagedQuery(fetcher, [employeeFilter, fromDate, toDate]);

  const fields = useMemo(() => [
    {
      key: 'employeeId', label: 'Employee', type: 'select', required: true,
      options: employees.filter(e => e.isActive).map(e => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))
    },
    { key: 'name', label: 'Shift name', type: 'text', required: true, placeholder: 'e.g. Morning, Late, Weekend' },
    { key: 'shiftDate', label: 'Date', type: 'date', required: true },
    { key: 'startTime', label: 'Start time', type: 'time', required: true },
    { key: 'endTime', label: 'End time', type: 'time', required: true },
    { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 }
  ], [employees]);

  const handleCreate = async (dto) => { setMutationError(''); await createShift(dto); q.reload(); };
  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setMutationError('');
    try {
      await deleteShift(deleting.id);
      setDeleting(null);
      q.reload();
    } catch (err) {
      setMutationError(err?.response?.data?.message || 'Could not delete this shift.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const error = mutationError || q.error;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <Filter size={14} className="text-slate-400"/>
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400 min-w-[200px]"
        >
          <option value="">All employees</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
        />
        <span className="text-slate-400">→</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
        />
        {(fromDate || toDate) && (
          <button onClick={() => { setFromDate(''); setToDate(''); }} className="text-xs text-slate-500 hover:text-brand-600">Clear</button>
        )}
        <button
          onClick={q.reload}
          disabled={q.loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ml-auto"
        >
          <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
        </button>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white"
        >
          <Plus size={14}/> New shift
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Start</th>
                <th className="px-4 py-3">End</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No shifts match your filters.
                  </td>
                </tr>
              ) : q.items.map(s => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{fmtDate(s.shiftDate)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{s.employeeName || `#${s.employeeId}`}</td>
                  <td className="px-4 py-3 text-slate-600">{s.name}</td>
                  <td className="px-4 py-3 text-slate-700 font-mono text-xs">{fmtTime(s.startTime)}</td>
                  <td className="px-4 py-3 text-slate-700 font-mono text-xs">{fmtTime(s.endTime)}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{s.notes || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={() => setDeleting(s)}
                        aria-label="Delete shift"
                        className="w-8 h-8 grid place-items-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...q} />
      </div>

      <SimpleFormModal
        open={creating}
        onClose={() => setCreating(false)}
        entity={null}
        title="New shift"
        subtitle="Schedule a shift for an employee."
        fields={fields}
        showActiveToggle={false}
        onSubmit={handleCreate}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete this shift?"
        message={deleting ? `The shift on ${fmtDate(deleting.shiftDate)} for ${deleting.employeeName} will be removed.` : ''}
        busy={deleteBusy}
      />
    </div>
  );
}

// ── Attendance tab ─────────────────────────────────────────────────────────

function AttendanceTab({ employees }) {
  const [actionMessage, setActionMessage] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [fromDate, setFromDate] = useState(todayISO());
  const [toDate, setToDate] = useState(todayISO());
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState('');

  // Quick check-in/out panel state
  const [checkEmployee, setCheckEmployee] = useState('');
  const [checkNotes, setCheckNotes] = useState('');
  const [checkBusy, setCheckBusy] = useState(false);

  const fetcher = useCallback(
    (page, pageSize) => fetchAttendancePaged({
      employeeId: employeeFilter ? Number(employeeFilter) : undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      page,
      pageSize
    }),
    [employeeFilter, fromDate, toDate]
  );
  const q = usePagedQuery(fetcher, [employeeFilter, fromDate, toDate]);

  const handleCheckIn = async () => {
    if (!checkEmployee) return setError('Pick an employee first.');
    setError('');
    setActionMessage('');
    setCheckBusy(true);
    try {
      await checkIn(Number(checkEmployee), checkNotes);
      setCheckNotes('');
      setActionMessage(`Checked in ${employeeName(employees, checkEmployee)}.`);
      q.reload();
    } catch (err) {
      setError(err?.response?.data?.message || 'Check-in failed.');
    } finally {
      setCheckBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!checkEmployee) return setError('Pick an employee first.');
    setError('');
    setActionMessage('');
    setCheckBusy(true);
    try {
      await checkOut(Number(checkEmployee));
      setActionMessage(`Checked out ${employeeName(employees, checkEmployee)}.`);
      q.reload();
    } catch (err) {
      setError(err?.response?.data?.message || 'Check-out failed.');
    } finally {
      setCheckBusy(false);
    }
  };

  const markFields = useMemo(() => [
    {
      key: 'employeeId', label: 'Employee', type: 'select', required: true,
      options: employees.filter(e => e.isActive).map(e => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))
    },
    { key: 'attendanceDate', label: 'Date', type: 'date', required: true },
    {
      key: 'status', label: 'Status', type: 'select', required: true,
      options: Object.entries(ATTENDANCE_STATUS_NAME).map(([v, n]) => ({ value: Number(v), label: n }))
    },
    { key: 'notes', label: 'Notes', type: 'textarea', rows: 2 }
  ], [employees]);

  const handleMark = async (dto) => {
    await markAttendance(dto);
    q.reload();
  };

  const displayError = error || q.error;

  return (
    <div className="space-y-4">
      {/* Quick check-in / check-out panel */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <h3 className="font-display font-bold text-slate-900 mb-3 flex items-center gap-2">
          <CheckCircle size={16} className="text-brand-500"/> Quick check
        </h3>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Employee</label>
            <select
              value={checkEmployee}
              onChange={(e) => setCheckEmployee(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
            >
              <option value="">— Select —</option>
              {employees.filter(e => e.isActive).map(e => (
                <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Notes (check-in)</label>
            <input
              value={checkNotes}
              onChange={(e) => setCheckNotes(e.target.value)}
              placeholder="Optional"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-400 text-sm"
            />
          </div>
          <button
            onClick={handleCheckIn}
            disabled={checkBusy || !checkEmployee}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
          >
            <LogIn size={14}/> Check in
          </button>
          <button
            onClick={handleCheckOut}
            disabled={checkBusy || !checkEmployee}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-slate-700 hover:bg-slate-800 text-white disabled:opacity-50"
          >
            <LogOut size={14}/> Check out
          </button>
        </div>
        {actionMessage && (
          <div className="mt-3 p-2 rounded-lg bg-green-50 text-green-700 text-xs">{actionMessage}</div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="px-3 py-2 rounded-full border border-slate-200 text-sm bg-white focus:outline-none focus:border-brand-400 min-w-[200px]"
        >
          <option value="">All employees</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
        </select>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
        />
        <span className="text-slate-400">→</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-slate-200 text-sm focus:outline-none focus:border-brand-400"
        />
        <button
          onClick={q.reload}
          disabled={q.loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 ml-auto"
        >
          <RefreshCw size={14} className={q.loading ? 'animate-spin' : ''}/> Refresh
        </button>
        <button
          onClick={() => setMarking(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white"
        >
          <Plus size={14}/> Mark attendance
        </button>
      </div>

      {displayError && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{displayError}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Check in</th>
                <th className="px-4 py-3">Check out</th>
                <th className="px-4 py-3 text-right">Hours</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-4 py-4"><div className="h-3 bg-slate-100 rounded w-2/3"/></td>
                    ))}
                  </tr>
                ))
              ) : q.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No attendance records for the selected range.
                  </td>
                </tr>
              ) : q.items.map(a => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{fmtDate(a.attendanceDate)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{a.employeeName || `#${a.employeeId}`}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${ATTENDANCE_STATUS_STYLE[a.status] || 'bg-slate-100 text-slate-500'}`}>
                      {ATTENDANCE_STATUS_NAME[a.status] || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">{fmtDateTime(a.checkIn)}</td>
                  <td className="px-4 py-3 text-slate-600 font-mono text-xs">{fmtDateTime(a.checkOut)}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{Number(a.workingHours || 0).toFixed(2)}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{a.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination {...q} />
      </div>

      <SimpleFormModal
        open={marking}
        onClose={() => setMarking(false)}
        entity={null}
        title="Mark attendance"
        subtitle="Record an attendance status for an employee on a specific date."
        fields={markFields}
        showActiveToggle={false}
        onSubmit={handleMark}
        submitLabel="Mark"
      />
    </div>
  );
}

function employeeName(employees, idStr) {
  const id = Number(idStr);
  const e = employees.find(x => x.id === id);
  return e?.fullName || `#${id}`;
}
